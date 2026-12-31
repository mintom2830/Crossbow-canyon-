// What is under the skin: real muscles and bones fitted to every boxer (tools/build_muscles.py), how hard each one is
// working, and the wet, fibrous look of them. The same muscles also show through the normal skin (see skinMaterial).
import * as THREE from 'three';
import { patch, BLOOD, BLEED, SWELL_PARS, SWELL_NORMAL } from './materials.js';
const V = THREE.Vector3, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const GROUPS = ['none', 'neck', 'trap', 'delt', 'pec', 'lat', 'biceps', 'triceps', 'forearm', 'abs', 'oblique', 'serratus', 'glute', 'quad', 'ham', 'calf', 'shin', 'back'], NA = GROUPS.length * 2;
const GI = Object.fromEntries(GROUPS.map((g, i) => [g, i]));
/** name and what it does in a fight. front: [left column, right column] exactly as on the chart; back: from behind */
export const MUSCLES = {
  scm: ['Sternocleidomastoid', 'Turns the head and braces it when a hook lands.'], deltoid: ['Deltoid', 'Lifts the arm. Holds the guard up, round after round.'], pecmajor: ['Pectoralis major', 'Drives the arm across the body in crosses and hooks.'], recabd: ['Rectus abdominis', 'Folds the trunk and takes the body shots.'], extoblique: ['Abdominal external oblique', 'Turns the shoulders over the hips. Most of the power in a cross starts here.'],
  pectineus: ['Pectineus', 'Pulls the thigh in and forward when he steps.'], addlong: ['Adductor longus', 'Keeps the stance from sliding apart.'], sartorius: ['Sartorius', 'The longest muscle in the body. Turns the knee out as he pivots.'], recfem: ['Rectus femoris', 'Straightens the knee and lifts the thigh.'], vaslat: ['Vastus lateralis', 'Pushes him up out of a duck.'], fiblong: ['Fibularis longus', 'Steadies the ankle on the ball of the foot.'], tibant: ['Tibialis anterior', 'Lifts the front of the foot at every step.'],
  frontalis: ['Occipitofrontalis (frontal belly)', 'Raises the eyebrows. A cut above the eye runs through it.'], trapezius: ['Trapezius', 'Shrugs the shoulder up to cover the chin.'], pecminor: ['Pectoralis minor', 'Sits under the big chest muscle and pulls the shoulder blade forward.'], serratus: ['Serratus anterior', 'The boxer’s muscle. Drives the shoulder blade forward for the last inch of a punch.'], biceps: ['Biceps brachii', 'Bends the elbow. Locks the arm in hooks and uppercuts.'], brachialis: ['Brachialis', 'The strongest elbow bender, under the biceps.'], brachioradialis: ['Brachioradialis', 'Holds the forearm firm in the guard.'], pronator: ['Pronator teres', 'Turns the fist over at the end of a jab.'], fcr: ['Flexor carpi radialis', 'Keeps the wrist from folding on impact.'], tfl: ['Tensor fasciae latae', 'Steadies the hip over the front leg.'], iliopsoas: ['Iliopsoas', 'Lifts the thigh and tilts the hips forward.'], gracilis: ['Gracilis', 'Draws the leg in when he circles.'], vasmed: ['Vastus medialis', 'Locks the knee straight as a cross lands.'], soleus: ['Soleus and gastrocnemius', 'The calf. Keeps him on his toes and starts every punch.'],
  back: ['Infraspinatus and teres major', 'Brake the arm after a punch that misses.'], lat: ['Latissimus dorsi', 'Snaps the hand back to the guard.'], triceps: ['Triceps brachii', 'Straightens the elbow. The jab lives here.'], erector: ['Erector spinae', 'Hold the back upright when he is folded by a body shot.'], glutmax: ['Gluteus maximus', 'Drives the back hip through in a cross.'], glutmed: ['Gluteus medius', 'Keeps the hips level on one leg.'], forearm: ['Extensors of the forearm', 'Clench against the flexors to make a hard fist.'], hamstrings: ['Hamstrings', 'Bend the knee and push the hip forward.'], gastroc: ['Gastrocnemius', 'The outer calf. Springs him off the back foot.'], achilles: ['Calcaneal (Achilles) tendon', 'Ties the calf to the heel.'], cuff: ['Rotator cuff', 'Holds the shoulder in its socket.'], rhomboid: ['Rhomboids', 'Pull the shoulder blades together.'], glutmin: ['Deep hip rotators', 'Turn the hip for the pivot.'],
};
export const CHART = {
  front: ['scm deltoid pecmajor recabd extoblique pectineus addlong sartorius recfem vaslat fiblong tibant', 'frontalis trapezius pecminor serratus biceps brachialis brachioradialis pronator fcr tfl iliopsoas gracilis vasmed soleus'].map(s => s.split(' ')),
  back: ['trapezius deltoid back triceps lat forearm glutmed glutmax hamstrings gastroc achilles'.split(' '), 'scm back2 rhomboid erector triceps cuff glutmin hamstrings soleus fiblong'.split(' ').filter(k => k !== 'back2')],
};

// ------------------------------------------------------------------ how hard each muscle is working (0..1), left and right
const a1 = new V(), a2 = new V(), DOWN = new V(0, -1, 0);
export class Effort {
  constructor() { this.a = new Float32Array(NA); this.last = [0, 0]; }
  set(g, k, v, dt) { const i = GI[g] * 2 + k, c = this.a[i]; v = clamp(v, 0, 1.1); this.a[i] = c + (v - c) * (1 - Math.exp(-dt * (v > c ? 24 : 7))); }
  update(v, m, dt) {
    if (dt <= 0) return; const r = v.rig, w = v.w, s = v.sm, out = m.down && v.rag, on = out ? 0 : 1 - w.relax * .8, S = (g, k, x) => this.set(g, k, out ? .03 : x, dt), two = (g, x) => { S(g, 0, x); S(g, 1, x); }, brace = Math.max(0, 1 - v.hitT * 3.2) * .8 + v.pain * .3, tw = Math.abs(s.sy - s.hy), punch = Math.max(Math.abs(v.ext[0]), Math.abs(v.ext[1]));
    ['L', 'R'].forEach((q, k) => {
      const up = a1.copy(r.P('la' + q)).sub(r.P('ua' + q)).normalize(), lo = a2.copy(r.P('hand' + q)).sub(r.P('la' + q)).normalize(), bend = Math.acos(clamp(up.dot(lo), -1, 1)) / 2.4, lift = Math.acos(clamp(up.dot(DOWN), -1, 1)) / 1.8, e = clamp(v.ext[k], 0, 1), sp = dt ? (v.ext[k] - this.last[k]) / dt : 0; this.last[k] = v.ext[k]; const go = clamp(sp / 9), back = clamp(-sp / 7), P = v.arms[k]?.a?.name, curl = P && P !== 'jab' && P !== 'cross' ? e : 0;
      S('biceps', k, .10 + bend * .50 * on + curl * .65 + back * .4); S('triceps', k, .08 + go * .9 + (P === 'jab' || P === 'cross' ? e * .75 : e * .25)); S('delt', k, .10 + lift * .75 + e * .45); S('pec', k, .10 + .16 * on + go * .7 + e * .55 + w.block * .3); S('lat', k, .12 + back * .9 + .15 * on + (P === 'upper' ? e * .4 : 0)); S('forearm', k, .15 + .30 * on + e * .6 + w.block * .25); S('serratus', k, .12 + e * 1.0 + .10 * on); S('back', k, .12 + back * .8 + lift * .25); S('trap', k, .10 + clamp(v.S.shrug[k] * 2.6) + e * .25 + brace * .3);
      S('neck', k, .12 + .08 * on + brace * .9 + w.block * .2); S('oblique', k, .12 + tw * .9 + brace * .8 + Math.max(0, (k ? 1 : -1) * s.sr) * 1.1); S('abs', k, .10 + s.sp * .9 + brace + punch * .40 + .08 * Math.sin(v.t * 2.3) * on);
      const th = a1.copy(r.P('calf' + q)).sub(r.P('thigh' + q)).normalize(), ca = a2.copy(r.P('foot' + q)).sub(r.P('calf' + q)).normalize(), kn = Math.acos(clamp(th.dot(ca), -1, 1)) / 1.5, heel = clamp((k ? s.heel : s.heelL) * 1.4), step = v.feet.f[k].t < 1 ? 1 : 0, drive = k ? punch : punch * .5;
      S('quad', k, .10 + kn * 1.15 * (1 - step * .5) + drive * .3); S('ham', k, .10 + kn * .5 + step * .35); S('glute', k, .08 + kn * .5 + drive * .6); S('calf', k, .10 + heel * .8 + drive * .25); S('shin', k, .12 + step * .7);
    });
  }
}

// ------------------------------------------------------------------ the look
let N3;
/** tiling 3D noise: fine across the strands, stretched along them */
function noise3() {
  if (N3) return N3; const n = 64, d = new Uint8Array(n ** 3); let s = 9; for (let i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s >>> 24; }
  N3 = new THREE.Data3DTexture(d, n, n, n); N3.format = THREE.RedFormat; N3.type = THREE.UnsignedByteType; N3.unpackAlignment = 1; N3.wrapS = N3.wrapT = N3.wrapR = THREE.RepeatWrapping; N3.magFilter = THREE.LinearFilter; N3.minFilter = THREE.LinearMipmapLinearFilter; N3.generateMipmaps = true; N3.needsUpdate = true; return N3;
}
const FLESH = `uniform highp sampler3D uN3; uniform vec4 uMarks[8]; uniform float uLive; float wet_=0., hgt_=0.;
  // q: across (x, y) and along (z) the strands, metres. Returns colour; sets the height used for the bump and how wet it is
  vec3 flesh_(vec3 q,vec3 p,float ten,float act,float fp){
    float f1=texture(uN3,q*vec3(26.,26.,1.3)).r, f2=texture(uN3,q*vec3(9.5,9.5,.55)+.31).r, f3=texture(uN3,q*vec3(3.1,3.1,.35)+.67).r, w=texture(uN3,p*vec3(1.7)+.2).r*.6+texture(uN3,p*vec3(4.3)).r*.4;
    float near=smoothstep(.0016,.0004,fp), bun=smoothstep(.32,.66,f2), str=mix(.5,smoothstep(.25,.75,f1),near), lg=texture(uN3,q*vec3(15.,15.,.30)+.53).r;
    vec3 red=mix(vec3(.105,.010,.010),vec3(.335,.047,.036),clamp(bun*.40+smoothstep(.3,.7,lg)*.42+str*.34+(f3-.5)*.45-.06,0.,1.)); red*=mix(.90,1.10,smoothstep(.35,.65,w)); red=mix(red,red*vec3(1.38,1.05,1.)+vec3(.032,.0,.0),clamp(act,0.,1.));
    // a thin film of fascia, and strings of fat between the bundles
    float film=smoothstep(.50,.72,w+(lg-.5)*.35); red=mix(red,vec3(.36,.13,.10),film*.20); red=mix(red,vec3(.50,.27,.17),smoothstep(.36,.22,lg)*smoothstep(.52,.68,f3)*.30);
    vec3 cord=mix(vec3(.50,.40,.31),vec3(.76,.69,.59),clamp(str*.6+f2*.6,0.,1.)); float t=smoothstep(.22,.80,ten+(f2-.5)*.55); 
    hgt_=((bun*.00034+smoothstep(.3,.7,lg)*.00030+(f3-.5)*.0006)+str*.00014)*(1.-t*.55)*(1.+act*.9); wet_=mix(.62,.40,t); return mix(red,cord,t); }
  float tone_(float k){ return .84+.32*fract(sin(k*91.7)*43.7); }
  vec3 bruise_(vec3 c,vec3 p){ for(int i=0;i<8;i++){ float d=distance(p,uMarks[i].xyz); c=mix(c,vec3(.050,.006,.012),uMarks[i].w*smoothstep(.058,.010,d+(texture(uN3,p*2.3).r-.5)*.05)*.72); } return c; }
  vec3 bump_(vec3 n,vec3 pos,float h,float k){ vec3 sx=dFdx(pos),sy=dFdy(pos),r1=cross(sy,n),r2=cross(n,sx); float det=dot(sx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*k; return normalize(abs(det)*n-g); }`;
const SHINE = 'material.clearcoat=wet_*step(1.5,uStage)*smoothstep(.12,.62,vAO); material.specularColor*=mix(.3,1.,smoothstep(.10,.55,vAO)); material.clearcoatRoughness=.17;';
export function fleshUniforms(skinU, act) { return { uN3: { value: noise3() }, uMarks: skinU.uMarks, uHit: skinU.uHit, uHitDir: skinU.uHitDir, uAct: { value: act }, uSplit: { value: new THREE.Vector2(0, 0) }, uPick: { value: new THREE.Vector2(-1, -1) }, uTuck: { value: new THREE.Vector4(0, 0, 0, 0) }, uLive: { value: 0 } }; }

/** muscles, tendons and bones of the body */
export function fleshMaterial(self, u, sev = null) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .48, clearcoat: .5, clearcoatRoughness: .2, specularIntensity: .8, side: THREE.DoubleSide });
  return patch(m, {
    key: 'flesh', sev, self, skin: true, uniforms: u,
    vertPars: `attribute vec4 look; attribute vec3 strand; attribute vec2 grp; varying vec3 vRest,vStr; varying vec4 vLk; varying float vAO; uniform float uAct[${NA}]; uniform vec4 uHit,uTuck; uniform vec3 uHitDir; uniform vec2 uSplit,uPick;`,
    vert: `vRest=position; vStr=strand; { float side=mod(look.x,2.), key=floor(look.x*.5); float act=uAct[int(grp.x)]; vAO=(side<.5?uSplit.x:uSplit.y)>.5?look.w:look.z; vAO/=255.; float ten=look.y/255.;
      float kit=uTuck.z*smoothstep(uTuck.x+.10,uTuck.x+.02,position.y)*step(uTuck.y,position.y)*step(abs(position.x),.33); transformed+=normal*(grp.y<0.?.0012-act*grp.y:act*(1.-ten)*grp.y)*(1.-kit); float d=distance(position,uHit.xyz), t=uHit.w; transformed+=uHitDir*exp(-d*d*70.)*exp(-t*8.)*.024+normal*sin(d*90.-t*42.)*exp(-d*9.)*exp(-t*10.)*.0085;
      vLk=vec4(key<.5?-1.:ten, act, uPick.x<-.5?0.:min(abs(key-uPick.x),abs(key-uPick.y))<.5?1.:-1., key); }`,
    fragPars: '#define BAKED_AO\nvarying float vAO; varying vec3 vRest,vStr; varying vec4 vLk; uniform vec4 uTuck;' + FLESH,
    // nothing shows through the trunks and boots he is wearing
    color: `{ if(uTuck.z>.5&&abs(vRest.x)<.33&&(vRest.y<uTuck.w||vRest.y<uTuck.x&&vRest.y>uTuck.y)) discard; float fp=max(length(dFdx(vRest)),length(dFdy(vRest))); vec3 c; if(vLk.x<-.5){ float a=texture(uN3,vRest*2.1).r,b=texture(uN3,vRest*9.).r; c=mix(vec3(.55,.45,.31),vec3(.76,.69,.55),a*.6+b*.5); c=mix(c,vec3(.40,.13,.08),smoothstep(.55,.72,a)*.30); wet_=.30; hgt_=b*.0004; } else c=bruise_(flesh_(vStr,vRest,vLk.x,vLk.y,fp)*mix(tone_(floor(vLk.w+.5)),1.,vLk.x),vRest);
      c*=mix(vec3(.20,.09,.08),vec3(1.),smoothstep(.10,.66,vAO)); if(!gl_FrontFacing) c=mix(c,vec3(.10,.018,.014),.6);
      if(vLk.z>.5) c=mix(c,vec3(.95,.60,.16),.52); else if(vLk.z<-.5) c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),.35)*.62; diffuseColor.rgb=c; }`,
    rough: 'roughnessFactor=mix(.52,.36,wet_);', normal: 'normal=bump_(normal,-vViewPosition,hgt_,step(1.5,uStage)*1.15);', mat: SHINE,
  });
}

/** the head. Face muscles are painted on the real head from its own landmarks, so expressions, swelling and blood still work */
export function faceFleshMaterial(self, u, skinU, wound, lm) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .5, clearcoat: .5, clearcoatRoughness: .2, specularIntensity: .8, side: THREE.DoubleSide }), P = lm;
  return patch(m, {
    key: 'fleshface', self, skin: true, uniforms: { ...u, ...wound, uBld: skinU.uBld, uCut: skinU.uCut, uSweatMap: skinU.uSweatMap, uLm: { value: [P.eye[0], P.nose, P.lip, P.chin] } },
    vertPars: 'attribute vec4 color; varying float vAO; varying vec3 vRest; varying vec2 vU2; varying vec3 vNr; uniform vec4 uHit; uniform vec3 uHitDir;' + SWELL_PARS, vertNormal: SWELL_NORMAL,
    vert: 'vRest=position; vNr=normal; vU2=uv; vAO=color.r; transformed+=swOff_; { float d=distance(position,uHit.xyz), t=uHit.w; transformed+=uHitDir*exp(-d*d*70.)*exp(-t*8.)*.024; }',
    fragPars: '#define BAKED_AO\nvarying float vAO; varying vec3 vRest,vNr; varying vec2 vU2; uniform vec2 uPick; uniform float uAct[36]; uniform sampler2D uSweatMap; uniform vec3 uLm[4];' + FLESH + BLOOD + `
      float cap_(vec2 p,vec2 a,vec2 b,out float t){ vec2 d=b-a; t=clamp(dot(p-a,d)/dot(d,d),0.,1.); return distance(p,a+d*t); }
      // one muscle over the ones before it: m = how much of it is here
      void lay_(inout vec3 q,inout float ten,inout float top,inout float gap,float m,vec3 nq,float nt){ gap=max(gap*(1.-m),4.*m*(1.-m)); q=m>.5?nq:q; ten=mix(ten,nt,m); top=max(top*(1.-m),m); }`,
    color: `{ vec3 p=vRest, e=uLm[0], n=uLm[1], l=uLm[2], ch=uLm[3]; float ax=abs(p.x), sx=sign(p.x), fr=smoothstep(.0,.03,p.z-.02);
      // below the jaw the neck muscles take over
      float zt=clamp((ch.z-p.z)/(ch.z+.085),0.,1.), cutY=zt<.52?mix(ch.y-.036,l.y-.032,zt/.52):mix(l.y-.032,n.y-.010,(zt-.52)/.48); if(p.y<cutY) discard;
      vec3 q=vec3(ax,p.z,p.y); float ten=.50, top=0., gap=0., t, d; vec2 f=vec2(ax,p.y); float pk=0.;
      // galea (the sheet over the skull), frontal and occipital bellies
      float hl=e.y+.082-ax*.35; { float mm=smoothstep(e.y+.012,e.y+.020,p.y)*smoothstep(hl+.006,hl-.006,p.y)*smoothstep(.064,.056,ax)*smoothstep(.02,.05,p.z)*smoothstep(.0015,.0045,ax-max(0.,p.y-e.y-.045)*.22); lay_(q,ten,top,gap,mm,vec3(ax,0.,p.y),.18*smoothstep(hl-.02,hl,p.y)); pk=mm; }
      { float oy=e.y+.004; float mm=smoothstep(oy-.032,oy-.024,p.y)*smoothstep(oy+.034,oy+.026,p.y)*smoothstep(-.035,-.05,p.z)*smoothstep(.010,.016,ax); lay_(q,ten,top,gap,mm,vec3(ax,.02,p.y),.1); }
      ten=mix(ten,1.,smoothstep(hl-.012,hl+.010,p.y+(texture(uN3,vec3(ax*9.,p.z*9.,p.y*.8)).r-.5)*.034)*(1.-top));
      // temporalis: a fan into the coronoid
      { vec2 s=vec2(p.z-.034,p.y-(e.y-.022)); float r=length(s), a=atan(s.x,s.y); float mm=smoothstep(.052,.058,ax)*smoothstep(.066,.058,r)*step(0.,s.y)*smoothstep(1.35,1.2,abs(a+.35)); lay_(q,ten,top,gap,mm,vec3(a*.05,.04,r),.55*smoothstep(.030,.008,r)); }
      // masseter
      { vec2 s=vec2(p.z,p.y); d=cap_(s,vec2(e.z-.050,e.y-.044),vec2(e.z-.070,l.y-.020),t); float mm=smoothstep(.0195,.016,d)*smoothstep(.040,.047,ax); lay_(q,ten,top,gap,mm,vec3(s.x+s.y*.28,.06,s.y),.75*smoothstep(.22,.0,t)); }
      // buccinator, then the straps to the corner of the mouth
      { float mm=smoothstep(.026,.031,ax)*smoothstep(.052,.046,ax)*smoothstep(.017,.012,abs(p.y-l.y-.002))*fr; lay_(q,ten,top,gap,mm,vec3(p.y,.08,ax),.0); }
      { vec2 c=vec2(.0275,l.y+.003); d=cap_(f,vec2(.054,e.y-.040),c,t); lay_(q,ten,top,gap,smoothstep(.0068,.0052,d)*fr,vec3((f.x-f.y)*.7,.10,t*.05),.0); d=cap_(f,vec2(.041,e.y-.034),vec2(.021,l.y+.013),t); lay_(q,ten,top,gap,smoothstep(.0052,.0040,d)*fr,vec3((f.x-f.y*.6)*.8,.12,t*.05),.0);
        d=cap_(f,vec2(.0215,e.y-.022),vec2(.0165,l.y+.016),t); lay_(q,ten,top,gap,smoothstep(.0062,.0048,d)*fr,vec3(f.x,.14,p.y),.0); d=cap_(f,vec2(.0265,l.y-.003),vec2(.0245,ch.y+.006),t); lay_(q,ten,top,gap,smoothstep(.0078,.0060,d)*fr,vec3(f.x,.16,p.y),.0); d=cap_(f,vec2(.007,l.y-.018),vec2(.007,ch.y+.004),t); lay_(q,ten,top,gap,smoothstep(.0072,.0056,d)*fr,vec3(f.x,.18,p.y),.0); }
      { float mm=smoothstep(-.35,-.65,vNr.y)*smoothstep(e.y-.05,e.y-.06,p.y)*step(p.y,l.y-.015); lay_(q,ten,top,gap,mm,vec3(p.z,.28,ax),.35*smoothstep(.006,.001,ax)); }      // floor of the mouth
      // rings: round the mouth, round the eyes
      { vec2 s=(p.xy-vec2(0.,l.y+.001))/vec2(1.,.66); float r=length(s); lay_(q,ten,top,gap,smoothstep(.0305,.0285,r)*fr,vec3(r,.20,atan(s.x,s.y)*.03),.0); }
      { vec2 s=(f-vec2(e.x,e.y-.001))/vec2(1.14,1.); float r=length(s); lay_(q,ten,top,gap,smoothstep(.0262,.0242,r)*fr,vec3(r,.22,atan(s.x,s.y)*.03),.0); }
      // nose: cartilage under a thin muscle
      { float mm=smoothstep(.0155,.0125,ax-max(0.,n.y+.012-p.y)*.25)*smoothstep(e.y-.004,e.y-.012,p.y)*smoothstep(n.y-.016,n.y-.011,p.y)*smoothstep(n.z-.042,n.z-.034,p.z); lay_(q,ten,top,gap,mm,vec3(p.y,.24,ax),mix(.30,.95,smoothstep(n.y+.022,n.y+.004,p.y)+smoothstep(.004,.001,ax)*.6)); }
      float ear=smoothstep(.074,.079,ax)*step(p.z,.03)*step(l.y,p.y);
      float fp=max(length(dFdx(p)),length(dFdy(p))); vec3 c=flesh_(q*vec3(1.35,1.,1.),p,ten,uAct[2+(p.x<0.?1:0)]*.5,fp); c=mix(c,c*vec3(.42,.34,.34),gap*.75); hgt_+=top*.0011-gap*.0009; if(top<.3&&ten<.9) c=mix(c,mix(vec3(.33,.13,.09),vec3(.23,.045,.036),texture(uN3,p*5.).r*.6+texture(uN3,p*1.6).r*.4),.86*(1.-top)); c=mix(c,vec3(.50,.30,.22),ear*.7);
      // lips keep their skin
      float lp=smoothstep(.0085,.0068,length((p.xy-vec2(0.,l.y))/vec2(2.75,1.)))*fr; c=mix(c,vec3(.30,.075,.062),lp); hgt_*=1.-lp;
      c=bruise_(c,p); ${BLEED.replace(/vMapUv/g, 'vU2')} if(!gl_FrontFacing) c=vec3(.055,.008,.007); c*=mix(vec3(.5,.36,.34),vec3(1.),smoothstep(.1,.7,vAO)); if(uPick.x>-.5) c=uPick.x>98.?mix(c*mix(.62,1.,pk),vec3(.95,.60,.16),pk*.52):c*.62; diffuseColor.rgb=c; wet_=mix(wet_,.9,bl_); }`,
    rough: 'roughnessFactor=mix(mix(.52,.36,wet_),.24,bl_);', normal: 'normal=bump_(normal,-vViewPosition,hgt_,step(1.5,uStage)*1.1);', mat: SHINE,
  });
}

// ------------------------------------------------------------------ geometry
/** shared: anatomy.glb (which muscle, strands, weights, light), own: this boxer's positions. body: the skinned skin mesh to follow */
export function anatomyMesh(shared, own, body, mat) {
  const src = shared.scene.getObjectByProperty('isMesh', true).geometry, X = shared.asset.extras, { lo, hi } = own.asset.extras, u = own.scene.getObjectByProperty('isMesh', true).geometry.attributes._pos, n = u.count, pos = new Float32Array(n * 3), L = src.attributes._look, grp = new Float32Array(n * 2), thin = new Set(['itb', 'achilles', 'extoblique', 'recabd', 'serratus', 'intercostal', 'trapezius']), deep = new Set(['pecminor', 'coraco', 'cuff', 'rhomboid', 'erector', 'addbrev', 'vasint', 'forearmdeep', 'calfdeep', 'glutmin', 'fds', 'brachialis', 'soleus', 'addmag', 'neckdeep', 'iliopsoas']);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = lo[k] + u.array[i * 4 + k] / 65535 * (hi[k] - lo[k]); const lk = L.array[i * 4], key = lk >> 1, nm = X.keys[key], g = X.group[key]; const g2 = nm === 'itb' ? 13 : nm === 'achilles' ? 15 : g; grp[i * 2] = g2 * 2 + (lk & 1); grp[i * 2 + 1] = nm === 'itb' ? -.0056 : nm === 'achilles' ? -.0016 : !g ? 0 : deep.has(nm) ? .0012 : thin.has(nm) ? .0024 : .0052; }
  const g = new THREE.BufferGeometry(), I = src.index.array, R = X.ranges, take = l => { const o = new I.constructor(l.reduce((s, i) => s + R[i][1], 0)); let k = 0; for (const i of l) { o.set(I.subarray(R[i][0], R[i][0] + R[i][1]), k); k += R[i][1]; } return new THREE.BufferAttribute(o, 1); };
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('skinIndex', src.attributes.skinIndex); g.setAttribute('skinWeight', src.attributes.skinWeight); g.setAttribute('look', new THREE.BufferAttribute(L.array, 4, false)); g.setAttribute('strand', src.attributes._strand); g.setAttribute('grp', new THREE.BufferAttribute(grp, 2)); g.setIndex(src.index); g.computeVertexNormals();
  // ranges: left full-only, both, deep-only, then the same for the right
  const idx = { full: take([0, 1, 3, 4]), half: take([1, 2, 3, 4]), deep: take([1, 2, 4, 5]) }; g.setIndex(idx.full); g.boundingSphere = new THREE.Sphere(new V(0, 1, 0), 3);
  const m = new THREE.SkinnedMesh(g, mat); m.name = 'anatomy'; m.bind(body.skeleton, body.bindMatrix); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.layers.enable(1); m.userData = { idx, anchors: X.anchors, keys: X.keys }; return m;
}
