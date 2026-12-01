"""Rigs the generated winter doodle (Meshy 7, made on Higgsfield from the character reference) for the game.

usage: python3 tools/rig_doodle.py <doodle.glb from the generator> [out = models/winter-doodle.glb]

The game's doodles are driven by eight clips (idle, walk, run, jump, fall, dash, hurt, win) on six joints:
Hips (the body; the head and arms hang off it), Head, ArmR, ArmL, LegR, LegL, plus HandR/HandL where weapons sit.
This builds the same joints for the new model, gives every vertex smooth skin weights (the arms touch the coat from
the shoulder to the belt, so cut-out parts would open holes when they swing) and copies the clips over from the
classic doodle: the hips' bob is moved to the new hip height, and the arm swings are kept as the same turns about
the body, starting from the new model's arm angle. Joint places are measured on the model, in the classic doodle's
units (0.928 tall, feet at 0, facing +z, its right arm on -x).
"""
import io, json, pathlib, struct, sys
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import props  # noqa: E402  (the GLB reader)

HEIGHT = 0.928
J = {   # joints (world, bind pose)
    'Hips': (0.0, 0.27, 0.0), 'Head': (0.0, 0.57, 0.0),
    'ArmR': (-0.165, 0.49, 0.0), 'ArmL': (0.165, 0.49, 0.0),
    'LegR': (-0.09, 0.25, 0.0), 'LegL': (0.09, 0.25, 0.0),
}
HAND = {'R': (-0.30, 0.335, 0.02), 'L': (0.30, 0.335, 0.02)}
JOINTS = ['Hips', 'Head', 'ArmR', 'ArmL', 'LegR', 'LegL']


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def q_mul(a, b):   # quaternions as (x, y, z, w), like glTF
    ax, ay, az, aw = np.moveaxis(np.asarray(a, float), -1, 0); bx, by, bz, bw = np.moveaxis(np.asarray(b, float), -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def q_inv(q): q = np.asarray(q, float); return q * np.array([-1, -1, -1, 1])


def q_between(u, v):   # the shortest turn taking direction u to direction v
    u = np.asarray(u, float) / np.linalg.norm(u); v = np.asarray(v, float) / np.linalg.norm(v)
    c = np.cross(u, v); q = np.array([*c, 1 + u @ v]); return q / np.linalg.norm(q)


def q_mat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def weights(P):
    """Skin weights for the six joints. The head takes everything above the chin, the legs everything below the
    coat's hem; an arm takes what lies along it and outside the coat (the coat is an ellipse round the body's middle),
    blending into the body at the shoulder and where the cuffs touch the belt pouches."""
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    head = sstep(0.585, 0.615, y)
    leg = (1 - sstep(0.215, 0.265, y)) * (1 - head)
    rx = np.interp(y, [0.30, 0.43, 0.47, 0.53], [0.205, 0.198, 0.165, 0.14]); rz = 0.15   # the coat (with the pouches at the belt)
    e = np.sqrt((x / rx) ** 2 + (z / rz) ** 2)
    arm = {}
    for s in 'RL':
        S, H = np.array(J['Arm' + s]), np.array(HAND[s]); d = H - S; L = np.linalg.norm(d); d /= L
        t = (P - S) @ d
        dist = np.linalg.norm(P - (S + np.clip(t, 0, L + 0.07)[:, None] * d), axis=1)
        r = 0.075 + 0.02 * np.clip(t / L, 0, 1)
        side = (x < 0) if s == 'R' else (x > 0)
        w = side * (y < 0.56) * sstep(0.93, 1.06, e) * sstep(-0.02, 0.035, t) * (1 - sstep(r, r * 1.3, dist))
        arm[s] = w * (1 - head) * (1 - leg)
    W = np.zeros((len(P), 6))
    W[:, 1] = head
    W[:, 4] = leg * (x < 0); W[:, 5] = leg * (x >= 0)
    W[:, 2] = arm['R']; W[:, 3] = arm['L']
    W[:, 0] = np.clip(1 - W[:, 1:].sum(1), 0, 1)
    W /= W.sum(1, keepdims=True)
    order = np.argsort(-W, 1)[:, :4]
    jw = np.take_along_axis(W, order, 1); jw /= jw.sum(1, keepdims=True)
    return order.astype(np.uint8), jw.astype(np.float32)


class GLB:
    """A tiny glTF 2.0 binary writer: buffer views and accessors appended as you go."""
    def __init__(self):
        self.bin = bytearray(); self.j = {'asset': {'version': '2.0', 'generator': 'tools/rig_doodle.py'}, 'bufferViews': [], 'accessors': []}

    def view(self, data, target=None):
        while len(self.bin) % 4: self.bin += b'\0'
        bv = {'buffer': 0, 'byteOffset': len(self.bin), 'byteLength': len(data)}
        if target: bv['target'] = target
        self.bin += data; self.j['bufferViews'].append(bv); return len(self.j['bufferViews']) - 1

    def acc(self, arr, kind, comp, target=None, minmax=False, normalized=False):
        arr = np.ascontiguousarray(arr)
        a = {'bufferView': self.view(arr.tobytes(), target), 'componentType': comp, 'count': int(arr.shape[0]), 'type': kind}
        if normalized: a['normalized'] = True
        if minmax: a['min'] = [float(v) for v in arr.reshape(arr.shape[0], -1).min(0)]; a['max'] = [float(v) for v in arr.reshape(arr.shape[0], -1).max(0)]
        self.j['accessors'].append(a); return len(self.j['accessors']) - 1

    def write(self, path):
        while len(self.bin) % 4: self.bin += b'\0'
        self.j['buffers'] = [{'byteLength': len(self.bin)}]
        js = json.dumps(self.j, separators=(',', ':')).encode()
        while len(js) % 4: js += b' '
        out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(self.bin)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(self.bin), 0x004E4942) + bytes(self.bin)
        pathlib.Path(path).write_bytes(out)


def old_clips():
    """The classic doodle's clips, its joints' rest values and its node names."""
    b = (ROOT / 'models' / 'classic-doodle.glb').read_bytes()
    L = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + L]); binc = b[20 + L + 8:]
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; n = props.NCOMP[a['type']]
        return np.frombuffer(binc, dtype=np.float32, count=a['count'] * n, offset=bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], n).copy()
    names = [n.get('name') for n in j['nodes']]
    rest = {n.get('name'): n for n in j['nodes']}
    clips = []
    for an in j['animations']:
        ch = []
        for c in an['channels']:
            s = an['samplers'][c['sampler']]
            ch.append((names[c['target']['node']], c['target']['path'], acc(s['input']), acc(s['output']), s.get('interpolation', 'LINEAR')))
        clips.append((an['name'], ch))
    return clips, rest


def main(src, dst):
    P, N, U, I, img = props.read_glb(pathlib.Path(src))
    lo, hi = P.min(0), P.max(0); k = HEIGHT / (hi[1] - lo[1])
    P = (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * k
    ji, jw = weights(P)
    # the joints: the arms rest along the model's own arm angle (the arm's long axis is ArmR's -x and ArmL's +x, as before)
    rest_q = {n: np.array([0, 0, 0, 1.0]) for n in JOINTS}
    rest_q['ArmR'] = q_between((-1, 0, 0), np.array(HAND['R']) - J['ArmR'])
    rest_q['ArmL'] = q_between((1, 0, 0), np.array(HAND['L']) - J['ArmL'])
    world = {n: np.array(J[n]) for n in JOINTS}
    parent = {'Hips': None, 'Head': 'Hips', 'ArmR': 'Hips', 'ArmL': 'Hips', 'LegR': None, 'LegL': None}
    g = GLB(); j = g.j
    nodes = [{'name': 'ParentNode', 'children': []}]
    idx = {}
    for n in JOINTS:
        t = world[n] - (world[parent[n]] if parent[n] else 0)
        node = {'name': n, 'translation': [round(float(v), 6) for v in t]}
        if n.startswith('Arm'): node['rotation'] = [float(v) for v in rest_q[n]]
        idx[n] = len(nodes); nodes.append(node)
    for n in JOINTS:
        if parent[n]: nodes[idx[parent[n]]].setdefault('children', []).append(idx[n])
        else: nodes[0]['children'].append(idx[n])
    for s in 'RL':   # the hands, where weapons sit: on each arm's long axis
        arm = 'Arm' + s; local = q_mat(rest_q[arm]).T @ (np.array(HAND[s]) - world[arm])
        nodes.append({'name': 'Hand' + s, 'translation': [round(float(v), 6) for v in local]}); nodes[idx[arm]].setdefault('children', []).append(len(nodes) - 1)
    # the skinned body
    attrs = {'POSITION': g.acc(P.astype(np.float32), 'VEC3', 5126, 34962, True), 'NORMAL': g.acc(N.astype(np.float32), 'VEC3', 5126, 34962),
             'TEXCOORD_0': g.acc(U.astype(np.float32), 'VEC2', 5126, 34962), 'JOINTS_0': g.acc(ji, 'VEC4', 5121, 34962), 'WEIGHTS_0': g.acc(jw, 'VEC4', 5126, 34962)}
    big = len(P) > 65535
    ind = g.acc(I.astype(np.uint32 if big else np.uint16), 'SCALAR', 5125 if big else 5123, 34963)
    buf = io.BytesIO(); img.convert('RGB').resize((1024, 1024), Image.LANCZOS).save(buf, 'JPEG', quality=86, optimize=True)
    j['images'] = [{'bufferView': g.view(buf.getvalue()), 'mimeType': 'image/jpeg'}]
    j['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]
    j['textures'] = [{'sampler': 0, 'source': 0}]
    j['materials'] = [{'name': 'doodle', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.9}, 'doubleSided': True}]
    j['meshes'] = [{'name': 'body', 'primitives': [{'attributes': attrs, 'indices': ind, 'material': 0}]}]
    ibm = []
    for n in JOINTS:
        M = np.eye(4); M[:3, :3] = q_mat(rest_q[n]); M[:3, 3] = world[n]
        ibm.append(np.linalg.inv(M).T.reshape(16))   # column-major
    j['skins'] = [{'joints': [idx[n] for n in JOINTS], 'inverseBindMatrices': g.acc(np.array(ibm, np.float32), 'MAT4', 5126), 'skeleton': 0}]
    nodes.append({'name': 'Body', 'mesh': 0, 'skin': 0}); nodes[0]['children'].append(len(nodes) - 1)
    j['nodes'] = nodes; j['scenes'] = [{'name': 'Scene', 'nodes': [0]}]; j['scene'] = 0
    # the clips, moved onto the new joints
    clips, old = old_clips()
    hips_old = np.array(old['Hips'].get('translation', [0, 0, 0])); hips_new = world['Hips']
    anims = []
    for name, chans in clips:
        samplers, channels = [], []
        for node, path, times, vals, interp in chans:
            if node not in idx: continue
            if node == 'Hips' and path == 'translation': vals = vals - hips_old + hips_new
            if node in ('ArmR', 'ArmL') and path == 'rotation':
                r_old = np.array(old[node].get('rotation', [0, 0, 0, 1])); vals = q_mul(q_mul(vals, q_inv(r_old)), rest_q[node])
            samplers.append({'input': g.acc(times.astype(np.float32), 'SCALAR', 5126, minmax=True), 'output': g.acc(vals.astype(np.float32), 'VEC4' if path == 'rotation' else 'VEC3', 5126), 'interpolation': interp})
            channels.append({'sampler': len(samplers) - 1, 'target': {'node': idx[node], 'path': path}})
        anims.append({'name': name, 'samplers': samplers, 'channels': channels})
    j['animations'] = anims
    g.write(dst)
    print('wrote', dst, round(pathlib.Path(dst).stat().st_size / 1e6, 2), 'MB,', len(P), 'verts,', len(I) // 3, 'tris; weights per joint (sum):', dict(zip(JOINTS, np.round(np.bincount(ji.ravel(), jw.ravel(), 6), 0))))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else str(ROOT / 'models' / 'winter-doodle.glb'))
