"""Tiny GLB writer (numpy arrays in, binary glTF 2.0 out)."""
import json, struct
import numpy as np
CT = {np.dtype('float32'):5126, np.dtype('uint16'):5123, np.dtype('uint32'):5125, np.dtype('uint8'):5121, np.dtype('int8'):5120, np.dtype('int16'):5122}
class GLB:
    def __init__(s): s.b = bytearray(); s.j = dict(asset={'version':'2.0','generator':'final-bell tools'}, bufferViews=[], accessors=[], meshes=[], nodes=[], scenes=[{'nodes':[]}], scene=0, materials=[])
    def acc(s, a, typ, norm=False, target=None, mm=False):
        a = np.ascontiguousarray(a)
        while len(s.b) % 4: s.b.append(0)
        bv = dict(buffer=0, byteOffset=len(s.b), byteLength=a.nbytes)
        if target: bv['target'] = target
        s.b += a.tobytes(); s.j['bufferViews'].append(bv)
        d = dict(bufferView=len(s.j['bufferViews'])-1, componentType=CT[a.dtype], count=len(a) if typ!='SCALAR' else a.size, type=typ)
        if norm: d['normalized'] = True
        if mm: d['min'] = [float(x) for x in a.min(0)]; d['max'] = [float(x) for x in a.max(0)]
        s.j['accessors'].append(d); return len(s.j['accessors'])-1
    def mat(s, name):
        for i, m in enumerate(s.j['materials']):
            if m['name'] == name: return i
        s.j['materials'].append({'name': name}); return len(s.j['materials'])-1
    def mesh(s, name, pos, nor, uv, idx, W=None, morphs=None, color=None, skin=None, extra_attr=None):
        at = dict(POSITION=s.acc(pos.astype('f4'), 'VEC3', target=34962, mm=True),
                  NORMAL=s.acc(np.round(nor*127).astype('i1').astype('i1') if False else nor.astype('f4'), 'VEC3', target=34962))
        if uv is not None: at['TEXCOORD_0'] = s.acc(uv.astype('f4'), 'VEC2', target=34962)
        if color is not None: at['COLOR_0'] = s.acc((np.clip(color,0,1)*255).round().astype('u1'), 'VEC4', norm=True, target=34962)
        if W is not None:
            o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
            q = np.round(w*255).astype(int); q[:,0] += 255 - q.sum(1); o = np.where(q > 0, o, 0)
            at['JOINTS_0'] = s.acc(o.astype('u1'), 'VEC4', target=34962); at['WEIGHTS_0'] = s.acc(q.astype('u1'), 'VEC4', norm=True, target=34962)
        pr = dict(attributes=at, indices=s.acc(idx.astype('u2' if len(pos) < 65536 else 'u4').ravel(), 'SCALAR', target=34963), material=s.mat(name))
        m = dict(name=name, primitives=[pr])
        if morphs:
            pr['targets'] = [{'POSITION': s.acc(d.astype('f4'), 'VEC3', target=34962, mm=True)} for d in morphs.values()]
            m['extras'] = {'targetNames': list(morphs)}; m['weights'] = [0]*len(morphs)
        s.j['meshes'].append(m)
        n = dict(name=name, mesh=len(s.j['meshes'])-1)
        if skin is not None: n['skin'] = skin
        s.j['nodes'].append(n); s.j['scenes'][0]['nodes'].append(len(s.j['nodes'])-1)
    def skeleton(s, names, heads):
        ids = []
        for n, h in zip(names, heads):
            s.j['nodes'].append(dict(name=n, translation=[float(x) for x in h])); ids.append(len(s.j['nodes'])-1)
        s.j['scenes'][0]['nodes'] += ids
        ib = np.tile(np.eye(4, dtype='f4'), (len(names),1,1)); ib[:, 3, :3] = -np.array(heads)
        s.j.setdefault('skins', []).append(dict(joints=ids, inverseBindMatrices=s.acc(ib.reshape(-1,16), 'MAT4')))
        return len(s.j['skins'])-1
    def write(s, path, extras=None):
        if extras: s.j['asset']['extras'] = extras
        if not s.j['materials']: del s.j['materials']
        while len(s.b) % 4: s.b.append(0)
        s.j['buffers'] = [dict(byteLength=len(s.b))]
        js = json.dumps(s.j, separators=(',',':')).encode(); js += b' ' * (-len(js) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 12+8+len(js)+8+len(s.b)))
            f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
            f.write(struct.pack('<II', len(s.b), 0x004E4942)); f.write(s.b)
