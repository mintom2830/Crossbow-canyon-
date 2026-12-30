# Where each pet bends, and what else it needs; read by paint.py and pets.py (SPECS=petspec). Numbers are in the shape's own units, like in spec.py: the ground is 0, +z is forward.
#   size: height in the game     zc: what the pet turns around, if not its middle     mid: how high the middle of the body is (share of the height)
#   tri: how many triangles, if the usual number is too few for its thin parts
#   turn: how far the raw shape has to be turned to look along +z (degrees)     pitch: how far its front has to be lowered
#   head, tail, wing, ear: p is the joint; w says what belongs to it: ramps [|x|, y, z, from, to], multiplied together (also: a second place)
#   kind: f floats, j breathes like a jellyfish, u moves its tail up and down     flap, beat: how far and how fast the wings move
#   add: things that hang over it: [halo, clouds or planet, x, y, z, radius, tilt, roll]
#   bars: painted stripes: [|x|, y, z, radius, how many, how steep, colour]
#   bands: colours side by side: [|x|, y, z, radius, direction, from, to, colours]
#   spots: painted leopard spots: [|x|, y, z, radius, size, distance between them, colour]     (fix with a minus before its last number: only what is paler, dark spots stay)
#   twin: 1 if the far half of the face should be the near half, mirrored (it is, unless it says 0)
#   last: like fix, but on top of everything, also where the picture itself was painted on, and with x as it is (left is -, right is +)
#   neck: the head above this height has its own symmetry (heads often look a little to one side)     cam: where the picture was seen from (degrees), if it is not found by itself
#   sheet: thin parts like wings, painted on the back like on the front: [|x|, y, z, radius, how thick]
#   tuck: parts of the raw shape to push in, like a second tail: everything inside a box ends up inside a ball: ([x, y, z, radius], [(axis, limit, 1 above or 0 below),...])
#   fix, once, plug, calm, lit, thin: as in spec.py
import numpy as np
up=lambda x,a,b:np.clip((x-a)/(b-a),0,1)
SPEC=dict(
 tigerc=dict(size=1.25,head=dict(p=[0,.36,.16],w=[[0,1,0,.33,.43],[0,0,1,-.05,.05]]),tail=dict(p=[0,.24,-.17],w=[[0,0,-1,.14,.24],[0,1,0,.1,.18]]),ear=dict(p=[.19,.56,.24],w=[[.7,.7,0,.54,.63]]),
  fix=[[0,.55,.1,.24,'#e08c20',12],[.1,.32,.0,.14,'#e08c20',30]],bars=[[0,.56,.08,.2,62,.5,'#3a241d']]),
 cow=dict(size=1.15,turn=90,pitch=10,head=dict(p=[0,.37,.1],w=[[0,1,0,.31,.4],[0,0,1,-.06,.03]]),tail=dict(p=[0,.3,-.28],w=[[0,0,-1,.27,.36],[0,1,0,.15,.22]]),ear=dict(p=[.24,.62,.25],w=[[1,0,0,.23,.3],[0,1,0,.46,.52]]),last=[[.055,.48,.49,.055,'#eda294',22]]),
 chick=dict(size=1.08,flap=.5,head=dict(p=[0,.46,.05],w=[[0,1,0,.41,.49]]),tail=dict(p=[0,.35,-.24],w=[[0,0,-1,.24,.33]]),wing=dict(p=[.26,.4,.08],w=[[1,0,0,.25,.31],[0,1,0,.14,.2],[0,-1,0,-.47,-.42]]),fix=[[0,.56,-.16,.47,'#efb63e',9]]),
 bunny=dict(size=1.3,twin=0,neck=.4,head=dict(p=[0,.38,0],w=[[0,1,0,.36,.44]]),tail=dict(p=[0,.15,-.17],w=[[0,0,-1,.15,.2],[0,-1,0,-.32,-.27]]),ear=dict(p=[.12,.7,0],w=[[0,1,0,.68,.76],[0,0,-1,-.16,-.1]]),
  once=[[.02,.8,.2,.09]],last=[[.25,.46,.24,.1,'#f3dcc0',16],[.04,.79,.2,.1,'#f3e0c8',12]],fix=[[0,.5,-.2,.46,'#efdcc4',9]]),
 axo=dict(size=1.0,tri=8000,twin=0,neck=.3,head=dict(p=[0,.32,.1],w=[[0,1,.5,.3,.42]],also=[[[1,0,0,.2,.25],[0,1,0,.2,.25],[0,0,1,-.1,-.05]]]),tail=dict(p=[0,.2,-.25],w=[[0,0,-1,.25,.35],[0,1,0,.05,.1]]),ear=dict(p=[.2,.45,.08],w=[[1,0,0,.2,.28],[0,1,0,.22,.28],[0,0,1,-.1,-.05],[0,0,-1,-.17,-.12]])),
 ram=dict(size=1.25,head=dict(p=[0,.48,.08],w=[[0,1,0,.42,.52]]),tail=dict(p=[0,.32,-.28],w=[[0,0,-1,.27,.33],[0,-1,0,-.52,-.48]]),ear=dict(p=[.26,.68,.2],w=[[1,0,0,.26,.32],[0,1,0,.6,.64],[0,-1,0,-.75,-.72],[0,0,1,.12,.16]]),fix=[[0,.55,-.15,.4,'#c9b0e4',14],[.42,.72,.02,.14,'#806ce0',22]]),
 otter=dict(size=1.2,neck=.5,head=dict(p=[0,.5,-.02],w=[[0,1,0,.47,.56]]),tail=dict(p=[-.25,.12,-.12],w=[[1,0,0,.27,.34],[0,0,-1,-.02,.06],[0,-1,0,-.4,-.35]]),ear=dict(p=[.33,.7,-.02],w=[[1,0,0,.33,.38],[0,1,0,.52,.58]]),
  tuck=[([.08,.2,0,.27],[(0,.1,1),(2,.03,0),(1,.45,0)])],fix=[[0,.6,-.2,.44,'#8f5836',10],[.3,.2,-.15,.34,'#6b3f2a',9],[.34,.3,.12,.2,'#85502f',10],[0,.05,-.15,.16,'#6b3f2a',9]]),
 peacock=dict(size=1.45,flap=.35,sheet=[[0,.45,-.25,.55,.09]],fix=[[0,.62,.1,.22,'#2458c8',20],[0,.3,-.3,.42,'#1f7a3a',16]],
  head=dict(p=[0,.45,.24],w=[[0,1,0,.42,.54],[0,0,1,0,.06]]),tail=dict(p=[0,.2,.02],w=[[0,-.5556,-1,-.2,-.16],[0,1,0,.1,.3]]),wing=dict(p=[.12,.38,.24],w=[[1,0,0,.12,.17],[0,1,0,.17,.21],[0,-1,0,-.44,-.4],[0,0,1,.1,.16]])),
 bear=dict(size=1.2,head=dict(p=[0,.42,.06],w=[[0,1,0,.37,.46],[0,0,1,-.2,-.12]]),tail=dict(p=[0,.3,-.3],w=[[0,0,-1,.3,.36]]),ear=dict(p=[.27,.82,.08],w=[[1,1,0,1.02,1.12]])),
 pup=dict(size=1.15,twin=0,neck=.42,head=dict(p=[0,.4,.05],w=[[0,1,0,.38,.48],[0,0,1,-.2,-.12]],also=[[[1,0,0,.2,.25],[0,1,0,.28,.33],[0,0,1,-.1,-.02]]]),tail=dict(p=[-.03,.2,-.28],w=[[0,0,-1,.29,.35]]),ear=dict(p=[.22,.72,.1],w=[[1,0,0,.22,.3],[0,1,0,.28,.32]]),
  last=[[.165,.575,.3,.055,'#eeb765',18]],fix=[[.3,.55,.08,.16,'#a8551f',22],[0,.75,-.12,.15,'#e6ae58',18]]),
 hog=dict(size=1.05,tri=9500,head=dict(p=[0,.36,.12],w=[[0,1,0,.27,.4],[0,0,1,.08,.24]]),tail=dict(p=[0,.3,-.3],w=[[0,0,-1,.6,.7]]),ear=dict(p=[.28,.6,.22],w=[[1,0,0,.28,.32],[0,1,0,.58,.62],[0,0,1,.1,.14]])),
 sheep=dict(size=1.15,tri=6500,head=dict(p=[0,.38,.06],w=[[0,1,0,.31,.39],[0,0,1,-.24,-.2]]),tail=dict(p=[0,.27,-.18],w=[[0,0,-1,.2,.25],[0,-1,0,-.36,-.33]]),ear=dict(p=[.3,.58,.12],w=[[1,0,0,.3,.36],[0,1,0,.34,.38]]),plug=[[0,.42,-.13,.05,'#d8c8b0']],fix=[[0,.5,-.15,.5,'#ecd9bd',7]]),
 duck=dict(size=1.1,flap=.5,head=dict(p=[0,.42,.08],w=[[0,1,0,.4,.47],[0,0,1,-.24,-.18]]),tail=dict(p=[0,.3,-.25],w=[[0,0,-1,.26,.36],[0,-1,0,-.48,-.45]]),wing=dict(p=[.24,.37,.14],w=[[1,0,0,.235,.275],[0,1,0,.16,.2],[0,-1,0,-.42,-.38],[0,0,-1,-.24,-.18]]),fix=[[0,.65,-.15,.42,'#8fd3b0',12]]),
 fox=dict(size=1.15,head=dict(p=[0,.32,.2],w=[[0,1,0,.28,.35],[0,0,1,.03,.09]]),tail=dict(p=[0,.2,-.07],w=[[0,0,-1,.06,.13]]),ear=dict(p=[.16,.56,.18],w=[[1,1,0,.75,.86],[0,1,0,.5,.57]])),
 squirrel=dict(size=1.2,twin=0,neck=.4,head=dict(p=[.03,.38,.15],w=[[0,1,0,.35,.42],[0,0,1,.02,.07]]),tail=dict(p=[-.08,.08,-.1],w=[[0,0,-1,.04,.1]],also=[[[0,0,-1,-.03,.02],[0,1,0,.3,.36]]]),ear=dict(p=[.22,.74,.12],w=[[1,0,0,.1,.18],[0,1,0,.71,.79],[0,0,1,.03,.07]]),
  fix=[[.12,.14,-.36,.24,'#c98148',13],[.3,.45,.18,.17,'#a04f22',20],[0,.5,.08,.2,'#8c4420',14]]),
 penguin=dict(size=1.15,twin=0,neck=.43,flap=.55,head=dict(p=[0,.43,0],w=[[0,1,0,.4,.48]]),tail=dict(p=[0,.12,-.18],w=[[0,0,-1,.19,.26],[0,-1,0,-.3,-.22]]),wing=dict(p=[.26,.41,.03],w=[[1,0,0,.25,.31],[0,-1,0,-.485,-.455],[0,1,0,.17,.22]]),fix=[[0,.6,-.12,.5,'#3b55a4',9],[0,.25,-.17,.26,'#34509c',9]]),
 panda=dict(size=1.2,twin=0,neck=.41,head=dict(p=[0,.42,-.02],w=[[0,1,0,.39,.45],[0,0,-1,-.2,-.16]],also=[[[0,1,0,.53,.6]]]),tail=dict(p=[0,.3,-.3],w=[[0,0,-1,.6,.7]]),ear=dict(p=[.22,.78,-.08],w=[[1,0,0,.12,.21],[0,1,0,.68,.77]]),fix=[[.25,.8,-.1,.2,'#2b2730',12]]),
 redpanda=dict(size=1.2,twin=0,neck=.45,once=[[.25,.79,.25,.17]],head=dict(p=[0,.42,.1],w=[[0,1,0,.39,.47],[0,0,1,-.1,-.04]]),tail=dict(p=[.03,.12,-.1],w=[[0,0,-1,.115,.18]]),ear=dict(p=[.28,.76,.12],w=[[1,0,0,.27,.36],[0,1,0,.57,.64]]),
  fix=[[.13,.13,-.34,.24,'#c9652c',18],[0,.7,-.02,.24,'#c4531f',13],[.34,.83,.2,.17,'#e9d3c2',24]]),
 turtle=dict(size=1.0,flap=.4,head=dict(p=[0,.4,.18],w=[[0,.5,1,.35,.46],[0,1,0,.36,.44]]),tail=dict(p=[0,.13,-.2],w=[[0,0,-1,.2,.28],[0,-1,0,-.18,-.14]]),wing=dict(p=[.15,.28,.2],w=[[1,0,0,.13,.21],[0,-1,1,-.13,-.05],[0,-1,0,-.36,-.3]]),fix=[[0,.42,-.24,.32,'#e08279',-42]]),
 leopard=dict(size=1.2,head=dict(p=[0,.35,.16],w=[[0,1,0,.32,.4],[0,0,1,.03,.09]]),tail=dict(p=[0,.22,-.13],w=[[0,0,-1,.14,.22]]),ear=dict(p=[.2,.58,.2],w=[[1,1,0,.77,.87],[1,0,0,.1,.15]]),
  fix=[[0,.25,-.42,.2,'#b397df',-14],[0,.56,.12,.26,'#b9a0e6',-14],[.1,.22,-.1,.14,'#b397df',-14]],spots=[[0,.25,-.45,.17,.034,.075,'#43306f']]),
 lion=dict(size=1.3,tri=7000,once=[[.15,.7,.24,.14]],head=dict(p=[0,.38,.06],w=[[0,1,0,.29,.37],[0,0,1,-.1,-.04]],also=[[[0,0,1,.24,.29],[0,1,0,.15,.2]],[[1,0,0,.19,.24],[0,1,0,.15,.21],[0,0,1,.04,.1]]]),tail=dict(p=[0,.2,-.17],w=[[0,0,-1,.19,.25]])),
 unicorn=dict(size=1.35,twin=1,neck=.45,bands=[[0,.72,-.03,.27,[1,0,0],0,.27,['#ef6fb0','#f0705f','#f59a3f','#f6cb48','#7cc65a']]],head=dict(p=[0,.42,.18],w=[[0,1,0,.4,.5],[0,0,1,-.13,-.09]],also=[[[1,0,0,.11,.15],[0,1,0,.3,.36],[0,0,1,-.12,-.06]]]),tail=dict(p=[0,.42,-.12],w=[[0,0,-1,.13,.18],[0,-1,0,-.52,-.5]]),ear=dict(p=[.15,.74,.15],w=[[1,0,0,.12,.17],[0,1,0,.75,.8]])),
 wolfc=dict(size=1.3,head=dict(p=[0,.36,.12],w=[[0,1,0,.31,.39],[0,0,1,-.06,0]]),tail=dict(p=[0,.22,-.15],w=[[0,0,-1,.15,.22],[0,-1,0,-.46,-.43]]),ear=dict(p=[.17,.6,.17],w=[[1,1,0,.82,.92],[0,1,0,.56,.62]]),
  last=[[0,.432,.355,.045,'#d9646c',22]],fix=[[0,.58,.02,.26,'#bcd8f3',16],[0,.2,-.42,.16,'#dbe5f4',14]]),
 jackal=dict(size=1.35,turn=90,once=[[0,.26,.36,.09],[0,.4,.42,.05]],head=dict(p=[0,.38,.2],w=[[0,1,0,.37,.44],[0,0,1,.04,.1]]),tail=dict(p=[0,.3,-.13],w=[[0,0,-1,.14,.22],[0,1,0,.2,.24]]),ear=dict(p=[.14,.62,.21],w=[[0,1,0,.62,.7],[1,0,0,.04,.09]]),
  fix=[[0,.62,.16,.21,'#2b2731',8],[0,.27,-.1,.2,'#2b2731',8],[0,.33,-.36,.13,'#2b2731',-12]]),
 moth=dict(size=1.2,twin=0,once=[[0,.35,.24,.045]],kind='f',flap=.8,sheet=[[.34,.35,-.03,.33,.06],[.13,.6,.05,.14,.05]],head=dict(p=[0,.3,.02],w=[[0,1,0,.27,.36],[-1,0,0,-.215,-.18]]),tail=dict(p=[0,.14,-.1],w=[[0,0,-1,.1,.18]]),
  wing=dict(p=[.12,.3,-.03],w=[[1,0,0,.12,.19],[0,0,-1,-.03,-.005],[0,0,1,-.1,-.07]]),ear=dict(p=[.06,.51,.13],w=[[0,1,0,.51,.56],[-1,0,0,-.215,-.19]])),
 bat=dict(size=1.2,twin=0,neck=.38,flap=.7,once=[[.36,.22,0,.19]],sheet=[[.34,.23,0,.2,.05]],head=dict(p=[0,.34,.02],w=[[0,1,0,.33,.4],[-1,1,0,.08,.13]]),tail=dict(p=[0,.1,-.1],w=[[0,0,-1,.1,.18],[0,-1,0,-.34,-.28]]),
  wing=dict(p=[.15,.28,-.01],w=[[1,0,0,.16,.23],[.4,-1,0,-.32,-.28]]),ear=dict(p=[.2,.54,-.01],w=[[1,0,0,.2,.27],[0,1,0,.44,.5],[0,0,-1,-.1,-.06]])),
 blossom=dict(size=1.45,tri=7000,head=dict(p=[0,.42,.13],w=[[0,1,0,.42,.5],[0,0,1,-.2,-.15]]),tail=dict(p=[0,.33,-.12],w=[[0,0,-1,.13,.19],[0,1,0,.18,.24],[0,-1,0,-.5,-.47]]),ear=dict(p=[.12,.59,.08],w=[[1,0,0,.13,.19],[0,1,0,.47,.51],[0,-1,0,-.665,-.645],[-1,0,0,-.335,-.32]])),
 gcat=dict(size=1.25),
 jelly=dict(size=1.25),
 stagc=dict(size=1.45),
 drago=dict(size=1.4),
 seraph=dict(size=1.4),
 sunbird=dict(size=1.4),
 rootstag=dict(size=1.45),
 kirin=dict(size=1.4),
 whale=dict(size=1.1),
)
for s in SPEC.values(): s.setdefault('twin',1); s.setdefault('thin',1)
