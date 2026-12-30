# Where each animal bends, and what else it needs. Numbers are in the shape's own units: it is about 1 long or 1 high, the ground is 0, +z is forward.
#   size: height in the game     seat: [height, z] of the saddle     hip, knee: [height, z] of the front legs, then the back legs (or of all four)
#   bent: a leg that the picture holds up: hip, knee and foot as they are; it is put down (legs: 0 front left, 1 front right, 2 and 3 back)
#   lean: how far the neck bends forward to make room for the rider     back: how far back the rider sits (game units)
#   two: 1 if it runs on two legs     even: how far the feet are apart in the picture (an angle); while it runs, both swing evenly
#   r: how thick the legs are     low: below this height everything is foot     feet: [x, z] of the four feet, if they are not found by themselves
#   head, tail, wing: p is the joint; w says what belongs to it: ramps [|x|, y, z, from, to], multiplied together (also: a second place)
#   thin: 1 if it has thin drawn lines
#   fix: places on the far side where the computer guessed a colour that the picture does not have: [|x|, y, z, radius, colour, how far off is too far]
#   plug: gaps in the skin to fill: [|x|, y, z, radius, colour], and a 1 at the end for only that side
#   seam: grooves between plates of armour: [|x|, y, z, radius, across which direction, where along it]
#   calm: lumps on the far side to smooth out: [|x|, y, z, radius]
#   once: things in the middle that must not be mirrored, like a bell: [x, y, z, radius]
#   lit: what gives light, from place (height of the animal = 1, saddle at z = 0), lightness, hue and strength of the colour
import numpy as np
up=lambda x,a,b:np.clip((x-a)/(b-a),0,1)
SPEC=dict(
 bear=dict(size=1.9,seat=[.57,-.01],hip=[[.33,.2],[.33,-.24]],knee=[[.14,.2],[.14,-.25]],head=dict(p=[0,.5,.22],w=[[0,.5,.87,.36,.5],[0,1,0,.36,.46]]),tail=dict(p=[0,.42,-.38],w=[[0,0,-1,.37,.42],[0,1,0,.32,.4]]),
  fix=[[.12,.69,.24,.1,'#9a4f2a',9],[0,.42,-.42,.13,'#9a5530',9],[0,.34,-.48,.09,'#9a5530',9],[.02,.24,-.33,.17,'#94502c',16],[.1,.27,-.36,.08,'#94502c',9],[.17,.1,-.3,.1,'#94502c',9],[.1,.27,-.25,.08,'#94502c',9]]),
 tiger=dict(size=1.8,seat=[.5,-.01],hip=[[.32,.2],[.32,-.19]],knee=[[.15,.24],[.17,-.24]],head=dict(p=[0,.46,.2],w=[[0,.5,.87,.38,.5],[0,1,0,.36,.46]]),tail=dict(p=[0,.38,-.25],w=[[0,0,-1,.24,.31],[0,1,0,.27,.35]],also=[[0,0,-1,.15,.19],[0,1,0,.535,.56]]),
  fix=[[.11,.21,-.33,.05,'#e58a2c',9]],lit=lambda P,L,hue,ch,c:.5*(P[:,1]>.68)*up(-P[:,2],.2,.3)*up(L[:,0],50,72)*up(ch,25,50)),
 griffin=dict(size=2.8,wings=1,seat=[.42,.03],hip=[[.31,.26],[.28,-.03]],knee=[[.14,.29],[.15,-.15]],head=dict(p=[0,.46,.27],w=[[0,.5,.87,.38,.5],[0,1,0,.4,.5]]),tail=dict(p=[0,.27,-.12],w=[[0,0,-1,.12,.2],[0,1,0,.16,.2]]),wing=dict(p=[.1,.41,.15],w=[[1,0,0,.115,.17],[0,1,0,.37,.43],[0,0,-1,-.22,-.17]]),
  fix=[[0,.3,-.4,.17,'#dfae5c',12]]),
 dragon=dict(size=2.95,wings=1,thin=1,seat=[.45,.08],hip=[[.3,.27],[.27,-.01]],knee=[[.14,.28],[.15,-.06]],head=dict(p=[0,.47,.27],w=[[0,.6,.8,.5,.62],[0,1,0,.47,.56]]),tail=dict(p=[0,.27,-.14],w=[[0,0,-1,.13,.25]]),wing=dict(p=[.08,.46,.14],w=[[1,0,0,.06,.11],[0,1,0,.41,.47],[0,0,-1,-.22,-.15],[1,-.4,0,-.18,-.13]]),
  fix=[[.23,.69,-.06,.1,'#4a2c86',40],[.2,.56,-.08,.09,'#7a45b0',40],[.13,.13,.36,.06,'#463a7c',40]],
  lit=lambda P,L,hue,ch,c:up(L[:,0],62,82)*up(ch,35,60)*(np.abs(hue-85)<25)*(np.abs(P[:,0])>.09)*(P[:,1]>.12)*(P[:,1]<.86)*(P[:,2]>-.42)*(P[:,2]<.5)),
 pegasus=dict(size=2.9,wings=1,seat=[.55,.08],hip=[[.42,.27],[.42,-.03]],knee=[[.24,.25],[.24,.25],[.25,-.13],[.25,-.02]],bent={1:[[.42,.28],[.27,.39],[.08,.32]]},feet=[[-.08,.27],[.08,.32],[-.08,-.15],[.1,.03]],r=(.11,.15),low=-.1,head=dict(p=[0,.56,.25],w=[[0,.6,.8,.58,.72],[0,1,0,.58,.68]]),tail=dict(p=[0,.46,-.15],w=[[0,0,-1,.14,.2]]),
  wing=dict(p=[.09,.57,.13],w=[[1,-.3,0,-.1,-.06],[0,1,0,.54,.6],[0,0,-1,-.18,-.11]]),fix=[[.1,.15,.4,.06,'#e6dfe8',12],[0,.57,.15,.12,'#b9b4dc',18]]),
 wolf=dict(size=2.05,thin=1,seat=[.53,-.01],hip=[[.36,.17],[.36,-.14]],knee=[[.17,.18],[.18,-.2]],head=dict(p=[0,.5,.2],w=[[0,.55,.83,.42,.55],[0,1,0,.42,.52]]),tail=dict(p=[0,.42,-.19],w=[[0,0,-1,.18,.25],[0,1,0,.2,.24]]),
  fix=[[0,.73,.2,.08,'#8fd0e4',10]],plug=[[0,.71,.21,.045,'#8fd0e4']],lit=lambda P,L,hue,ch,c:.55*(P[:,2]>.33)*(np.abs(P[:,0])<.09)*(P[:,1]<.47)*(P[:,1]>.3)*up(L[:,0],60,75)*(np.abs(hue-225)<35)*up(ch,15,28)),
 rhino=dict(size=1.95,thin=1,seat=[.56,-.07],hip=[[.34,.1],[.34,-.27]],knee=[[.16,.1],[.17,-.29]],r=(.15,.22),head=dict(p=[0,.46,.12],w=[[0,.4,.92,.32,.46],[0,1,0,.28,.36]]),tail=dict(p=[0,.43,-.35],w=[[0,0,-1,.35,.41],[0,1,0,.26,.3]]),
  fix=[[.13,.15,-.34,.1,'#a4512f',9],[.15,.3,-.37,.17,'#b0562f',13]],lit=lambda P,L,hue,ch,c:.8*(P[:,1]<.59)*(np.abs(P[:,0])>.14)*(np.abs(P[:,2]-.04)>.1)*up(L[:,0],60,76)*(np.abs(hue-80)<18)*up(ch,45,62)),
 goat=dict(size=2.05,thin=1,seat=[.53,-.07],hip=[[.32,.14],[.32,-.25]],knee=[[.15,.13],[.17,-.28]],head=dict(p=[0,.52,.18],w=[[0,.5,.87,.42,.54],[0,1,0,.38,.46]],also=[[0,1,0,.62,.66],[0,0,1,-.2,-.12]]),tail=dict(p=[0,.5,-.28],w=[[0,0,-1,.28,.35],[0,1,0,.37,.42]]),
  fix=[[.04,.1,.15,.06,'#ded0c8',14]],calm=[[0,.5,-.46,.16]],once=[[0,.31,.35,.1]]),
 boar=dict(size=1.75,thin=1,seat=[.49,-.13],hip=[[.25,.13],[.27,-.24]],knee=[[.11,.15],[.12,-.26]],head=dict(p=[0,.42,.12],w=[[0,.35,.94,.21,.34],[0,1,0,.2,.28]]),tail=dict(p=[0,.44,-.34],w=[[0,0,-1,.33,.38],[0,1,0,.28,.32]]),
  fix=[[.1,.33,-.36,.17,'#b8683a',12],[.14,.13,-.29,.11,'#74503a',12]],calm=[[0,.41,-.47,.1]]),
 ostrich=dict(size=2.8,lean=.42,back=.1,thin=1,two=1,even=.33,seat=[.585,.1],hip=[[.36,0],[.36,.1],0],knee=[[.25,-.1],[.23,.02],0],r=(.08,.11),band=.08,head=dict(p=[0,.58,.31],w=[[0,1,0,.56,.7],[0,0,1,.2,.27]],also=[[0,1,0,.72,.78],[0,0,1,-.07,-.03]]),tail=dict(p=[0,.55,-.08],w=[[0,.4,-1,.32,.42]]),plug=[[.046,.838,.243,.026,'#e88f86'],[0,.722,.279,.027,'#e88f86'],[.03,.78,.245,.022,'#e68c84']]),
 stag=dict(size=2.85,lean=.24,back=.1,thin=1,seat=[.545,-.04],hip=[[.38,.12],[.38,.13],[.41,-.22],[.41,-.18]],knee=[[.2,.12],[.2,.13],[.24,-.33],[.23,-.2]],r=(.09,.13),head=dict(p=[0,.56,.15],w=[[0,.6,.8,.47,.62],[0,1,0,.5,.6]],also=[[0,1,0,.67,.73]]),tail=dict(p=[0,.5,-.26],w=[[0,0,-1,.26,.32],[0,1,0,.4,.45]]),
  fix=[[.08,.28,-.27,.15,'#b5602f',15],[.09,.42,-.28,.13,'#b5602f',12]]),
 reef=dict(size=1.55,thin=1,swing=.42,gait=1.15,wide=.62,seat=[.545,-.01],hip=[[.19,.12],[.19,-.25]],knee=[[.09,.15],[.09,-.26]],r=(.115,.15),low=-.1,band=.06,kb=.04,head=dict(p=[0,.31,.24],w=[[0,.4,.92,.37,.5],[0,1,0,.2,.28]]),tail=dict(p=[0,.17,-.39],w=[[0,0,-1,.39,.43],[0,-1,0,-.21,-.17]]),
  fix=[[.2,.1,-.33,.13,'#7cc3a0',10],[.08,.17,-.37,.045,'#dcc08a',10]]),
 clock=dict(size=2.0,thin=1,seat=[.49,-.09],hip=[[.24,.12],[.27,-.23]],knee=[[.13,.2],[.13,-.26]],r=(.1,.15),low=.03,head=dict(p=[0,.42,.19],w=[[0,.4,.92,.36,.46],[0,1,0,.33,.4]]),tail=dict(p=[0,.41,-.36],w=[[0,0,-1,.37,.41],[0,1,0,.3,.35],[0,-1,0,-.5,-.47]]),
  fix=[[0,.24,-.42,.2,'#a8703a',5],[.17,.09,-.33,.14,'#b57c38',6],[.17,.28,-.34,.12,'#a8703a',5],[0,.4,-.47,.07,'#a5673a',12],[.1,.18,0,.11,'#7a4c2c',12],[0,.6,.24,.06,'#a8703a',9]],seam=[[.17,.08,-.36,.11,[0,1,.12],.02],[.17,.1,-.36,.12,[0,1,.12],.085],[.17,.17,-.36,.1,[0,1,0],.165],[0,.2,-.42,.1,[1,0,0],0],[0,.24,-.36,.18,[.45,1,0],.265]],lit=lambda P,L,hue,ch,c:.75*(P[:,1]<.27)*up(L[:,0],58,78)*(np.abs(hue-178)<28)*up(ch,18,34)),
 yule=dict(size=2.8,lean=.2,back=.08,thin=1,seat=[.53,-.03],hip=[[.36,.14],[.36,.14],[.4,-.22],[.4,-.18]],knee=[[.2,.15],[.2,.17],[.25,-.33],[.23,-.24]],r=(.09,.13),head=dict(p=[0,.6,.17],w=[[0,.6,.8,.52,.66],[0,1,0,.55,.64]],also=[[0,1,0,.7,.76]]),tail=dict(p=[0,.52,-.25],w=[[0,0,-1,.26,.32],[0,1,0,.42,.47]]),
  fix=[[.1,.1,-.4,.1,'#dcc4a6',14]]),
)
