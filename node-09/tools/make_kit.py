#!/usr/bin/env python3
"""Hero kit and the other two guns, in the RIPRAP's materials. Same usage as make_gun.py.
Kit is laid out on the soldier in his T-pose (centimetres, front -y, player's right -x); every piece names the
bone it rides on. Pieces are built 400 cm apart so that baked occlusion never leaks from one to the next."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_gun as G
from make_gun import *
G.NAME = 'kit'
PE, CH, HE, UL, FL, HL, UR, FR, HR, TL, SL, OL, TR, SR, OR, GU, WL, WR = range(18)
PARTS = ['skirr', 'brunt', 'ossia', 'scatter', 'volley', 'soldier']; made = {}
def part(name, fn):
    before = set(bpy.data.objects); fn(); i = PARTS.index(name)
    for o in set(bpy.data.objects) - before: move(o, (400 * i, 0, 0)); at = o.data.attributes.new('part', 'INT', 'POINT'); at.data.foreach_set('value', np.full(len(o.data.vertices), i, np.int32))
rbox = lambda n, x, y, z, w, d, h, mat, b, r=1., seg=2: box(n, x - w / 2, x + w / 2, y - d / 2, y + d / 2, z - h / 2, z + h / 2, mat, b, r, seg)

def skirr():   # wind jets and the folding glider
    c = rbox('body', 0, 23.5, 131, 25, 11, 35, 'poly', CH, 2.2, 3); cut(c, *[box('c', -6.5, 6.5, 28.6, 31, z, z + .9, None) for z in (119, 121, 123, 125, 127)])
    side('shell', [(27.5, 131), (30.6, 134), (30.6, 145), (28, 149), (24, 149), (24, 131)], 8.5, 'shell', CH, .6, 2); rbox('stripe', 0, 30.6, 139.5, 2.2, .5, 10, 'orange', CH, .15, 1); rbox('light', 0, 30.8, 146, 5, .6, 1.4, 'steel', CH, .2, 1)
    for s in (-1, 1):
        lathe('jet', [(2.2, 103), (4.6, 103.4), (5.0, 105), (4.0, 109.5), (3.4, 111), (4.6, 113), (4.9, 118), (4.9, 136), (4.2, 140), (2.4, 142.5), (1.2, 143)], 'black', (s * 14.6, 24, 0), 'z', 22, CH); lathe('ring', [(4.95, 117), (5.2, 117.3), (5.2, 119), (4.95, 119.3)], 'orange', (s * 14.6, 24, 0), 'z', 22, CH); lathe('throat', [(3.4, 102.6), (3.6, 103.1)], 'steel', (s * 14.6, 24, 0), 'z', 18, CH)
        for z in (123, 128, 133): lathe('clip', [(5.0, z), (5.15, z + .1), (5.15, z + 1.1), (5.0, z + 1.2)], 'steel', (s * 14.6, 24, 0), 'z', 22, CH)
        side('bracket', [(20, 124), (27, 124), (27, 134), (20, 134)], .7, 'black', CH, .2); move(bpy.context.view_layer.objects.active, (s * 10.4, 0, 0))
        b = WR if s < 0 else WL
        for i in range(6): ln = 62 - abs(i - 1.5) * 6; y0 = 139 + 13 - i * 8.5; q = prism('slat', [(-2.4, -.35), (2.4, -.35), (2.6, 0), (2.2, .45), (-2.0, .45), (-2.6, .1)], 0, ln, 'x', 'black' if i % 2 else 'poly', b, .08); q.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X')); rot(q, 'X', 17 , (0, 0, 0)); t = box('tip', ln * .30, ln * .92, -.85, -.55, -.7, .7, 'orange', b, .08); [move(o, (10, 20, y0)) for o in (q, t)]; (([o.data.transform(Matrix.Scale(-1, 4, (1, 0, 0))) for o in (q, t)], [o.data.flip_normals() for o in (q, t)]) if s < 0 else 0)
        box('spar', 28.5, 31, 18.6, 20.2, 107, 156, 'steel', b, .3) if s > 0 else box('spar', -31, -28.5, 18.6, 20.2, 107, 156, 'steel', b, .3)

def brunt():   # barrier generator, shoulder armour and a chest plate
    c = rbox('pack', 0, 28, 132, 40, 20, 44, 'poly', CH, 2.4, 3); cut(c, *[box('c', -11, 11, 37, 40, z, z + 1.3, None) for z in (136, 139, 142, 145, 148)]); rbox('lid', 0, 28, 156, 34, 16, 5, 'shell', CH, 1.4, 2); rbox('band', 0, 28, 121.5, 41, 21, 3.4, 'orange', CH, .5)
    for s in (-1, 1):
        lathe('coil', [(3, 110), (5.2, 110.6), (5.6, 112), (5.6, 148), (5.0, 150), (3, 151)], 'steel', (s * 12.5, 40.5, 0), 'z', 22, CH)
        for z in (116, 124, 132, 140): lathe('fin', [(5.7, z), (6.6, z + .3), (6.6, z + 2.4), (5.7, z + 2.7)], 'black', (s * 12.5, 40.5, 0), 'z', 22, CH)
        b = UR if s < 0 else UL
        for i, (x0, x1, h) in enumerate(((16.5, 25, 9.2), (22.5, 30.5, 8.4), (28.5, 36, 7.4))): P = [(math.cos(a) * h + 4, math.sin(a) * h + 144.5) for a in np.linspace(-.35, math.pi + .35, 13)]; P += [(math.cos(a) * (h - 1.1) + 4, math.sin(a) * (h - 1.1) + 144.5) for a in np.linspace(math.pi + .35, -.35, 13)]; prism('pauldron', P, s * x0, s * x1, 'x', 'shell' if i == 0 else 'black', b, .22); 
        rbox('edge', s * 24.4, 4, 154.2, 1.1, 9, .7, 'orange', b, .1, 1)
    side('chest', [(-19, 118), (-21, 121), (-22, 134), (-20, 143), (-16, 146), (-16, 118)], 13.5, 'shell', CH, 1.2, 2); rbox('chestb', 0, -22, 128, 15, 1.6, 9, 'black', CH, .5); rbox('chestl', 0, -22.9, 130.5, 9, .5, 1.2, 'orange', CH, .1, 1)

def ossia():   # rucksack with a bed roll, grenades in loops on the belt and shoulder strap
    rbox('ruck', 0, 26, 130, 31, 15, 38, 'rubber', CH, 4.2, 4); rbox('pocket', 0, 34.5, 123, 23, 5, 18, 'rubber', CH, 1.8, 3); rbox('flap', 0, 28, 148.5, 32, 19, 5, 'poly', CH, 2, 3)
    for s in (-1, 1): rbox('side', s * 17.5, 26, 123, 6, 11, 17, 'rubber', CH, 1.8, 3); rbox('strap', s * 8, 37.4, 130, 2.5, .6, 34, 'black', CH, .15, 1); rbox('buckle', s * 8, 37.9, 136, 3.4, .8, 3, 'steel', CH, .3)
    lathe('roll', [(3, -18), (5.2, -17.4), (5.4, -15), (5.4, 15), (5.2, 17.4), (3, 18)], 'rubber', (0, 25, 156), 'x', 20, CH)
    for x in (-9, 9): lathe('rs', [(5.5, x - 1.2), (5.7, x - 1), (5.7, x + 1), (5.5, x + 1.2)], 'black', (0, 25, 156), 'x', 20, CH)
    def nade(x, y, z, b, a=0): n0 = set(bpy.data.objects); lathe('g', [(1.2, -4.4), (2.0, -4.2), (2.0, 1.6), (1.95, 2.0)], 'steel', (0, 0, 0), 'z', 14, b); lathe('g', [(1.95, 1.9), (1.95, 2.8), (1.5, 4.3), (.6, 5.0)], 'orange', (0, 0, 0), 'z', 14, b); [move(rot(o, 'Y', a, (0, 0, 0)), (x, y, z)) for o in set(bpy.data.objects) - n0]
    for i in range(5): a = math.radians(-128 + i * 19); nade(math.cos(a) * 19.5, math.sin(a) * 17.5 - 1, 103.5, PE)
    for i in range(5): nade(-11 + i * 4.9, -21.4 - math.sin(i / 4 * math.pi) * 1.6, 137.5 - i * 5.2, CH, 40)

def scatter():  # twin-barrelled breaching gun; origin at the grip like the RIPRAP
    s = prism('recv', hexa(3.6, 3.6, 10, 13.5, 2.2), -22, 14, 'y', 'poly', GU, .2); cut(s, box('c', -4.5, -2.6, -15, -5, 7, 11, None)); lathe('bolt', [(1.6, -15.5), (1.6, -4.5)], 'steel', (-1.6, 0, 9), n=16, bone=GU); side('shroud', [(-46, 4.4), (-46, 9), (-44, 12.6), (-22, 13.6), (-22, 3.4), (-42, 3.4)], 3.9, 'shell', GU, .5, 2)
    for y in (-42, -37.5, -33, -28.5): c = side('slot', [(y, 6.4), (y + 2.4, 6.4), (y + 3.2, 10.4), (y + .8, 10.4)], 4.05, 'black', GU, .05)
    for sx in (-1, 1): b = lathe('brl', [(1.0, -62), (1.55, -62), (1.55, -44)], 'steel', (sx * 1.75, 0, 8.4), n=18, bone=GU); lathe('brk', [(1.0, -64.5), (1.95, -64.3), (2.0, -58.5), (1.6, -58)], 'black', (sx * 1.75, 0, 8.4), n=18, bone=GU)
    rbox('brace', 0, -54, 8.4, 9, 2.4, 5, 'orange', GU, .4); prism('band', hexa(4.15, 3.0, 9.8, 14.2, 2.5), -23.6, -20.8, 'y', 'orange', GU, .15); lathe('drum', [(2, -4.2), (6.6, -4.0), (7.0, -3.4), (7.0, 3.4), (6.6, 4.0), (2, 4.2)], 'black', (0, -14, -3.8), 'x', 26, GU); lathe('hub', [(2.6, -4.6), (2.6, 4.6)], 'steel', (0, -14, -3.8), 'x', 14, GU)
    side('pump', [(-43, 3.8), (-43, -.6), (-41.5, -1.2), (-29, -1.2), (-27.5, -.4), (-27.5, 3.8)], 2.4, 'grip', GU, .9, 3); side('pistol', [(-3, 4.4), (-3.0, 1), (-1.9, -3), (-.3, -8.6), (6.6, -6.8), (4.2, -1.0), (4.4, 4.4)], 1.7, 'grip', GU, .7, 3, 50); side('guard', [(-10, 4), (-9.4, -1), (-3.2, -1), (-3.2, -.4), (-8.9, -.4), (-9.4, 4)], .6, 'black', GU, .05); side('stock', [(14, 4), (14, 12.6), (20, 13), (32, 12.2), (32, -1.5), (29, -2.4), (20, 3.4)], 2.3, 'poly', GU, .7, 3); side('pad', [(31.8, -2), (31.8, 12.6), (34, 12), (34, -1.6)], 2.4, 'rubber', GU, .6, 3); box('rail', -1.1, 1.1, -19, 8, 13.4, 14.6, 'black', GU, .1); rbox('sight', 0, -4, 16.4, 4.2, 7, 4.2, 'black', GU, .6)

def volley():  # six-shot revolver launcher
    lathe('cyl', [(3, -21), (6.2, -20.8), (6.4, -20), (6.4, -7), (6.2, -6.2), (3, -6)], 'shell', (0, 0, 7.5), n=30, bone=GU); c = bpy.data.objects['cyl']; cut(c, *[lathe('c', [(1.5, -22), (1.5, -5)], None, (math.cos(a) * 7.4, 0, 7.5 + math.sin(a) * 7.4), n=14) for a in np.arange(6) * math.tau / 6 + .52]); [lathe('port', [(1.9, -21.25), (2.1, -21.2), (2.1, -20.6)], 'steel', (math.cos(a) * 4, 0, 7.5 + math.sin(a) * 4), n=16, bone=GU) for a in np.arange(6) * math.tau / 6]
    lathe('brl', [(2.1, -47), (2.75, -47), (2.75, -23)], 'black', (0, 0, 11.5), n=22, bone=GU); lathe('muz', [(2.1, -49.6), (3.3, -49.4), (3.3, -45), (2.8, -44.6)], 'poly', (0, 0, 11.5), n=22, bone=GU); lathe('mr', [(3.32, -47.6), (3.5, -47.5), (3.5, -46.4), (3.32, -46.3)], 'orange', (0, 0, 11.5), n=22, bone=GU)
    side('front', [(-24.5, 1), (-24.5, 15.5), (-22, 15.5), (-21.6, 1)], 5.2, 'black', GU, .8, 2); side('rear', [(-5.6, .4), (-5.6, 15), (9, 13.4), (11, 10), (11, 3.6), (4, 3.6), (-2, .8)], 3.4, 'poly', GU, .7, 2); side('top', [(-24, 15.2), (-24, 17), (4, 17), (6, 14), (-5, 14)], 1.5, 'black', GU, .25); prism('band', [(-3.65, 3.2), (3.65, 3.2), (3.65, 15), (-3.65, 15)], -4.4, -2.6, 'y', 'orange', GU, .3)
    lathe('fg', [(1.2, -8.6), (1.95, -8.2), (1.75, -4), (1.95, 1), (1.6, 4)], 'grip', (0, -34, 4.6), 'z', 18, GU); rbox('fgb', 0, -34, 8.4, 4.2, 6, 2.4, 'black', GU, .3); side('pistol', [(-3, 4.4), (-3.0, 1), (-1.9, -3), (-.3, -8.6), (6.6, -6.8), (4.2, -1.0), (4.4, 4.4)], 1.6, 'grip', GU, .7, 3, 50); side('guard', [(-10, 2), (-9.4, -1), (-3.2, -1), (-3.2, -.4), (-8.9, -.4), (-9.4, 2)], .6, 'black', GU, .05); lathe('tube', [(1.4, 10), (1.5, 26)], 'steel', (0, 0, 8.6), n=14, bone=GU); side('butt', [(24, 1), (24, 12), (28, 12.4), (30, 10), (30, -1), (27, -2)], 1.9, 'rubber', GU, .7, 3)

def soldier():  # small things every soldier carries: radio, shoulder patch in team colour, helmet strobe
    rbox('radio', 13.5, 18.5, 141, 5.5, 3.6, 13, 'black', CH, .5); lathe('ant', [(.35, 0), (.3, 26), (.1, 27)], 'rubber', (15.2, 18.8, 147), 'z', 8, CH)
    for s in (-1, 1): b = UR if s < 0 else UL; P = [(math.cos(a) * 7.0 + 4.2, math.sin(a) * 7.4 + 144.3) for a in np.linspace(0, math.tau, 21)[:-1]]; prism('armband', P, s * 29.5, s * 34, 'x', 'orange', b, .3)
    rbox('strobe', 0, 10.4, 176, 3.4, 2.0, 1.6, 'orange', HE, .3)

if G.MODE == 'model':
    reset(); [bpy.data.materials.new(m) for m in MATS]
    for n in PARTS: part(n, globals()[n])
    finish()
else: bake(sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 1024, int(sys.argv[5]) if len(sys.argv) > 5 else 10)
