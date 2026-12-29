# Where each pet bends, and what else it needs; read by paint.py and pets.py (SPECS=petspec). Numbers are in the shape's own units, like in spec.py: the ground is 0, +z is forward.
#   size: height in the game     zc: what the pet turns around, if not its middle     mid: how high the middle of the body is (share of the height)
#   turn: how far the raw shape has to be turned to look along +z (degrees)     pitch: how far its front has to be lowered
#   head, tail, wing, ear: p is the joint; w says what belongs to it: ramps [|x|, y, z, from, to], multiplied together (also: a second place)
#   kind: f floats, j breathes like a jellyfish, u moves its tail up and down     flap, beat: how far and how fast the wings move
#   add: things that hang over it: [halo, clouds or planet, x, y, z, radius, tilt, roll]
#   bars: painted stripes: [|x|, y, z, radius, how many, how steep, colour]
#   twin: 1 if the far half of the face should be the near half, mirrored (it is, unless it says 0)
#   last: like fix, but on top of everything, also where the picture itself was painted on, and with x as it is (left is -, right is +)
#   fix, once, plug, calm, lit, thin: as in spec.py
import numpy as np
up=lambda x,a,b:np.clip((x-a)/(b-a),0,1)
SPEC=dict(
 tigerc=dict(size=1.25,head=dict(p=[0,.36,.16],w=[[0,1,0,.33,.43],[0,0,1,-.05,.05]]),tail=dict(p=[0,.24,-.17],w=[[0,0,-1,.14,.24],[0,1,0,.1,.18]]),ear=dict(p=[.19,.56,.24],w=[[.7,.7,0,.54,.63]]),
  fix=[[0,.55,.1,.24,'#e08c20',12],[.1,.32,.0,.14,'#e08c20',30]],bars=[[0,.56,.08,.2,62,.5,'#3a241d']]),
 cow=dict(size=1.15,turn=90,pitch=10,head=dict(p=[0,.37,.1],w=[[0,1,0,.31,.4],[0,0,1,-.06,.03]]),tail=dict(p=[0,.3,-.28],w=[[0,0,-1,.27,.36],[0,1,0,.15,.22]]),ear=dict(p=[.24,.62,.25],w=[[1,0,0,.23,.3],[0,1,0,.46,.52]]),last=[[.055,.48,.49,.055,'#eda294',22]]),
 chick=dict(size=1.08,flap=.5,head=dict(p=[0,.46,.05],w=[[0,1,0,.41,.49]]),tail=dict(p=[0,.35,-.24],w=[[0,0,-1,.24,.33]]),wing=dict(p=[.26,.4,.08],w=[[1,0,0,.25,.31],[0,1,0,.14,.2],[0,-1,0,-.47,-.42]]),fix=[[0,.56,-.16,.47,'#efb63e',9]]),
)
for s in SPEC.values(): s.setdefault('twin',1); s.setdefault('thin',1)
