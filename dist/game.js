(()=>{var $p=Object.defineProperty;var of=(i,t)=>{for(var e in t)$p(i,e,{get:t[e],enumerable:!0})};var zc="180";var Of=0,tu=1,kf=2;var eu=1,Bc=2,Ni=3,ts=0,pn=1,Qe=2,os=0,js=1,Fi=2,nu=3,iu=4,mo=5,Cs=100,Vf=101,Gf=102,Hf=103,Wf=104,Xf=200,go=201,qf=202,Yf=203,uc=204,Qs=205,$f=206,Zf=207,Jf=208,Kf=209,jf=210,Qf=211,td=212,ed=213,nd=214,Oc=0,kc=1,Vc=2,tr=3,Gc=4,Hc=5,Wc=6,Xc=7,su=0,id=1,sd=2,cs=0,rd=1,ad=2,od=3,qc=4,cd=5,ld=6,hd=7,Gh="attached",ud="detached",ru=300,cr=301,lr=302,Yc=303,$c=304,xo=306,Gr=1e3,Es=1001,fc=1002,Ln=1003,fd=1004;var vo=1005;var Sn=1006,Zc=1007;var zi=1008;var Ri=1009,au=1010,ou=1011,jr=1012,Jc=1013,zs=1014,Yn=1015,Bi=1016,Kc=1017,jc=1018,Qr=1020,cu=35902,lu=35899,hu=1021,uu=1022,Dn=1023,Hr=1026,ta=1027,ea=1028,Qc=1029,fu=1030,tl=1031;var el=1033,yo=33776,_o=33777,Mo=33778,bo=33779,nl=35840,il=35841,sl=35842,rl=35843,al=36196,ol=37492,cl=37496,ll=37808,hl=37809,ul=37810,fl=37811,dl=37812,pl=37813,ml=37814,gl=37815,xl=37816,vl=37817,yl=37818,_l=37819,Ml=37820,bl=37821,wl=36492,Sl=36494,Tl=36495,Al=36283,El=36284,Cl=36285,Rl=36286;var za=2300,dc=2301,hc=2302,Hh=2400,Wh=2401,Xh=2402;var dd=3200,pd=3201;var du=0,md=1,ls="",On="srgb",es="srgb-linear",Ba="linear",Fe="srgb";var Js=7680;var qh=519,gd=512,xd=513,vd=514,pu=515,yd=516,_d=517,Md=518,bd=519,Yh=35044,mu=35048;var gu="300 es",Ai=2e3,Oa=2001;var ns=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let s=n[t];if(s!==void 0){let a=s.indexOf(e);a!==-1&&s.splice(a,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let a=0,o=s.length;a<o;a++)s[a].call(this,t);t.target=null}}},In=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var dh=Math.PI/180,pc=180/Math.PI;function hr(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(In[i&255]+In[i>>8&255]+In[i>>16&255]+In[i>>24&255]+"-"+In[t&255]+In[t>>8&255]+"-"+In[t>>16&15|64]+In[t>>24&255]+"-"+In[e&63|128]+In[e>>8&255]+"-"+In[e>>16&255]+In[e>>24&255]+In[n&255]+In[n>>8&255]+In[n>>16&255]+In[n>>24&255]).toLowerCase()}function xe(i,t,e){return Math.max(t,Math.min(e,i))}function Zp(i,t){return(i%t+t)%t}function ph(i,t,e){return(1-e)*i+e*t}function Ea(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function Xn(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}var Lt=class i{constructor(t=0,e=0){i.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=xe(this.x,t.x,e.x),this.y=xe(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=xe(this.x,t,e),this.y=xe(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(xe(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(xe(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),a=this.x-t.x,o=this.y-t.y;return this.x=a*n-o*s+t.x,this.y=a*s+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Tn=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,a,o,r){let c=n[s+0],l=n[s+1],h=n[s+2],u=n[s+3],f=a[o+0],p=a[o+1],x=a[o+2],g=a[o+3];if(r===0){t[e+0]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u;return}if(r===1){t[e+0]=f,t[e+1]=p,t[e+2]=x,t[e+3]=g;return}if(u!==g||c!==f||l!==p||h!==x){let m=1-r,d=c*f+l*p+h*x+u*g,y=d>=0?1:-1,_=1-d*d;if(_>Number.EPSILON){let T=Math.sqrt(_),A=Math.atan2(T,d*y);m=Math.sin(m*A)/T,r=Math.sin(r*A)/T}let v=r*y;if(c=c*m+f*v,l=l*m+p*v,h=h*m+x*v,u=u*m+g*v,m===1-r){let T=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=T,l*=T,h*=T,u*=T}}t[e]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,s,a,o){let r=n[s],c=n[s+1],l=n[s+2],h=n[s+3],u=a[o],f=a[o+1],p=a[o+2],x=a[o+3];return t[e]=r*x+h*u+c*p-l*f,t[e+1]=c*x+h*f+l*u-r*p,t[e+2]=l*x+h*p+r*f-c*u,t[e+3]=h*x-r*u-c*f-l*p,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,a=t._z,o=t._order,r=Math.cos,c=Math.sin,l=r(n/2),h=r(s/2),u=r(a/2),f=c(n/2),p=c(s/2),x=c(a/2);switch(o){case"XYZ":this._x=f*h*u+l*p*x,this._y=l*p*u-f*h*x,this._z=l*h*x+f*p*u,this._w=l*h*u-f*p*x;break;case"YXZ":this._x=f*h*u+l*p*x,this._y=l*p*u-f*h*x,this._z=l*h*x-f*p*u,this._w=l*h*u+f*p*x;break;case"ZXY":this._x=f*h*u-l*p*x,this._y=l*p*u+f*h*x,this._z=l*h*x+f*p*u,this._w=l*h*u-f*p*x;break;case"ZYX":this._x=f*h*u-l*p*x,this._y=l*p*u+f*h*x,this._z=l*h*x-f*p*u,this._w=l*h*u+f*p*x;break;case"YZX":this._x=f*h*u+l*p*x,this._y=l*p*u+f*h*x,this._z=l*h*x-f*p*u,this._w=l*h*u-f*p*x;break;case"XZY":this._x=f*h*u-l*p*x,this._y=l*p*u-f*h*x,this._z=l*h*x+f*p*u,this._w=l*h*u+f*p*x;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],a=e[8],o=e[1],r=e[5],c=e[9],l=e[2],h=e[6],u=e[10],f=n+r+u;if(f>0){let p=.5/Math.sqrt(f+1);this._w=.25/p,this._x=(h-c)*p,this._y=(a-l)*p,this._z=(o-s)*p}else if(n>r&&n>u){let p=2*Math.sqrt(1+n-r-u);this._w=(h-c)/p,this._x=.25*p,this._y=(s+o)/p,this._z=(a+l)/p}else if(r>u){let p=2*Math.sqrt(1+r-n-u);this._w=(a-l)/p,this._x=(s+o)/p,this._y=.25*p,this._z=(c+h)/p}else{let p=2*Math.sqrt(1+u-n-r);this._w=(o-s)/p,this._x=(a+l)/p,this._y=(c+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(xe(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,a=t._z,o=t._w,r=e._x,c=e._y,l=e._z,h=e._w;return this._x=n*h+o*r+s*l-a*c,this._y=s*h+o*c+a*r-n*l,this._z=a*h+o*l+n*c-s*r,this._w=o*h-n*r-s*c-a*l,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let n=this._x,s=this._y,a=this._z,o=this._w,r=o*t._w+n*t._x+s*t._y+a*t._z;if(r<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,r=-r):this.copy(t),r>=1)return this._w=o,this._x=n,this._y=s,this._z=a,this;let c=1-r*r;if(c<=Number.EPSILON){let p=1-e;return this._w=p*o+e*this._w,this._x=p*n+e*this._x,this._y=p*s+e*this._y,this._z=p*a+e*this._z,this.normalize(),this}let l=Math.sqrt(c),h=Math.atan2(l,r),u=Math.sin((1-e)*h)/l,f=Math.sin(e*h)/l;return this._w=o*u+this._w*f,this._x=n*u+this._x*f,this._y=s*u+this._y*f,this._z=a*u+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),a=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),a*Math.sin(e),a*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},O=class i{constructor(t=0,e=0,n=0){i.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(cf.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(cf.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,a=t.elements;return this.x=a[0]*e+a[3]*n+a[6]*s,this.y=a[1]*e+a[4]*n+a[7]*s,this.z=a[2]*e+a[5]*n+a[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,a=t.elements,o=1/(a[3]*e+a[7]*n+a[11]*s+a[15]);return this.x=(a[0]*e+a[4]*n+a[8]*s+a[12])*o,this.y=(a[1]*e+a[5]*n+a[9]*s+a[13])*o,this.z=(a[2]*e+a[6]*n+a[10]*s+a[14])*o,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,a=t.x,o=t.y,r=t.z,c=t.w,l=2*(o*s-r*n),h=2*(r*e-a*s),u=2*(a*n-o*e);return this.x=e+c*l+o*u-r*h,this.y=n+c*h+r*l-a*u,this.z=s+c*u+a*h-o*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*s,this.y=a[1]*e+a[5]*n+a[9]*s,this.z=a[2]*e+a[6]*n+a[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=xe(this.x,t.x,e.x),this.y=xe(this.y,t.y,e.y),this.z=xe(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=xe(this.x,t,e),this.y=xe(this.y,t,e),this.z=xe(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(xe(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,a=t.z,o=e.x,r=e.y,c=e.z;return this.x=s*c-a*r,this.y=a*o-n*c,this.z=n*r-s*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return mh.copy(this).projectOnVector(t),this.sub(mh)}reflect(t){return this.sub(mh.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(xe(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},mh=new O,cf=new Tn,de=class i{constructor(t,e,n,s,a,o,r,c,l){i.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,a,o,r,c,l)}set(t,e,n,s,a,o,r,c,l){let h=this.elements;return h[0]=t,h[1]=s,h[2]=r,h[3]=e,h[4]=a,h[5]=c,h[6]=n,h[7]=o,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,a=this.elements,o=n[0],r=n[3],c=n[6],l=n[1],h=n[4],u=n[7],f=n[2],p=n[5],x=n[8],g=s[0],m=s[3],d=s[6],y=s[1],_=s[4],v=s[7],T=s[2],A=s[5],E=s[8];return a[0]=o*g+r*y+c*T,a[3]=o*m+r*_+c*A,a[6]=o*d+r*v+c*E,a[1]=l*g+h*y+u*T,a[4]=l*m+h*_+u*A,a[7]=l*d+h*v+u*E,a[2]=f*g+p*y+x*T,a[5]=f*m+p*_+x*A,a[8]=f*d+p*v+x*E,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],a=t[3],o=t[4],r=t[5],c=t[6],l=t[7],h=t[8];return e*o*h-e*r*l-n*a*h+n*r*c+s*a*l-s*o*c}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],a=t[3],o=t[4],r=t[5],c=t[6],l=t[7],h=t[8],u=h*o-r*l,f=r*c-h*a,p=l*a-o*c,x=e*u+n*f+s*p;if(x===0)return this.set(0,0,0,0,0,0,0,0,0);let g=1/x;return t[0]=u*g,t[1]=(s*l-h*n)*g,t[2]=(r*n-s*o)*g,t[3]=f*g,t[4]=(h*e-s*c)*g,t[5]=(s*a-r*e)*g,t[6]=p*g,t[7]=(n*c-l*e)*g,t[8]=(o*e-n*a)*g,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,a,o,r){let c=Math.cos(a),l=Math.sin(a);return this.set(n*c,n*l,-n*(c*o+l*r)+o+t,-s*l,s*c,-s*(-l*o+c*r)+r+e,0,0,1),this}scale(t,e){return this.premultiply(gh.makeScale(t,e)),this}rotate(t){return this.premultiply(gh.makeRotation(-t)),this}translate(t,e){return this.premultiply(gh.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},gh=new de;function xu(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function ka(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function wd(){let i=ka("canvas");return i.style.display="block",i}var lf={};function Wr(i){i in lf||(lf[i]=!0,console.warn(i))}function Sd(i,t,e){return new Promise(function(n,s){function a(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(a,e);break;default:n()}}setTimeout(a,e)})}var hf=new de().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),uf=new de().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Jp(){let i={enabled:!0,workingColorSpace:es,spaces:{},convert:function(s,a,o){return this.enabled===!1||a===o||!a||!o||(this.spaces[a].transfer===Fe&&(s.r=Qi(s.r),s.g=Qi(s.g),s.b=Qi(s.b)),this.spaces[a].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[a].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===Fe&&(s.r=Vr(s.r),s.g=Vr(s.g),s.b=Vr(s.b))),s},workingToColorSpace:function(s,a){return this.convert(s,this.workingColorSpace,a)},colorSpaceToWorking:function(s,a){return this.convert(s,a,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===ls?Ba:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,a=this.workingColorSpace){return s.fromArray(this.spaces[a].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,a,o){return s.copy(this.spaces[a].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(s,a){return Wr("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),i.workingToColorSpace(s,a)},toWorkingColorSpace:function(s,a){return Wr("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),i.colorSpaceToWorking(s,a)}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[es]:{primaries:t,whitePoint:n,transfer:Ba,toXYZ:hf,fromXYZ:uf,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:On},outputColorSpaceConfig:{drawingBufferColorSpace:On}},[On]:{primaries:t,whitePoint:n,transfer:Fe,toXYZ:hf,fromXYZ:uf,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:On}}}),i}var Ie=Jp();function Qi(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function Vr(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var Cr,mc=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Cr===void 0&&(Cr=ka("canvas")),Cr.width=t.width,Cr.height=t.height;let s=Cr.getContext("2d");t instanceof ImageData?s.putImageData(t,0,0):s.drawImage(t,0,0,t.width,t.height),n=Cr}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=ka("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),a=s.data;for(let o=0;o<a.length;o++)a[o]=Qi(a[o]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Qi(e[n]/255)*255):e[n]=Qi(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Kp=0,Xr=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Kp++}),this.uuid=hr(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):e instanceof VideoFrame?t.set(e.displayHeight,e.displayWidth,0):e!==null?t.set(e.width,e.height,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let a;if(Array.isArray(s)){a=[];for(let o=0,r=s.length;o<r;o++)s[o].isDataTexture?a.push(xh(s[o].image)):a.push(xh(s[o]))}else a=xh(s);n.url=a}return e||(t.images[this.uuid]=n),n}};function xh(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?mc.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var jp=0,vh=new O,kn=class i extends ns{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=Es,s=Es,a=Sn,o=zi,r=Dn,c=Ri,l=i.DEFAULT_ANISOTROPY,h=ls){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:jp++}),this.uuid=hr(),this.name="",this.source=new Xr(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=r,this.internalFormat=null,this.type=c,this.offset=new Lt(0,0),this.repeat=new Lt(1,1),this.center=new Lt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new de,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(vh).x}get height(){return this.source.getSize(vh).y}get depth(){return this.source.getSize(vh).z}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Texture.setValues(): property '${e}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==ru)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Gr:t.x=t.x-Math.floor(t.x);break;case Es:t.x=t.x<0?0:1;break;case fc:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Gr:t.y=t.y-Math.floor(t.y);break;case Es:t.y=t.y<0?0:1;break;case fc:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};kn.DEFAULT_IMAGE=null;kn.DEFAULT_MAPPING=ru;kn.DEFAULT_ANISOTROPY=1;var Ue=class i{constructor(t=0,e=0,n=0,s=1){i.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,a=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*s+o[12]*a,this.y=o[1]*e+o[5]*n+o[9]*s+o[13]*a,this.z=o[2]*e+o[6]*n+o[10]*s+o[14]*a,this.w=o[3]*e+o[7]*n+o[11]*s+o[15]*a,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,a,c=t.elements,l=c[0],h=c[4],u=c[8],f=c[1],p=c[5],x=c[9],g=c[2],m=c[6],d=c[10];if(Math.abs(h-f)<.01&&Math.abs(u-g)<.01&&Math.abs(x-m)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+g)<.1&&Math.abs(x+m)<.1&&Math.abs(l+p+d-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let _=(l+1)/2,v=(p+1)/2,T=(d+1)/2,A=(h+f)/4,E=(u+g)/4,L=(x+m)/4;return _>v&&_>T?_<.01?(n=0,s=.707106781,a=.707106781):(n=Math.sqrt(_),s=A/n,a=E/n):v>T?v<.01?(n=.707106781,s=0,a=.707106781):(s=Math.sqrt(v),n=A/s,a=L/s):T<.01?(n=.707106781,s=.707106781,a=0):(a=Math.sqrt(T),n=E/a,s=L/a),this.set(n,s,a,e),this}let y=Math.sqrt((m-x)*(m-x)+(u-g)*(u-g)+(f-h)*(f-h));return Math.abs(y)<.001&&(y=1),this.x=(m-x)/y,this.y=(u-g)/y,this.z=(f-h)/y,this.w=Math.acos((l+p+d-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=xe(this.x,t.x,e.x),this.y=xe(this.y,t.y,e.y),this.z=xe(this.z,t.z,e.z),this.w=xe(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=xe(this.x,t,e),this.y=xe(this.y,t,e),this.z=xe(this.z,t,e),this.w=xe(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(xe(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},gc=class extends ns{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Sn,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new Ue(0,0,t,e),this.scissorTest=!1,this.viewport=new Ue(0,0,t,e);let s={width:t,height:e,depth:n.depth},a=new kn(s);this.textures=[];let o=n.count;for(let r=0;r<o;r++)this.textures[r]=a.clone(),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview}_setTextureOptions(t={}){let e={minFilter:Sn,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),t!==null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,a=this.textures.length;s<a;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n,this.textures[s].isArrayTexture=this.textures[s].image.depth>1;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let s=Object.assign({},t.textures[e].image);this.textures[e].source=new Xr(s)}return this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},pi=class extends gc{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},Va=class extends kn{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Ln,this.minFilter=Ln,this.wrapR=Es,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var xc=class extends kn{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Ln,this.minFilter=Ln,this.wrapR=Es,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var ii=class{constructor(t=new O(1/0,1/0,1/0),e=new O(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(wi.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(wi.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=wi.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let a=n.getAttribute("position");if(e===!0&&a!==void 0&&t.isInstancedMesh!==!0)for(let o=0,r=a.count;o<r;o++)t.isMesh===!0?t.getVertexPosition(o,wi):wi.fromBufferAttribute(a,o),wi.applyMatrix4(t.matrixWorld),this.expandByPoint(wi);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Vo.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Vo.copy(n.boundingBox)),Vo.applyMatrix4(t.matrixWorld),this.union(Vo)}let s=t.children;for(let a=0,o=s.length;a<o;a++)this.expandByObject(s[a],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,wi),wi.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Ca),Go.subVectors(this.max,Ca),Rr.subVectors(t.a,Ca),Ir.subVectors(t.b,Ca),Pr.subVectors(t.c,Ca),_s.subVectors(Ir,Rr),Ms.subVectors(Pr,Ir),qs.subVectors(Rr,Pr);let e=[0,-_s.z,_s.y,0,-Ms.z,Ms.y,0,-qs.z,qs.y,_s.z,0,-_s.x,Ms.z,0,-Ms.x,qs.z,0,-qs.x,-_s.y,_s.x,0,-Ms.y,Ms.x,0,-qs.y,qs.x,0];return!yh(e,Rr,Ir,Pr,Go)||(e=[1,0,0,0,1,0,0,0,1],!yh(e,Rr,Ir,Pr,Go))?!1:(Ho.crossVectors(_s,Ms),e=[Ho.x,Ho.y,Ho.z],yh(e,Rr,Ir,Pr,Go))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,wi).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(wi).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Yi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Yi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Yi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Yi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Yi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Yi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Yi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Yi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Yi),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},Yi=[new O,new O,new O,new O,new O,new O,new O,new O],wi=new O,Vo=new ii,Rr=new O,Ir=new O,Pr=new O,_s=new O,Ms=new O,qs=new O,Ca=new O,Go=new O,Ho=new O,Ys=new O;function yh(i,t,e,n,s){for(let a=0,o=i.length-3;a<=o;a+=3){Ys.fromArray(i,a);let r=s.x*Math.abs(Ys.x)+s.y*Math.abs(Ys.y)+s.z*Math.abs(Ys.z),c=t.dot(Ys),l=e.dot(Ys),h=n.dot(Ys);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>r)return!1}return!0}var Qp=new ii,Ra=new O,_h=new O,mi=class{constructor(t=new O,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):Qp.setFromPoints(t).getCenter(n);let s=0;for(let a=0,o=t.length;a<o;a++)s=Math.max(s,n.distanceToSquared(t[a]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ra.subVectors(t,this.center);let e=Ra.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(Ra,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(_h.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ra.copy(t.center).add(_h)),this.expandByPoint(Ra.copy(t.center).sub(_h))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},$i=new O,Mh=new O,Wo=new O,bs=new O,bh=new O,Xo=new O,wh=new O,Ga=class{constructor(t=new O,e=new O(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,$i)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=$i.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):($i.copy(this.origin).addScaledVector(this.direction,e),$i.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){Mh.copy(t).add(e).multiplyScalar(.5),Wo.copy(e).sub(t).normalize(),bs.copy(this.origin).sub(Mh);let a=t.distanceTo(e)*.5,o=-this.direction.dot(Wo),r=bs.dot(this.direction),c=-bs.dot(Wo),l=bs.lengthSq(),h=Math.abs(1-o*o),u,f,p,x;if(h>0)if(u=o*c-r,f=o*r-c,x=a*h,u>=0)if(f>=-x)if(f<=x){let g=1/h;u*=g,f*=g,p=u*(u+o*f+2*r)+f*(o*u+f+2*c)+l}else f=a,u=Math.max(0,-(o*f+r)),p=-u*u+f*(f+2*c)+l;else f=-a,u=Math.max(0,-(o*f+r)),p=-u*u+f*(f+2*c)+l;else f<=-x?(u=Math.max(0,-(-o*a+r)),f=u>0?-a:Math.min(Math.max(-a,-c),a),p=-u*u+f*(f+2*c)+l):f<=x?(u=0,f=Math.min(Math.max(-a,-c),a),p=f*(f+2*c)+l):(u=Math.max(0,-(o*a+r)),f=u>0?a:Math.min(Math.max(-a,-c),a),p=-u*u+f*(f+2*c)+l);else f=o>0?-a:a,u=Math.max(0,-(o*f+r)),p=-u*u+f*(f+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(Mh).addScaledVector(Wo,f),p}intersectSphere(t,e){$i.subVectors(t.center,this.origin);let n=$i.dot(this.direction),s=$i.dot($i)-n*n,a=t.radius*t.radius;if(s>a)return null;let o=Math.sqrt(a-s),r=n-o,c=n+o;return c<0?null:r<0?this.at(c,e):this.at(r,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,a,o,r,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,f=this.origin;return l>=0?(n=(t.min.x-f.x)*l,s=(t.max.x-f.x)*l):(n=(t.max.x-f.x)*l,s=(t.min.x-f.x)*l),h>=0?(a=(t.min.y-f.y)*h,o=(t.max.y-f.y)*h):(a=(t.max.y-f.y)*h,o=(t.min.y-f.y)*h),n>o||a>s||((a>n||isNaN(n))&&(n=a),(o<s||isNaN(s))&&(s=o),u>=0?(r=(t.min.z-f.z)*u,c=(t.max.z-f.z)*u):(r=(t.max.z-f.z)*u,c=(t.min.z-f.z)*u),n>c||r>s)||((r>n||n!==n)&&(n=r),(c<s||s!==s)&&(s=c),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,$i)!==null}intersectTriangle(t,e,n,s,a){bh.subVectors(e,t),Xo.subVectors(n,t),wh.crossVectors(bh,Xo);let o=this.direction.dot(wh),r;if(o>0){if(s)return null;r=1}else if(o<0)r=-1,o=-o;else return null;bs.subVectors(this.origin,t);let c=r*this.direction.dot(Xo.crossVectors(bs,Xo));if(c<0)return null;let l=r*this.direction.dot(bh.cross(bs));if(l<0||c+l>o)return null;let h=-r*bs.dot(wh);return h<0?null:this.at(h/o,a)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},ve=class i{constructor(t,e,n,s,a,o,r,c,l,h,u,f,p,x,g,m){i.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,a,o,r,c,l,h,u,f,p,x,g,m)}set(t,e,n,s,a,o,r,c,l,h,u,f,p,x,g,m){let d=this.elements;return d[0]=t,d[4]=e,d[8]=n,d[12]=s,d[1]=a,d[5]=o,d[9]=r,d[13]=c,d[2]=l,d[6]=h,d[10]=u,d[14]=f,d[3]=p,d[7]=x,d[11]=g,d[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,n=t.elements,s=1/Lr.setFromMatrixColumn(t,0).length(),a=1/Lr.setFromMatrixColumn(t,1).length(),o=1/Lr.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*a,e[5]=n[5]*a,e[6]=n[6]*a,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,a=t.z,o=Math.cos(n),r=Math.sin(n),c=Math.cos(s),l=Math.sin(s),h=Math.cos(a),u=Math.sin(a);if(t.order==="XYZ"){let f=o*h,p=o*u,x=r*h,g=r*u;e[0]=c*h,e[4]=-c*u,e[8]=l,e[1]=p+x*l,e[5]=f-g*l,e[9]=-r*c,e[2]=g-f*l,e[6]=x+p*l,e[10]=o*c}else if(t.order==="YXZ"){let f=c*h,p=c*u,x=l*h,g=l*u;e[0]=f+g*r,e[4]=x*r-p,e[8]=o*l,e[1]=o*u,e[5]=o*h,e[9]=-r,e[2]=p*r-x,e[6]=g+f*r,e[10]=o*c}else if(t.order==="ZXY"){let f=c*h,p=c*u,x=l*h,g=l*u;e[0]=f-g*r,e[4]=-o*u,e[8]=x+p*r,e[1]=p+x*r,e[5]=o*h,e[9]=g-f*r,e[2]=-o*l,e[6]=r,e[10]=o*c}else if(t.order==="ZYX"){let f=o*h,p=o*u,x=r*h,g=r*u;e[0]=c*h,e[4]=x*l-p,e[8]=f*l+g,e[1]=c*u,e[5]=g*l+f,e[9]=p*l-x,e[2]=-l,e[6]=r*c,e[10]=o*c}else if(t.order==="YZX"){let f=o*c,p=o*l,x=r*c,g=r*l;e[0]=c*h,e[4]=g-f*u,e[8]=x*u+p,e[1]=u,e[5]=o*h,e[9]=-r*h,e[2]=-l*h,e[6]=p*u+x,e[10]=f-g*u}else if(t.order==="XZY"){let f=o*c,p=o*l,x=r*c,g=r*l;e[0]=c*h,e[4]=-u,e[8]=l*h,e[1]=f*u+g,e[5]=o*h,e[9]=p*u-x,e[2]=x*u-p,e[6]=r*h,e[10]=g*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(t0,t,e0)}lookAt(t,e,n){let s=this.elements;return ei.subVectors(t,e),ei.lengthSq()===0&&(ei.z=1),ei.normalize(),ws.crossVectors(n,ei),ws.lengthSq()===0&&(Math.abs(n.z)===1?ei.x+=1e-4:ei.z+=1e-4,ei.normalize(),ws.crossVectors(n,ei)),ws.normalize(),qo.crossVectors(ei,ws),s[0]=ws.x,s[4]=qo.x,s[8]=ei.x,s[1]=ws.y,s[5]=qo.y,s[9]=ei.y,s[2]=ws.z,s[6]=qo.z,s[10]=ei.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,a=this.elements,o=n[0],r=n[4],c=n[8],l=n[12],h=n[1],u=n[5],f=n[9],p=n[13],x=n[2],g=n[6],m=n[10],d=n[14],y=n[3],_=n[7],v=n[11],T=n[15],A=s[0],E=s[4],L=s[8],w=s[12],S=s[1],I=s[5],U=s[9],G=s[13],V=s[2],N=s[6],F=s[10],K=s[14],$=s[3],H=s[7],dt=s[11],bt=s[15];return a[0]=o*A+r*S+c*V+l*$,a[4]=o*E+r*I+c*N+l*H,a[8]=o*L+r*U+c*F+l*dt,a[12]=o*w+r*G+c*K+l*bt,a[1]=h*A+u*S+f*V+p*$,a[5]=h*E+u*I+f*N+p*H,a[9]=h*L+u*U+f*F+p*dt,a[13]=h*w+u*G+f*K+p*bt,a[2]=x*A+g*S+m*V+d*$,a[6]=x*E+g*I+m*N+d*H,a[10]=x*L+g*U+m*F+d*dt,a[14]=x*w+g*G+m*K+d*bt,a[3]=y*A+_*S+v*V+T*$,a[7]=y*E+_*I+v*N+T*H,a[11]=y*L+_*U+v*F+T*dt,a[15]=y*w+_*G+v*K+T*bt,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],a=t[12],o=t[1],r=t[5],c=t[9],l=t[13],h=t[2],u=t[6],f=t[10],p=t[14],x=t[3],g=t[7],m=t[11],d=t[15];return x*(+a*c*u-s*l*u-a*r*f+n*l*f+s*r*p-n*c*p)+g*(+e*c*p-e*l*f+a*o*f-s*o*p+s*l*h-a*c*h)+m*(+e*l*u-e*r*p-a*o*u+n*o*p+a*r*h-n*l*h)+d*(-s*r*h-e*c*u+e*r*f+s*o*u-n*o*f+n*c*h)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],a=t[3],o=t[4],r=t[5],c=t[6],l=t[7],h=t[8],u=t[9],f=t[10],p=t[11],x=t[12],g=t[13],m=t[14],d=t[15],y=u*m*l-g*f*l+g*c*p-r*m*p-u*c*d+r*f*d,_=x*f*l-h*m*l-x*c*p+o*m*p+h*c*d-o*f*d,v=h*g*l-x*u*l+x*r*p-o*g*p-h*r*d+o*u*d,T=x*u*c-h*g*c-x*r*f+o*g*f+h*r*m-o*u*m,A=e*y+n*_+s*v+a*T;if(A===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let E=1/A;return t[0]=y*E,t[1]=(g*f*a-u*m*a-g*s*p+n*m*p+u*s*d-n*f*d)*E,t[2]=(r*m*a-g*c*a+g*s*l-n*m*l-r*s*d+n*c*d)*E,t[3]=(u*c*a-r*f*a-u*s*l+n*f*l+r*s*p-n*c*p)*E,t[4]=_*E,t[5]=(h*m*a-x*f*a+x*s*p-e*m*p-h*s*d+e*f*d)*E,t[6]=(x*c*a-o*m*a-x*s*l+e*m*l+o*s*d-e*c*d)*E,t[7]=(o*f*a-h*c*a+h*s*l-e*f*l-o*s*p+e*c*p)*E,t[8]=v*E,t[9]=(x*u*a-h*g*a-x*n*p+e*g*p+h*n*d-e*u*d)*E,t[10]=(o*g*a-x*r*a+x*n*l-e*g*l-o*n*d+e*r*d)*E,t[11]=(h*r*a-o*u*a-h*n*l+e*u*l+o*n*p-e*r*p)*E,t[12]=T*E,t[13]=(h*g*s-x*u*s+x*n*f-e*g*f-h*n*m+e*u*m)*E,t[14]=(x*r*s-o*g*s-x*n*c+e*g*c+o*n*m-e*r*m)*E,t[15]=(o*u*s-h*r*s+h*n*c-e*u*c-o*n*f+e*r*f)*E,this}scale(t){let e=this.elements,n=t.x,s=t.y,a=t.z;return e[0]*=n,e[4]*=s,e[8]*=a,e[1]*=n,e[5]*=s,e[9]*=a,e[2]*=n,e[6]*=s,e[10]*=a,e[3]*=n,e[7]*=s,e[11]*=a,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),a=1-n,o=t.x,r=t.y,c=t.z,l=a*o,h=a*r;return this.set(l*o+n,l*r-s*c,l*c+s*r,0,l*r+s*c,h*r+n,h*c-s*o,0,l*c-s*r,h*c+s*o,a*c*c+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,a,o){return this.set(1,n,a,0,t,1,o,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,a=e._x,o=e._y,r=e._z,c=e._w,l=a+a,h=o+o,u=r+r,f=a*l,p=a*h,x=a*u,g=o*h,m=o*u,d=r*u,y=c*l,_=c*h,v=c*u,T=n.x,A=n.y,E=n.z;return s[0]=(1-(g+d))*T,s[1]=(p+v)*T,s[2]=(x-_)*T,s[3]=0,s[4]=(p-v)*A,s[5]=(1-(f+d))*A,s[6]=(m+y)*A,s[7]=0,s[8]=(x+_)*E,s[9]=(m-y)*E,s[10]=(1-(f+g))*E,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements,a=Lr.set(s[0],s[1],s[2]).length(),o=Lr.set(s[4],s[5],s[6]).length(),r=Lr.set(s[8],s[9],s[10]).length();this.determinant()<0&&(a=-a),t.x=s[12],t.y=s[13],t.z=s[14],Si.copy(this);let l=1/a,h=1/o,u=1/r;return Si.elements[0]*=l,Si.elements[1]*=l,Si.elements[2]*=l,Si.elements[4]*=h,Si.elements[5]*=h,Si.elements[6]*=h,Si.elements[8]*=u,Si.elements[9]*=u,Si.elements[10]*=u,e.setFromRotationMatrix(Si),n.x=a,n.y=o,n.z=r,this}makePerspective(t,e,n,s,a,o,r=Ai,c=!1){let l=this.elements,h=2*a/(e-t),u=2*a/(n-s),f=(e+t)/(e-t),p=(n+s)/(n-s),x,g;if(c)x=a/(o-a),g=o*a/(o-a);else if(r===Ai)x=-(o+a)/(o-a),g=-2*o*a/(o-a);else if(r===Oa)x=-o/(o-a),g=-o*a/(o-a);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+r);return l[0]=h,l[4]=0,l[8]=f,l[12]=0,l[1]=0,l[5]=u,l[9]=p,l[13]=0,l[2]=0,l[6]=0,l[10]=x,l[14]=g,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,n,s,a,o,r=Ai,c=!1){let l=this.elements,h=2/(e-t),u=2/(n-s),f=-(e+t)/(e-t),p=-(n+s)/(n-s),x,g;if(c)x=1/(o-a),g=o/(o-a);else if(r===Ai)x=-2/(o-a),g=-(o+a)/(o-a);else if(r===Oa)x=-1/(o-a),g=-a/(o-a);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+r);return l[0]=h,l[4]=0,l[8]=0,l[12]=f,l[1]=0,l[5]=u,l[9]=0,l[13]=p,l[2]=0,l[6]=0,l[10]=x,l[14]=g,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Lr=new O,Si=new ve,t0=new O(0,0,0),e0=new O(1,1,1),ws=new O,qo=new O,ei=new O,ff=new ve,df=new Tn,An=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,a=s[0],o=s[4],r=s[8],c=s[1],l=s[5],h=s[9],u=s[2],f=s[6],p=s[10];switch(e){case"XYZ":this._y=Math.asin(xe(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-o,a)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-xe(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(r,p),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,a),this._z=0);break;case"ZXY":this._x=Math.asin(xe(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,p),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(c,a));break;case"ZYX":this._y=Math.asin(-xe(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,p),this._z=Math.atan2(c,a)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin(xe(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,a)):(this._x=0,this._y=Math.atan2(r,p));break;case"XZY":this._z=Math.asin(-xe(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(r,a)):(this._x=Math.atan2(-h,p),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return ff.makeRotationFromQuaternion(t),this.setFromRotationMatrix(ff,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return df.setFromEuler(this),this.setFromQuaternion(df,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};An.DEFAULT_ORDER="XYZ";var Ha=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},n0=0,pf=new O,Dr=new Tn,Zi=new ve,Yo=new O,Ia=new O,i0=new O,s0=new Tn,mf=new O(1,0,0),gf=new O(0,1,0),xf=new O(0,0,1),vf={type:"added"},r0={type:"removed"},Ur={type:"childadded",child:null},Sh={type:"childremoved",child:null},Ke=class i extends ns{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:n0++}),this.uuid=hr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new O,e=new An,n=new Tn,s=new O(1,1,1);function a(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(a),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new ve},normalMatrix:{value:new de}}),this.matrix=new ve,this.matrixWorld=new ve,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ha,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Dr.setFromAxisAngle(t,e),this.quaternion.multiply(Dr),this}rotateOnWorldAxis(t,e){return Dr.setFromAxisAngle(t,e),this.quaternion.premultiply(Dr),this}rotateX(t){return this.rotateOnAxis(mf,t)}rotateY(t){return this.rotateOnAxis(gf,t)}rotateZ(t){return this.rotateOnAxis(xf,t)}translateOnAxis(t,e){return pf.copy(t).applyQuaternion(this.quaternion),this.position.add(pf.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(mf,t)}translateY(t){return this.translateOnAxis(gf,t)}translateZ(t){return this.translateOnAxis(xf,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Zi.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Yo.copy(t):Yo.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Ia.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Zi.lookAt(Ia,Yo,this.up):Zi.lookAt(Yo,Ia,this.up),this.quaternion.setFromRotationMatrix(Zi),s&&(Zi.extractRotation(s.matrixWorld),Dr.setFromRotationMatrix(Zi),this.quaternion.premultiply(Dr.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(vf),Ur.child=t,this.dispatchEvent(Ur),Ur.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(r0),Sh.child=t,this.dispatchEvent(Sh),Sh.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Zi.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Zi.multiply(t.parent.matrixWorld)),t.applyMatrix4(Zi),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(vf),Ur.child=t,this.dispatchEvent(Ur),Ur.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let a=0,o=s.length;a<o;a++)s[a].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ia,t,i0),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ia,s0,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){let n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let s=this.children;for(let a=0,o=s.length;a<o;a++)s[a].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(r=>({...r,boundingBox:r.boundingBox?r.boundingBox.toJSON():void 0,boundingSphere:r.boundingSphere?r.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(r=>({...r})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(t),s.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function a(r,c){return r[c.uuid]===void 0&&(r[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=a(t.geometries,this.geometry);let r=this.geometry.parameters;if(r!==void 0&&r.shapes!==void 0){let c=r.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];a(t.shapes,u)}else a(t.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(a(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let r=[];for(let c=0,l=this.material.length;c<l;c++)r.push(a(t.materials,this.material[c]));s.material=r}else s.material=a(t.materials,this.material);if(this.children.length>0){s.children=[];for(let r=0;r<this.children.length;r++)s.children.push(this.children[r].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let r=0;r<this.animations.length;r++){let c=this.animations[r];s.animations.push(a(t.animations,c))}}if(e){let r=o(t.geometries),c=o(t.materials),l=o(t.textures),h=o(t.images),u=o(t.shapes),f=o(t.skeletons),p=o(t.animations),x=o(t.nodes);r.length>0&&(n.geometries=r),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),p.length>0&&(n.animations=p),x.length>0&&(n.nodes=x)}return n.object=s,n;function o(r){let c=[];for(let l in r){let h=r[l];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}};Ke.DEFAULT_UP=new O(0,1,0);Ke.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ke.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Ti=new O,Ji=new O,Th=new O,Ki=new O,Nr=new O,Fr=new O,yf=new O,Ah=new O,Eh=new O,Ch=new O,Rh=new Ue,Ih=new Ue,Ph=new Ue,As=class i{constructor(t=new O,e=new O,n=new O){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),Ti.subVectors(t,e),s.cross(Ti);let a=s.lengthSq();return a>0?s.multiplyScalar(1/Math.sqrt(a)):s.set(0,0,0)}static getBarycoord(t,e,n,s,a){Ti.subVectors(s,e),Ji.subVectors(n,e),Th.subVectors(t,e);let o=Ti.dot(Ti),r=Ti.dot(Ji),c=Ti.dot(Th),l=Ji.dot(Ji),h=Ji.dot(Th),u=o*l-r*r;if(u===0)return a.set(0,0,0),null;let f=1/u,p=(l*c-r*h)*f,x=(o*h-r*c)*f;return a.set(1-p-x,x,p)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,Ki)===null?!1:Ki.x>=0&&Ki.y>=0&&Ki.x+Ki.y<=1}static getInterpolation(t,e,n,s,a,o,r,c){return this.getBarycoord(t,e,n,s,Ki)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(a,Ki.x),c.addScaledVector(o,Ki.y),c.addScaledVector(r,Ki.z),c)}static getInterpolatedAttribute(t,e,n,s,a,o){return Rh.setScalar(0),Ih.setScalar(0),Ph.setScalar(0),Rh.fromBufferAttribute(t,e),Ih.fromBufferAttribute(t,n),Ph.fromBufferAttribute(t,s),o.setScalar(0),o.addScaledVector(Rh,a.x),o.addScaledVector(Ih,a.y),o.addScaledVector(Ph,a.z),o}static isFrontFacing(t,e,n,s){return Ti.subVectors(n,e),Ji.subVectors(t,e),Ti.cross(Ji).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Ti.subVectors(this.c,this.b),Ji.subVectors(this.a,this.b),Ti.cross(Ji).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,a){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,a)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,a=this.c,o,r;Nr.subVectors(s,n),Fr.subVectors(a,n),Ah.subVectors(t,n);let c=Nr.dot(Ah),l=Fr.dot(Ah);if(c<=0&&l<=0)return e.copy(n);Eh.subVectors(t,s);let h=Nr.dot(Eh),u=Fr.dot(Eh);if(h>=0&&u<=h)return e.copy(s);let f=c*u-h*l;if(f<=0&&c>=0&&h<=0)return o=c/(c-h),e.copy(n).addScaledVector(Nr,o);Ch.subVectors(t,a);let p=Nr.dot(Ch),x=Fr.dot(Ch);if(x>=0&&p<=x)return e.copy(a);let g=p*l-c*x;if(g<=0&&l>=0&&x<=0)return r=l/(l-x),e.copy(n).addScaledVector(Fr,r);let m=h*x-p*u;if(m<=0&&u-h>=0&&p-x>=0)return yf.subVectors(a,s),r=(u-h)/(u-h+(p-x)),e.copy(s).addScaledVector(yf,r);let d=1/(m+g+f);return o=g*d,r=f*d,e.copy(n).addScaledVector(Nr,o).addScaledVector(Fr,r)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},Td={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ss={h:0,s:0,l:0},$o={h:0,s:0,l:0};function Lh(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var te=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=On){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Ie.colorSpaceToWorking(this,e),this}setRGB(t,e,n,s=Ie.workingColorSpace){return this.r=t,this.g=e,this.b=n,Ie.colorSpaceToWorking(this,s),this}setHSL(t,e,n,s=Ie.workingColorSpace){if(t=Zp(t,1),e=xe(e,0,1),n=xe(n,0,1),e===0)this.r=this.g=this.b=n;else{let a=n<=.5?n*(1+e):n+e-n*e,o=2*n-a;this.r=Lh(o,a,t+1/3),this.g=Lh(o,a,t),this.b=Lh(o,a,t-1/3)}return Ie.colorSpaceToWorking(this,s),this}setStyle(t,e=On){function n(a){a!==void 0&&parseFloat(a)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let a,o=s[1],r=s[2];switch(o){case"rgb":case"rgba":if(a=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(r))return n(a[4]),this.setRGB(Math.min(255,parseInt(a[1],10))/255,Math.min(255,parseInt(a[2],10))/255,Math.min(255,parseInt(a[3],10))/255,e);if(a=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(r))return n(a[4]),this.setRGB(Math.min(100,parseInt(a[1],10))/100,Math.min(100,parseInt(a[2],10))/100,Math.min(100,parseInt(a[3],10))/100,e);break;case"hsl":case"hsla":if(a=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(r))return n(a[4]),this.setHSL(parseFloat(a[1])/360,parseFloat(a[2])/100,parseFloat(a[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let a=s[1],o=a.length;if(o===3)return this.setRGB(parseInt(a.charAt(0),16)/15,parseInt(a.charAt(1),16)/15,parseInt(a.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(a,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=On){let n=Td[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Qi(t.r),this.g=Qi(t.g),this.b=Qi(t.b),this}copyLinearToSRGB(t){return this.r=Vr(t.r),this.g=Vr(t.g),this.b=Vr(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=On){return Ie.workingToColorSpace(Pn.copy(this),t),Math.round(xe(Pn.r*255,0,255))*65536+Math.round(xe(Pn.g*255,0,255))*256+Math.round(xe(Pn.b*255,0,255))}getHexString(t=On){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Ie.workingColorSpace){Ie.workingToColorSpace(Pn.copy(this),e);let n=Pn.r,s=Pn.g,a=Pn.b,o=Math.max(n,s,a),r=Math.min(n,s,a),c,l,h=(r+o)/2;if(r===o)c=0,l=0;else{let u=o-r;switch(l=h<=.5?u/(o+r):u/(2-o-r),o){case n:c=(s-a)/u+(s<a?6:0);break;case s:c=(a-n)/u+2;break;case a:c=(n-s)/u+4;break}c/=6}return t.h=c,t.s=l,t.l=h,t}getRGB(t,e=Ie.workingColorSpace){return Ie.workingToColorSpace(Pn.copy(this),e),t.r=Pn.r,t.g=Pn.g,t.b=Pn.b,t}getStyle(t=On){Ie.workingToColorSpace(Pn.copy(this),t);let e=Pn.r,n=Pn.g,s=Pn.b;return t!==On?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(Ss),this.setHSL(Ss.h+t,Ss.s+e,Ss.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Ss),t.getHSL($o);let n=ph(Ss.h,$o.h,e),s=ph(Ss.s,$o.s,e),a=ph(Ss.l,$o.l,e);return this.setHSL(n,s,a),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,a=t.elements;return this.r=a[0]*e+a[3]*n+a[6]*s,this.g=a[1]*e+a[4]*n+a[7]*s,this.b=a[2]*e+a[5]*n+a[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Pn=new te;te.NAMES=Td;var a0=0,Rs=class extends ns{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:a0++}),this.uuid=hr(),this.name="",this.type="Material",this.blending=js,this.side=ts,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=uc,this.blendDst=Qs,this.blendEquation=Cs,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new te(0,0,0),this.blendAlpha=0,this.depthFunc=tr,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=qh,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Js,this.stencilZFail=Js,this.stencilZPass=Js,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==js&&(n.blending=this.blending),this.side!==ts&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==uc&&(n.blendSrc=this.blendSrc),this.blendDst!==Qs&&(n.blendDst=this.blendDst),this.blendEquation!==Cs&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==tr&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==qh&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Js&&(n.stencilFail=this.stencilFail),this.stencilZFail!==Js&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==Js&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(a){let o=[];for(let r in a){let c=a[r];delete c.metadata,o.push(c)}return o}if(e){let a=s(t.textures),o=s(t.images);a.length>0&&(n.textures=a),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let a=0;a!==s;++a)n[a]=e[a].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},Ei=class extends Rs{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new te(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new An,this.combine=su,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},ji=o0();function o0(){let i=new ArrayBuffer(4),t=new Float32Array(i),e=new Uint32Array(i),n=new Uint32Array(512),s=new Uint32Array(512);for(let c=0;c<256;++c){let l=c-127;l<-27?(n[c]=0,n[c|256]=32768,s[c]=24,s[c|256]=24):l<-14?(n[c]=1024>>-l-14,n[c|256]=1024>>-l-14|32768,s[c]=-l-1,s[c|256]=-l-1):l<=15?(n[c]=l+15<<10,n[c|256]=l+15<<10|32768,s[c]=13,s[c|256]=13):l<128?(n[c]=31744,n[c|256]=64512,s[c]=24,s[c|256]=24):(n[c]=31744,n[c|256]=64512,s[c]=13,s[c|256]=13)}let a=new Uint32Array(2048),o=new Uint32Array(64),r=new Uint32Array(64);for(let c=1;c<1024;++c){let l=c<<13,h=0;for(;(l&8388608)===0;)l<<=1,h-=8388608;l&=-8388609,h+=947912704,a[c]=l|h}for(let c=1024;c<2048;++c)a[c]=939524096+(c-1024<<13);for(let c=1;c<31;++c)o[c]=c<<23;o[31]=1199570944,o[32]=2147483648;for(let c=33;c<63;++c)o[c]=2147483648+(c-32<<23);o[63]=3347054592;for(let c=1;c<64;++c)c!==32&&(r[c]=1024);return{floatView:t,uint32View:e,baseTable:n,shiftTable:s,mantissaTable:a,exponentTable:o,offsetTable:r}}function c0(i){Math.abs(i)>65504&&console.warn("THREE.DataUtils.toHalfFloat(): Value out of range."),i=xe(i,-65504,65504),ji.floatView[0]=i;let t=ji.uint32View[0],e=t>>23&511;return ji.baseTable[e]+((t&8388607)>>ji.shiftTable[e])}function l0(i){let t=i>>10;return ji.uint32View[0]=ji.mantissaTable[ji.offsetTable[t]+(i&1023)]+ji.exponentTable[t],ji.floatView[0]}var Wa=class{static toHalfFloat(t){return c0(t)}static fromHalfFloat(t){return l0(t)}},fn=new O,Zo=new Lt,h0=0,ln=class{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:h0++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Yh,this.updateRanges=[],this.gpuType=Yn,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,a=this.itemSize;s<a;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Zo.fromBufferAttribute(this,e),Zo.applyMatrix3(t),this.setXY(e,Zo.x,Zo.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)fn.fromBufferAttribute(this,e),fn.applyMatrix3(t),this.setXYZ(e,fn.x,fn.y,fn.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)fn.fromBufferAttribute(this,e),fn.applyMatrix4(t),this.setXYZ(e,fn.x,fn.y,fn.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)fn.fromBufferAttribute(this,e),fn.applyNormalMatrix(t),this.setXYZ(e,fn.x,fn.y,fn.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)fn.fromBufferAttribute(this,e),fn.transformDirection(t),this.setXYZ(e,fn.x,fn.y,fn.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=Ea(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=Xn(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=Ea(e,this.array)),e}setX(t,e){return this.normalized&&(e=Xn(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=Ea(e,this.array)),e}setY(t,e){return this.normalized&&(e=Xn(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=Ea(e,this.array)),e}setZ(t,e){return this.normalized&&(e=Xn(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=Ea(e,this.array)),e}setW(t,e){return this.normalized&&(e=Xn(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=Xn(e,this.array),n=Xn(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=Xn(e,this.array),n=Xn(n,this.array),s=Xn(s,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,a){return t*=this.itemSize,this.normalized&&(e=Xn(e,this.array),n=Xn(n,this.array),s=Xn(s,this.array),a=Xn(a,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=a,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Yh&&(t.usage=this.usage),t}};var is=class extends ln{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var ss=class extends ln{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var Qt=class extends ln{constructor(t,e,n){super(new Float32Array(t),e,n)}},u0=0,di=new ve,Dh=new Ke,zr=new O,ni=new ii,Pa=new ii,_n=new O,Ee=class i extends ns{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:u0++}),this.uuid=hr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(xu(t)?ss:is)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let a=new de().getNormalMatrix(t);n.applyNormalMatrix(a),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return di.makeRotationFromQuaternion(t),this.applyMatrix4(di),this}rotateX(t){return di.makeRotationX(t),this.applyMatrix4(di),this}rotateY(t){return di.makeRotationY(t),this.applyMatrix4(di),this}rotateZ(t){return di.makeRotationZ(t),this.applyMatrix4(di),this}translate(t,e,n){return di.makeTranslation(t,e,n),this.applyMatrix4(di),this}scale(t,e,n){return di.makeScale(t,e,n),this.applyMatrix4(di),this}lookAt(t){return Dh.lookAt(t),Dh.updateMatrix(),this.applyMatrix4(Dh.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(zr).negate(),this.translate(zr.x,zr.y,zr.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let s=0,a=t.length;s<a;s++){let o=t[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new Qt(n,3))}else{let n=Math.min(t.length,e.count);for(let s=0;s<n;s++){let a=t[s];e.setXYZ(s,a.x,a.y,a.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ii);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new O(-1/0,-1/0,-1/0),new O(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let a=e[n];ni.setFromBufferAttribute(a),this.morphTargetsRelative?(_n.addVectors(this.boundingBox.min,ni.min),this.boundingBox.expandByPoint(_n),_n.addVectors(this.boundingBox.max,ni.max),this.boundingBox.expandByPoint(_n)):(this.boundingBox.expandByPoint(ni.min),this.boundingBox.expandByPoint(ni.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new mi);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new O,1/0);return}if(t){let n=this.boundingSphere.center;if(ni.setFromBufferAttribute(t),e)for(let a=0,o=e.length;a<o;a++){let r=e[a];Pa.setFromBufferAttribute(r),this.morphTargetsRelative?(_n.addVectors(ni.min,Pa.min),ni.expandByPoint(_n),_n.addVectors(ni.max,Pa.max),ni.expandByPoint(_n)):(ni.expandByPoint(Pa.min),ni.expandByPoint(Pa.max))}ni.getCenter(n);let s=0;for(let a=0,o=t.count;a<o;a++)_n.fromBufferAttribute(t,a),s=Math.max(s,n.distanceToSquared(_n));if(e)for(let a=0,o=e.length;a<o;a++){let r=e[a],c=this.morphTargetsRelative;for(let l=0,h=r.count;l<h;l++)_n.fromBufferAttribute(r,l),c&&(zr.fromBufferAttribute(t,l),_n.add(zr)),s=Math.max(s,n.distanceToSquared(_n))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,a=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new ln(new Float32Array(4*n.count),4));let o=this.getAttribute("tangent"),r=[],c=[];for(let L=0;L<n.count;L++)r[L]=new O,c[L]=new O;let l=new O,h=new O,u=new O,f=new Lt,p=new Lt,x=new Lt,g=new O,m=new O;function d(L,w,S){l.fromBufferAttribute(n,L),h.fromBufferAttribute(n,w),u.fromBufferAttribute(n,S),f.fromBufferAttribute(a,L),p.fromBufferAttribute(a,w),x.fromBufferAttribute(a,S),h.sub(l),u.sub(l),p.sub(f),x.sub(f);let I=1/(p.x*x.y-x.x*p.y);isFinite(I)&&(g.copy(h).multiplyScalar(x.y).addScaledVector(u,-p.y).multiplyScalar(I),m.copy(u).multiplyScalar(p.x).addScaledVector(h,-x.x).multiplyScalar(I),r[L].add(g),r[w].add(g),r[S].add(g),c[L].add(m),c[w].add(m),c[S].add(m))}let y=this.groups;y.length===0&&(y=[{start:0,count:t.count}]);for(let L=0,w=y.length;L<w;++L){let S=y[L],I=S.start,U=S.count;for(let G=I,V=I+U;G<V;G+=3)d(t.getX(G+0),t.getX(G+1),t.getX(G+2))}let _=new O,v=new O,T=new O,A=new O;function E(L){T.fromBufferAttribute(s,L),A.copy(T);let w=r[L];_.copy(w),_.sub(T.multiplyScalar(T.dot(w))).normalize(),v.crossVectors(A,w);let I=v.dot(c[L])<0?-1:1;o.setXYZW(L,_.x,_.y,_.z,I)}for(let L=0,w=y.length;L<w;++L){let S=y[L],I=S.start,U=S.count;for(let G=I,V=I+U;G<V;G+=3)E(t.getX(G+0)),E(t.getX(G+1)),E(t.getX(G+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new ln(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,p=n.count;f<p;f++)n.setXYZ(f,0,0,0);let s=new O,a=new O,o=new O,r=new O,c=new O,l=new O,h=new O,u=new O;if(t)for(let f=0,p=t.count;f<p;f+=3){let x=t.getX(f+0),g=t.getX(f+1),m=t.getX(f+2);s.fromBufferAttribute(e,x),a.fromBufferAttribute(e,g),o.fromBufferAttribute(e,m),h.subVectors(o,a),u.subVectors(s,a),h.cross(u),r.fromBufferAttribute(n,x),c.fromBufferAttribute(n,g),l.fromBufferAttribute(n,m),r.add(h),c.add(h),l.add(h),n.setXYZ(x,r.x,r.y,r.z),n.setXYZ(g,c.x,c.y,c.z),n.setXYZ(m,l.x,l.y,l.z)}else for(let f=0,p=e.count;f<p;f+=3)s.fromBufferAttribute(e,f+0),a.fromBufferAttribute(e,f+1),o.fromBufferAttribute(e,f+2),h.subVectors(o,a),u.subVectors(s,a),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)_n.fromBufferAttribute(t,e),_n.normalize(),t.setXYZ(e,_n.x,_n.y,_n.z)}toNonIndexed(){function t(r,c){let l=r.array,h=r.itemSize,u=r.normalized,f=new l.constructor(c.length*h),p=0,x=0;for(let g=0,m=c.length;g<m;g++){r.isInterleavedBufferAttribute?p=c[g]*r.data.stride+r.offset:p=c[g]*h;for(let d=0;d<h;d++)f[x++]=l[p++]}return new ln(f,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let r in s){let c=s[r],l=t(c,n);e.setAttribute(r,l)}let a=this.morphAttributes;for(let r in a){let c=[],l=a[r];for(let h=0,u=l.length;h<u;h++){let f=l[h],p=t(f,n);c.push(p)}e.morphAttributes[r]=c}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let r=0,c=o.length;r<c;r++){let l=o[r];e.addGroup(l.start,l.count,l.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let c in n){let l=n[c];t.data.attributes[c]=l.toJSON(t.data)}let s={},a=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,f=l.length;u<f;u++){let p=l[u];h.push(p.toJSON(t.data))}h.length>0&&(s[c]=h,a=!0)}a&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let r=this.boundingSphere;return r!==null&&(t.data.boundingSphere=r.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let s=t.attributes;for(let l in s){let h=s[l];this.setAttribute(l,h.clone(e))}let a=t.morphAttributes;for(let l in a){let h=[],u=a[l];for(let f=0,p=u.length;f<p;f++)h.push(u[f].clone(e));this.morphAttributes[l]=h}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let l=0,h=o.length;l<h;l++){let u=o[l];this.addGroup(u.start,u.count,u.materialIndex)}let r=t.boundingBox;r!==null&&(this.boundingBox=r.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},_f=new ve,$s=new Ga,Jo=new mi,Mf=new O,Ko=new O,jo=new O,Qo=new O,Uh=new O,tc=new O,bf=new O,ec=new O,$t=class extends Ke{constructor(t=new Ee,e=new Ei){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let a=0,o=s.length;a<o;a++){let r=s[a].name||String(a);this.morphTargetInfluences.push(0),this.morphTargetDictionary[r]=a}}}}getVertexPosition(t,e){let n=this.geometry,s=n.attributes.position,a=n.morphAttributes.position,o=n.morphTargetsRelative;e.fromBufferAttribute(s,t);let r=this.morphTargetInfluences;if(a&&r){tc.set(0,0,0);for(let c=0,l=a.length;c<l;c++){let h=r[c],u=a[c];h!==0&&(Uh.fromBufferAttribute(u,t),o?tc.addScaledVector(Uh,h):tc.addScaledVector(Uh.sub(e),h))}e.add(tc)}return e}raycast(t,e){let n=this.geometry,s=this.material,a=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Jo.copy(n.boundingSphere),Jo.applyMatrix4(a),$s.copy(t.ray).recast(t.near),!(Jo.containsPoint($s.origin)===!1&&($s.intersectSphere(Jo,Mf)===null||$s.origin.distanceToSquared(Mf)>(t.far-t.near)**2))&&(_f.copy(a).invert(),$s.copy(t.ray).applyMatrix4(_f),!(n.boundingBox!==null&&$s.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,$s)))}_computeIntersections(t,e,n){let s,a=this.geometry,o=this.material,r=a.index,c=a.attributes.position,l=a.attributes.uv,h=a.attributes.uv1,u=a.attributes.normal,f=a.groups,p=a.drawRange;if(r!==null)if(Array.isArray(o))for(let x=0,g=f.length;x<g;x++){let m=f[x],d=o[m.materialIndex],y=Math.max(m.start,p.start),_=Math.min(r.count,Math.min(m.start+m.count,p.start+p.count));for(let v=y,T=_;v<T;v+=3){let A=r.getX(v),E=r.getX(v+1),L=r.getX(v+2);s=nc(this,d,t,n,l,h,u,A,E,L),s&&(s.faceIndex=Math.floor(v/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let x=Math.max(0,p.start),g=Math.min(r.count,p.start+p.count);for(let m=x,d=g;m<d;m+=3){let y=r.getX(m),_=r.getX(m+1),v=r.getX(m+2);s=nc(this,o,t,n,l,h,u,y,_,v),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}else if(c!==void 0)if(Array.isArray(o))for(let x=0,g=f.length;x<g;x++){let m=f[x],d=o[m.materialIndex],y=Math.max(m.start,p.start),_=Math.min(c.count,Math.min(m.start+m.count,p.start+p.count));for(let v=y,T=_;v<T;v+=3){let A=v,E=v+1,L=v+2;s=nc(this,d,t,n,l,h,u,A,E,L),s&&(s.faceIndex=Math.floor(v/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let x=Math.max(0,p.start),g=Math.min(c.count,p.start+p.count);for(let m=x,d=g;m<d;m+=3){let y=m,_=m+1,v=m+2;s=nc(this,o,t,n,l,h,u,y,_,v),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}}};function f0(i,t,e,n,s,a,o,r){let c;if(t.side===pn?c=n.intersectTriangle(o,a,s,!0,r):c=n.intersectTriangle(s,a,o,t.side===ts,r),c===null)return null;ec.copy(r),ec.applyMatrix4(i.matrixWorld);let l=e.ray.origin.distanceTo(ec);return l<e.near||l>e.far?null:{distance:l,point:ec.clone(),object:i}}function nc(i,t,e,n,s,a,o,r,c,l){i.getVertexPosition(r,Ko),i.getVertexPosition(c,jo),i.getVertexPosition(l,Qo);let h=f0(i,t,e,n,Ko,jo,Qo,bf);if(h){let u=new O;As.getBarycoord(bf,Ko,jo,Qo,u),s&&(h.uv=As.getInterpolatedAttribute(s,r,c,l,u,new Lt)),a&&(h.uv1=As.getInterpolatedAttribute(a,r,c,l,u,new Lt)),o&&(h.normal=As.getInterpolatedAttribute(o,r,c,l,u,new O),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let f={a:r,b:c,c:l,normal:new O,materialIndex:0};As.getNormal(Ko,jo,Qo,f.normal),h.face=f,h.barycoord=u}return h}var Is=class i extends Ee{constructor(t=1,e=1,n=1,s=1,a=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:a,depthSegments:o};let r=this;s=Math.floor(s),a=Math.floor(a),o=Math.floor(o);let c=[],l=[],h=[],u=[],f=0,p=0;x("z","y","x",-1,-1,n,e,t,o,a,0),x("z","y","x",1,-1,n,e,-t,o,a,1),x("x","z","y",1,1,t,n,e,s,o,2),x("x","z","y",1,-1,t,n,-e,s,o,3),x("x","y","z",1,-1,t,e,n,s,a,4),x("x","y","z",-1,-1,t,e,-n,s,a,5),this.setIndex(c),this.setAttribute("position",new Qt(l,3)),this.setAttribute("normal",new Qt(h,3)),this.setAttribute("uv",new Qt(u,2));function x(g,m,d,y,_,v,T,A,E,L,w){let S=v/E,I=T/L,U=v/2,G=T/2,V=A/2,N=E+1,F=L+1,K=0,$=0,H=new O;for(let dt=0;dt<F;dt++){let bt=dt*I-G;for(let Vt=0;Vt<N;Vt++){let Zt=Vt*S-U;H[g]=Zt*y,H[m]=bt*_,H[d]=V,l.push(H.x,H.y,H.z),H[g]=0,H[m]=0,H[d]=A>0?1:-1,h.push(H.x,H.y,H.z),u.push(Vt/E),u.push(1-dt/L),K+=1}}for(let dt=0;dt<L;dt++)for(let bt=0;bt<E;bt++){let Vt=f+bt+N*dt,Zt=f+bt+N*(dt+1),Yt=f+(bt+1)+N*(dt+1),fe=f+(bt+1)+N*dt;c.push(Vt,Zt,fe),c.push(Zt,Yt,fe),$+=6}r.addGroup(p,$,w),p+=$,f+=K}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};function ur(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone():Array.isArray(s)?t[e][n]=s.slice():t[e][n]=s}}return t}function Un(i){let t={};for(let e=0;e<i.length;e++){let n=ur(i[e]);for(let s in n)t[s]=n[s]}return t}function d0(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function vu(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Ie.workingColorSpace}var Ad={clone:ur,merge:Un},p0=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,m0=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,on=class extends Rs{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=p0,this.fragmentShader=m0,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=ur(t.uniforms),this.uniformsGroups=d0(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?e.uniforms[s]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[s]={type:"m4",value:o.toArray()}:e.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}},Xa=class extends Ke{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ve,this.projectionMatrix=new ve,this.projectionMatrixInverse=new ve,this.coordinateSystem=Ai,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},Ts=new O,wf=new Lt,Sf=new Lt,Mn=class extends Xa{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=pc*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(dh*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return pc*2*Math.atan(Math.tan(dh*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){Ts.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(Ts.x,Ts.y).multiplyScalar(-t/Ts.z),Ts.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Ts.x,Ts.y).multiplyScalar(-t/Ts.z)}getViewSize(t,e){return this.getViewBounds(t,wf,Sf),e.subVectors(Sf,wf)}setViewOffset(t,e,n,s,a,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=a,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(dh*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,a=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let c=o.fullWidth,l=o.fullHeight;a+=o.offsetX*s/c,e-=o.offsetY*n/l,s*=o.width/c,n*=o.height/l}let r=this.filmOffset;r!==0&&(a+=t*r/this.getFilmWidth()),this.projectionMatrix.makePerspective(a,a+s,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},Br=-90,Or=1,vc=class extends Ke{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Mn(Br,Or,t,e);s.layers=this.layers,this.add(s);let a=new Mn(Br,Or,t,e);a.layers=this.layers,this.add(a);let o=new Mn(Br,Or,t,e);o.layers=this.layers,this.add(o);let r=new Mn(Br,Or,t,e);r.layers=this.layers,this.add(r);let c=new Mn(Br,Or,t,e);c.layers=this.layers,this.add(c);let l=new Mn(Br,Or,t,e);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,a,o,r,c]=e;for(let l of e)this.remove(l);if(t===Ai)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),a.up.set(0,0,-1),a.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),r.up.set(0,1,0),r.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===Oa)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),a.up.set(0,0,1),a.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),r.up.set(0,-1,0),r.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let l of e)this.add(l),l.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[a,o,r,c,l,h]=this.children,u=t.getRenderTarget(),f=t.getActiveCubeFace(),p=t.getActiveMipmapLevel(),x=t.xr.enabled;t.xr.enabled=!1;let g=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,s),t.render(e,a),t.setRenderTarget(n,1,s),t.render(e,o),t.setRenderTarget(n,2,s),t.render(e,r),t.setRenderTarget(n,3,s),t.render(e,c),t.setRenderTarget(n,4,s),t.render(e,l),n.texture.generateMipmaps=g,t.setRenderTarget(n,5,s),t.render(e,h),t.setRenderTarget(u,f,p),t.xr.enabled=x,n.texture.needsPMREMUpdate=!0}},qa=class extends kn{constructor(t=[],e=cr,n,s,a,o,r,c,l,h){super(t,e,n,s,a,o,r,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},yc=class extends pi{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new qa(s),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new Is(5,5,5),a=new on({name:"CubemapFromEquirect",uniforms:ur(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:pn,blending:os});a.uniforms.tEquirect.value=e;let o=new $t(s,a),r=e.minFilter;return e.minFilter===zi&&(e.minFilter=Sn),new vc(1,10,this).update(t,o),e.minFilter=r,o.geometry.dispose(),o.material.dispose(),this}clear(t,e=!0,n=!0,s=!0){let a=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,n,s);t.setRenderTarget(a)}},an=class extends Ke{constructor(){super(),this.isGroup=!0,this.type="Group"}},g0={type:"move"},qr=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new an,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new an,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new O,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new O),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new an,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new O,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new O),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,a=null,o=null,r=this._targetRay,c=this._grip,l=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(l&&t.hand){o=!0;for(let g of t.hand.values()){let m=e.getJointPose(g,n),d=this._getHandJoint(l,g);m!==null&&(d.matrix.fromArray(m.transform.matrix),d.matrix.decompose(d.position,d.rotation,d.scale),d.matrixWorldNeedsUpdate=!0,d.jointRadius=m.radius),d.visible=m!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],f=h.position.distanceTo(u.position),p=.02,x=.005;l.inputState.pinching&&f>p+x?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&f<=p-x&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(a=e.getPose(t.gripSpace,n),a!==null&&(c.matrix.fromArray(a.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,a.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(a.linearVelocity)):c.hasLinearVelocity=!1,a.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(a.angularVelocity)):c.hasAngularVelocity=!1));r!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&a!==null&&(s=a),s!==null&&(r.matrix.fromArray(s.transform.matrix),r.matrix.decompose(r.position,r.rotation,r.scale),r.matrixWorldNeedsUpdate=!0,s.linearVelocity?(r.hasLinearVelocity=!0,r.linearVelocity.copy(s.linearVelocity)):r.hasLinearVelocity=!1,s.angularVelocity?(r.hasAngularVelocity=!0,r.angularVelocity.copy(s.angularVelocity)):r.hasAngularVelocity=!1,this.dispatchEvent(g0)))}return r!==null&&(r.visible=s!==null),c!==null&&(c.visible=a!==null),l!==null&&(l.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new an;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}};var Ui=class extends Ke{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new An,this.environmentIntensity=1,this.environmentRotation=new An,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}};var Tf=new O,Af=new Ue,Ef=new Ue,x0=new O,Cf=new ve,ic=new O,Nh=new mi,Rf=new ve,Fh=new Ga,Ya=class extends $t{constructor(t,e){super(t,e),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=Gh,this.bindMatrix=new ve,this.bindMatrixInverse=new ve,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let t=this.geometry;this.boundingBox===null&&(this.boundingBox=new ii),this.boundingBox.makeEmpty();let e=t.getAttribute("position");for(let n=0;n<e.count;n++)this.getVertexPosition(n,ic),this.boundingBox.expandByPoint(ic)}computeBoundingSphere(){let t=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new mi),this.boundingSphere.makeEmpty();let e=t.getAttribute("position");for(let n=0;n<e.count;n++)this.getVertexPosition(n,ic),this.boundingSphere.expandByPoint(ic)}copy(t,e){return super.copy(t,e),this.bindMode=t.bindMode,this.bindMatrix.copy(t.bindMatrix),this.bindMatrixInverse.copy(t.bindMatrixInverse),this.skeleton=t.skeleton,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}raycast(t,e){let n=this.material,s=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Nh.copy(this.boundingSphere),Nh.applyMatrix4(s),t.ray.intersectsSphere(Nh)!==!1&&(Rf.copy(s).invert(),Fh.copy(t.ray).applyMatrix4(Rf),!(this.boundingBox!==null&&Fh.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(t,e,Fh)))}getVertexPosition(t,e){return super.getVertexPosition(t,e),this.applyBoneTransform(t,e),e}bind(t,e){this.skeleton=t,e===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),e=this.matrixWorld),this.bindMatrix.copy(e),this.bindMatrixInverse.copy(e).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let t=new Ue,e=this.geometry.attributes.skinWeight;for(let n=0,s=e.count;n<s;n++){t.fromBufferAttribute(e,n);let a=1/t.manhattanLength();a!==1/0?t.multiplyScalar(a):t.set(1,0,0,0),e.setXYZW(n,t.x,t.y,t.z,t.w)}}updateMatrixWorld(t){super.updateMatrixWorld(t),this.bindMode===Gh?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===ud?this.bindMatrixInverse.copy(this.bindMatrix).invert():console.warn("THREE.SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(t,e){let n=this.skeleton,s=this.geometry;Af.fromBufferAttribute(s.attributes.skinIndex,t),Ef.fromBufferAttribute(s.attributes.skinWeight,t),Tf.copy(e).applyMatrix4(this.bindMatrix),e.set(0,0,0);for(let a=0;a<4;a++){let o=Ef.getComponent(a);if(o!==0){let r=Af.getComponent(a);Cf.multiplyMatrices(n.bones[r].matrixWorld,n.boneInverses[r]),e.addScaledVector(x0.copy(Tf).applyMatrix4(Cf),o)}}return e.applyMatrix4(this.bindMatrixInverse)}},Yr=class extends Ke{constructor(){super(),this.isBone=!0,this.type="Bone"}},rs=class extends kn{constructor(t=null,e=1,n=1,s,a,o,r,c,l=Ln,h=Ln,u,f){super(null,o,r,c,l,h,s,a,u,f),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},If=new ve,v0=new ve,$a=class i{constructor(t=[],e=[]){this.uuid=hr(),this.bones=t.slice(0),this.boneInverses=e,this.boneMatrices=null,this.boneTexture=null,this.init()}init(){let t=this.bones,e=this.boneInverses;if(this.boneMatrices=new Float32Array(t.length*16),e.length===0)this.calculateInverses();else if(t.length!==e.length){console.warn("THREE.Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,s=this.bones.length;n<s;n++)this.boneInverses.push(new ve)}}calculateInverses(){this.boneInverses.length=0;for(let t=0,e=this.bones.length;t<e;t++){let n=new ve;this.bones[t]&&n.copy(this.bones[t].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let t=0,e=this.bones.length;t<e;t++){let n=this.bones[t];n&&n.matrixWorld.copy(this.boneInverses[t]).invert()}for(let t=0,e=this.bones.length;t<e;t++){let n=this.bones[t];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){let t=this.bones,e=this.boneInverses,n=this.boneMatrices,s=this.boneTexture;for(let a=0,o=t.length;a<o;a++){let r=t[a]?t[a].matrixWorld:v0;If.multiplyMatrices(r,e[a]),If.toArray(n,a*16)}s!==null&&(s.needsUpdate=!0)}clone(){return new i(this.bones,this.boneInverses)}computeBoneTexture(){let t=Math.sqrt(this.bones.length*4);t=Math.ceil(t/4)*4,t=Math.max(t,4);let e=new Float32Array(t*t*4);e.set(this.boneMatrices);let n=new rs(e,t,t,Dn,Yn);return n.needsUpdate=!0,this.boneMatrices=e,this.boneTexture=n,this}getBoneByName(t){for(let e=0,n=this.bones.length;e<n;e++){let s=this.bones[e];if(s.name===t)return s}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null)}fromJSON(t,e){this.uuid=t.uuid;for(let n=0,s=t.bones.length;n<s;n++){let a=t.bones[n],o=e[a];o===void 0&&(console.warn("THREE.Skeleton: No bone found with UUID:",a),o=new Yr),this.bones.push(o),this.boneInverses.push(new ve().fromArray(t.boneInverses[n]))}return this.init(),this}toJSON(){let t={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};t.uuid=this.uuid;let e=this.bones,n=this.boneInverses;for(let s=0,a=e.length;s<a;s++){let o=e[s];t.bones.push(o.uuid);let r=n[s];t.boneInverses.push(r.toArray())}return t}},si=class extends ln{constructor(t,e,n,s=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){let t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}},kr=new ve,Pf=new ve,sc=[],Lf=new ii,y0=new ve,La=new $t,Da=new mi,Ps=class extends $t{constructor(t,e,n){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new si(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,y0)}computeBoundingBox(){let t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new ii),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,kr),Lf.copy(t.boundingBox).applyMatrix4(kr),this.boundingBox.union(Lf)}computeBoundingSphere(){let t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new mi),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,kr),Da.copy(t.boundingSphere).applyMatrix4(kr),this.boundingSphere.union(Da)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,e){e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){let n=e.morphTargetInfluences,s=this.morphTexture.source.data.data,a=n.length+1,o=t*a+1;for(let r=0;r<n.length;r++)n[r]=s[o+r]}raycast(t,e){let n=this.matrixWorld,s=this.count;if(La.geometry=this.geometry,La.material=this.material,La.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Da.copy(this.boundingSphere),Da.applyMatrix4(n),t.ray.intersectsSphere(Da)!==!1))for(let a=0;a<s;a++){this.getMatrixAt(a,kr),Pf.multiplyMatrices(n,kr),La.matrixWorld=Pf,La.raycast(t,sc);for(let o=0,r=sc.length;o<r;o++){let c=sc[o];c.instanceId=a,c.object=this,e.push(c)}sc.length=0}}setColorAt(t,e){this.instanceColor===null&&(this.instanceColor=new si(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,e){e.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,e){let n=e.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new rs(new Float32Array(s*this.count),s,this.count,ea,Yn));let a=this.morphTexture.source.data.data,o=0;for(let l=0;l<n.length;l++)o+=n[l];let r=this.geometry.morphTargetsRelative?1:1-o,c=s*t;a[c]=r,a.set(n,c+1)}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},zh=new O,_0=new O,M0=new de,Di=class{constructor(t=new O(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=zh.subVectors(n,e).cross(_0.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let n=t.delta(zh),s=this.normal.dot(n);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let a=-(t.start.dot(this.normal)+this.constant)/s;return a<0||a>1?null:e.copy(t.start).addScaledVector(n,a)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||M0.getNormalMatrix(t),s=this.coplanarPoint(zh).applyMatrix4(t),a=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(a),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},Zs=new mi,b0=new Lt(.5,.5),rc=new O,$r=class{constructor(t=new Di,e=new Di,n=new Di,s=new Di,a=new Di,o=new Di){this.planes=[t,e,n,s,a,o]}set(t,e,n,s,a,o){let r=this.planes;return r[0].copy(t),r[1].copy(e),r[2].copy(n),r[3].copy(s),r[4].copy(a),r[5].copy(o),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=Ai,n=!1){let s=this.planes,a=t.elements,o=a[0],r=a[1],c=a[2],l=a[3],h=a[4],u=a[5],f=a[6],p=a[7],x=a[8],g=a[9],m=a[10],d=a[11],y=a[12],_=a[13],v=a[14],T=a[15];if(s[0].setComponents(l-o,p-h,d-x,T-y).normalize(),s[1].setComponents(l+o,p+h,d+x,T+y).normalize(),s[2].setComponents(l+r,p+u,d+g,T+_).normalize(),s[3].setComponents(l-r,p-u,d-g,T-_).normalize(),n)s[4].setComponents(c,f,m,v).normalize(),s[5].setComponents(l-c,p-f,d-m,T-v).normalize();else if(s[4].setComponents(l-c,p-f,d-m,T-v).normalize(),e===Ai)s[5].setComponents(l+c,p+f,d+m,T+v).normalize();else if(e===Oa)s[5].setComponents(c,f,m,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Zs.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Zs.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Zs)}intersectsSprite(t){Zs.center.set(0,0,0);let e=b0.distanceTo(t.center);return Zs.radius=.7071067811865476+e,Zs.applyMatrix4(t.matrixWorld),this.intersectsSphere(Zs)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let a=0;a<6;a++)if(e[a].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(rc.x=s.normal.x>0?t.max.x:t.min.x,rc.y=s.normal.y>0?t.max.y:t.min.y,rc.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(rc)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};var Za=class extends kn{constructor(t,e,n,s,a,o,r,c,l){super(t,e,n,s,a,o,r,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}},Ja=class extends kn{constructor(t,e,n=zs,s,a,o,r=Ln,c=Ln,l,h=Hr,u=1){if(h!==Hr&&h!==ta)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let f={width:t,height:e,depth:u};super(f,s,a,o,r,c,h,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new Xr(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},Ka=class extends kn{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}},ja=class i extends Ee{constructor(t=1,e=1,n=4,s=8,a=1){super(),this.type="CapsuleGeometry",this.parameters={radius:t,height:e,capSegments:n,radialSegments:s,heightSegments:a},e=Math.max(0,e),n=Math.max(1,Math.floor(n)),s=Math.max(3,Math.floor(s)),a=Math.max(1,Math.floor(a));let o=[],r=[],c=[],l=[],h=e/2,u=Math.PI/2*t,f=e,p=2*u+f,x=n*2+a,g=s+1,m=new O,d=new O;for(let y=0;y<=x;y++){let _=0,v=0,T=0,A=0;if(y<=n){let w=y/n,S=w*Math.PI/2;v=-h-t*Math.cos(S),T=t*Math.sin(S),A=-t*Math.cos(S),_=w*u}else if(y<=n+a){let w=(y-n)/a;v=-h+w*e,T=t,A=0,_=u+w*f}else{let w=(y-n-a)/n,S=w*Math.PI/2;v=h+t*Math.sin(S),T=t*Math.cos(S),A=t*Math.sin(S),_=u+f+w*u}let E=Math.max(0,Math.min(1,_/p)),L=0;y===0?L=.5/s:y===x&&(L=-.5/s);for(let w=0;w<=s;w++){let S=w/s,I=S*Math.PI*2,U=Math.sin(I),G=Math.cos(I);d.x=-T*G,d.y=v,d.z=T*U,r.push(d.x,d.y,d.z),m.set(-T*G,A,T*U),m.normalize(),c.push(m.x,m.y,m.z),l.push(S+L,E)}if(y>0){let w=(y-1)*g;for(let S=0;S<s;S++){let I=w+S,U=w+S+1,G=y*g+S,V=y*g+S+1;o.push(I,U,G),o.push(U,V,G)}}}this.setIndex(o),this.setAttribute("position",new Qt(r,3)),this.setAttribute("normal",new Qt(c,3)),this.setAttribute("uv",new Qt(l,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.height,t.capSegments,t.radialSegments,t.heightSegments)}},as=class i extends Ee{constructor(t=1,e=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:e,thetaStart:n,thetaLength:s},e=Math.max(3,e);let a=[],o=[],r=[],c=[],l=new O,h=new Lt;o.push(0,0,0),r.push(0,0,1),c.push(.5,.5);for(let u=0,f=3;u<=e;u++,f+=3){let p=n+u/e*s;l.x=t*Math.cos(p),l.y=t*Math.sin(p),o.push(l.x,l.y,l.z),r.push(0,0,1),h.x=(o[f]/t+1)/2,h.y=(o[f+1]/t+1)/2,c.push(h.x,h.y)}for(let u=1;u<=e;u++)a.push(u,u+1,0);this.setIndex(a),this.setAttribute("position",new Qt(o,3)),this.setAttribute("normal",new Qt(r,3)),this.setAttribute("uv",new Qt(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.segments,t.thetaStart,t.thetaLength)}},je=class i extends Ee{constructor(t=1,e=1,n=1,s=32,a=1,o=!1,r=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:s,heightSegments:a,openEnded:o,thetaStart:r,thetaLength:c};let l=this;s=Math.floor(s),a=Math.floor(a);let h=[],u=[],f=[],p=[],x=0,g=[],m=n/2,d=0;y(),o===!1&&(t>0&&_(!0),e>0&&_(!1)),this.setIndex(h),this.setAttribute("position",new Qt(u,3)),this.setAttribute("normal",new Qt(f,3)),this.setAttribute("uv",new Qt(p,2));function y(){let v=new O,T=new O,A=0,E=(e-t)/n;for(let L=0;L<=a;L++){let w=[],S=L/a,I=S*(e-t)+t;for(let U=0;U<=s;U++){let G=U/s,V=G*c+r,N=Math.sin(V),F=Math.cos(V);T.x=I*N,T.y=-S*n+m,T.z=I*F,u.push(T.x,T.y,T.z),v.set(N,E,F).normalize(),f.push(v.x,v.y,v.z),p.push(G,1-S),w.push(x++)}g.push(w)}for(let L=0;L<s;L++)for(let w=0;w<a;w++){let S=g[w][L],I=g[w+1][L],U=g[w+1][L+1],G=g[w][L+1];(t>0||w!==0)&&(h.push(S,I,G),A+=3),(e>0||w!==a-1)&&(h.push(I,U,G),A+=3)}l.addGroup(d,A,0),d+=A}function _(v){let T=x,A=new Lt,E=new O,L=0,w=v===!0?t:e,S=v===!0?1:-1;for(let U=1;U<=s;U++)u.push(0,m*S,0),f.push(0,S,0),p.push(.5,.5),x++;let I=x;for(let U=0;U<=s;U++){let V=U/s*c+r,N=Math.cos(V),F=Math.sin(V);E.x=w*F,E.y=m*S,E.z=w*N,u.push(E.x,E.y,E.z),f.push(0,S,0),A.x=N*.5+.5,A.y=F*.5*S+.5,p.push(A.x,A.y),x++}for(let U=0;U<s;U++){let G=T+U,V=I+U;v===!0?h.push(V,V+1,G):h.push(V+1,V,G),L+=3}l.addGroup(d,L,v===!0?1:2),d+=L}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},dn=class i extends je{constructor(t=1,e=1,n=32,s=1,a=!1,o=0,r=Math.PI*2){super(0,t,e,n,s,a,o,r),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:n,heightSegments:s,openEnded:a,thetaStart:o,thetaLength:r}}static fromJSON(t){return new i(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Qa=class i extends Ee{constructor(t=[],e=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:s};let a=[],o=[];r(s),l(n),h(),this.setAttribute("position",new Qt(a,3)),this.setAttribute("normal",new Qt(a.slice(),3)),this.setAttribute("uv",new Qt(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function r(y){let _=new O,v=new O,T=new O;for(let A=0;A<e.length;A+=3)p(e[A+0],_),p(e[A+1],v),p(e[A+2],T),c(_,v,T,y)}function c(y,_,v,T){let A=T+1,E=[];for(let L=0;L<=A;L++){E[L]=[];let w=y.clone().lerp(v,L/A),S=_.clone().lerp(v,L/A),I=A-L;for(let U=0;U<=I;U++)U===0&&L===A?E[L][U]=w:E[L][U]=w.clone().lerp(S,U/I)}for(let L=0;L<A;L++)for(let w=0;w<2*(A-L)-1;w++){let S=Math.floor(w/2);w%2===0?(f(E[L][S+1]),f(E[L+1][S]),f(E[L][S])):(f(E[L][S+1]),f(E[L+1][S+1]),f(E[L+1][S]))}}function l(y){let _=new O;for(let v=0;v<a.length;v+=3)_.x=a[v+0],_.y=a[v+1],_.z=a[v+2],_.normalize().multiplyScalar(y),a[v+0]=_.x,a[v+1]=_.y,a[v+2]=_.z}function h(){let y=new O;for(let _=0;_<a.length;_+=3){y.x=a[_+0],y.y=a[_+1],y.z=a[_+2];let v=m(y)/2/Math.PI+.5,T=d(y)/Math.PI+.5;o.push(v,1-T)}x(),u()}function u(){for(let y=0;y<o.length;y+=6){let _=o[y+0],v=o[y+2],T=o[y+4],A=Math.max(_,v,T),E=Math.min(_,v,T);A>.9&&E<.1&&(_<.2&&(o[y+0]+=1),v<.2&&(o[y+2]+=1),T<.2&&(o[y+4]+=1))}}function f(y){a.push(y.x,y.y,y.z)}function p(y,_){let v=y*3;_.x=t[v+0],_.y=t[v+1],_.z=t[v+2]}function x(){let y=new O,_=new O,v=new O,T=new O,A=new Lt,E=new Lt,L=new Lt;for(let w=0,S=0;w<a.length;w+=9,S+=6){y.set(a[w+0],a[w+1],a[w+2]),_.set(a[w+3],a[w+4],a[w+5]),v.set(a[w+6],a[w+7],a[w+8]),A.set(o[S+0],o[S+1]),E.set(o[S+2],o[S+3]),L.set(o[S+4],o[S+5]),T.copy(y).add(_).add(v).divideScalar(3);let I=m(T);g(A,S+0,y,I),g(E,S+2,_,I),g(L,S+4,v,I)}}function g(y,_,v,T){T<0&&y.x===1&&(o[_]=y.x-1),v.x===0&&v.z===0&&(o[_]=T/2/Math.PI+.5)}function m(y){return Math.atan2(y.z,-y.x)}function d(y){return Math.atan2(-y.y,Math.sqrt(y.x*y.x+y.z*y.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.vertices,t.indices,t.radius,t.details)}};var ri=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){console.warn("THREE.Curve: .getPoint() not implemented.")}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,s=this.getPoint(0),a=0;e.push(0);for(let o=1;o<=t;o++)n=this.getPoint(o/t),a+=n.distanceTo(s),e.push(a),s=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let n=this.getLengths(),s=0,a=n.length,o;e?o=e:o=t*n[a-1];let r=0,c=a-1,l;for(;r<=c;)if(s=Math.floor(r+(c-r)/2),l=n[s]-o,l<0)r=s+1;else if(l>0)c=s-1;else{c=s;break}if(s=c,n[s]===o)return s/(a-1);let h=n[s],f=n[s+1]-h,p=(o-h)/f;return(s+p)/(a-1)}getTangent(t,e){let s=t-1e-4,a=t+1e-4;s<0&&(s=0),a>1&&(a=1);let o=this.getPoint(s),r=this.getPoint(a),c=e||(o.isVector2?new Lt:new O);return c.copy(r).sub(o).normalize(),c}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){let n=new O,s=[],a=[],o=[],r=new O,c=new ve;for(let p=0;p<=t;p++){let x=p/t;s[p]=this.getTangentAt(x,new O)}a[0]=new O,o[0]=new O;let l=Number.MAX_VALUE,h=Math.abs(s[0].x),u=Math.abs(s[0].y),f=Math.abs(s[0].z);h<=l&&(l=h,n.set(1,0,0)),u<=l&&(l=u,n.set(0,1,0)),f<=l&&n.set(0,0,1),r.crossVectors(s[0],n).normalize(),a[0].crossVectors(s[0],r),o[0].crossVectors(s[0],a[0]);for(let p=1;p<=t;p++){if(a[p]=a[p-1].clone(),o[p]=o[p-1].clone(),r.crossVectors(s[p-1],s[p]),r.length()>Number.EPSILON){r.normalize();let x=Math.acos(xe(s[p-1].dot(s[p]),-1,1));a[p].applyMatrix4(c.makeRotationAxis(r,x))}o[p].crossVectors(s[p],a[p])}if(e===!0){let p=Math.acos(xe(a[0].dot(a[t]),-1,1));p/=t,s[0].dot(r.crossVectors(a[0],a[t]))>0&&(p=-p);for(let x=1;x<=t;x++)a[x].applyMatrix4(c.makeRotationAxis(s[x],p*x)),o[x].crossVectors(s[x],a[x])}return{tangents:s,normals:a,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}},Zr=class extends ri{constructor(t=0,e=0,n=1,s=1,a=0,o=Math.PI*2,r=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=n,this.yRadius=s,this.aStartAngle=a,this.aEndAngle=o,this.aClockwise=r,this.aRotation=c}getPoint(t,e=new Lt){let n=e,s=Math.PI*2,a=this.aEndAngle-this.aStartAngle,o=Math.abs(a)<Number.EPSILON;for(;a<0;)a+=s;for(;a>s;)a-=s;a<Number.EPSILON&&(o?a=0:a=s),this.aClockwise===!0&&!o&&(a===s?a=-s:a=a-s);let r=this.aStartAngle+t*a,c=this.aX+this.xRadius*Math.cos(r),l=this.aY+this.yRadius*Math.sin(r);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),f=c-this.aX,p=l-this.aY;c=f*h-p*u+this.aX,l=f*u+p*h+this.aY}return n.set(c,l)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){let t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}},_c=class extends Zr{constructor(t,e,n,s,a,o){super(t,e,n,n,s,a,o),this.isArcCurve=!0,this.type="ArcCurve"}};function yu(){let i=0,t=0,e=0,n=0;function s(a,o,r,c){i=a,t=r,e=-3*a+3*o-2*r-c,n=2*a-2*o+r+c}return{initCatmullRom:function(a,o,r,c,l){s(o,r,l*(r-a),l*(c-o))},initNonuniformCatmullRom:function(a,o,r,c,l,h,u){let f=(o-a)/l-(r-a)/(l+h)+(r-o)/h,p=(r-o)/h-(c-o)/(h+u)+(c-r)/u;f*=h,p*=h,s(o,r,f,p)},calc:function(a){let o=a*a,r=o*a;return i+t*a+e*o+n*r}}}var ac=new O,Bh=new yu,Oh=new yu,kh=new yu,Jr=class extends ri{constructor(t=[],e=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=s}getPoint(t,e=new O){let n=e,s=this.points,a=s.length,o=(a-(this.closed?0:1))*t,r=Math.floor(o),c=o-r;this.closed?r+=r>0?0:(Math.floor(Math.abs(r)/a)+1)*a:c===0&&r===a-1&&(r=a-2,c=1);let l,h;this.closed||r>0?l=s[(r-1)%a]:(ac.subVectors(s[0],s[1]).add(s[0]),l=ac);let u=s[r%a],f=s[(r+1)%a];if(this.closed||r+2<a?h=s[(r+2)%a]:(ac.subVectors(s[a-1],s[a-2]).add(s[a-1]),h=ac),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,x=Math.pow(l.distanceToSquared(u),p),g=Math.pow(u.distanceToSquared(f),p),m=Math.pow(f.distanceToSquared(h),p);g<1e-4&&(g=1),x<1e-4&&(x=g),m<1e-4&&(m=g),Bh.initNonuniformCatmullRom(l.x,u.x,f.x,h.x,x,g,m),Oh.initNonuniformCatmullRom(l.y,u.y,f.y,h.y,x,g,m),kh.initNonuniformCatmullRom(l.z,u.z,f.z,h.z,x,g,m)}else this.curveType==="catmullrom"&&(Bh.initCatmullRom(l.x,u.x,f.x,h.x,this.tension),Oh.initCatmullRom(l.y,u.y,f.y,h.y,this.tension),kh.initCatmullRom(l.z,u.z,f.z,h.z,this.tension));return n.set(Bh.calc(c),Oh.calc(c),kh.calc(c)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(s.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let s=this.points[e];t.points.push(s.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(new O().fromArray(s))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};function Df(i,t,e,n,s){let a=(n-t)*.5,o=(s-e)*.5,r=i*i,c=i*r;return(2*e-2*n+a+o)*c+(-3*e+3*n-2*a-o)*r+a*i+e}function w0(i,t){let e=1-i;return e*e*t}function S0(i,t){return 2*(1-i)*i*t}function T0(i,t){return i*i*t}function Na(i,t,e,n){return w0(i,t)+S0(i,e)+T0(i,n)}function A0(i,t){let e=1-i;return e*e*e*t}function E0(i,t){let e=1-i;return 3*e*e*i*t}function C0(i,t){return 3*(1-i)*i*i*t}function R0(i,t){return i*i*i*t}function Fa(i,t,e,n,s){return A0(i,t)+E0(i,e)+C0(i,n)+R0(i,s)}var to=class extends ri{constructor(t=new Lt,e=new Lt,n=new Lt,s=new Lt){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new Lt){let n=e,s=this.v0,a=this.v1,o=this.v2,r=this.v3;return n.set(Fa(t,s.x,a.x,o.x,r.x),Fa(t,s.y,a.y,o.y,r.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},Mc=class extends ri{constructor(t=new O,e=new O,n=new O,s=new O){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new O){let n=e,s=this.v0,a=this.v1,o=this.v2,r=this.v3;return n.set(Fa(t,s.x,a.x,o.x,r.x),Fa(t,s.y,a.y,o.y,r.y),Fa(t,s.z,a.z,o.z,r.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},eo=class extends ri{constructor(t=new Lt,e=new Lt){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new Lt){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new Lt){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},bc=class extends ri{constructor(t=new O,e=new O){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new O){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new O){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},no=class extends ri{constructor(t=new Lt,e=new Lt,n=new Lt){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new Lt){let n=e,s=this.v0,a=this.v1,o=this.v2;return n.set(Na(t,s.x,a.x,o.x),Na(t,s.y,a.y,o.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},io=class extends ri{constructor(t=new O,e=new O,n=new O){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new O){let n=e,s=this.v0,a=this.v1,o=this.v2;return n.set(Na(t,s.x,a.x,o.x),Na(t,s.y,a.y,o.y),Na(t,s.z,a.z,o.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},so=class extends ri{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new Lt){let n=e,s=this.points,a=(s.length-1)*t,o=Math.floor(a),r=a-o,c=s[o===0?o:o-1],l=s[o],h=s[o>s.length-2?s.length-1:o+1],u=s[o>s.length-3?s.length-1:o+2];return n.set(Df(r,c.x,l.x,h.x,u.x),Df(r,c.y,l.y,h.y,u.y)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(s.clone())}return this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let s=this.points[e];t.points.push(s.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(new Lt().fromArray(s))}return this}},wc=Object.freeze({__proto__:null,ArcCurve:_c,CatmullRomCurve3:Jr,CubicBezierCurve:to,CubicBezierCurve3:Mc,EllipseCurve:Zr,LineCurve:eo,LineCurve3:bc,QuadraticBezierCurve:no,QuadraticBezierCurve3:io,SplineCurve:so}),Sc=class extends ri{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(t){this.curves.push(t)}closePath(){let t=this.curves[0].getPoint(0),e=this.curves[this.curves.length-1].getPoint(1);if(!t.equals(e)){let n=t.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new wc[n](e,t))}return this}getPoint(t,e){let n=t*this.getLength(),s=this.getCurveLengths(),a=0;for(;a<s.length;){if(s[a]>=n){let o=s[a]-n,r=this.curves[a],c=r.getLength(),l=c===0?0:1-o/c;return r.getPointAt(l,e)}a++}return null}getLength(){let t=this.getCurveLengths();return t[t.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let t=[],e=0;for(let n=0,s=this.curves.length;n<s;n++)e+=this.curves[n].getLength(),t.push(e);return this.cacheLengths=t,t}getSpacedPoints(t=40){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return this.autoClose&&e.push(e[0]),e}getPoints(t=12){let e=[],n;for(let s=0,a=this.curves;s<a.length;s++){let o=a[s],r=o.isEllipseCurve?t*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?t*o.points.length:t,c=o.getPoints(r);for(let l=0;l<c.length;l++){let h=c[l];n&&n.equals(h)||(e.push(h),n=h)}}return this.autoClose&&e.length>1&&!e[e.length-1].equals(e[0])&&e.push(e[0]),e}copy(t){super.copy(t),this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){let s=t.curves[e];this.curves.push(s.clone())}return this.autoClose=t.autoClose,this}toJSON(){let t=super.toJSON();t.autoClose=this.autoClose,t.curves=[];for(let e=0,n=this.curves.length;e<n;e++){let s=this.curves[e];t.curves.push(s.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.autoClose=t.autoClose,this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){let s=t.curves[e];this.curves.push(new wc[s.type]().fromJSON(s))}return this}},ro=class extends Sc{constructor(t){super(),this.type="Path",this.currentPoint=new Lt,t&&this.setFromPoints(t)}setFromPoints(t){this.moveTo(t[0].x,t[0].y);for(let e=1,n=t.length;e<n;e++)this.lineTo(t[e].x,t[e].y);return this}moveTo(t,e){return this.currentPoint.set(t,e),this}lineTo(t,e){let n=new eo(this.currentPoint.clone(),new Lt(t,e));return this.curves.push(n),this.currentPoint.set(t,e),this}quadraticCurveTo(t,e,n,s){let a=new no(this.currentPoint.clone(),new Lt(t,e),new Lt(n,s));return this.curves.push(a),this.currentPoint.set(n,s),this}bezierCurveTo(t,e,n,s,a,o){let r=new to(this.currentPoint.clone(),new Lt(t,e),new Lt(n,s),new Lt(a,o));return this.curves.push(r),this.currentPoint.set(a,o),this}splineThru(t){let e=[this.currentPoint.clone()].concat(t),n=new so(e);return this.curves.push(n),this.currentPoint.copy(t[t.length-1]),this}arc(t,e,n,s,a,o){let r=this.currentPoint.x,c=this.currentPoint.y;return this.absarc(t+r,e+c,n,s,a,o),this}absarc(t,e,n,s,a,o){return this.absellipse(t,e,n,n,s,a,o),this}ellipse(t,e,n,s,a,o,r,c){let l=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(t+l,e+h,n,s,a,o,r,c),this}absellipse(t,e,n,s,a,o,r,c){let l=new Zr(t,e,n,s,a,o,r,c);if(this.curves.length>0){let u=l.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(l);let h=l.getPoint(1);return this.currentPoint.copy(h),this}copy(t){return super.copy(t),this.currentPoint.copy(t.currentPoint),this}toJSON(){let t=super.toJSON();return t.currentPoint=this.currentPoint.toArray(),t}fromJSON(t){return super.fromJSON(t),this.currentPoint.fromArray(t.currentPoint),this}},Ls=class extends ro{constructor(t){super(t),this.uuid=hr(),this.type="Shape",this.holes=[]}getPointsHoles(t){let e=[];for(let n=0,s=this.holes.length;n<s;n++)e[n]=this.holes[n].getPoints(t);return e}extractPoints(t){return{shape:this.getPoints(t),holes:this.getPointsHoles(t)}}copy(t){super.copy(t),this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){let s=t.holes[e];this.holes.push(s.clone())}return this}toJSON(){let t=super.toJSON();t.uuid=this.uuid,t.holes=[];for(let e=0,n=this.holes.length;e<n;e++){let s=this.holes[e];t.holes.push(s.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.uuid=t.uuid,this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){let s=t.holes[e];this.holes.push(new ro().fromJSON(s))}return this}};function I0(i,t,e=2){let n=t&&t.length,s=n?t[0]*e:i.length,a=Ed(i,0,s,e,!0),o=[];if(!a||a.next===a.prev)return o;let r,c,l;if(n&&(a=N0(i,t,a,e)),i.length>80*e){r=1/0,c=1/0;let h=-1/0,u=-1/0;for(let f=e;f<s;f+=e){let p=i[f],x=i[f+1];p<r&&(r=p),x<c&&(c=x),p>h&&(h=p),x>u&&(u=x)}l=Math.max(h-r,u-c),l=l!==0?32767/l:0}return ao(a,o,e,r,c,l,0),o}function Ed(i,t,e,n,s){let a;if(s===q0(i,t,e,n)>0)for(let o=t;o<e;o+=n)a=Uf(o/n|0,i[o],i[o+1],a);else for(let o=e-n;o>=t;o-=n)a=Uf(o/n|0,i[o],i[o+1],a);return a&&Kr(a,a.next)&&(co(a),a=a.next),a}function er(i,t){if(!i)return i;t||(t=i);let e=i,n;do if(n=!1,!e.steiner&&(Kr(e,e.next)||rn(e.prev,e,e.next)===0)){if(co(e),e=t=e.prev,e===e.next)break;n=!0}else e=e.next;while(n||e!==t);return t}function ao(i,t,e,n,s,a,o){if(!i)return;!o&&a&&k0(i,n,s,a);let r=i;for(;i.prev!==i.next;){let c=i.prev,l=i.next;if(a?L0(i,n,s,a):P0(i)){t.push(c.i,i.i,l.i),co(i),i=l.next,r=l.next;continue}if(i=l,i===r){o?o===1?(i=D0(er(i),t),ao(i,t,e,n,s,a,2)):o===2&&U0(i,t,e,n,s,a):ao(er(i),t,e,n,s,a,1);break}}}function P0(i){let t=i.prev,e=i,n=i.next;if(rn(t,e,n)>=0)return!1;let s=t.x,a=e.x,o=n.x,r=t.y,c=e.y,l=n.y,h=Math.min(s,a,o),u=Math.min(r,c,l),f=Math.max(s,a,o),p=Math.max(r,c,l),x=n.next;for(;x!==t;){if(x.x>=h&&x.x<=f&&x.y>=u&&x.y<=p&&Ua(s,r,a,c,o,l,x.x,x.y)&&rn(x.prev,x,x.next)>=0)return!1;x=x.next}return!0}function L0(i,t,e,n){let s=i.prev,a=i,o=i.next;if(rn(s,a,o)>=0)return!1;let r=s.x,c=a.x,l=o.x,h=s.y,u=a.y,f=o.y,p=Math.min(r,c,l),x=Math.min(h,u,f),g=Math.max(r,c,l),m=Math.max(h,u,f),d=$h(p,x,t,e,n),y=$h(g,m,t,e,n),_=i.prevZ,v=i.nextZ;for(;_&&_.z>=d&&v&&v.z<=y;){if(_.x>=p&&_.x<=g&&_.y>=x&&_.y<=m&&_!==s&&_!==o&&Ua(r,h,c,u,l,f,_.x,_.y)&&rn(_.prev,_,_.next)>=0||(_=_.prevZ,v.x>=p&&v.x<=g&&v.y>=x&&v.y<=m&&v!==s&&v!==o&&Ua(r,h,c,u,l,f,v.x,v.y)&&rn(v.prev,v,v.next)>=0))return!1;v=v.nextZ}for(;_&&_.z>=d;){if(_.x>=p&&_.x<=g&&_.y>=x&&_.y<=m&&_!==s&&_!==o&&Ua(r,h,c,u,l,f,_.x,_.y)&&rn(_.prev,_,_.next)>=0)return!1;_=_.prevZ}for(;v&&v.z<=y;){if(v.x>=p&&v.x<=g&&v.y>=x&&v.y<=m&&v!==s&&v!==o&&Ua(r,h,c,u,l,f,v.x,v.y)&&rn(v.prev,v,v.next)>=0)return!1;v=v.nextZ}return!0}function D0(i,t){let e=i;do{let n=e.prev,s=e.next.next;!Kr(n,s)&&Rd(n,e,e.next,s)&&oo(n,s)&&oo(s,n)&&(t.push(n.i,e.i,s.i),co(e),co(e.next),e=i=s),e=e.next}while(e!==i);return er(e)}function U0(i,t,e,n,s,a){let o=i;do{let r=o.next.next;for(;r!==o.prev;){if(o.i!==r.i&&H0(o,r)){let c=Id(o,r);o=er(o,o.next),c=er(c,c.next),ao(o,t,e,n,s,a,0),ao(c,t,e,n,s,a,0);return}r=r.next}o=o.next}while(o!==i)}function N0(i,t,e,n){let s=[];for(let a=0,o=t.length;a<o;a++){let r=t[a]*n,c=a<o-1?t[a+1]*n:i.length,l=Ed(i,r,c,n,!1);l===l.next&&(l.steiner=!0),s.push(G0(l))}s.sort(F0);for(let a=0;a<s.length;a++)e=z0(s[a],e);return e}function F0(i,t){let e=i.x-t.x;if(e===0&&(e=i.y-t.y,e===0)){let n=(i.next.y-i.y)/(i.next.x-i.x),s=(t.next.y-t.y)/(t.next.x-t.x);e=n-s}return e}function z0(i,t){let e=B0(i,t);if(!e)return t;let n=Id(e,i);return er(n,n.next),er(e,e.next)}function B0(i,t){let e=t,n=i.x,s=i.y,a=-1/0,o;if(Kr(i,e))return e;do{if(Kr(i,e.next))return e.next;if(s<=e.y&&s>=e.next.y&&e.next.y!==e.y){let u=e.x+(s-e.y)*(e.next.x-e.x)/(e.next.y-e.y);if(u<=n&&u>a&&(a=u,o=e.x<e.next.x?e:e.next,u===n))return o}e=e.next}while(e!==t);if(!o)return null;let r=o,c=o.x,l=o.y,h=1/0;e=o;do{if(n>=e.x&&e.x>=c&&n!==e.x&&Cd(s<l?n:a,s,c,l,s<l?a:n,s,e.x,e.y)){let u=Math.abs(s-e.y)/(n-e.x);oo(e,i)&&(u<h||u===h&&(e.x>o.x||e.x===o.x&&O0(o,e)))&&(o=e,h=u)}e=e.next}while(e!==r);return o}function O0(i,t){return rn(i.prev,i,t.prev)<0&&rn(t.next,i,i.next)<0}function k0(i,t,e,n){let s=i;do s.z===0&&(s.z=$h(s.x,s.y,t,e,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,V0(s)}function V0(i){let t,e=1;do{let n=i,s;i=null;let a=null;for(t=0;n;){t++;let o=n,r=0;for(let l=0;l<e&&(r++,o=o.nextZ,!!o);l++);let c=e;for(;r>0||c>0&&o;)r!==0&&(c===0||!o||n.z<=o.z)?(s=n,n=n.nextZ,r--):(s=o,o=o.nextZ,c--),a?a.nextZ=s:i=s,s.prevZ=a,a=s;n=o}a.nextZ=null,e*=2}while(t>1);return i}function $h(i,t,e,n,s){return i=(i-e)*s|0,t=(t-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,i|t<<1}function G0(i){let t=i,e=i;do(t.x<e.x||t.x===e.x&&t.y<e.y)&&(e=t),t=t.next;while(t!==i);return e}function Cd(i,t,e,n,s,a,o,r){return(s-o)*(t-r)>=(i-o)*(a-r)&&(i-o)*(n-r)>=(e-o)*(t-r)&&(e-o)*(a-r)>=(s-o)*(n-r)}function Ua(i,t,e,n,s,a,o,r){return!(i===o&&t===r)&&Cd(i,t,e,n,s,a,o,r)}function H0(i,t){return i.next.i!==t.i&&i.prev.i!==t.i&&!W0(i,t)&&(oo(i,t)&&oo(t,i)&&X0(i,t)&&(rn(i.prev,i,t.prev)||rn(i,t.prev,t))||Kr(i,t)&&rn(i.prev,i,i.next)>0&&rn(t.prev,t,t.next)>0)}function rn(i,t,e){return(t.y-i.y)*(e.x-t.x)-(t.x-i.x)*(e.y-t.y)}function Kr(i,t){return i.x===t.x&&i.y===t.y}function Rd(i,t,e,n){let s=cc(rn(i,t,e)),a=cc(rn(i,t,n)),o=cc(rn(e,n,i)),r=cc(rn(e,n,t));return!!(s!==a&&o!==r||s===0&&oc(i,e,t)||a===0&&oc(i,n,t)||o===0&&oc(e,i,n)||r===0&&oc(e,t,n))}function oc(i,t,e){return t.x<=Math.max(i.x,e.x)&&t.x>=Math.min(i.x,e.x)&&t.y<=Math.max(i.y,e.y)&&t.y>=Math.min(i.y,e.y)}function cc(i){return i>0?1:i<0?-1:0}function W0(i,t){let e=i;do{if(e.i!==i.i&&e.next.i!==i.i&&e.i!==t.i&&e.next.i!==t.i&&Rd(e,e.next,i,t))return!0;e=e.next}while(e!==i);return!1}function oo(i,t){return rn(i.prev,i,i.next)<0?rn(i,t,i.next)>=0&&rn(i,i.prev,t)>=0:rn(i,t,i.prev)<0||rn(i,i.next,t)<0}function X0(i,t){let e=i,n=!1,s=(i.x+t.x)/2,a=(i.y+t.y)/2;do e.y>a!=e.next.y>a&&e.next.y!==e.y&&s<(e.next.x-e.x)*(a-e.y)/(e.next.y-e.y)+e.x&&(n=!n),e=e.next;while(e!==i);return n}function Id(i,t){let e=Zh(i.i,i.x,i.y),n=Zh(t.i,t.x,t.y),s=i.next,a=t.prev;return i.next=t,t.prev=i,e.next=s,s.prev=e,n.next=e,e.prev=n,a.next=n,n.prev=a,n}function Uf(i,t,e,n){let s=Zh(i,t,e);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function co(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function Zh(i,t,e){return{i,x:t,y:e,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function q0(i,t,e,n){let s=0;for(let a=t,o=e-n;a<e;a+=n)s+=(i[o]-i[a])*(i[a+1]+i[o+1]),o=a;return s}var Jh=class{static triangulate(t,e,n=2){return I0(t,e,n)}},Ks=class i{static area(t){let e=t.length,n=0;for(let s=e-1,a=0;a<e;s=a++)n+=t[s].x*t[a].y-t[a].x*t[s].y;return n*.5}static isClockWise(t){return i.area(t)<0}static triangulateShape(t,e){let n=[],s=[],a=[];Nf(t),Ff(n,t);let o=t.length;e.forEach(Nf);for(let c=0;c<e.length;c++)s.push(o),o+=e[c].length,Ff(n,e[c]);let r=Jh.triangulate(n,s);for(let c=0;c<r.length;c+=3)a.push(r.slice(c,c+3));return a}};function Nf(i){let t=i.length;t>2&&i[t-1].equals(i[0])&&i.pop()}function Ff(i,t){for(let e=0;e<t.length;e++)i.push(t[e].x),i.push(t[e].y)}var nr=class i extends Ee{constructor(t=new Ls([new Lt(.5,.5),new Lt(-.5,.5),new Lt(-.5,-.5),new Lt(.5,-.5)]),e={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:t,options:e},t=Array.isArray(t)?t:[t];let n=this,s=[],a=[];for(let r=0,c=t.length;r<c;r++){let l=t[r];o(l)}this.setAttribute("position",new Qt(s,3)),this.setAttribute("uv",new Qt(a,2)),this.computeVertexNormals();function o(r){let c=[],l=e.curveSegments!==void 0?e.curveSegments:12,h=e.steps!==void 0?e.steps:1,u=e.depth!==void 0?e.depth:1,f=e.bevelEnabled!==void 0?e.bevelEnabled:!0,p=e.bevelThickness!==void 0?e.bevelThickness:.2,x=e.bevelSize!==void 0?e.bevelSize:p-.1,g=e.bevelOffset!==void 0?e.bevelOffset:0,m=e.bevelSegments!==void 0?e.bevelSegments:3,d=e.extrudePath,y=e.UVGenerator!==void 0?e.UVGenerator:Y0,_,v=!1,T,A,E,L;d&&(_=d.getSpacedPoints(h),v=!0,f=!1,T=d.computeFrenetFrames(h,!1),A=new O,E=new O,L=new O),f||(m=0,p=0,x=0,g=0);let w=r.extractPoints(l),S=w.shape,I=w.holes;if(!Ks.isClockWise(S)){S=S.reverse();for(let R=0,z=I.length;R<z;R++){let W=I[R];Ks.isClockWise(W)&&(I[R]=W.reverse())}}function G(R){let W=10000000000000001e-36,j=R[0];for(let ut=1;ut<=R.length;ut++){let lt=ut%R.length,Mt=R[lt],Wt=Mt.x-j.x,J=Mt.y-j.y,C=Wt*Wt+J*J,b=Math.max(Math.abs(Mt.x),Math.abs(Mt.y),Math.abs(j.x),Math.abs(j.y)),B=W*b*b;if(C<=B){R.splice(lt,1),ut--;continue}j=Mt}}G(S),I.forEach(G);let V=I.length,N=S;for(let R=0;R<V;R++){let z=I[R];S=S.concat(z)}function F(R,z,W){return z||console.error("THREE.ExtrudeGeometry: vec does not exist"),R.clone().addScaledVector(z,W)}let K=S.length;function $(R,z,W){let j,ut,lt,Mt=R.x-z.x,Wt=R.y-z.y,J=W.x-R.x,C=W.y-R.y,b=Mt*Mt+Wt*Wt,B=Mt*C-Wt*J;if(Math.abs(B)>Number.EPSILON){let tt=Math.sqrt(b),ot=Math.sqrt(J*J+C*C),nt=z.x-Wt/tt,Et=z.y+Mt/tt,mt=W.x-C/ot,Rt=W.y+J/ot,gt=((mt-nt)*C-(Rt-Et)*J)/(Mt*C-Wt*J);j=nt+Mt*gt-R.x,ut=Et+Wt*gt-R.y;let pt=j*j+ut*ut;if(pt<=2)return new Lt(j,ut);lt=Math.sqrt(pt/2)}else{let tt=!1;Mt>Number.EPSILON?J>Number.EPSILON&&(tt=!0):Mt<-Number.EPSILON?J<-Number.EPSILON&&(tt=!0):Math.sign(Wt)===Math.sign(C)&&(tt=!0),tt?(j=-Wt,ut=Mt,lt=Math.sqrt(b)):(j=Mt,ut=Wt,lt=Math.sqrt(b/2))}return new Lt(j/lt,ut/lt)}let H=[];for(let R=0,z=N.length,W=z-1,j=R+1;R<z;R++,W++,j++)W===z&&(W=0),j===z&&(j=0),H[R]=$(N[R],N[W],N[j]);let dt=[],bt,Vt=H.concat();for(let R=0,z=V;R<z;R++){let W=I[R];bt=[];for(let j=0,ut=W.length,lt=ut-1,Mt=j+1;j<ut;j++,lt++,Mt++)lt===ut&&(lt=0),Mt===ut&&(Mt=0),bt[j]=$(W[j],W[lt],W[Mt]);dt.push(bt),Vt=Vt.concat(bt)}let Zt;if(m===0)Zt=Ks.triangulateShape(N,I);else{let R=[],z=[];for(let W=0;W<m;W++){let j=W/m,ut=p*Math.cos(j*Math.PI/2),lt=x*Math.sin(j*Math.PI/2)+g;for(let Mt=0,Wt=N.length;Mt<Wt;Mt++){let J=F(N[Mt],H[Mt],lt);vt(J.x,J.y,-ut),j===0&&R.push(J)}for(let Mt=0,Wt=V;Mt<Wt;Mt++){let J=I[Mt];bt=dt[Mt];let C=[];for(let b=0,B=J.length;b<B;b++){let tt=F(J[b],bt[b],lt);vt(tt.x,tt.y,-ut),j===0&&C.push(tt)}j===0&&z.push(C)}}Zt=Ks.triangulateShape(R,z)}let Yt=Zt.length,fe=x+g;for(let R=0;R<K;R++){let z=f?F(S[R],Vt[R],fe):S[R];v?(E.copy(T.normals[0]).multiplyScalar(z.x),A.copy(T.binormals[0]).multiplyScalar(z.y),L.copy(_[0]).add(E).add(A),vt(L.x,L.y,L.z)):vt(z.x,z.y,0)}for(let R=1;R<=h;R++)for(let z=0;z<K;z++){let W=f?F(S[z],Vt[z],fe):S[z];v?(E.copy(T.normals[R]).multiplyScalar(W.x),A.copy(T.binormals[R]).multiplyScalar(W.y),L.copy(_[R]).add(E).add(A),vt(L.x,L.y,L.z)):vt(W.x,W.y,u/h*R)}for(let R=m-1;R>=0;R--){let z=R/m,W=p*Math.cos(z*Math.PI/2),j=x*Math.sin(z*Math.PI/2)+g;for(let ut=0,lt=N.length;ut<lt;ut++){let Mt=F(N[ut],H[ut],j);vt(Mt.x,Mt.y,u+W)}for(let ut=0,lt=I.length;ut<lt;ut++){let Mt=I[ut];bt=dt[ut];for(let Wt=0,J=Mt.length;Wt<J;Wt++){let C=F(Mt[Wt],bt[Wt],j);v?vt(C.x,C.y+_[h-1].y,_[h-1].x+W):vt(C.x,C.y,u+W)}}}Q(),st();function Q(){let R=s.length/3;if(f){let z=0,W=K*z;for(let j=0;j<Yt;j++){let ut=Zt[j];zt(ut[2]+W,ut[1]+W,ut[0]+W)}z=h+m*2,W=K*z;for(let j=0;j<Yt;j++){let ut=Zt[j];zt(ut[0]+W,ut[1]+W,ut[2]+W)}}else{for(let z=0;z<Yt;z++){let W=Zt[z];zt(W[2],W[1],W[0])}for(let z=0;z<Yt;z++){let W=Zt[z];zt(W[0]+K*h,W[1]+K*h,W[2]+K*h)}}n.addGroup(R,s.length/3-R,0)}function st(){let R=s.length/3,z=0;_t(N,z),z+=N.length;for(let W=0,j=I.length;W<j;W++){let ut=I[W];_t(ut,z),z+=ut.length}n.addGroup(R,s.length/3-R,1)}function _t(R,z){let W=R.length;for(;--W>=0;){let j=W,ut=W-1;ut<0&&(ut=R.length-1);for(let lt=0,Mt=h+m*2;lt<Mt;lt++){let Wt=K*lt,J=K*(lt+1),C=z+j+Wt,b=z+ut+Wt,B=z+ut+J,tt=z+j+J;jt(C,b,B,tt)}}}function vt(R,z,W){c.push(R),c.push(z),c.push(W)}function zt(R,z,W){Re(R),Re(z),Re(W);let j=s.length/3,ut=y.generateTopUV(n,s,j-3,j-2,j-1);k(ut[0]),k(ut[1]),k(ut[2])}function jt(R,z,W,j){Re(R),Re(z),Re(j),Re(z),Re(W),Re(j);let ut=s.length/3,lt=y.generateSideWallUV(n,s,ut-6,ut-3,ut-2,ut-1);k(lt[0]),k(lt[1]),k(lt[3]),k(lt[1]),k(lt[2]),k(lt[3])}function Re(R){s.push(c[R*3+0]),s.push(c[R*3+1]),s.push(c[R*3+2])}function k(R){a.push(R.x),a.push(R.y)}}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON(),e=this.parameters.shapes,n=this.parameters.options;return $0(e,n,t)}static fromJSON(t,e){let n=[];for(let a=0,o=t.shapes.length;a<o;a++){let r=e[t.shapes[a]];n.push(r)}let s=t.options.extrudePath;return s!==void 0&&(t.options.extrudePath=new wc[s.type]().fromJSON(s)),new i(n,t.options)}},Y0={generateTopUV:function(i,t,e,n,s){let a=t[e*3],o=t[e*3+1],r=t[n*3],c=t[n*3+1],l=t[s*3],h=t[s*3+1];return[new Lt(a,o),new Lt(r,c),new Lt(l,h)]},generateSideWallUV:function(i,t,e,n,s,a){let o=t[e*3],r=t[e*3+1],c=t[e*3+2],l=t[n*3],h=t[n*3+1],u=t[n*3+2],f=t[s*3],p=t[s*3+1],x=t[s*3+2],g=t[a*3],m=t[a*3+1],d=t[a*3+2];return Math.abs(r-h)<Math.abs(o-l)?[new Lt(o,1-c),new Lt(l,1-u),new Lt(f,1-x),new Lt(g,1-d)]:[new Lt(r,1-c),new Lt(h,1-u),new Lt(p,1-x),new Lt(m,1-d)]}};function $0(i,t,e){if(e.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){let a=i[n];e.shapes.push(a.uuid)}else e.shapes.push(i.uuid);return e.options=Object.assign({},t),t.extrudePath!==void 0&&(e.options.extrudePath=t.extrudePath.toJSON()),e}var ir=class i extends Qa{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,s=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],a=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,a,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}},lo=class i extends Ee{constructor(t=[new Lt(0,-.5),new Lt(.5,0),new Lt(0,.5)],e=12,n=0,s=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:t,segments:e,phiStart:n,phiLength:s},e=Math.floor(e),s=xe(s,0,Math.PI*2);let a=[],o=[],r=[],c=[],l=[],h=1/e,u=new O,f=new Lt,p=new O,x=new O,g=new O,m=0,d=0;for(let y=0;y<=t.length-1;y++)switch(y){case 0:m=t[y+1].x-t[y].x,d=t[y+1].y-t[y].y,p.x=d*1,p.y=-m,p.z=d*0,g.copy(p),p.normalize(),c.push(p.x,p.y,p.z);break;case t.length-1:c.push(g.x,g.y,g.z);break;default:m=t[y+1].x-t[y].x,d=t[y+1].y-t[y].y,p.x=d*1,p.y=-m,p.z=d*0,x.copy(p),p.x+=g.x,p.y+=g.y,p.z+=g.z,p.normalize(),c.push(p.x,p.y,p.z),g.copy(x)}for(let y=0;y<=e;y++){let _=n+y*h*s,v=Math.sin(_),T=Math.cos(_);for(let A=0;A<=t.length-1;A++){u.x=t[A].x*v,u.y=t[A].y,u.z=t[A].x*T,o.push(u.x,u.y,u.z),f.x=y/e,f.y=A/(t.length-1),r.push(f.x,f.y);let E=c[3*A+0]*v,L=c[3*A+1],w=c[3*A+0]*T;l.push(E,L,w)}}for(let y=0;y<e;y++)for(let _=0;_<t.length-1;_++){let v=_+y*t.length,T=v,A=v+t.length,E=v+t.length+1,L=v+1;a.push(T,A,L),a.push(E,L,A)}this.setIndex(a),this.setAttribute("position",new Qt(o,3)),this.setAttribute("uv",new Qt(r,2)),this.setAttribute("normal",new Qt(l,3))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.points,t.segments,t.phiStart,t.phiLength)}},sr=class i extends Qa{constructor(t=1,e=0){let n=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],s=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(n,s,t,e),this.type="OctahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}},qn=class i extends Ee{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let a=t/2,o=e/2,r=Math.floor(n),c=Math.floor(s),l=r+1,h=c+1,u=t/r,f=e/c,p=[],x=[],g=[],m=[];for(let d=0;d<h;d++){let y=d*f-o;for(let _=0;_<l;_++){let v=_*u-a;x.push(v,-y,0),g.push(0,0,1),m.push(_/r),m.push(1-d/c)}}for(let d=0;d<c;d++)for(let y=0;y<r;y++){let _=y+l*d,v=y+l*(d+1),T=y+1+l*(d+1),A=y+1+l*d;p.push(_,v,A),p.push(v,T,A)}this.setIndex(p),this.setAttribute("position",new Qt(x,3)),this.setAttribute("normal",new Qt(g,3)),this.setAttribute("uv",new Qt(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}},Ci=class i extends Ee{constructor(t=.5,e=1,n=32,s=1,a=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:e,thetaSegments:n,phiSegments:s,thetaStart:a,thetaLength:o},n=Math.max(3,n),s=Math.max(1,s);let r=[],c=[],l=[],h=[],u=t,f=(e-t)/s,p=new O,x=new Lt;for(let g=0;g<=s;g++){for(let m=0;m<=n;m++){let d=a+m/n*o;p.x=u*Math.cos(d),p.y=u*Math.sin(d),c.push(p.x,p.y,p.z),l.push(0,0,1),x.x=(p.x/e+1)/2,x.y=(p.y/e+1)/2,h.push(x.x,x.y)}u+=f}for(let g=0;g<s;g++){let m=g*(n+1);for(let d=0;d<n;d++){let y=d+m,_=y,v=y+n+1,T=y+n+2,A=y+1;r.push(_,v,A),r.push(v,T,A)}}this.setIndex(r),this.setAttribute("position",new Qt(c,3)),this.setAttribute("normal",new Qt(l,3)),this.setAttribute("uv",new Qt(h,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}};var Ze=class i extends Ee{constructor(t=1,e=32,n=16,s=0,a=Math.PI*2,o=0,r=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:s,phiLength:a,thetaStart:o,thetaLength:r},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));let c=Math.min(o+r,Math.PI),l=0,h=[],u=new O,f=new O,p=[],x=[],g=[],m=[];for(let d=0;d<=n;d++){let y=[],_=d/n,v=0;d===0&&o===0?v=.5/e:d===n&&c===Math.PI&&(v=-.5/e);for(let T=0;T<=e;T++){let A=T/e;u.x=-t*Math.cos(s+A*a)*Math.sin(o+_*r),u.y=t*Math.cos(o+_*r),u.z=t*Math.sin(s+A*a)*Math.sin(o+_*r),x.push(u.x,u.y,u.z),f.copy(u).normalize(),g.push(f.x,f.y,f.z),m.push(A+v,1-_),y.push(l++)}h.push(y)}for(let d=0;d<n;d++)for(let y=0;y<e;y++){let _=h[d][y+1],v=h[d][y],T=h[d+1][y],A=h[d+1][y+1];(d!==0||o>0)&&p.push(_,v,A),(d!==n-1||c<Math.PI)&&p.push(v,T,A)}this.setIndex(p),this.setAttribute("position",new Qt(x,3)),this.setAttribute("normal",new Qt(g,3)),this.setAttribute("uv",new Qt(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};var ho=class i extends Ee{constructor(t=1,e=.4,n=12,s=48,a=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:s,arc:a},n=Math.floor(n),s=Math.floor(s);let o=[],r=[],c=[],l=[],h=new O,u=new O,f=new O;for(let p=0;p<=n;p++)for(let x=0;x<=s;x++){let g=x/s*a,m=p/n*Math.PI*2;u.x=(t+e*Math.cos(m))*Math.cos(g),u.y=(t+e*Math.cos(m))*Math.sin(g),u.z=e*Math.sin(m),r.push(u.x,u.y,u.z),h.x=t*Math.cos(g),h.y=t*Math.sin(g),f.subVectors(u,h).normalize(),c.push(f.x,f.y,f.z),l.push(x/s),l.push(p/n)}for(let p=1;p<=n;p++)for(let x=1;x<=s;x++){let g=(s+1)*p+x-1,m=(s+1)*(p-1)+x-1,d=(s+1)*(p-1)+x,y=(s+1)*p+x;o.push(g,m,y),o.push(m,d,y)}this.setIndex(o),this.setAttribute("position",new Qt(r,3)),this.setAttribute("normal",new Qt(c,3)),this.setAttribute("uv",new Qt(l,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc)}};var uo=class i extends Ee{constructor(t=new io(new O(-1,-1,0),new O(-1,1,0),new O(1,1,0)),e=64,n=1,s=8,a=!1){super(),this.type="TubeGeometry",this.parameters={path:t,tubularSegments:e,radius:n,radialSegments:s,closed:a};let o=t.computeFrenetFrames(e,a);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let r=new O,c=new O,l=new Lt,h=new O,u=[],f=[],p=[],x=[];g(),this.setIndex(x),this.setAttribute("position",new Qt(u,3)),this.setAttribute("normal",new Qt(f,3)),this.setAttribute("uv",new Qt(p,2));function g(){for(let _=0;_<e;_++)m(_);m(a===!1?e:0),y(),d()}function m(_){h=t.getPointAt(_/e,h);let v=o.normals[_],T=o.binormals[_];for(let A=0;A<=s;A++){let E=A/s*Math.PI*2,L=Math.sin(E),w=-Math.cos(E);c.x=w*v.x+L*T.x,c.y=w*v.y+L*T.y,c.z=w*v.z+L*T.z,c.normalize(),f.push(c.x,c.y,c.z),r.x=h.x+n*c.x,r.y=h.y+n*c.y,r.z=h.z+n*c.z,u.push(r.x,r.y,r.z)}}function d(){for(let _=1;_<=e;_++)for(let v=1;v<=s;v++){let T=(s+1)*(_-1)+(v-1),A=(s+1)*_+(v-1),E=(s+1)*_+v,L=(s+1)*(_-1)+v;x.push(T,A,L),x.push(A,E,L)}}function y(){for(let _=0;_<=e;_++)for(let v=0;v<=s;v++)l.x=_/e,l.y=v/s,p.push(l.x,l.y)}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON();return t.path=this.parameters.path.toJSON(),t}static fromJSON(t){return new i(new wc[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}};var gi=class extends Rs{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new te(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new te(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=du,this.normalScale=new Lt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new An,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};var Tc=class extends Rs{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=dd,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Ac=class extends Rs{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function lc(i,t){return!i||i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function Z0(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}var rr=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],a=e[n-1];n:{t:{let o;e:{i:if(!(t<s)){for(let r=n+2;;){if(s===void 0){if(t<a)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===r)break;if(a=s,s=e[++n],t<s)break t}o=e.length;break e}if(!(t>=a)){let r=e[1];t<r&&(n=2,a=r);for(let c=n-2;;){if(a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(s=a,a=e[--n-1],t>=a)break t}o=n,n=0;break e}break n}for(;n<o;){let r=n+o>>>1;t<e[r]?o=r:n=r+1}if(s=e[n],a=e[n-1],a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,a,s)}return this.interpolate_(n,a,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,a=t*s;for(let o=0;o!==s;++o)e[o]=n[a+o];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},Ec=class extends rr{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Hh,endingEnd:Hh}}intervalChanged_(t,e,n){let s=this.parameterPositions,a=t-2,o=t+1,r=s[a],c=s[o];if(r===void 0)switch(this.getSettings_().endingStart){case Wh:a=t,r=2*e-n;break;case Xh:a=s.length-2,r=e+s[a]-s[a+1];break;default:a=t,r=n}if(c===void 0)switch(this.getSettings_().endingEnd){case Wh:o=t,c=2*n-e;break;case Xh:o=1,c=n+s[1]-s[0];break;default:o=t-1,c=e}let l=(n-e)*.5,h=this.valueSize;this._weightPrev=l/(e-r),this._weightNext=l/(c-n),this._offsetPrev=a*h,this._offsetNext=o*h}interpolate_(t,e,n,s){let a=this.resultBuffer,o=this.sampleValues,r=this.valueSize,c=t*r,l=c-r,h=this._offsetPrev,u=this._offsetNext,f=this._weightPrev,p=this._weightNext,x=(n-e)/(s-e),g=x*x,m=g*x,d=-f*m+2*f*g-f*x,y=(1+f)*m+(-1.5-2*f)*g+(-.5+f)*x+1,_=(-1-p)*m+(1.5+p)*g+.5*x,v=p*m-p*g;for(let T=0;T!==r;++T)a[T]=d*o[h+T]+y*o[l+T]+_*o[c+T]+v*o[u+T];return a}},Cc=class extends rr{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let a=this.resultBuffer,o=this.sampleValues,r=this.valueSize,c=t*r,l=c-r,h=(n-e)/(s-e),u=1-h;for(let f=0;f!==r;++f)a[f]=o[l+f]*u+o[c+f]*h;return a}},Rc=class extends rr{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},ai=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=lc(e,this.TimeBufferType),this.values=lc(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:lc(t.times,Array),values:lc(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s)}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Rc(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Cc(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Ec(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case za:e=this.InterpolantFactoryMethodDiscrete;break;case dc:e=this.InterpolantFactoryMethodLinear;break;case hc:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return za;case this.InterpolantFactoryMethodLinear:return dc;case this.InterpolantFactoryMethodSmooth:return hc}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t}return this}trim(t,e){let n=this.times,s=n.length,a=0,o=s-1;for(;a!==s&&n[a]<t;)++a;for(;o!==-1&&n[o]>e;)--o;if(++o,a!==0||o!==s){a>=o&&(o=Math.max(o,1),a=o-1);let r=this.getValueSize();this.times=n.slice(a,o),this.values=this.values.slice(a*r,o*r)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,a=n.length;a===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let r=0;r!==a;r++){let c=n[r];if(typeof c=="number"&&isNaN(c)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,r,c),t=!1;break}if(o!==null&&o>c){console.error("THREE.KeyframeTrack: Out of order keys.",this,r,c,o),t=!1;break}o=c}if(s!==void 0&&Z0(s))for(let r=0,c=s.length;r!==c;++r){let l=s[r];if(isNaN(l)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,r,l),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===hc,a=t.length-1,o=1;for(let r=1;r<a;++r){let c=!1,l=t[r],h=t[r+1];if(l!==h&&(r!==1||l!==t[0]))if(s)c=!0;else{let u=r*n,f=u-n,p=u+n;for(let x=0;x!==n;++x){let g=e[u+x];if(g!==e[f+x]||g!==e[p+x]){c=!0;break}}}if(c){if(r!==o){t[o]=t[r];let u=r*n,f=o*n;for(let p=0;p!==n;++p)e[f+p]=e[u+p]}++o}}if(a>0){t[o]=t[a];for(let r=a*n,c=o*n,l=0;l!==n;++l)e[c+l]=e[r+l];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}};ai.prototype.ValueTypeName="";ai.prototype.TimeBufferType=Float32Array;ai.prototype.ValueBufferType=Float32Array;ai.prototype.DefaultInterpolation=dc;var Ds=class extends ai{constructor(t,e,n){super(t,e,n)}};Ds.prototype.ValueTypeName="bool";Ds.prototype.ValueBufferType=Array;Ds.prototype.DefaultInterpolation=za;Ds.prototype.InterpolantFactoryMethodLinear=void 0;Ds.prototype.InterpolantFactoryMethodSmooth=void 0;var Ic=class extends ai{constructor(t,e,n,s){super(t,e,n,s)}};Ic.prototype.ValueTypeName="color";var Pc=class extends ai{constructor(t,e,n,s){super(t,e,n,s)}};Pc.prototype.ValueTypeName="number";var Lc=class extends rr{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let a=this.resultBuffer,o=this.sampleValues,r=this.valueSize,c=(n-e)/(s-e),l=t*r;for(let h=l+r;l!==h;l+=4)Tn.slerpFlat(a,0,o,l-r,o,l,c);return a}},fo=class extends ai{constructor(t,e,n,s){super(t,e,n,s)}InterpolantFactoryMethodLinear(t){return new Lc(this.times,this.values,this.getValueSize(),t)}};fo.prototype.ValueTypeName="quaternion";fo.prototype.InterpolantFactoryMethodSmooth=void 0;var Us=class extends ai{constructor(t,e,n){super(t,e,n)}};Us.prototype.ValueTypeName="string";Us.prototype.ValueBufferType=Array;Us.prototype.DefaultInterpolation=za;Us.prototype.InterpolantFactoryMethodLinear=void 0;Us.prototype.InterpolantFactoryMethodSmooth=void 0;var Dc=class extends ai{constructor(t,e,n,s){super(t,e,n,s)}};Dc.prototype.ValueTypeName="vector";var Uc=class{constructor(t,e,n){let s=this,a=!1,o=0,r=0,c,l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.abortController=new AbortController,this.itemStart=function(h){r++,a===!1&&s.onStart!==void 0&&s.onStart(h,o,r),a=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,r),o===r&&(a=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=l.length;u<f;u+=2){let p=l[u],x=l[u+1];if(p.global&&(p.lastIndex=0),p.test(h))return x}return null},this.abort=function(){return this.abortController.abort(),this.abortController=new AbortController,this}}},Pd=new Uc,Nc=class{constructor(t){this.manager=t!==void 0?t:Pd,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,a){n.load(t,s,e,a)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}abort(){return this}};Nc.DEFAULT_MATERIAL_NAME="__DEFAULT";var po=class extends Ke{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new te(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}},ar=class extends po{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Ke.DEFAULT_UP),this.updateMatrix(),this.groundColor=new te(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}},Vh=new ve,zf=new O,Bf=new O,Kh=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Lt(512,512),this.mapType=Ri,this.map=null,this.mapPass=null,this.matrix=new ve,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new $r,this._frameExtents=new Lt(1,1),this._viewportCount=1,this._viewports=[new Ue(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera,n=this.matrix;zf.setFromMatrixPosition(t.matrixWorld),e.position.copy(zf),Bf.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(Bf),e.updateMatrixWorld(),Vh.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Vh,e.coordinateSystem,e.reversedDepth),e.reversedDepth?n.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Vh)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}};var or=class extends Xa{constructor(t=-1,e=1,n=1,s=-1,a=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=a,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,a,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=a,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,a=n-t,o=n+t,r=s+e,c=s-e;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;a+=l*this.view.offsetX,o=a+l*this.view.width,r-=h*this.view.offsetY,c=r-h*this.view.height}this.projectionMatrix.makeOrthographic(a,o,r,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},jh=class extends Kh{constructor(){super(new or(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Ns=class extends po{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ke.DEFAULT_UP),this.updateMatrix(),this.target=new Ke,this.shadow=new jh}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}};var Fs=class extends Ee{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}};var Fc=class extends Mn{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t}};var _u="\\[\\]\\.:\\/",J0=new RegExp("["+_u+"]","g"),Mu="[^"+_u+"]",K0="[^"+_u.replace("\\.","")+"]",j0=/((?:WC+[\/:])*)/.source.replace("WC",Mu),Q0=/(WCOD+)?/.source.replace("WCOD",K0),tm=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Mu),em=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Mu),nm=new RegExp("^"+j0+Q0+tm+em+"$"),im=["material","materials","bones","map"],Qh=class{constructor(t,e,n){let s=n||$e.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,a=n.length;s!==a;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},$e=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(J0,"")}static parseTrackName(t){let e=nm.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let a=n.nodeName.substring(s+1);im.indexOf(a)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=a)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(a){for(let o=0;o<a.length;o++){let r=a[o];if(r.name===e||r.uuid===e)return r;let c=n(r.children);if(c)return c}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,a=n.length;s!==a;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,a=n.length;s!==a;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,a=n.length;s!==a;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,a=n.length;s!==a;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,a=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=e.objectIndex;switch(n){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===l){l=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(l!==void 0){if(t[l]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[l]}}let o=t[s];if(o===void 0){let l=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",t);return}let r=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?r=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(r=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][r]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};$e.Composite=Qh;$e.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};$e.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};$e.prototype.GetterByBindingType=[$e.prototype._getValue_direct,$e.prototype._getValue_array,$e.prototype._getValue_arrayElement,$e.prototype._getValue_toArray];$e.prototype.SetterByBindingTypeAndVersioning=[[$e.prototype._setValue_direct,$e.prototype._setValue_direct_setNeedsUpdate,$e.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[$e.prototype._setValue_array,$e.prototype._setValue_array_setNeedsUpdate,$e.prototype._setValue_array_setMatrixWorldNeedsUpdate],[$e.prototype._setValue_arrayElement,$e.prototype._setValue_arrayElement_setNeedsUpdate,$e.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[$e.prototype._setValue_fromArray,$e.prototype._setValue_fromArray_setNeedsUpdate,$e.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Py=new Float32Array(1);function bu(i,t,e,n){let s=sm(n);switch(e){case hu:return i*t;case ea:return i*t/s.components*s.byteLength;case Qc:return i*t/s.components*s.byteLength;case fu:return i*t*2/s.components*s.byteLength;case tl:return i*t*2/s.components*s.byteLength;case uu:return i*t*3/s.components*s.byteLength;case Dn:return i*t*4/s.components*s.byteLength;case el:return i*t*4/s.components*s.byteLength;case yo:case _o:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Mo:case bo:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case il:case rl:return Math.max(i,16)*Math.max(t,8)/4;case nl:case sl:return Math.max(i,8)*Math.max(t,8)/2;case al:case ol:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case cl:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case ll:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case hl:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case ul:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case fl:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case dl:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case pl:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case ml:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case gl:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case xl:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case vl:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case yl:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case _l:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case Ml:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case bl:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case wl:case Sl:case Tl:return Math.ceil(i/4)*Math.ceil(t/4)*16;case Al:case El:return Math.ceil(i/4)*Math.ceil(t/4)*8;case Cl:case Rl:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function sm(i){switch(i){case Ri:case au:return{byteLength:1,components:1};case jr:case ou:case Bi:return{byteLength:2,components:1};case Kc:case jc:return{byteLength:2,components:4};case zs:case Jc:case Yn:return{byteLength:4,components:1};case cu:case lu:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:zc}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=zc);function ep(){let i=null,t=!1,e=null,n=null;function s(a,o){e(a,o),n=i.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(a){e=a},setContext:function(a){i=a}}}function rm(i){let t=new WeakMap;function e(r,c){let l=r.array,h=r.usage,u=l.byteLength,f=i.createBuffer();i.bindBuffer(c,f),i.bufferData(c,l,h),r.onUploadCallback();let p;if(l instanceof Float32Array)p=i.FLOAT;else if(typeof Float16Array<"u"&&l instanceof Float16Array)p=i.HALF_FLOAT;else if(l instanceof Uint16Array)r.isFloat16BufferAttribute?p=i.HALF_FLOAT:p=i.UNSIGNED_SHORT;else if(l instanceof Int16Array)p=i.SHORT;else if(l instanceof Uint32Array)p=i.UNSIGNED_INT;else if(l instanceof Int32Array)p=i.INT;else if(l instanceof Int8Array)p=i.BYTE;else if(l instanceof Uint8Array)p=i.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)p=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:p,bytesPerElement:l.BYTES_PER_ELEMENT,version:r.version,size:u}}function n(r,c,l){let h=c.array,u=c.updateRanges;if(i.bindBuffer(l,r),u.length===0)i.bufferSubData(l,0,h);else{u.sort((p,x)=>p.start-x.start);let f=0;for(let p=1;p<u.length;p++){let x=u[f],g=u[p];g.start<=x.start+x.count+1?x.count=Math.max(x.count,g.start+g.count-x.start):(++f,u[f]=g)}u.length=f+1;for(let p=0,x=u.length;p<x;p++){let g=u[p];i.bufferSubData(l,g.start*h.BYTES_PER_ELEMENT,h,g.start,g.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(r){return r.isInterleavedBufferAttribute&&(r=r.data),t.get(r)}function a(r){r.isInterleavedBufferAttribute&&(r=r.data);let c=t.get(r);c&&(i.deleteBuffer(c.buffer),t.delete(r))}function o(r,c){if(r.isInterleavedBufferAttribute&&(r=r.data),r.isGLBufferAttribute){let h=t.get(r);(!h||h.version<r.version)&&t.set(r,{buffer:r.buffer,type:r.type,bytesPerElement:r.elementSize,version:r.version});return}let l=t.get(r);if(l===void 0)t.set(r,e(r,c));else if(l.version<r.version){if(l.size!==r.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,r,c),l.version=r.version}}return{get:s,remove:a,update:o}}var am=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,om=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,cm=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,lm=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,hm=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,um=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,fm=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,dm=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,pm=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,mm=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,gm=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,xm=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,vm=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,ym=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,_m=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Mm=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,bm=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,wm=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Sm=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Tm=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Am=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Em=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Cm=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,Rm=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Im=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,Pm=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,Lm=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Dm=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Um=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Nm=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Fm="gl_FragColor = linearToOutputTexel( gl_FragColor );",zm=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Bm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,Om=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,km=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Vm=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Gm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Hm=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Wm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Xm=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,qm=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Ym=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,$m=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Zm=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Jm=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Km=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,jm=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,Qm=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,tg=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,eg=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,ng=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,ig=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,sg=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,rg=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,ag=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,og=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,cg=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,lg=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,hg=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,ug=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,fg=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,dg=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,pg=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,mg=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,gg=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,xg=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,vg=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,yg=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,_g=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Mg=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,bg=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,wg=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Sg=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Tg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Ag=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Eg=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Cg=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Rg=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Ig=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Pg=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Lg=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Dg=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Ug=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Ng=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Fg=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,zg=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Bg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Og=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,kg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Vg=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		float depth = unpackRGBAToDepth( texture2D( depths, uv ) );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			return step( depth, compare );
		#else
			return step( compare, depth );
		#endif
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow( sampler2D shadow, vec2 uv, float compare ) {
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			float hard_shadow = step( distribution.x, compare );
		#else
			float hard_shadow = step( compare, distribution.x );
		#endif
		if ( hard_shadow != 1.0 ) {
			float distance = compare - distribution.x;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,Gg=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Hg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Wg=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Xg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,qg=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Yg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,$g=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Zg=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Jg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Kg=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,jg=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Qg=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,t1=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,e1=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,n1=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,i1=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,s1=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,r1=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,a1=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,o1=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,c1=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,l1=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,h1=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,u1=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,f1=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,d1=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,p1=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,m1=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,g1=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,x1=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,v1=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,y1=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,_1=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,M1=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,b1=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,w1=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,S1=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,T1=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,A1=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,E1=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,C1=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,R1=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,I1=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,P1=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,L1=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,D1=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,U1=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,N1=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,F1=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,z1=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,B1=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,me={alphahash_fragment:am,alphahash_pars_fragment:om,alphamap_fragment:cm,alphamap_pars_fragment:lm,alphatest_fragment:hm,alphatest_pars_fragment:um,aomap_fragment:fm,aomap_pars_fragment:dm,batching_pars_vertex:pm,batching_vertex:mm,begin_vertex:gm,beginnormal_vertex:xm,bsdfs:vm,iridescence_fragment:ym,bumpmap_pars_fragment:_m,clipping_planes_fragment:Mm,clipping_planes_pars_fragment:bm,clipping_planes_pars_vertex:wm,clipping_planes_vertex:Sm,color_fragment:Tm,color_pars_fragment:Am,color_pars_vertex:Em,color_vertex:Cm,common:Rm,cube_uv_reflection_fragment:Im,defaultnormal_vertex:Pm,displacementmap_pars_vertex:Lm,displacementmap_vertex:Dm,emissivemap_fragment:Um,emissivemap_pars_fragment:Nm,colorspace_fragment:Fm,colorspace_pars_fragment:zm,envmap_fragment:Bm,envmap_common_pars_fragment:Om,envmap_pars_fragment:km,envmap_pars_vertex:Vm,envmap_physical_pars_fragment:jm,envmap_vertex:Gm,fog_vertex:Hm,fog_pars_vertex:Wm,fog_fragment:Xm,fog_pars_fragment:qm,gradientmap_pars_fragment:Ym,lightmap_pars_fragment:$m,lights_lambert_fragment:Zm,lights_lambert_pars_fragment:Jm,lights_pars_begin:Km,lights_toon_fragment:Qm,lights_toon_pars_fragment:tg,lights_phong_fragment:eg,lights_phong_pars_fragment:ng,lights_physical_fragment:ig,lights_physical_pars_fragment:sg,lights_fragment_begin:rg,lights_fragment_maps:ag,lights_fragment_end:og,logdepthbuf_fragment:cg,logdepthbuf_pars_fragment:lg,logdepthbuf_pars_vertex:hg,logdepthbuf_vertex:ug,map_fragment:fg,map_pars_fragment:dg,map_particle_fragment:pg,map_particle_pars_fragment:mg,metalnessmap_fragment:gg,metalnessmap_pars_fragment:xg,morphinstance_vertex:vg,morphcolor_vertex:yg,morphnormal_vertex:_g,morphtarget_pars_vertex:Mg,morphtarget_vertex:bg,normal_fragment_begin:wg,normal_fragment_maps:Sg,normal_pars_fragment:Tg,normal_pars_vertex:Ag,normal_vertex:Eg,normalmap_pars_fragment:Cg,clearcoat_normal_fragment_begin:Rg,clearcoat_normal_fragment_maps:Ig,clearcoat_pars_fragment:Pg,iridescence_pars_fragment:Lg,opaque_fragment:Dg,packing:Ug,premultiplied_alpha_fragment:Ng,project_vertex:Fg,dithering_fragment:zg,dithering_pars_fragment:Bg,roughnessmap_fragment:Og,roughnessmap_pars_fragment:kg,shadowmap_pars_fragment:Vg,shadowmap_pars_vertex:Gg,shadowmap_vertex:Hg,shadowmask_pars_fragment:Wg,skinbase_vertex:Xg,skinning_pars_vertex:qg,skinning_vertex:Yg,skinnormal_vertex:$g,specularmap_fragment:Zg,specularmap_pars_fragment:Jg,tonemapping_fragment:Kg,tonemapping_pars_fragment:jg,transmission_fragment:Qg,transmission_pars_fragment:t1,uv_pars_fragment:e1,uv_pars_vertex:n1,uv_vertex:i1,worldpos_vertex:s1,background_vert:r1,background_frag:a1,backgroundCube_vert:o1,backgroundCube_frag:c1,cube_vert:l1,cube_frag:h1,depth_vert:u1,depth_frag:f1,distanceRGBA_vert:d1,distanceRGBA_frag:p1,equirect_vert:m1,equirect_frag:g1,linedashed_vert:x1,linedashed_frag:v1,meshbasic_vert:y1,meshbasic_frag:_1,meshlambert_vert:M1,meshlambert_frag:b1,meshmatcap_vert:w1,meshmatcap_frag:S1,meshnormal_vert:T1,meshnormal_frag:A1,meshphong_vert:E1,meshphong_frag:C1,meshphysical_vert:R1,meshphysical_frag:I1,meshtoon_vert:P1,meshtoon_frag:L1,points_vert:D1,points_frag:U1,shadow_vert:N1,shadow_frag:F1,sprite_vert:z1,sprite_frag:B1},kt={common:{diffuse:{value:new te(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new de},alphaMap:{value:null},alphaMapTransform:{value:new de},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new de}},envmap:{envMap:{value:null},envMapRotation:{value:new de},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new de}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new de}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new de},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new de},normalScale:{value:new Lt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new de},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new de}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new de}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new de}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new te(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new te(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new de},alphaTest:{value:0},uvTransform:{value:new de}},sprite:{diffuse:{value:new te(16777215)},opacity:{value:1},center:{value:new Lt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new de},alphaMap:{value:null},alphaMapTransform:{value:new de},alphaTest:{value:0}}},Oi={basic:{uniforms:Un([kt.common,kt.specularmap,kt.envmap,kt.aomap,kt.lightmap,kt.fog]),vertexShader:me.meshbasic_vert,fragmentShader:me.meshbasic_frag},lambert:{uniforms:Un([kt.common,kt.specularmap,kt.envmap,kt.aomap,kt.lightmap,kt.emissivemap,kt.bumpmap,kt.normalmap,kt.displacementmap,kt.fog,kt.lights,{emissive:{value:new te(0)}}]),vertexShader:me.meshlambert_vert,fragmentShader:me.meshlambert_frag},phong:{uniforms:Un([kt.common,kt.specularmap,kt.envmap,kt.aomap,kt.lightmap,kt.emissivemap,kt.bumpmap,kt.normalmap,kt.displacementmap,kt.fog,kt.lights,{emissive:{value:new te(0)},specular:{value:new te(1118481)},shininess:{value:30}}]),vertexShader:me.meshphong_vert,fragmentShader:me.meshphong_frag},standard:{uniforms:Un([kt.common,kt.envmap,kt.aomap,kt.lightmap,kt.emissivemap,kt.bumpmap,kt.normalmap,kt.displacementmap,kt.roughnessmap,kt.metalnessmap,kt.fog,kt.lights,{emissive:{value:new te(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:me.meshphysical_vert,fragmentShader:me.meshphysical_frag},toon:{uniforms:Un([kt.common,kt.aomap,kt.lightmap,kt.emissivemap,kt.bumpmap,kt.normalmap,kt.displacementmap,kt.gradientmap,kt.fog,kt.lights,{emissive:{value:new te(0)}}]),vertexShader:me.meshtoon_vert,fragmentShader:me.meshtoon_frag},matcap:{uniforms:Un([kt.common,kt.bumpmap,kt.normalmap,kt.displacementmap,kt.fog,{matcap:{value:null}}]),vertexShader:me.meshmatcap_vert,fragmentShader:me.meshmatcap_frag},points:{uniforms:Un([kt.points,kt.fog]),vertexShader:me.points_vert,fragmentShader:me.points_frag},dashed:{uniforms:Un([kt.common,kt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:me.linedashed_vert,fragmentShader:me.linedashed_frag},depth:{uniforms:Un([kt.common,kt.displacementmap]),vertexShader:me.depth_vert,fragmentShader:me.depth_frag},normal:{uniforms:Un([kt.common,kt.bumpmap,kt.normalmap,kt.displacementmap,{opacity:{value:1}}]),vertexShader:me.meshnormal_vert,fragmentShader:me.meshnormal_frag},sprite:{uniforms:Un([kt.sprite,kt.fog]),vertexShader:me.sprite_vert,fragmentShader:me.sprite_frag},background:{uniforms:{uvTransform:{value:new de},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:me.background_vert,fragmentShader:me.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new de}},vertexShader:me.backgroundCube_vert,fragmentShader:me.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:me.cube_vert,fragmentShader:me.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:me.equirect_vert,fragmentShader:me.equirect_frag},distanceRGBA:{uniforms:Un([kt.common,kt.displacementmap,{referencePosition:{value:new O},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:me.distanceRGBA_vert,fragmentShader:me.distanceRGBA_frag},shadow:{uniforms:Un([kt.lights,kt.fog,{color:{value:new te(0)},opacity:{value:1}}]),vertexShader:me.shadow_vert,fragmentShader:me.shadow_frag}};Oi.physical={uniforms:Un([Oi.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new de},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new de},clearcoatNormalScale:{value:new Lt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new de},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new de},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new de},sheen:{value:0},sheenColor:{value:new te(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new de},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new de},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new de},transmissionSamplerSize:{value:new Lt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new de},attenuationDistance:{value:0},attenuationColor:{value:new te(0)},specularColor:{value:new te(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new de},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new de},anisotropyVector:{value:new Lt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new de}}]),vertexShader:me.meshphysical_vert,fragmentShader:me.meshphysical_frag};var Il={r:0,b:0,g:0},fr=new An,O1=new ve;function k1(i,t,e,n,s,a,o){let r=new te(0),c=a===!0?0:1,l,h,u=null,f=0,p=null;function x(_){let v=_.isScene===!0?_.background:null;return v&&v.isTexture&&(v=(_.backgroundBlurriness>0?e:t).get(v)),v}function g(_){let v=!1,T=x(_);T===null?d(r,c):T&&T.isColor&&(d(T,1),v=!0);let A=i.xr.getEnvironmentBlendMode();A==="additive"?n.buffers.color.setClear(0,0,0,1,o):A==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(i.autoClear||v)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function m(_,v){let T=x(v);T&&(T.isCubeTexture||T.mapping===xo)?(h===void 0&&(h=new $t(new Is(1,1,1),new on({name:"BackgroundCubeMaterial",uniforms:ur(Oi.backgroundCube.uniforms),vertexShader:Oi.backgroundCube.vertexShader,fragmentShader:Oi.backgroundCube.fragmentShader,side:pn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(A,E,L){this.matrixWorld.copyPosition(L.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),fr.copy(v.backgroundRotation),fr.x*=-1,fr.y*=-1,fr.z*=-1,T.isCubeTexture&&T.isRenderTargetTexture===!1&&(fr.y*=-1,fr.z*=-1),h.material.uniforms.envMap.value=T,h.material.uniforms.flipEnvMap.value=T.isCubeTexture&&T.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=v.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(O1.makeRotationFromEuler(fr)),h.material.toneMapped=Ie.getTransfer(T.colorSpace)!==Fe,(u!==T||f!==T.version||p!==i.toneMapping)&&(h.material.needsUpdate=!0,u=T,f=T.version,p=i.toneMapping),h.layers.enableAll(),_.unshift(h,h.geometry,h.material,0,0,null)):T&&T.isTexture&&(l===void 0&&(l=new $t(new qn(2,2),new on({name:"BackgroundMaterial",uniforms:ur(Oi.background.uniforms),vertexShader:Oi.background.vertexShader,fragmentShader:Oi.background.fragmentShader,side:ts,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=T,l.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,l.material.toneMapped=Ie.getTransfer(T.colorSpace)!==Fe,T.matrixAutoUpdate===!0&&T.updateMatrix(),l.material.uniforms.uvTransform.value.copy(T.matrix),(u!==T||f!==T.version||p!==i.toneMapping)&&(l.material.needsUpdate=!0,u=T,f=T.version,p=i.toneMapping),l.layers.enableAll(),_.unshift(l,l.geometry,l.material,0,0,null))}function d(_,v){_.getRGB(Il,vu(i)),n.buffers.color.setClear(Il.r,Il.g,Il.b,v,o)}function y(){h!==void 0&&(h.geometry.dispose(),h.material.dispose(),h=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return r},setClearColor:function(_,v=1){r.set(_),c=v,d(r,c)},getClearAlpha:function(){return c},setClearAlpha:function(_){c=_,d(r,c)},render:g,addToRenderList:m,dispose:y}}function V1(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=f(null),a=s,o=!1;function r(S,I,U,G,V){let N=!1,F=u(G,U,I);a!==F&&(a=F,l(a.object)),N=p(S,G,U,V),N&&x(S,G,U,V),V!==null&&t.update(V,i.ELEMENT_ARRAY_BUFFER),(N||o)&&(o=!1,v(S,I,U,G),V!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(V).buffer))}function c(){return i.createVertexArray()}function l(S){return i.bindVertexArray(S)}function h(S){return i.deleteVertexArray(S)}function u(S,I,U){let G=U.wireframe===!0,V=n[S.id];V===void 0&&(V={},n[S.id]=V);let N=V[I.id];N===void 0&&(N={},V[I.id]=N);let F=N[G];return F===void 0&&(F=f(c()),N[G]=F),F}function f(S){let I=[],U=[],G=[];for(let V=0;V<e;V++)I[V]=0,U[V]=0,G[V]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:I,enabledAttributes:U,attributeDivisors:G,object:S,attributes:{},index:null}}function p(S,I,U,G){let V=a.attributes,N=I.attributes,F=0,K=U.getAttributes();for(let $ in K)if(K[$].location>=0){let dt=V[$],bt=N[$];if(bt===void 0&&($==="instanceMatrix"&&S.instanceMatrix&&(bt=S.instanceMatrix),$==="instanceColor"&&S.instanceColor&&(bt=S.instanceColor)),dt===void 0||dt.attribute!==bt||bt&&dt.data!==bt.data)return!0;F++}return a.attributesNum!==F||a.index!==G}function x(S,I,U,G){let V={},N=I.attributes,F=0,K=U.getAttributes();for(let $ in K)if(K[$].location>=0){let dt=N[$];dt===void 0&&($==="instanceMatrix"&&S.instanceMatrix&&(dt=S.instanceMatrix),$==="instanceColor"&&S.instanceColor&&(dt=S.instanceColor));let bt={};bt.attribute=dt,dt&&dt.data&&(bt.data=dt.data),V[$]=bt,F++}a.attributes=V,a.attributesNum=F,a.index=G}function g(){let S=a.newAttributes;for(let I=0,U=S.length;I<U;I++)S[I]=0}function m(S){d(S,0)}function d(S,I){let U=a.newAttributes,G=a.enabledAttributes,V=a.attributeDivisors;U[S]=1,G[S]===0&&(i.enableVertexAttribArray(S),G[S]=1),V[S]!==I&&(i.vertexAttribDivisor(S,I),V[S]=I)}function y(){let S=a.newAttributes,I=a.enabledAttributes;for(let U=0,G=I.length;U<G;U++)I[U]!==S[U]&&(i.disableVertexAttribArray(U),I[U]=0)}function _(S,I,U,G,V,N,F){F===!0?i.vertexAttribIPointer(S,I,U,V,N):i.vertexAttribPointer(S,I,U,G,V,N)}function v(S,I,U,G){g();let V=G.attributes,N=U.getAttributes(),F=I.defaultAttributeValues;for(let K in N){let $=N[K];if($.location>=0){let H=V[K];if(H===void 0&&(K==="instanceMatrix"&&S.instanceMatrix&&(H=S.instanceMatrix),K==="instanceColor"&&S.instanceColor&&(H=S.instanceColor)),H!==void 0){let dt=H.normalized,bt=H.itemSize,Vt=t.get(H);if(Vt===void 0)continue;let Zt=Vt.buffer,Yt=Vt.type,fe=Vt.bytesPerElement,Q=Yt===i.INT||Yt===i.UNSIGNED_INT||H.gpuType===Jc;if(H.isInterleavedBufferAttribute){let st=H.data,_t=st.stride,vt=H.offset;if(st.isInstancedInterleavedBuffer){for(let zt=0;zt<$.locationSize;zt++)d($.location+zt,st.meshPerAttribute);S.isInstancedMesh!==!0&&G._maxInstanceCount===void 0&&(G._maxInstanceCount=st.meshPerAttribute*st.count)}else for(let zt=0;zt<$.locationSize;zt++)m($.location+zt);i.bindBuffer(i.ARRAY_BUFFER,Zt);for(let zt=0;zt<$.locationSize;zt++)_($.location+zt,bt/$.locationSize,Yt,dt,_t*fe,(vt+bt/$.locationSize*zt)*fe,Q)}else{if(H.isInstancedBufferAttribute){for(let st=0;st<$.locationSize;st++)d($.location+st,H.meshPerAttribute);S.isInstancedMesh!==!0&&G._maxInstanceCount===void 0&&(G._maxInstanceCount=H.meshPerAttribute*H.count)}else for(let st=0;st<$.locationSize;st++)m($.location+st);i.bindBuffer(i.ARRAY_BUFFER,Zt);for(let st=0;st<$.locationSize;st++)_($.location+st,bt/$.locationSize,Yt,dt,bt*fe,bt/$.locationSize*st*fe,Q)}}else if(F!==void 0){let dt=F[K];if(dt!==void 0)switch(dt.length){case 2:i.vertexAttrib2fv($.location,dt);break;case 3:i.vertexAttrib3fv($.location,dt);break;case 4:i.vertexAttrib4fv($.location,dt);break;default:i.vertexAttrib1fv($.location,dt)}}}}y()}function T(){L();for(let S in n){let I=n[S];for(let U in I){let G=I[U];for(let V in G)h(G[V].object),delete G[V];delete I[U]}delete n[S]}}function A(S){if(n[S.id]===void 0)return;let I=n[S.id];for(let U in I){let G=I[U];for(let V in G)h(G[V].object),delete G[V];delete I[U]}delete n[S.id]}function E(S){for(let I in n){let U=n[I];if(U[S.id]===void 0)continue;let G=U[S.id];for(let V in G)h(G[V].object),delete G[V];delete U[S.id]}}function L(){w(),o=!0,a!==s&&(a=s,l(a.object))}function w(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:r,reset:L,resetDefaultState:w,dispose:T,releaseStatesOfGeometry:A,releaseStatesOfProgram:E,initAttributes:g,enableAttribute:m,disableUnusedAttributes:y}}function G1(i,t,e){let n;function s(l){n=l}function a(l,h){i.drawArrays(n,l,h),e.update(h,n,1)}function o(l,h,u){u!==0&&(i.drawArraysInstanced(n,l,h,u),e.update(h,n,u))}function r(l,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,h,0,u);let p=0;for(let x=0;x<u;x++)p+=h[x];e.update(p,n,1)}function c(l,h,u,f){if(u===0)return;let p=t.get("WEBGL_multi_draw");if(p===null)for(let x=0;x<l.length;x++)o(l[x],h[x],f[x]);else{p.multiDrawArraysInstancedWEBGL(n,l,0,h,0,f,0,u);let x=0;for(let g=0;g<u;g++)x+=h[g]*f[g];e.update(x,n,1)}}this.setMode=s,this.render=a,this.renderInstances=o,this.renderMultiDraw=r,this.renderMultiDrawInstances=c}function H1(i,t,e,n){let s;function a(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let E=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(E.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(E){return!(E!==Dn&&n.convert(E)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function r(E){let L=E===Bi&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(E!==Ri&&n.convert(E)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&E!==Yn&&!L)}function c(E){if(E==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";E="mediump"}return E==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=e.precision!==void 0?e.precision:"highp",h=c(l);h!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let u=e.logarithmicDepthBuffer===!0,f=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),p=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),x=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),d=i.getParameter(i.MAX_VERTEX_ATTRIBS),y=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),_=i.getParameter(i.MAX_VARYING_VECTORS),v=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),T=x>0,A=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:r,precision:l,logarithmicDepthBuffer:u,reversedDepthBuffer:f,maxTextures:p,maxVertexTextures:x,maxTextureSize:g,maxCubemapSize:m,maxAttributes:d,maxVertexUniforms:y,maxVaryings:_,maxFragmentUniforms:v,vertexTextures:T,maxSamples:A}}function W1(i){let t=this,e=null,n=0,s=!1,a=!1,o=new Di,r=new de,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(u,f){let p=u.length!==0||f||n!==0||s;return s=f,n=u.length,p},this.beginShadows=function(){a=!0,h(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(u,f){e=h(u,f,0)},this.setState=function(u,f,p){let x=u.clippingPlanes,g=u.clipIntersection,m=u.clipShadows,d=i.get(u);if(!s||x===null||x.length===0||a&&!m)a?h(null):l();else{let y=a?0:n,_=y*4,v=d.clippingState||null;c.value=v,v=h(x,f,_,p);for(let T=0;T!==_;++T)v[T]=e[T];d.clippingState=v,this.numIntersection=g?this.numPlanes:0,this.numPlanes+=y}};function l(){c.value!==e&&(c.value=e,c.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(u,f,p,x){let g=u!==null?u.length:0,m=null;if(g!==0){if(m=c.value,x!==!0||m===null){let d=p+g*4,y=f.matrixWorldInverse;r.getNormalMatrix(y),(m===null||m.length<d)&&(m=new Float32Array(d));for(let _=0,v=p;_!==g;++_,v+=4)o.copy(u[_]).applyMatrix4(y,r),o.normal.toArray(m,v),m[v+3]=o.constant}c.value=m,c.needsUpdate=!0}return t.numPlanes=g,t.numIntersection=0,m}}function X1(i){let t=new WeakMap;function e(o,r){return r===Yc?o.mapping=cr:r===$c&&(o.mapping=lr),o}function n(o){if(o&&o.isTexture){let r=o.mapping;if(r===Yc||r===$c)if(t.has(o)){let c=t.get(o).texture;return e(c,o.mapping)}else{let c=o.image;if(c&&c.height>0){let l=new yc(c.height);return l.fromEquirectangularTexture(i,o),t.set(o,l),o.addEventListener("dispose",s),e(l.texture,o.mapping)}else return null}}return o}function s(o){let r=o.target;r.removeEventListener("dispose",s);let c=t.get(r);c!==void 0&&(t.delete(r),c.dispose())}function a(){t=new WeakMap}return{get:n,dispose:a}}var ia=4,Ld=[.125,.215,.35,.446,.526,.582],mr=20,wu=new or,Dd=new te,Su=null,Tu=0,Au=0,Eu=!1,pr=(1+Math.sqrt(5))/2,na=1/pr,Ud=[new O(-pr,na,0),new O(pr,na,0),new O(-na,0,pr),new O(na,0,pr),new O(0,pr,-na),new O(0,pr,na),new O(-1,1,-1),new O(1,1,-1),new O(-1,1,1),new O(1,1,1)],q1=new O,ra=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,s=100,a={}){let{size:o=256,position:r=q1}=a;Su=this._renderer.getRenderTarget(),Tu=this._renderer.getActiveCubeFace(),Au=this._renderer.getActiveMipmapLevel(),Eu=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(o);let c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(t,n,s,c,r),e>0&&this._blur(c,0,0,e),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=zd(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Fd(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Su,Tu,Au),this._renderer.xr.enabled=Eu,t.scissorTest=!1,Pl(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===cr||t.mapping===lr?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Su=this._renderer.getRenderTarget(),Tu=this._renderer.getActiveCubeFace(),Au=this._renderer.getActiveMipmapLevel(),Eu=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:Sn,minFilter:Sn,generateMipmaps:!1,type:Bi,format:Dn,colorSpace:es,depthBuffer:!1},s=Nd(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Nd(t,e,n);let{_lodMax:a}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Y1(a)),this._blurMaterial=$1(a,t,e)}return s}_compileMaterial(t){let e=new $t(this._lodPlanes[0],t);this._renderer.compile(e,wu)}_sceneToCubeUV(t,e,n,s,a){let c=new Mn(90,1,e,n),l=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],u=this._renderer,f=u.autoClear,p=u.toneMapping;u.getClearColor(Dd),u.toneMapping=cs,u.autoClear=!1,u.state.buffers.depth.getReversed()&&(u.setRenderTarget(s),u.clearDepth(),u.setRenderTarget(null));let g=new Ei({name:"PMREM.Background",side:pn,depthWrite:!1,depthTest:!1}),m=new $t(new Is,g),d=!1,y=t.background;y?y.isColor&&(g.color.copy(y),t.background=null,d=!0):(g.color.copy(Dd),d=!0);for(let _=0;_<6;_++){let v=_%3;v===0?(c.up.set(0,l[_],0),c.position.set(a.x,a.y,a.z),c.lookAt(a.x+h[_],a.y,a.z)):v===1?(c.up.set(0,0,l[_]),c.position.set(a.x,a.y,a.z),c.lookAt(a.x,a.y+h[_],a.z)):(c.up.set(0,l[_],0),c.position.set(a.x,a.y,a.z),c.lookAt(a.x,a.y,a.z+h[_]));let T=this._cubeSize;Pl(s,v*T,_>2?T:0,T,T),u.setRenderTarget(s),d&&u.render(m,c),u.render(t,c)}m.geometry.dispose(),m.material.dispose(),u.toneMapping=p,u.autoClear=f,t.background=y}_textureToCubeUV(t,e){let n=this._renderer,s=t.mapping===cr||t.mapping===lr;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=zd()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Fd());let a=s?this._cubemapMaterial:this._equirectMaterial,o=new $t(this._lodPlanes[0],a),r=a.uniforms;r.envMap.value=t;let c=this._cubeSize;Pl(e,0,0,3*c,2*c),n.setRenderTarget(e),n.render(o,wu)}_applyPMREM(t){let e=this._renderer,n=e.autoClear;e.autoClear=!1;let s=this._lodPlanes.length;for(let a=1;a<s;a++){let o=Math.sqrt(this._sigmas[a]*this._sigmas[a]-this._sigmas[a-1]*this._sigmas[a-1]),r=Ud[(s-a-1)%Ud.length];this._blur(t,a-1,a,o,r)}e.autoClear=n}_blur(t,e,n,s,a){let o=this._pingPongRenderTarget;this._halfBlur(t,o,e,n,s,"latitudinal",a),this._halfBlur(o,t,n,n,s,"longitudinal",a)}_halfBlur(t,e,n,s,a,o,r){let c=this._renderer,l=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,u=new $t(this._lodPlanes[s],l),f=l.uniforms,p=this._sizeLods[n]-1,x=isFinite(a)?Math.PI/(2*p):2*Math.PI/(2*mr-1),g=a/x,m=isFinite(a)?1+Math.floor(h*g):mr;m>mr&&console.warn(`sigmaRadians, ${a}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${mr}`);let d=[],y=0;for(let E=0;E<mr;++E){let L=E/g,w=Math.exp(-L*L/2);d.push(w),E===0?y+=w:E<m&&(y+=2*w)}for(let E=0;E<d.length;E++)d[E]=d[E]/y;f.envMap.value=t.texture,f.samples.value=m,f.weights.value=d,f.latitudinal.value=o==="latitudinal",r&&(f.poleAxis.value=r);let{_lodMax:_}=this;f.dTheta.value=x,f.mipInt.value=_-n;let v=this._sizeLods[s],T=3*v*(s>_-ia?s-_+ia:0),A=4*(this._cubeSize-v);Pl(e,T,A,3*v,2*v),c.setRenderTarget(e),c.render(u,wu)}};function Y1(i){let t=[],e=[],n=[],s=i,a=i-ia+1+Ld.length;for(let o=0;o<a;o++){let r=Math.pow(2,s);e.push(r);let c=1/r;o>i-ia?c=Ld[o-i+ia-1]:o===0&&(c=0),n.push(c);let l=1/(r-2),h=-l,u=1+l,f=[h,h,u,h,u,u,h,h,u,u,h,u],p=6,x=6,g=3,m=2,d=1,y=new Float32Array(g*x*p),_=new Float32Array(m*x*p),v=new Float32Array(d*x*p);for(let A=0;A<p;A++){let E=A%3*2/3-1,L=A>2?0:-1,w=[E,L,0,E+2/3,L,0,E+2/3,L+1,0,E,L,0,E+2/3,L+1,0,E,L+1,0];y.set(w,g*x*A),_.set(f,m*x*A);let S=[A,A,A,A,A,A];v.set(S,d*x*A)}let T=new Ee;T.setAttribute("position",new ln(y,g)),T.setAttribute("uv",new ln(_,m)),T.setAttribute("faceIndex",new ln(v,d)),t.push(T),s>ia&&s--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function Nd(i,t,e){let n=new pi(i,t,e);return n.texture.mapping=xo,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function Pl(i,t,e,n,s){i.viewport.set(t,e,n,s),i.scissor.set(t,e,n,s)}function $1(i,t,e){let n=new Float32Array(mr),s=new O(0,1,0);return new on({name:"SphericalGaussianBlur",defines:{n:mr,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:zu(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:os,depthTest:!1,depthWrite:!1})}function Fd(){return new on({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:zu(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:os,depthTest:!1,depthWrite:!1})}function zd(){return new on({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:zu(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:os,depthTest:!1,depthWrite:!1})}function zu(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function Z1(i){let t=new WeakMap,e=null;function n(r){if(r&&r.isTexture){let c=r.mapping,l=c===Yc||c===$c,h=c===cr||c===lr;if(l||h){let u=t.get(r),f=u!==void 0?u.texture.pmremVersion:0;if(r.isRenderTargetTexture&&r.pmremVersion!==f)return e===null&&(e=new ra(i)),u=l?e.fromEquirectangular(r,u):e.fromCubemap(r,u),u.texture.pmremVersion=r.pmremVersion,t.set(r,u),u.texture;if(u!==void 0)return u.texture;{let p=r.image;return l&&p&&p.height>0||h&&p&&s(p)?(e===null&&(e=new ra(i)),u=l?e.fromEquirectangular(r):e.fromCubemap(r),u.texture.pmremVersion=r.pmremVersion,t.set(r,u),r.addEventListener("dispose",a),u.texture):null}}}return r}function s(r){let c=0,l=6;for(let h=0;h<l;h++)r[h]!==void 0&&c++;return c===l}function a(r){let c=r.target;c.removeEventListener("dispose",a);let l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:o}}function J1(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s;switch(n){case"WEBGL_depth_texture":s=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=i.getExtension(n)}return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&Wr("THREE.WebGLRenderer: "+n+" extension not supported."),s}}}function K1(i,t,e,n){let s={},a=new WeakMap;function o(u){let f=u.target;f.index!==null&&t.remove(f.index);for(let x in f.attributes)t.remove(f.attributes[x]);f.removeEventListener("dispose",o),delete s[f.id];let p=a.get(f);p&&(t.remove(p),a.delete(f)),n.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,e.memory.geometries--}function r(u,f){return s[f.id]===!0||(f.addEventListener("dispose",o),s[f.id]=!0,e.memory.geometries++),f}function c(u){let f=u.attributes;for(let p in f)t.update(f[p],i.ARRAY_BUFFER)}function l(u){let f=[],p=u.index,x=u.attributes.position,g=0;if(p!==null){let y=p.array;g=p.version;for(let _=0,v=y.length;_<v;_+=3){let T=y[_+0],A=y[_+1],E=y[_+2];f.push(T,A,A,E,E,T)}}else if(x!==void 0){let y=x.array;g=x.version;for(let _=0,v=y.length/3-1;_<v;_+=3){let T=_+0,A=_+1,E=_+2;f.push(T,A,A,E,E,T)}}else return;let m=new(xu(f)?ss:is)(f,1);m.version=g;let d=a.get(u);d&&t.remove(d),a.set(u,m)}function h(u){let f=a.get(u);if(f){let p=u.index;p!==null&&f.version<p.version&&l(u)}else l(u);return a.get(u)}return{get:r,update:c,getWireframeAttribute:h}}function j1(i,t,e){let n;function s(f){n=f}let a,o;function r(f){a=f.type,o=f.bytesPerElement}function c(f,p){i.drawElements(n,p,a,f*o),e.update(p,n,1)}function l(f,p,x){x!==0&&(i.drawElementsInstanced(n,p,a,f*o,x),e.update(p,n,x))}function h(f,p,x){if(x===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,p,0,a,f,0,x);let m=0;for(let d=0;d<x;d++)m+=p[d];e.update(m,n,1)}function u(f,p,x,g){if(x===0)return;let m=t.get("WEBGL_multi_draw");if(m===null)for(let d=0;d<f.length;d++)l(f[d]/o,p[d],g[d]);else{m.multiDrawElementsInstancedWEBGL(n,p,0,a,f,0,g,0,x);let d=0;for(let y=0;y<x;y++)d+=p[y]*g[y];e.update(d,n,1)}}this.setMode=s,this.setIndex=r,this.render=c,this.renderInstances=l,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function Q1(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(a,o,r){switch(e.calls++,o){case i.TRIANGLES:e.triangles+=r*(a/3);break;case i.LINES:e.lines+=r*(a/2);break;case i.LINE_STRIP:e.lines+=r*(a-1);break;case i.LINE_LOOP:e.lines+=r*a;break;case i.POINTS:e.points+=r*a;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function tx(i,t,e){let n=new WeakMap,s=new Ue;function a(o,r,c){let l=o.morphTargetInfluences,h=r.morphAttributes.position||r.morphAttributes.normal||r.morphAttributes.color,u=h!==void 0?h.length:0,f=n.get(r);if(f===void 0||f.count!==u){let w=function(){E.dispose(),n.delete(r),r.removeEventListener("dispose",w)};f!==void 0&&f.texture.dispose();let p=r.morphAttributes.position!==void 0,x=r.morphAttributes.normal!==void 0,g=r.morphAttributes.color!==void 0,m=r.morphAttributes.position||[],d=r.morphAttributes.normal||[],y=r.morphAttributes.color||[],_=0;p===!0&&(_=1),x===!0&&(_=2),g===!0&&(_=3);let v=r.attributes.position.count*_,T=1;v>t.maxTextureSize&&(T=Math.ceil(v/t.maxTextureSize),v=t.maxTextureSize);let A=new Float32Array(v*T*4*u),E=new Va(A,v,T,u);E.type=Yn,E.needsUpdate=!0;let L=_*4;for(let S=0;S<u;S++){let I=m[S],U=d[S],G=y[S],V=v*T*4*S;for(let N=0;N<I.count;N++){let F=N*L;p===!0&&(s.fromBufferAttribute(I,N),A[V+F+0]=s.x,A[V+F+1]=s.y,A[V+F+2]=s.z,A[V+F+3]=0),x===!0&&(s.fromBufferAttribute(U,N),A[V+F+4]=s.x,A[V+F+5]=s.y,A[V+F+6]=s.z,A[V+F+7]=0),g===!0&&(s.fromBufferAttribute(G,N),A[V+F+8]=s.x,A[V+F+9]=s.y,A[V+F+10]=s.z,A[V+F+11]=G.itemSize===4?s.w:1)}}f={count:u,texture:E,size:new Lt(v,T)},n.set(r,f),r.addEventListener("dispose",w)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)c.getUniforms().setValue(i,"morphTexture",o.morphTexture,e);else{let p=0;for(let g=0;g<l.length;g++)p+=l[g];let x=r.morphTargetsRelative?1:1-p;c.getUniforms().setValue(i,"morphTargetBaseInfluence",x),c.getUniforms().setValue(i,"morphTargetInfluences",l)}c.getUniforms().setValue(i,"morphTargetsTexture",f.texture,e),c.getUniforms().setValue(i,"morphTargetsTextureSize",f.size)}return{update:a}}function ex(i,t,e,n){let s=new WeakMap;function a(c){let l=n.render.frame,h=c.geometry,u=t.get(c,h);if(s.get(u)!==l&&(t.update(u),s.set(u,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",r)===!1&&c.addEventListener("dispose",r),s.get(c)!==l&&(e.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,i.ARRAY_BUFFER),s.set(c,l))),c.isSkinnedMesh){let f=c.skeleton;s.get(f)!==l&&(f.update(),s.set(f,l))}return u}function o(){s=new WeakMap}function r(c){let l=c.target;l.removeEventListener("dispose",r),e.remove(l.instanceMatrix),l.instanceColor!==null&&e.remove(l.instanceColor)}return{update:a,dispose:o}}var np=new kn,Bd=new Ja(1,1),ip=new Va,sp=new xc,rp=new qa,Od=[],kd=[],Vd=new Float32Array(16),Gd=new Float32Array(9),Hd=new Float32Array(4);function oa(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,a=Od[s];if(a===void 0&&(a=new Float32Array(s),Od[s]=a),t!==0){n.toArray(a,0);for(let o=1,r=0;o!==t;++o)r+=e,i[o].toArray(a,r)}return a}function mn(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function gn(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function Dl(i,t){let e=kd[t];e===void 0&&(e=new Int32Array(t),kd[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function nx(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function ix(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(mn(e,t))return;i.uniform2fv(this.addr,t),gn(e,t)}}function sx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(mn(e,t))return;i.uniform3fv(this.addr,t),gn(e,t)}}function rx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(mn(e,t))return;i.uniform4fv(this.addr,t),gn(e,t)}}function ax(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(mn(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),gn(e,t)}else{if(mn(e,n))return;Hd.set(n),i.uniformMatrix2fv(this.addr,!1,Hd),gn(e,n)}}function ox(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(mn(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),gn(e,t)}else{if(mn(e,n))return;Gd.set(n),i.uniformMatrix3fv(this.addr,!1,Gd),gn(e,n)}}function cx(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(mn(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),gn(e,t)}else{if(mn(e,n))return;Vd.set(n),i.uniformMatrix4fv(this.addr,!1,Vd),gn(e,n)}}function lx(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function hx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(mn(e,t))return;i.uniform2iv(this.addr,t),gn(e,t)}}function ux(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(mn(e,t))return;i.uniform3iv(this.addr,t),gn(e,t)}}function fx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(mn(e,t))return;i.uniform4iv(this.addr,t),gn(e,t)}}function dx(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function px(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(mn(e,t))return;i.uniform2uiv(this.addr,t),gn(e,t)}}function mx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(mn(e,t))return;i.uniform3uiv(this.addr,t),gn(e,t)}}function gx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(mn(e,t))return;i.uniform4uiv(this.addr,t),gn(e,t)}}function xx(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let a;this.type===i.SAMPLER_2D_SHADOW?(Bd.compareFunction=pu,a=Bd):a=np,e.setTexture2D(t||a,s)}function vx(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||sp,s)}function yx(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTextureCube(t||rp,s)}function _x(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||ip,s)}function Mx(i){switch(i){case 5126:return nx;case 35664:return ix;case 35665:return sx;case 35666:return rx;case 35674:return ax;case 35675:return ox;case 35676:return cx;case 5124:case 35670:return lx;case 35667:case 35671:return hx;case 35668:case 35672:return ux;case 35669:case 35673:return fx;case 5125:return dx;case 36294:return px;case 36295:return mx;case 36296:return gx;case 35678:case 36198:case 36298:case 36306:case 35682:return xx;case 35679:case 36299:case 36307:return vx;case 35680:case 36300:case 36308:case 36293:return yx;case 36289:case 36303:case 36311:case 36292:return _x}}function bx(i,t){i.uniform1fv(this.addr,t)}function wx(i,t){let e=oa(t,this.size,2);i.uniform2fv(this.addr,e)}function Sx(i,t){let e=oa(t,this.size,3);i.uniform3fv(this.addr,e)}function Tx(i,t){let e=oa(t,this.size,4);i.uniform4fv(this.addr,e)}function Ax(i,t){let e=oa(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function Ex(i,t){let e=oa(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function Cx(i,t){let e=oa(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function Rx(i,t){i.uniform1iv(this.addr,t)}function Ix(i,t){i.uniform2iv(this.addr,t)}function Px(i,t){i.uniform3iv(this.addr,t)}function Lx(i,t){i.uniform4iv(this.addr,t)}function Dx(i,t){i.uniform1uiv(this.addr,t)}function Ux(i,t){i.uniform2uiv(this.addr,t)}function Nx(i,t){i.uniform3uiv(this.addr,t)}function Fx(i,t){i.uniform4uiv(this.addr,t)}function zx(i,t,e){let n=this.cache,s=t.length,a=Dl(e,s);mn(n,a)||(i.uniform1iv(this.addr,a),gn(n,a));for(let o=0;o!==s;++o)e.setTexture2D(t[o]||np,a[o])}function Bx(i,t,e){let n=this.cache,s=t.length,a=Dl(e,s);mn(n,a)||(i.uniform1iv(this.addr,a),gn(n,a));for(let o=0;o!==s;++o)e.setTexture3D(t[o]||sp,a[o])}function Ox(i,t,e){let n=this.cache,s=t.length,a=Dl(e,s);mn(n,a)||(i.uniform1iv(this.addr,a),gn(n,a));for(let o=0;o!==s;++o)e.setTextureCube(t[o]||rp,a[o])}function kx(i,t,e){let n=this.cache,s=t.length,a=Dl(e,s);mn(n,a)||(i.uniform1iv(this.addr,a),gn(n,a));for(let o=0;o!==s;++o)e.setTexture2DArray(t[o]||ip,a[o])}function Vx(i){switch(i){case 5126:return bx;case 35664:return wx;case 35665:return Sx;case 35666:return Tx;case 35674:return Ax;case 35675:return Ex;case 35676:return Cx;case 5124:case 35670:return Rx;case 35667:case 35671:return Ix;case 35668:case 35672:return Px;case 35669:case 35673:return Lx;case 5125:return Dx;case 36294:return Ux;case 36295:return Nx;case 36296:return Fx;case 35678:case 36198:case 36298:case 36306:case 35682:return zx;case 35679:case 36299:case 36307:return Bx;case 35680:case 36300:case 36308:case 36293:return Ox;case 36289:case 36303:case 36311:case 36292:return kx}}var Ru=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=Mx(e.type)}},Iu=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=Vx(e.type)}},Pu=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let a=0,o=s.length;a!==o;++a){let r=s[a];r.setValue(t,e[r.id],n)}}},Cu=/(\w+)(\])?(\[|\.)?/g;function Wd(i,t){i.seq.push(t),i.map[t.id]=t}function Gx(i,t,e){let n=i.name,s=n.length;for(Cu.lastIndex=0;;){let a=Cu.exec(n),o=Cu.lastIndex,r=a[1],c=a[2]==="]",l=a[3];if(c&&(r=r|0),l===void 0||l==="["&&o+2===s){Wd(e,l===void 0?new Ru(r,i,t):new Iu(r,i,t));break}else{let u=e.map[r];u===void 0&&(u=new Pu(r),Wd(e,u)),e=u}}}var sa=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<n;++s){let a=t.getActiveUniform(e,s),o=t.getUniformLocation(e,a.name);Gx(a,o,this)}}setValue(t,e,n,s){let a=this.map[e];a!==void 0&&a.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let a=0,o=e.length;a!==o;++a){let r=e[a],c=n[r.id];c.needsUpdate!==!1&&r.setValue(t,c.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,a=t.length;s!==a;++s){let o=t[s];o.id in e&&n.push(o)}return n}};function Xd(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var Hx=37297,Wx=0;function Xx(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),a=Math.min(t+6,e.length);for(let o=s;o<a;o++){let r=o+1;n.push(`${r===t?">":" "} ${r}: ${e[o]}`)}return n.join(`
`)}var qd=new de;function qx(i){Ie._getMatrix(qd,Ie.workingColorSpace,i);let t=`mat3( ${qd.elements.map(e=>e.toFixed(4))} )`;switch(Ie.getTransfer(i)){case Ba:return[t,"LinearTransferOETF"];case Fe:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function Yd(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),a=(i.getShaderInfoLog(t)||"").trim();if(n&&a==="")return"";let o=/ERROR: 0:(\d+)/.exec(a);if(o){let r=parseInt(o[1]);return e.toUpperCase()+`

`+a+`

`+Xx(i.getShaderSource(t),r)}else return a}function Yx(i,t){let e=qx(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function $x(i,t){let e;switch(t){case rd:e="Linear";break;case ad:e="Reinhard";break;case od:e="Cineon";break;case qc:e="ACESFilmic";break;case ld:e="AgX";break;case hd:e="Neutral";break;case cd:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var Ll=new O;function Zx(){Ie.getLuminanceCoefficients(Ll);let i=Ll.x.toFixed(4),t=Ll.y.toFixed(4),e=Ll.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Jx(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(wo).join(`
`)}function Kx(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function jx(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let a=i.getActiveAttrib(t,s),o=a.name,r=1;a.type===i.FLOAT_MAT2&&(r=2),a.type===i.FLOAT_MAT3&&(r=3),a.type===i.FLOAT_MAT4&&(r=4),e[o]={type:a.type,location:i.getAttribLocation(t,o),locationSize:r}}return e}function wo(i){return i!==""}function $d(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Zd(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Qx=/^[ \t]*#include +<([\w\d./]+)>/gm;function Lu(i){return i.replace(Qx,ev)}var tv=new Map;function ev(i,t){let e=me[t];if(e===void 0){let n=tv.get(t);if(n!==void 0)e=me[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return Lu(e)}var nv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Jd(i){return i.replace(nv,iv)}function iv(i,t,e,n){let s="";for(let a=parseInt(t);a<parseInt(e);a++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+a+" ]").replace(/UNROLLED_LOOP_INDEX/g,a);return s}function Kd(i){let t=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?t+=`
#define HIGH_PRECISION`:i.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function sv(i){let t="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===eu?t="SHADOWMAP_TYPE_PCF":i.shadowMapType===Bc?t="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===Ni&&(t="SHADOWMAP_TYPE_VSM"),t}function rv(i){let t="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case cr:case lr:t="ENVMAP_TYPE_CUBE";break;case xo:t="ENVMAP_TYPE_CUBE_UV";break}return t}function av(i){let t="ENVMAP_MODE_REFLECTION";if(i.envMap)switch(i.envMapMode){case lr:t="ENVMAP_MODE_REFRACTION";break}return t}function ov(i){let t="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case su:t="ENVMAP_BLENDING_MULTIPLY";break;case id:t="ENVMAP_BLENDING_MIX";break;case sd:t="ENVMAP_BLENDING_ADD";break}return t}function cv(i){let t=i.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),7*16)),texelHeight:n,maxMip:e}}function lv(i,t,e,n){let s=i.getContext(),a=e.defines,o=e.vertexShader,r=e.fragmentShader,c=sv(e),l=rv(e),h=av(e),u=ov(e),f=cv(e),p=Jx(e),x=Kx(a),g=s.createProgram(),m,d,y=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,x].filter(wo).join(`
`),m.length>0&&(m+=`
`),d=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,x].filter(wo).join(`
`),d.length>0&&(d+=`
`)):(m=[Kd(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,x,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(wo).join(`
`),d=[Kd(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,x,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+l:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==cs?"#define TONE_MAPPING":"",e.toneMapping!==cs?me.tonemapping_pars_fragment:"",e.toneMapping!==cs?$x("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",me.colorspace_pars_fragment,Yx("linearToOutputTexel",e.outputColorSpace),Zx(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(wo).join(`
`)),o=Lu(o),o=$d(o,e),o=Zd(o,e),r=Lu(r),r=$d(r,e),r=Zd(r,e),o=Jd(o),r=Jd(r),e.isRawShaderMaterial!==!0&&(y=`#version 300 es
`,m=[p,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,d=["#define varying in",e.glslVersion===gu?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===gu?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+d);let _=y+m+o,v=y+d+r,T=Xd(s,s.VERTEX_SHADER,_),A=Xd(s,s.FRAGMENT_SHADER,v);s.attachShader(g,T),s.attachShader(g,A),e.index0AttributeName!==void 0?s.bindAttribLocation(g,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(g,0,"position"),s.linkProgram(g);function E(I){if(i.debug.checkShaderErrors){let U=s.getProgramInfoLog(g)||"",G=s.getShaderInfoLog(T)||"",V=s.getShaderInfoLog(A)||"",N=U.trim(),F=G.trim(),K=V.trim(),$=!0,H=!0;if(s.getProgramParameter(g,s.LINK_STATUS)===!1)if($=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,g,T,A);else{let dt=Yd(s,T,"vertex"),bt=Yd(s,A,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(g,s.VALIDATE_STATUS)+`

Material Name: `+I.name+`
Material Type: `+I.type+`

Program Info Log: `+N+`
`+dt+`
`+bt)}else N!==""?console.warn("THREE.WebGLProgram: Program Info Log:",N):(F===""||K==="")&&(H=!1);H&&(I.diagnostics={runnable:$,programLog:N,vertexShader:{log:F,prefix:m},fragmentShader:{log:K,prefix:d}})}s.deleteShader(T),s.deleteShader(A),L=new sa(s,g),w=jx(s,g)}let L;this.getUniforms=function(){return L===void 0&&E(this),L};let w;this.getAttributes=function(){return w===void 0&&E(this),w};let S=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return S===!1&&(S=s.getProgramParameter(g,Hx)),S},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(g),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=Wx++,this.cacheKey=t,this.usedTimes=1,this.program=g,this.vertexShader=T,this.fragmentShader=A,this}var hv=0,Du=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,n=t.fragmentShader,s=this._getShaderStage(e),a=this._getShaderStage(n),o=this._getShaderCacheForMaterial(t);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(a)===!1&&(o.add(a),a.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new Uu(t),e.set(t,n)),n}},Uu=class{constructor(t){this.id=hv++,this.code=t,this.usedTimes=0}};function uv(i,t,e,n,s,a,o){let r=new Ha,c=new Du,l=new Set,h=[],u=s.logarithmicDepthBuffer,f=s.vertexTextures,p=s.precision,x={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function g(w){return l.add(w),w===0?"uv":`uv${w}`}function m(w,S,I,U,G){let V=U.fog,N=G.geometry,F=w.isMeshStandardMaterial?U.environment:null,K=(w.isMeshStandardMaterial?e:t).get(w.envMap||F),$=K&&K.mapping===xo?K.image.height:null,H=x[w.type];w.precision!==null&&(p=s.getMaxPrecision(w.precision),p!==w.precision&&console.warn("THREE.WebGLProgram.getParameters:",w.precision,"not supported, using",p,"instead."));let dt=N.morphAttributes.position||N.morphAttributes.normal||N.morphAttributes.color,bt=dt!==void 0?dt.length:0,Vt=0;N.morphAttributes.position!==void 0&&(Vt=1),N.morphAttributes.normal!==void 0&&(Vt=2),N.morphAttributes.color!==void 0&&(Vt=3);let Zt,Yt,fe,Q;if(H){let q=Oi[H];Zt=q.vertexShader,Yt=q.fragmentShader}else Zt=w.vertexShader,Yt=w.fragmentShader,c.update(w),fe=c.getVertexShaderID(w),Q=c.getFragmentShaderID(w);let st=i.getRenderTarget(),_t=i.state.buffers.depth.getReversed(),vt=G.isInstancedMesh===!0,zt=G.isBatchedMesh===!0,jt=!!w.map,Re=!!w.matcap,k=!!K,R=!!w.aoMap,z=!!w.lightMap,W=!!w.bumpMap,j=!!w.normalMap,ut=!!w.displacementMap,lt=!!w.emissiveMap,Mt=!!w.metalnessMap,Wt=!!w.roughnessMap,J=w.anisotropy>0,C=w.clearcoat>0,b=w.dispersion>0,B=w.iridescence>0,tt=w.sheen>0,ot=w.transmission>0,nt=J&&!!w.anisotropyMap,Et=C&&!!w.clearcoatMap,mt=C&&!!w.clearcoatNormalMap,Rt=C&&!!w.clearcoatRoughnessMap,gt=B&&!!w.iridescenceMap,pt=B&&!!w.iridescenceThicknessMap,it=tt&&!!w.sheenColorMap,Dt=tt&&!!w.sheenRoughnessMap,St=!!w.specularMap,wt=!!w.specularColorMap,Xt=!!w.specularIntensityMap,X=ot&&!!w.transmissionMap,Tt=ot&&!!w.thicknessMap,Nt=!!w.gradientMap,Ht=!!w.alphaMap,Pt=w.alphaTest>0,yt=!!w.alphaHash,Jt=!!w.extensions,M=cs;w.toneMapped&&(st===null||st.isXRRenderTarget===!0)&&(M=i.toneMapping);let P={shaderID:H,shaderType:w.type,shaderName:w.name,vertexShader:Zt,fragmentShader:Yt,defines:w.defines,customVertexShaderID:fe,customFragmentShaderID:Q,isRawShaderMaterial:w.isRawShaderMaterial===!0,glslVersion:w.glslVersion,precision:p,batching:zt,batchingColor:zt&&G._colorsTexture!==null,instancing:vt,instancingColor:vt&&G.instanceColor!==null,instancingMorph:vt&&G.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:st===null?i.outputColorSpace:st.isXRRenderTarget===!0?st.texture.colorSpace:es,alphaToCoverage:!!w.alphaToCoverage,map:jt,matcap:Re,envMap:k,envMapMode:k&&K.mapping,envMapCubeUVHeight:$,aoMap:R,lightMap:z,bumpMap:W,normalMap:j,displacementMap:f&&ut,emissiveMap:lt,normalMapObjectSpace:j&&w.normalMapType===md,normalMapTangentSpace:j&&w.normalMapType===du,metalnessMap:Mt,roughnessMap:Wt,anisotropy:J,anisotropyMap:nt,clearcoat:C,clearcoatMap:Et,clearcoatNormalMap:mt,clearcoatRoughnessMap:Rt,dispersion:b,iridescence:B,iridescenceMap:gt,iridescenceThicknessMap:pt,sheen:tt,sheenColorMap:it,sheenRoughnessMap:Dt,specularMap:St,specularColorMap:wt,specularIntensityMap:Xt,transmission:ot,transmissionMap:X,thicknessMap:Tt,gradientMap:Nt,opaque:w.transparent===!1&&w.blending===js&&w.alphaToCoverage===!1,alphaMap:Ht,alphaTest:Pt,alphaHash:yt,combine:w.combine,mapUv:jt&&g(w.map.channel),aoMapUv:R&&g(w.aoMap.channel),lightMapUv:z&&g(w.lightMap.channel),bumpMapUv:W&&g(w.bumpMap.channel),normalMapUv:j&&g(w.normalMap.channel),displacementMapUv:ut&&g(w.displacementMap.channel),emissiveMapUv:lt&&g(w.emissiveMap.channel),metalnessMapUv:Mt&&g(w.metalnessMap.channel),roughnessMapUv:Wt&&g(w.roughnessMap.channel),anisotropyMapUv:nt&&g(w.anisotropyMap.channel),clearcoatMapUv:Et&&g(w.clearcoatMap.channel),clearcoatNormalMapUv:mt&&g(w.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Rt&&g(w.clearcoatRoughnessMap.channel),iridescenceMapUv:gt&&g(w.iridescenceMap.channel),iridescenceThicknessMapUv:pt&&g(w.iridescenceThicknessMap.channel),sheenColorMapUv:it&&g(w.sheenColorMap.channel),sheenRoughnessMapUv:Dt&&g(w.sheenRoughnessMap.channel),specularMapUv:St&&g(w.specularMap.channel),specularColorMapUv:wt&&g(w.specularColorMap.channel),specularIntensityMapUv:Xt&&g(w.specularIntensityMap.channel),transmissionMapUv:X&&g(w.transmissionMap.channel),thicknessMapUv:Tt&&g(w.thicknessMap.channel),alphaMapUv:Ht&&g(w.alphaMap.channel),vertexTangents:!!N.attributes.tangent&&(j||J),vertexColors:w.vertexColors,vertexAlphas:w.vertexColors===!0&&!!N.attributes.color&&N.attributes.color.itemSize===4,pointsUvs:G.isPoints===!0&&!!N.attributes.uv&&(jt||Ht),fog:!!V,useFog:w.fog===!0,fogExp2:!!V&&V.isFogExp2,flatShading:w.flatShading===!0&&w.wireframe===!1,sizeAttenuation:w.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:_t,skinning:G.isSkinnedMesh===!0,morphTargets:N.morphAttributes.position!==void 0,morphNormals:N.morphAttributes.normal!==void 0,morphColors:N.morphAttributes.color!==void 0,morphTargetsCount:bt,morphTextureStride:Vt,numDirLights:S.directional.length,numPointLights:S.point.length,numSpotLights:S.spot.length,numSpotLightMaps:S.spotLightMap.length,numRectAreaLights:S.rectArea.length,numHemiLights:S.hemi.length,numDirLightShadows:S.directionalShadowMap.length,numPointLightShadows:S.pointShadowMap.length,numSpotLightShadows:S.spotShadowMap.length,numSpotLightShadowsWithMaps:S.numSpotLightShadowsWithMaps,numLightProbes:S.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:w.dithering,shadowMapEnabled:i.shadowMap.enabled&&I.length>0,shadowMapType:i.shadowMap.type,toneMapping:M,decodeVideoTexture:jt&&w.map.isVideoTexture===!0&&Ie.getTransfer(w.map.colorSpace)===Fe,decodeVideoTextureEmissive:lt&&w.emissiveMap.isVideoTexture===!0&&Ie.getTransfer(w.emissiveMap.colorSpace)===Fe,premultipliedAlpha:w.premultipliedAlpha,doubleSided:w.side===Qe,flipSided:w.side===pn,useDepthPacking:w.depthPacking>=0,depthPacking:w.depthPacking||0,index0AttributeName:w.index0AttributeName,extensionClipCullDistance:Jt&&w.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Jt&&w.extensions.multiDraw===!0||zt)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:w.customProgramCacheKey()};return P.vertexUv1s=l.has(1),P.vertexUv2s=l.has(2),P.vertexUv3s=l.has(3),l.clear(),P}function d(w){let S=[];if(w.shaderID?S.push(w.shaderID):(S.push(w.customVertexShaderID),S.push(w.customFragmentShaderID)),w.defines!==void 0)for(let I in w.defines)S.push(I),S.push(w.defines[I]);return w.isRawShaderMaterial===!1&&(y(S,w),_(S,w),S.push(i.outputColorSpace)),S.push(w.customProgramCacheKey),S.join()}function y(w,S){w.push(S.precision),w.push(S.outputColorSpace),w.push(S.envMapMode),w.push(S.envMapCubeUVHeight),w.push(S.mapUv),w.push(S.alphaMapUv),w.push(S.lightMapUv),w.push(S.aoMapUv),w.push(S.bumpMapUv),w.push(S.normalMapUv),w.push(S.displacementMapUv),w.push(S.emissiveMapUv),w.push(S.metalnessMapUv),w.push(S.roughnessMapUv),w.push(S.anisotropyMapUv),w.push(S.clearcoatMapUv),w.push(S.clearcoatNormalMapUv),w.push(S.clearcoatRoughnessMapUv),w.push(S.iridescenceMapUv),w.push(S.iridescenceThicknessMapUv),w.push(S.sheenColorMapUv),w.push(S.sheenRoughnessMapUv),w.push(S.specularMapUv),w.push(S.specularColorMapUv),w.push(S.specularIntensityMapUv),w.push(S.transmissionMapUv),w.push(S.thicknessMapUv),w.push(S.combine),w.push(S.fogExp2),w.push(S.sizeAttenuation),w.push(S.morphTargetsCount),w.push(S.morphAttributeCount),w.push(S.numDirLights),w.push(S.numPointLights),w.push(S.numSpotLights),w.push(S.numSpotLightMaps),w.push(S.numHemiLights),w.push(S.numRectAreaLights),w.push(S.numDirLightShadows),w.push(S.numPointLightShadows),w.push(S.numSpotLightShadows),w.push(S.numSpotLightShadowsWithMaps),w.push(S.numLightProbes),w.push(S.shadowMapType),w.push(S.toneMapping),w.push(S.numClippingPlanes),w.push(S.numClipIntersection),w.push(S.depthPacking)}function _(w,S){r.disableAll(),S.supportsVertexTextures&&r.enable(0),S.instancing&&r.enable(1),S.instancingColor&&r.enable(2),S.instancingMorph&&r.enable(3),S.matcap&&r.enable(4),S.envMap&&r.enable(5),S.normalMapObjectSpace&&r.enable(6),S.normalMapTangentSpace&&r.enable(7),S.clearcoat&&r.enable(8),S.iridescence&&r.enable(9),S.alphaTest&&r.enable(10),S.vertexColors&&r.enable(11),S.vertexAlphas&&r.enable(12),S.vertexUv1s&&r.enable(13),S.vertexUv2s&&r.enable(14),S.vertexUv3s&&r.enable(15),S.vertexTangents&&r.enable(16),S.anisotropy&&r.enable(17),S.alphaHash&&r.enable(18),S.batching&&r.enable(19),S.dispersion&&r.enable(20),S.batchingColor&&r.enable(21),S.gradientMap&&r.enable(22),w.push(r.mask),r.disableAll(),S.fog&&r.enable(0),S.useFog&&r.enable(1),S.flatShading&&r.enable(2),S.logarithmicDepthBuffer&&r.enable(3),S.reversedDepthBuffer&&r.enable(4),S.skinning&&r.enable(5),S.morphTargets&&r.enable(6),S.morphNormals&&r.enable(7),S.morphColors&&r.enable(8),S.premultipliedAlpha&&r.enable(9),S.shadowMapEnabled&&r.enable(10),S.doubleSided&&r.enable(11),S.flipSided&&r.enable(12),S.useDepthPacking&&r.enable(13),S.dithering&&r.enable(14),S.transmission&&r.enable(15),S.sheen&&r.enable(16),S.opaque&&r.enable(17),S.pointsUvs&&r.enable(18),S.decodeVideoTexture&&r.enable(19),S.decodeVideoTextureEmissive&&r.enable(20),S.alphaToCoverage&&r.enable(21),w.push(r.mask)}function v(w){let S=x[w.type],I;if(S){let U=Oi[S];I=Ad.clone(U.uniforms)}else I=w.uniforms;return I}function T(w,S){let I;for(let U=0,G=h.length;U<G;U++){let V=h[U];if(V.cacheKey===S){I=V,++I.usedTimes;break}}return I===void 0&&(I=new lv(i,S,w,a),h.push(I)),I}function A(w){if(--w.usedTimes===0){let S=h.indexOf(w);h[S]=h[h.length-1],h.pop(),w.destroy()}}function E(w){c.remove(w)}function L(){c.dispose()}return{getParameters:m,getProgramCacheKey:d,getUniforms:v,acquireProgram:T,releaseProgram:A,releaseShaderCache:E,programs:h,dispose:L}}function fv(){let i=new WeakMap;function t(o){return i.has(o)}function e(o){let r=i.get(o);return r===void 0&&(r={},i.set(o,r)),r}function n(o){i.delete(o)}function s(o,r,c){i.get(o)[r]=c}function a(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:a}}function dv(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.z!==t.z?i.z-t.z:i.id-t.id}function jd(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function Qd(){let i=[],t=0,e=[],n=[],s=[];function a(){t=0,e.length=0,n.length=0,s.length=0}function o(u,f,p,x,g,m){let d=i[t];return d===void 0?(d={id:u.id,object:u,geometry:f,material:p,groupOrder:x,renderOrder:u.renderOrder,z:g,group:m},i[t]=d):(d.id=u.id,d.object=u,d.geometry=f,d.material=p,d.groupOrder=x,d.renderOrder=u.renderOrder,d.z=g,d.group=m),t++,d}function r(u,f,p,x,g,m){let d=o(u,f,p,x,g,m);p.transmission>0?n.push(d):p.transparent===!0?s.push(d):e.push(d)}function c(u,f,p,x,g,m){let d=o(u,f,p,x,g,m);p.transmission>0?n.unshift(d):p.transparent===!0?s.unshift(d):e.unshift(d)}function l(u,f){e.length>1&&e.sort(u||dv),n.length>1&&n.sort(f||jd),s.length>1&&s.sort(f||jd)}function h(){for(let u=t,f=i.length;u<f;u++){let p=i[u];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:e,transmissive:n,transparent:s,init:a,push:r,unshift:c,finish:h,sort:l}}function pv(){let i=new WeakMap;function t(n,s){let a=i.get(n),o;return a===void 0?(o=new Qd,i.set(n,[o])):s>=a.length?(o=new Qd,a.push(o)):o=a[s],o}function e(){i=new WeakMap}return{get:t,dispose:e}}function mv(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new O,color:new te};break;case"SpotLight":e={position:new O,direction:new O,color:new te,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new O,color:new te,distance:0,decay:0};break;case"HemisphereLight":e={direction:new O,skyColor:new te,groundColor:new te};break;case"RectAreaLight":e={color:new te,position:new O,halfWidth:new O,halfHeight:new O};break}return i[t.id]=e,e}}}function gv(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Lt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Lt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Lt,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var xv=0;function vv(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function yv(i){let t=new mv,e=gv(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new O);let s=new O,a=new ve,o=new ve;function r(l){let h=0,u=0,f=0;for(let w=0;w<9;w++)n.probe[w].set(0,0,0);let p=0,x=0,g=0,m=0,d=0,y=0,_=0,v=0,T=0,A=0,E=0;l.sort(vv);for(let w=0,S=l.length;w<S;w++){let I=l[w],U=I.color,G=I.intensity,V=I.distance,N=I.shadow&&I.shadow.map?I.shadow.map.texture:null;if(I.isAmbientLight)h+=U.r*G,u+=U.g*G,f+=U.b*G;else if(I.isLightProbe){for(let F=0;F<9;F++)n.probe[F].addScaledVector(I.sh.coefficients[F],G);E++}else if(I.isDirectionalLight){let F=t.get(I);if(F.color.copy(I.color).multiplyScalar(I.intensity),I.castShadow){let K=I.shadow,$=e.get(I);$.shadowIntensity=K.intensity,$.shadowBias=K.bias,$.shadowNormalBias=K.normalBias,$.shadowRadius=K.radius,$.shadowMapSize=K.mapSize,n.directionalShadow[p]=$,n.directionalShadowMap[p]=N,n.directionalShadowMatrix[p]=I.shadow.matrix,y++}n.directional[p]=F,p++}else if(I.isSpotLight){let F=t.get(I);F.position.setFromMatrixPosition(I.matrixWorld),F.color.copy(U).multiplyScalar(G),F.distance=V,F.coneCos=Math.cos(I.angle),F.penumbraCos=Math.cos(I.angle*(1-I.penumbra)),F.decay=I.decay,n.spot[g]=F;let K=I.shadow;if(I.map&&(n.spotLightMap[T]=I.map,T++,K.updateMatrices(I),I.castShadow&&A++),n.spotLightMatrix[g]=K.matrix,I.castShadow){let $=e.get(I);$.shadowIntensity=K.intensity,$.shadowBias=K.bias,$.shadowNormalBias=K.normalBias,$.shadowRadius=K.radius,$.shadowMapSize=K.mapSize,n.spotShadow[g]=$,n.spotShadowMap[g]=N,v++}g++}else if(I.isRectAreaLight){let F=t.get(I);F.color.copy(U).multiplyScalar(G),F.halfWidth.set(I.width*.5,0,0),F.halfHeight.set(0,I.height*.5,0),n.rectArea[m]=F,m++}else if(I.isPointLight){let F=t.get(I);if(F.color.copy(I.color).multiplyScalar(I.intensity),F.distance=I.distance,F.decay=I.decay,I.castShadow){let K=I.shadow,$=e.get(I);$.shadowIntensity=K.intensity,$.shadowBias=K.bias,$.shadowNormalBias=K.normalBias,$.shadowRadius=K.radius,$.shadowMapSize=K.mapSize,$.shadowCameraNear=K.camera.near,$.shadowCameraFar=K.camera.far,n.pointShadow[x]=$,n.pointShadowMap[x]=N,n.pointShadowMatrix[x]=I.shadow.matrix,_++}n.point[x]=F,x++}else if(I.isHemisphereLight){let F=t.get(I);F.skyColor.copy(I.color).multiplyScalar(G),F.groundColor.copy(I.groundColor).multiplyScalar(G),n.hemi[d]=F,d++}}m>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=kt.LTC_FLOAT_1,n.rectAreaLTC2=kt.LTC_FLOAT_2):(n.rectAreaLTC1=kt.LTC_HALF_1,n.rectAreaLTC2=kt.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=f;let L=n.hash;(L.directionalLength!==p||L.pointLength!==x||L.spotLength!==g||L.rectAreaLength!==m||L.hemiLength!==d||L.numDirectionalShadows!==y||L.numPointShadows!==_||L.numSpotShadows!==v||L.numSpotMaps!==T||L.numLightProbes!==E)&&(n.directional.length=p,n.spot.length=g,n.rectArea.length=m,n.point.length=x,n.hemi.length=d,n.directionalShadow.length=y,n.directionalShadowMap.length=y,n.pointShadow.length=_,n.pointShadowMap.length=_,n.spotShadow.length=v,n.spotShadowMap.length=v,n.directionalShadowMatrix.length=y,n.pointShadowMatrix.length=_,n.spotLightMatrix.length=v+T-A,n.spotLightMap.length=T,n.numSpotLightShadowsWithMaps=A,n.numLightProbes=E,L.directionalLength=p,L.pointLength=x,L.spotLength=g,L.rectAreaLength=m,L.hemiLength=d,L.numDirectionalShadows=y,L.numPointShadows=_,L.numSpotShadows=v,L.numSpotMaps=T,L.numLightProbes=E,n.version=xv++)}function c(l,h){let u=0,f=0,p=0,x=0,g=0,m=h.matrixWorldInverse;for(let d=0,y=l.length;d<y;d++){let _=l[d];if(_.isDirectionalLight){let v=n.directional[u];v.direction.setFromMatrixPosition(_.matrixWorld),s.setFromMatrixPosition(_.target.matrixWorld),v.direction.sub(s),v.direction.transformDirection(m),u++}else if(_.isSpotLight){let v=n.spot[p];v.position.setFromMatrixPosition(_.matrixWorld),v.position.applyMatrix4(m),v.direction.setFromMatrixPosition(_.matrixWorld),s.setFromMatrixPosition(_.target.matrixWorld),v.direction.sub(s),v.direction.transformDirection(m),p++}else if(_.isRectAreaLight){let v=n.rectArea[x];v.position.setFromMatrixPosition(_.matrixWorld),v.position.applyMatrix4(m),o.identity(),a.copy(_.matrixWorld),a.premultiply(m),o.extractRotation(a),v.halfWidth.set(_.width*.5,0,0),v.halfHeight.set(0,_.height*.5,0),v.halfWidth.applyMatrix4(o),v.halfHeight.applyMatrix4(o),x++}else if(_.isPointLight){let v=n.point[f];v.position.setFromMatrixPosition(_.matrixWorld),v.position.applyMatrix4(m),f++}else if(_.isHemisphereLight){let v=n.hemi[g];v.direction.setFromMatrixPosition(_.matrixWorld),v.direction.transformDirection(m),g++}}}return{setup:r,setupView:c,state:n}}function tp(i){let t=new yv(i),e=[],n=[];function s(h){l.camera=h,e.length=0,n.length=0}function a(h){e.push(h)}function o(h){n.push(h)}function r(){t.setup(e)}function c(h){t.setupView(e,h)}let l={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:l,setupLights:r,setupLightsView:c,pushLight:a,pushShadow:o}}function _v(i){let t=new WeakMap;function e(s,a=0){let o=t.get(s),r;return o===void 0?(r=new tp(i),t.set(s,[r])):a>=o.length?(r=new tp(i),o.push(r)):r=o[a],r}function n(){t=new WeakMap}return{get:e,dispose:n}}var Mv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,bv=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function wv(i,t,e){let n=new $r,s=new Lt,a=new Lt,o=new Ue,r=new Tc({depthPacking:pd}),c=new Ac,l={},h=e.maxTextureSize,u={[ts]:pn,[pn]:ts,[Qe]:Qe},f=new on({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Lt},radius:{value:4}},vertexShader:Mv,fragmentShader:bv}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let x=new Ee;x.setAttribute("position",new ln(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let g=new $t(x,f),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=eu;let d=this.type;this.render=function(A,E,L){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||A.length===0)return;let w=i.getRenderTarget(),S=i.getActiveCubeFace(),I=i.getActiveMipmapLevel(),U=i.state;U.setBlending(os),U.buffers.depth.getReversed()===!0?U.buffers.color.setClear(0,0,0,0):U.buffers.color.setClear(1,1,1,1),U.buffers.depth.setTest(!0),U.setScissorTest(!1);let G=d!==Ni&&this.type===Ni,V=d===Ni&&this.type!==Ni;for(let N=0,F=A.length;N<F;N++){let K=A[N],$=K.shadow;if($===void 0){console.warn("THREE.WebGLShadowMap:",K,"has no shadow.");continue}if($.autoUpdate===!1&&$.needsUpdate===!1)continue;s.copy($.mapSize);let H=$.getFrameExtents();if(s.multiply(H),a.copy($.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(a.x=Math.floor(h/H.x),s.x=a.x*H.x,$.mapSize.x=a.x),s.y>h&&(a.y=Math.floor(h/H.y),s.y=a.y*H.y,$.mapSize.y=a.y)),$.map===null||G===!0||V===!0){let bt=this.type!==Ni?{minFilter:Ln,magFilter:Ln}:{};$.map!==null&&$.map.dispose(),$.map=new pi(s.x,s.y,bt),$.map.texture.name=K.name+".shadowMap",$.camera.updateProjectionMatrix()}i.setRenderTarget($.map),i.clear();let dt=$.getViewportCount();for(let bt=0;bt<dt;bt++){let Vt=$.getViewport(bt);o.set(a.x*Vt.x,a.y*Vt.y,a.x*Vt.z,a.y*Vt.w),U.viewport(o),$.updateMatrices(K,bt),n=$.getFrustum(),v(E,L,$.camera,K,this.type)}$.isPointLightShadow!==!0&&this.type===Ni&&y($,L),$.needsUpdate=!1}d=this.type,m.needsUpdate=!1,i.setRenderTarget(w,S,I)};function y(A,E){let L=t.update(g);f.defines.VSM_SAMPLES!==A.blurSamples&&(f.defines.VSM_SAMPLES=A.blurSamples,p.defines.VSM_SAMPLES=A.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),A.mapPass===null&&(A.mapPass=new pi(s.x,s.y)),f.uniforms.shadow_pass.value=A.map.texture,f.uniforms.resolution.value=A.mapSize,f.uniforms.radius.value=A.radius,i.setRenderTarget(A.mapPass),i.clear(),i.renderBufferDirect(E,null,L,f,g,null),p.uniforms.shadow_pass.value=A.mapPass.texture,p.uniforms.resolution.value=A.mapSize,p.uniforms.radius.value=A.radius,i.setRenderTarget(A.map),i.clear(),i.renderBufferDirect(E,null,L,p,g,null)}function _(A,E,L,w){let S=null,I=L.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(I!==void 0)S=I;else if(S=L.isPointLight===!0?c:r,i.localClippingEnabled&&E.clipShadows===!0&&Array.isArray(E.clippingPlanes)&&E.clippingPlanes.length!==0||E.displacementMap&&E.displacementScale!==0||E.alphaMap&&E.alphaTest>0||E.map&&E.alphaTest>0||E.alphaToCoverage===!0){let U=S.uuid,G=E.uuid,V=l[U];V===void 0&&(V={},l[U]=V);let N=V[G];N===void 0&&(N=S.clone(),V[G]=N,E.addEventListener("dispose",T)),S=N}if(S.visible=E.visible,S.wireframe=E.wireframe,w===Ni?S.side=E.shadowSide!==null?E.shadowSide:E.side:S.side=E.shadowSide!==null?E.shadowSide:u[E.side],S.alphaMap=E.alphaMap,S.alphaTest=E.alphaToCoverage===!0?.5:E.alphaTest,S.map=E.map,S.clipShadows=E.clipShadows,S.clippingPlanes=E.clippingPlanes,S.clipIntersection=E.clipIntersection,S.displacementMap=E.displacementMap,S.displacementScale=E.displacementScale,S.displacementBias=E.displacementBias,S.wireframeLinewidth=E.wireframeLinewidth,S.linewidth=E.linewidth,L.isPointLight===!0&&S.isMeshDistanceMaterial===!0){let U=i.properties.get(S);U.light=L}return S}function v(A,E,L,w,S){if(A.visible===!1)return;if(A.layers.test(E.layers)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&S===Ni)&&(!A.frustumCulled||n.intersectsObject(A))){A.modelViewMatrix.multiplyMatrices(L.matrixWorldInverse,A.matrixWorld);let G=t.update(A),V=A.material;if(Array.isArray(V)){let N=G.groups;for(let F=0,K=N.length;F<K;F++){let $=N[F],H=V[$.materialIndex];if(H&&H.visible){let dt=_(A,H,w,S);A.onBeforeShadow(i,A,E,L,G,dt,$),i.renderBufferDirect(L,null,G,dt,A,$),A.onAfterShadow(i,A,E,L,G,dt,$)}}}else if(V.visible){let N=_(A,V,w,S);A.onBeforeShadow(i,A,E,L,G,N,null),i.renderBufferDirect(L,null,G,N,A,null),A.onAfterShadow(i,A,E,L,G,N,null)}}let U=A.children;for(let G=0,V=U.length;G<V;G++)v(U[G],E,L,w,S)}function T(A){A.target.removeEventListener("dispose",T);for(let L in l){let w=l[L],S=A.target.uuid;S in w&&(w[S].dispose(),delete w[S])}}}var Sv={[Oc]:kc,[Vc]:Wc,[Gc]:Xc,[tr]:Hc,[kc]:Oc,[Wc]:Vc,[Xc]:Gc,[Hc]:tr};function Tv(i,t){function e(){let X=!1,Tt=new Ue,Nt=null,Ht=new Ue(0,0,0,0);return{setMask:function(Pt){Nt!==Pt&&!X&&(i.colorMask(Pt,Pt,Pt,Pt),Nt=Pt)},setLocked:function(Pt){X=Pt},setClear:function(Pt,yt,Jt,M,P){P===!0&&(Pt*=M,yt*=M,Jt*=M),Tt.set(Pt,yt,Jt,M),Ht.equals(Tt)===!1&&(i.clearColor(Pt,yt,Jt,M),Ht.copy(Tt))},reset:function(){X=!1,Nt=null,Ht.set(-1,0,0,0)}}}function n(){let X=!1,Tt=!1,Nt=null,Ht=null,Pt=null;return{setReversed:function(yt){if(Tt!==yt){let Jt=t.get("EXT_clip_control");yt?Jt.clipControlEXT(Jt.LOWER_LEFT_EXT,Jt.ZERO_TO_ONE_EXT):Jt.clipControlEXT(Jt.LOWER_LEFT_EXT,Jt.NEGATIVE_ONE_TO_ONE_EXT),Tt=yt;let M=Pt;Pt=null,this.setClear(M)}},getReversed:function(){return Tt},setTest:function(yt){yt?st(i.DEPTH_TEST):_t(i.DEPTH_TEST)},setMask:function(yt){Nt!==yt&&!X&&(i.depthMask(yt),Nt=yt)},setFunc:function(yt){if(Tt&&(yt=Sv[yt]),Ht!==yt){switch(yt){case Oc:i.depthFunc(i.NEVER);break;case kc:i.depthFunc(i.ALWAYS);break;case Vc:i.depthFunc(i.LESS);break;case tr:i.depthFunc(i.LEQUAL);break;case Gc:i.depthFunc(i.EQUAL);break;case Hc:i.depthFunc(i.GEQUAL);break;case Wc:i.depthFunc(i.GREATER);break;case Xc:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}Ht=yt}},setLocked:function(yt){X=yt},setClear:function(yt){Pt!==yt&&(Tt&&(yt=1-yt),i.clearDepth(yt),Pt=yt)},reset:function(){X=!1,Nt=null,Ht=null,Pt=null,Tt=!1}}}function s(){let X=!1,Tt=null,Nt=null,Ht=null,Pt=null,yt=null,Jt=null,M=null,P=null;return{setTest:function(q){X||(q?st(i.STENCIL_TEST):_t(i.STENCIL_TEST))},setMask:function(q){Tt!==q&&!X&&(i.stencilMask(q),Tt=q)},setFunc:function(q,rt,Y){(Nt!==q||Ht!==rt||Pt!==Y)&&(i.stencilFunc(q,rt,Y),Nt=q,Ht=rt,Pt=Y)},setOp:function(q,rt,Y){(yt!==q||Jt!==rt||M!==Y)&&(i.stencilOp(q,rt,Y),yt=q,Jt=rt,M=Y)},setLocked:function(q){X=q},setClear:function(q){P!==q&&(i.clearStencil(q),P=q)},reset:function(){X=!1,Tt=null,Nt=null,Ht=null,Pt=null,yt=null,Jt=null,M=null,P=null}}}let a=new e,o=new n,r=new s,c=new WeakMap,l=new WeakMap,h={},u={},f=new WeakMap,p=[],x=null,g=!1,m=null,d=null,y=null,_=null,v=null,T=null,A=null,E=new te(0,0,0),L=0,w=!1,S=null,I=null,U=null,G=null,V=null,N=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),F=!1,K=0,$=i.getParameter(i.VERSION);$.indexOf("WebGL")!==-1?(K=parseFloat(/^WebGL (\d)/.exec($)[1]),F=K>=1):$.indexOf("OpenGL ES")!==-1&&(K=parseFloat(/^OpenGL ES (\d)/.exec($)[1]),F=K>=2);let H=null,dt={},bt=i.getParameter(i.SCISSOR_BOX),Vt=i.getParameter(i.VIEWPORT),Zt=new Ue().fromArray(bt),Yt=new Ue().fromArray(Vt);function fe(X,Tt,Nt,Ht){let Pt=new Uint8Array(4),yt=i.createTexture();i.bindTexture(X,yt),i.texParameteri(X,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(X,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Jt=0;Jt<Nt;Jt++)X===i.TEXTURE_3D||X===i.TEXTURE_2D_ARRAY?i.texImage3D(Tt,0,i.RGBA,1,1,Ht,0,i.RGBA,i.UNSIGNED_BYTE,Pt):i.texImage2D(Tt+Jt,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,Pt);return yt}let Q={};Q[i.TEXTURE_2D]=fe(i.TEXTURE_2D,i.TEXTURE_2D,1),Q[i.TEXTURE_CUBE_MAP]=fe(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Q[i.TEXTURE_2D_ARRAY]=fe(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Q[i.TEXTURE_3D]=fe(i.TEXTURE_3D,i.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),r.setClear(0),st(i.DEPTH_TEST),o.setFunc(tr),W(!1),j(tu),st(i.CULL_FACE),R(os);function st(X){h[X]!==!0&&(i.enable(X),h[X]=!0)}function _t(X){h[X]!==!1&&(i.disable(X),h[X]=!1)}function vt(X,Tt){return u[X]!==Tt?(i.bindFramebuffer(X,Tt),u[X]=Tt,X===i.DRAW_FRAMEBUFFER&&(u[i.FRAMEBUFFER]=Tt),X===i.FRAMEBUFFER&&(u[i.DRAW_FRAMEBUFFER]=Tt),!0):!1}function zt(X,Tt){let Nt=p,Ht=!1;if(X){Nt=f.get(Tt),Nt===void 0&&(Nt=[],f.set(Tt,Nt));let Pt=X.textures;if(Nt.length!==Pt.length||Nt[0]!==i.COLOR_ATTACHMENT0){for(let yt=0,Jt=Pt.length;yt<Jt;yt++)Nt[yt]=i.COLOR_ATTACHMENT0+yt;Nt.length=Pt.length,Ht=!0}}else Nt[0]!==i.BACK&&(Nt[0]=i.BACK,Ht=!0);Ht&&i.drawBuffers(Nt)}function jt(X){return x!==X?(i.useProgram(X),x=X,!0):!1}let Re={[Cs]:i.FUNC_ADD,[Vf]:i.FUNC_SUBTRACT,[Gf]:i.FUNC_REVERSE_SUBTRACT};Re[Hf]=i.MIN,Re[Wf]=i.MAX;let k={[Xf]:i.ZERO,[go]:i.ONE,[qf]:i.SRC_COLOR,[uc]:i.SRC_ALPHA,[jf]:i.SRC_ALPHA_SATURATE,[Jf]:i.DST_COLOR,[$f]:i.DST_ALPHA,[Yf]:i.ONE_MINUS_SRC_COLOR,[Qs]:i.ONE_MINUS_SRC_ALPHA,[Kf]:i.ONE_MINUS_DST_COLOR,[Zf]:i.ONE_MINUS_DST_ALPHA,[Qf]:i.CONSTANT_COLOR,[td]:i.ONE_MINUS_CONSTANT_COLOR,[ed]:i.CONSTANT_ALPHA,[nd]:i.ONE_MINUS_CONSTANT_ALPHA};function R(X,Tt,Nt,Ht,Pt,yt,Jt,M,P,q){if(X===os){g===!0&&(_t(i.BLEND),g=!1);return}if(g===!1&&(st(i.BLEND),g=!0),X!==mo){if(X!==m||q!==w){if((d!==Cs||v!==Cs)&&(i.blendEquation(i.FUNC_ADD),d=Cs,v=Cs),q)switch(X){case js:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Fi:i.blendFunc(i.ONE,i.ONE);break;case nu:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case iu:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:console.error("THREE.WebGLState: Invalid blending: ",X);break}else switch(X){case js:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Fi:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case nu:console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case iu:console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:console.error("THREE.WebGLState: Invalid blending: ",X);break}y=null,_=null,T=null,A=null,E.set(0,0,0),L=0,m=X,w=q}return}Pt=Pt||Tt,yt=yt||Nt,Jt=Jt||Ht,(Tt!==d||Pt!==v)&&(i.blendEquationSeparate(Re[Tt],Re[Pt]),d=Tt,v=Pt),(Nt!==y||Ht!==_||yt!==T||Jt!==A)&&(i.blendFuncSeparate(k[Nt],k[Ht],k[yt],k[Jt]),y=Nt,_=Ht,T=yt,A=Jt),(M.equals(E)===!1||P!==L)&&(i.blendColor(M.r,M.g,M.b,P),E.copy(M),L=P),m=X,w=!1}function z(X,Tt){X.side===Qe?_t(i.CULL_FACE):st(i.CULL_FACE);let Nt=X.side===pn;Tt&&(Nt=!Nt),W(Nt),X.blending===js&&X.transparent===!1?R(os):R(X.blending,X.blendEquation,X.blendSrc,X.blendDst,X.blendEquationAlpha,X.blendSrcAlpha,X.blendDstAlpha,X.blendColor,X.blendAlpha,X.premultipliedAlpha),o.setFunc(X.depthFunc),o.setTest(X.depthTest),o.setMask(X.depthWrite),a.setMask(X.colorWrite);let Ht=X.stencilWrite;r.setTest(Ht),Ht&&(r.setMask(X.stencilWriteMask),r.setFunc(X.stencilFunc,X.stencilRef,X.stencilFuncMask),r.setOp(X.stencilFail,X.stencilZFail,X.stencilZPass)),lt(X.polygonOffset,X.polygonOffsetFactor,X.polygonOffsetUnits),X.alphaToCoverage===!0?st(i.SAMPLE_ALPHA_TO_COVERAGE):_t(i.SAMPLE_ALPHA_TO_COVERAGE)}function W(X){S!==X&&(X?i.frontFace(i.CW):i.frontFace(i.CCW),S=X)}function j(X){X!==Of?(st(i.CULL_FACE),X!==I&&(X===tu?i.cullFace(i.BACK):X===kf?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):_t(i.CULL_FACE),I=X}function ut(X){X!==U&&(F&&i.lineWidth(X),U=X)}function lt(X,Tt,Nt){X?(st(i.POLYGON_OFFSET_FILL),(G!==Tt||V!==Nt)&&(i.polygonOffset(Tt,Nt),G=Tt,V=Nt)):_t(i.POLYGON_OFFSET_FILL)}function Mt(X){X?st(i.SCISSOR_TEST):_t(i.SCISSOR_TEST)}function Wt(X){X===void 0&&(X=i.TEXTURE0+N-1),H!==X&&(i.activeTexture(X),H=X)}function J(X,Tt,Nt){Nt===void 0&&(H===null?Nt=i.TEXTURE0+N-1:Nt=H);let Ht=dt[Nt];Ht===void 0&&(Ht={type:void 0,texture:void 0},dt[Nt]=Ht),(Ht.type!==X||Ht.texture!==Tt)&&(H!==Nt&&(i.activeTexture(Nt),H=Nt),i.bindTexture(X,Tt||Q[X]),Ht.type=X,Ht.texture=Tt)}function C(){let X=dt[H];X!==void 0&&X.type!==void 0&&(i.bindTexture(X.type,null),X.type=void 0,X.texture=void 0)}function b(){try{i.compressedTexImage2D(...arguments)}catch(X){console.error("THREE.WebGLState:",X)}}function B(){try{i.compressedTexImage3D(...arguments)}catch(X){console.error("THREE.WebGLState:",X)}}function tt(){try{i.texSubImage2D(...arguments)}catch(X){console.error("THREE.WebGLState:",X)}}function ot(){try{i.texSubImage3D(...arguments)}catch(X){console.error("THREE.WebGLState:",X)}}function nt(){try{i.compressedTexSubImage2D(...arguments)}catch(X){console.error("THREE.WebGLState:",X)}}function Et(){try{i.compressedTexSubImage3D(...arguments)}catch(X){console.error("THREE.WebGLState:",X)}}function mt(){try{i.texStorage2D(...arguments)}catch(X){console.error("THREE.WebGLState:",X)}}function Rt(){try{i.texStorage3D(...arguments)}catch(X){console.error("THREE.WebGLState:",X)}}function gt(){try{i.texImage2D(...arguments)}catch(X){console.error("THREE.WebGLState:",X)}}function pt(){try{i.texImage3D(...arguments)}catch(X){console.error("THREE.WebGLState:",X)}}function it(X){Zt.equals(X)===!1&&(i.scissor(X.x,X.y,X.z,X.w),Zt.copy(X))}function Dt(X){Yt.equals(X)===!1&&(i.viewport(X.x,X.y,X.z,X.w),Yt.copy(X))}function St(X,Tt){let Nt=l.get(Tt);Nt===void 0&&(Nt=new WeakMap,l.set(Tt,Nt));let Ht=Nt.get(X);Ht===void 0&&(Ht=i.getUniformBlockIndex(Tt,X.name),Nt.set(X,Ht))}function wt(X,Tt){let Ht=l.get(Tt).get(X);c.get(Tt)!==Ht&&(i.uniformBlockBinding(Tt,Ht,X.__bindingPointIndex),c.set(Tt,Ht))}function Xt(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),h={},H=null,dt={},u={},f=new WeakMap,p=[],x=null,g=!1,m=null,d=null,y=null,_=null,v=null,T=null,A=null,E=new te(0,0,0),L=0,w=!1,S=null,I=null,U=null,G=null,V=null,Zt.set(0,0,i.canvas.width,i.canvas.height),Yt.set(0,0,i.canvas.width,i.canvas.height),a.reset(),o.reset(),r.reset()}return{buffers:{color:a,depth:o,stencil:r},enable:st,disable:_t,bindFramebuffer:vt,drawBuffers:zt,useProgram:jt,setBlending:R,setMaterial:z,setFlipSided:W,setCullFace:j,setLineWidth:ut,setPolygonOffset:lt,setScissorTest:Mt,activeTexture:Wt,bindTexture:J,unbindTexture:C,compressedTexImage2D:b,compressedTexImage3D:B,texImage2D:gt,texImage3D:pt,updateUBOMapping:St,uniformBlockBinding:wt,texStorage2D:mt,texStorage3D:Rt,texSubImage2D:tt,texSubImage3D:ot,compressedTexSubImage2D:nt,compressedTexSubImage3D:Et,scissor:it,viewport:Dt,reset:Xt}}function Av(i,t,e,n,s,a,o){let r=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new Lt,h=new WeakMap,u,f=new WeakMap,p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function x(C,b){return p?new OffscreenCanvas(C,b):ka("canvas")}function g(C,b,B){let tt=1,ot=J(C);if((ot.width>B||ot.height>B)&&(tt=B/Math.max(ot.width,ot.height)),tt<1)if(typeof HTMLImageElement<"u"&&C instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&C instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&C instanceof ImageBitmap||typeof VideoFrame<"u"&&C instanceof VideoFrame){let nt=Math.floor(tt*ot.width),Et=Math.floor(tt*ot.height);u===void 0&&(u=x(nt,Et));let mt=b?x(nt,Et):u;return mt.width=nt,mt.height=Et,mt.getContext("2d").drawImage(C,0,0,nt,Et),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+ot.width+"x"+ot.height+") to ("+nt+"x"+Et+")."),mt}else return"data"in C&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+ot.width+"x"+ot.height+")."),C;return C}function m(C){return C.generateMipmaps}function d(C){i.generateMipmap(C)}function y(C){return C.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:C.isWebGL3DRenderTarget?i.TEXTURE_3D:C.isWebGLArrayRenderTarget||C.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function _(C,b,B,tt,ot=!1){if(C!==null){if(i[C]!==void 0)return i[C];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+C+"'")}let nt=b;if(b===i.RED&&(B===i.FLOAT&&(nt=i.R32F),B===i.HALF_FLOAT&&(nt=i.R16F),B===i.UNSIGNED_BYTE&&(nt=i.R8)),b===i.RED_INTEGER&&(B===i.UNSIGNED_BYTE&&(nt=i.R8UI),B===i.UNSIGNED_SHORT&&(nt=i.R16UI),B===i.UNSIGNED_INT&&(nt=i.R32UI),B===i.BYTE&&(nt=i.R8I),B===i.SHORT&&(nt=i.R16I),B===i.INT&&(nt=i.R32I)),b===i.RG&&(B===i.FLOAT&&(nt=i.RG32F),B===i.HALF_FLOAT&&(nt=i.RG16F),B===i.UNSIGNED_BYTE&&(nt=i.RG8)),b===i.RG_INTEGER&&(B===i.UNSIGNED_BYTE&&(nt=i.RG8UI),B===i.UNSIGNED_SHORT&&(nt=i.RG16UI),B===i.UNSIGNED_INT&&(nt=i.RG32UI),B===i.BYTE&&(nt=i.RG8I),B===i.SHORT&&(nt=i.RG16I),B===i.INT&&(nt=i.RG32I)),b===i.RGB_INTEGER&&(B===i.UNSIGNED_BYTE&&(nt=i.RGB8UI),B===i.UNSIGNED_SHORT&&(nt=i.RGB16UI),B===i.UNSIGNED_INT&&(nt=i.RGB32UI),B===i.BYTE&&(nt=i.RGB8I),B===i.SHORT&&(nt=i.RGB16I),B===i.INT&&(nt=i.RGB32I)),b===i.RGBA_INTEGER&&(B===i.UNSIGNED_BYTE&&(nt=i.RGBA8UI),B===i.UNSIGNED_SHORT&&(nt=i.RGBA16UI),B===i.UNSIGNED_INT&&(nt=i.RGBA32UI),B===i.BYTE&&(nt=i.RGBA8I),B===i.SHORT&&(nt=i.RGBA16I),B===i.INT&&(nt=i.RGBA32I)),b===i.RGB&&(B===i.UNSIGNED_INT_5_9_9_9_REV&&(nt=i.RGB9_E5),B===i.UNSIGNED_INT_10F_11F_11F_REV&&(nt=i.R11F_G11F_B10F)),b===i.RGBA){let Et=ot?Ba:Ie.getTransfer(tt);B===i.FLOAT&&(nt=i.RGBA32F),B===i.HALF_FLOAT&&(nt=i.RGBA16F),B===i.UNSIGNED_BYTE&&(nt=Et===Fe?i.SRGB8_ALPHA8:i.RGBA8),B===i.UNSIGNED_SHORT_4_4_4_4&&(nt=i.RGBA4),B===i.UNSIGNED_SHORT_5_5_5_1&&(nt=i.RGB5_A1)}return(nt===i.R16F||nt===i.R32F||nt===i.RG16F||nt===i.RG32F||nt===i.RGBA16F||nt===i.RGBA32F)&&t.get("EXT_color_buffer_float"),nt}function v(C,b){let B;return C?b===null||b===zs||b===Qr?B=i.DEPTH24_STENCIL8:b===Yn?B=i.DEPTH32F_STENCIL8:b===jr&&(B=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):b===null||b===zs||b===Qr?B=i.DEPTH_COMPONENT24:b===Yn?B=i.DEPTH_COMPONENT32F:b===jr&&(B=i.DEPTH_COMPONENT16),B}function T(C,b){return m(C)===!0||C.isFramebufferTexture&&C.minFilter!==Ln&&C.minFilter!==Sn?Math.log2(Math.max(b.width,b.height))+1:C.mipmaps!==void 0&&C.mipmaps.length>0?C.mipmaps.length:C.isCompressedTexture&&Array.isArray(C.image)?b.mipmaps.length:1}function A(C){let b=C.target;b.removeEventListener("dispose",A),L(b),b.isVideoTexture&&h.delete(b)}function E(C){let b=C.target;b.removeEventListener("dispose",E),S(b)}function L(C){let b=n.get(C);if(b.__webglInit===void 0)return;let B=C.source,tt=f.get(B);if(tt){let ot=tt[b.__cacheKey];ot.usedTimes--,ot.usedTimes===0&&w(C),Object.keys(tt).length===0&&f.delete(B)}n.remove(C)}function w(C){let b=n.get(C);i.deleteTexture(b.__webglTexture);let B=C.source,tt=f.get(B);delete tt[b.__cacheKey],o.memory.textures--}function S(C){let b=n.get(C);if(C.depthTexture&&(C.depthTexture.dispose(),n.remove(C.depthTexture)),C.isWebGLCubeRenderTarget)for(let tt=0;tt<6;tt++){if(Array.isArray(b.__webglFramebuffer[tt]))for(let ot=0;ot<b.__webglFramebuffer[tt].length;ot++)i.deleteFramebuffer(b.__webglFramebuffer[tt][ot]);else i.deleteFramebuffer(b.__webglFramebuffer[tt]);b.__webglDepthbuffer&&i.deleteRenderbuffer(b.__webglDepthbuffer[tt])}else{if(Array.isArray(b.__webglFramebuffer))for(let tt=0;tt<b.__webglFramebuffer.length;tt++)i.deleteFramebuffer(b.__webglFramebuffer[tt]);else i.deleteFramebuffer(b.__webglFramebuffer);if(b.__webglDepthbuffer&&i.deleteRenderbuffer(b.__webglDepthbuffer),b.__webglMultisampledFramebuffer&&i.deleteFramebuffer(b.__webglMultisampledFramebuffer),b.__webglColorRenderbuffer)for(let tt=0;tt<b.__webglColorRenderbuffer.length;tt++)b.__webglColorRenderbuffer[tt]&&i.deleteRenderbuffer(b.__webglColorRenderbuffer[tt]);b.__webglDepthRenderbuffer&&i.deleteRenderbuffer(b.__webglDepthRenderbuffer)}let B=C.textures;for(let tt=0,ot=B.length;tt<ot;tt++){let nt=n.get(B[tt]);nt.__webglTexture&&(i.deleteTexture(nt.__webglTexture),o.memory.textures--),n.remove(B[tt])}n.remove(C)}let I=0;function U(){I=0}function G(){let C=I;return C>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+C+" texture units while this GPU supports only "+s.maxTextures),I+=1,C}function V(C){let b=[];return b.push(C.wrapS),b.push(C.wrapT),b.push(C.wrapR||0),b.push(C.magFilter),b.push(C.minFilter),b.push(C.anisotropy),b.push(C.internalFormat),b.push(C.format),b.push(C.type),b.push(C.generateMipmaps),b.push(C.premultiplyAlpha),b.push(C.flipY),b.push(C.unpackAlignment),b.push(C.colorSpace),b.join()}function N(C,b){let B=n.get(C);if(C.isVideoTexture&&Mt(C),C.isRenderTargetTexture===!1&&C.isExternalTexture!==!0&&C.version>0&&B.__version!==C.version){let tt=C.image;if(tt===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(tt.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Q(B,C,b);return}}else C.isExternalTexture&&(B.__webglTexture=C.sourceTexture?C.sourceTexture:null);e.bindTexture(i.TEXTURE_2D,B.__webglTexture,i.TEXTURE0+b)}function F(C,b){let B=n.get(C);if(C.isRenderTargetTexture===!1&&C.version>0&&B.__version!==C.version){Q(B,C,b);return}e.bindTexture(i.TEXTURE_2D_ARRAY,B.__webglTexture,i.TEXTURE0+b)}function K(C,b){let B=n.get(C);if(C.isRenderTargetTexture===!1&&C.version>0&&B.__version!==C.version){Q(B,C,b);return}e.bindTexture(i.TEXTURE_3D,B.__webglTexture,i.TEXTURE0+b)}function $(C,b){let B=n.get(C);if(C.version>0&&B.__version!==C.version){st(B,C,b);return}e.bindTexture(i.TEXTURE_CUBE_MAP,B.__webglTexture,i.TEXTURE0+b)}let H={[Gr]:i.REPEAT,[Es]:i.CLAMP_TO_EDGE,[fc]:i.MIRRORED_REPEAT},dt={[Ln]:i.NEAREST,[fd]:i.NEAREST_MIPMAP_NEAREST,[vo]:i.NEAREST_MIPMAP_LINEAR,[Sn]:i.LINEAR,[Zc]:i.LINEAR_MIPMAP_NEAREST,[zi]:i.LINEAR_MIPMAP_LINEAR},bt={[gd]:i.NEVER,[bd]:i.ALWAYS,[xd]:i.LESS,[pu]:i.LEQUAL,[vd]:i.EQUAL,[Md]:i.GEQUAL,[yd]:i.GREATER,[_d]:i.NOTEQUAL};function Vt(C,b){if(b.type===Yn&&t.has("OES_texture_float_linear")===!1&&(b.magFilter===Sn||b.magFilter===Zc||b.magFilter===vo||b.magFilter===zi||b.minFilter===Sn||b.minFilter===Zc||b.minFilter===vo||b.minFilter===zi)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(C,i.TEXTURE_WRAP_S,H[b.wrapS]),i.texParameteri(C,i.TEXTURE_WRAP_T,H[b.wrapT]),(C===i.TEXTURE_3D||C===i.TEXTURE_2D_ARRAY)&&i.texParameteri(C,i.TEXTURE_WRAP_R,H[b.wrapR]),i.texParameteri(C,i.TEXTURE_MAG_FILTER,dt[b.magFilter]),i.texParameteri(C,i.TEXTURE_MIN_FILTER,dt[b.minFilter]),b.compareFunction&&(i.texParameteri(C,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(C,i.TEXTURE_COMPARE_FUNC,bt[b.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(b.magFilter===Ln||b.minFilter!==vo&&b.minFilter!==zi||b.type===Yn&&t.has("OES_texture_float_linear")===!1)return;if(b.anisotropy>1||n.get(b).__currentAnisotropy){let B=t.get("EXT_texture_filter_anisotropic");i.texParameterf(C,B.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(b.anisotropy,s.getMaxAnisotropy())),n.get(b).__currentAnisotropy=b.anisotropy}}}function Zt(C,b){let B=!1;C.__webglInit===void 0&&(C.__webglInit=!0,b.addEventListener("dispose",A));let tt=b.source,ot=f.get(tt);ot===void 0&&(ot={},f.set(tt,ot));let nt=V(b);if(nt!==C.__cacheKey){ot[nt]===void 0&&(ot[nt]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,B=!0),ot[nt].usedTimes++;let Et=ot[C.__cacheKey];Et!==void 0&&(ot[C.__cacheKey].usedTimes--,Et.usedTimes===0&&w(b)),C.__cacheKey=nt,C.__webglTexture=ot[nt].texture}return B}function Yt(C,b,B){return Math.floor(Math.floor(C/B)/b)}function fe(C,b,B,tt){let nt=C.updateRanges;if(nt.length===0)e.texSubImage2D(i.TEXTURE_2D,0,0,0,b.width,b.height,B,tt,b.data);else{nt.sort((pt,it)=>pt.start-it.start);let Et=0;for(let pt=1;pt<nt.length;pt++){let it=nt[Et],Dt=nt[pt],St=it.start+it.count,wt=Yt(Dt.start,b.width,4),Xt=Yt(it.start,b.width,4);Dt.start<=St+1&&wt===Xt&&Yt(Dt.start+Dt.count-1,b.width,4)===wt?it.count=Math.max(it.count,Dt.start+Dt.count-it.start):(++Et,nt[Et]=Dt)}nt.length=Et+1;let mt=i.getParameter(i.UNPACK_ROW_LENGTH),Rt=i.getParameter(i.UNPACK_SKIP_PIXELS),gt=i.getParameter(i.UNPACK_SKIP_ROWS);i.pixelStorei(i.UNPACK_ROW_LENGTH,b.width);for(let pt=0,it=nt.length;pt<it;pt++){let Dt=nt[pt],St=Math.floor(Dt.start/4),wt=Math.ceil(Dt.count/4),Xt=St%b.width,X=Math.floor(St/b.width),Tt=wt,Nt=1;i.pixelStorei(i.UNPACK_SKIP_PIXELS,Xt),i.pixelStorei(i.UNPACK_SKIP_ROWS,X),e.texSubImage2D(i.TEXTURE_2D,0,Xt,X,Tt,Nt,B,tt,b.data)}C.clearUpdateRanges(),i.pixelStorei(i.UNPACK_ROW_LENGTH,mt),i.pixelStorei(i.UNPACK_SKIP_PIXELS,Rt),i.pixelStorei(i.UNPACK_SKIP_ROWS,gt)}}function Q(C,b,B){let tt=i.TEXTURE_2D;(b.isDataArrayTexture||b.isCompressedArrayTexture)&&(tt=i.TEXTURE_2D_ARRAY),b.isData3DTexture&&(tt=i.TEXTURE_3D);let ot=Zt(C,b),nt=b.source;e.bindTexture(tt,C.__webglTexture,i.TEXTURE0+B);let Et=n.get(nt);if(nt.version!==Et.__version||ot===!0){e.activeTexture(i.TEXTURE0+B);let mt=Ie.getPrimaries(Ie.workingColorSpace),Rt=b.colorSpace===ls?null:Ie.getPrimaries(b.colorSpace),gt=b.colorSpace===ls||mt===Rt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,b.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,b.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,gt);let pt=g(b.image,!1,s.maxTextureSize);pt=Wt(b,pt);let it=a.convert(b.format,b.colorSpace),Dt=a.convert(b.type),St=_(b.internalFormat,it,Dt,b.colorSpace,b.isVideoTexture);Vt(tt,b);let wt,Xt=b.mipmaps,X=b.isVideoTexture!==!0,Tt=Et.__version===void 0||ot===!0,Nt=nt.dataReady,Ht=T(b,pt);if(b.isDepthTexture)St=v(b.format===ta,b.type),Tt&&(X?e.texStorage2D(i.TEXTURE_2D,1,St,pt.width,pt.height):e.texImage2D(i.TEXTURE_2D,0,St,pt.width,pt.height,0,it,Dt,null));else if(b.isDataTexture)if(Xt.length>0){X&&Tt&&e.texStorage2D(i.TEXTURE_2D,Ht,St,Xt[0].width,Xt[0].height);for(let Pt=0,yt=Xt.length;Pt<yt;Pt++)wt=Xt[Pt],X?Nt&&e.texSubImage2D(i.TEXTURE_2D,Pt,0,0,wt.width,wt.height,it,Dt,wt.data):e.texImage2D(i.TEXTURE_2D,Pt,St,wt.width,wt.height,0,it,Dt,wt.data);b.generateMipmaps=!1}else X?(Tt&&e.texStorage2D(i.TEXTURE_2D,Ht,St,pt.width,pt.height),Nt&&fe(b,pt,it,Dt)):e.texImage2D(i.TEXTURE_2D,0,St,pt.width,pt.height,0,it,Dt,pt.data);else if(b.isCompressedTexture)if(b.isCompressedArrayTexture){X&&Tt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,Ht,St,Xt[0].width,Xt[0].height,pt.depth);for(let Pt=0,yt=Xt.length;Pt<yt;Pt++)if(wt=Xt[Pt],b.format!==Dn)if(it!==null)if(X){if(Nt)if(b.layerUpdates.size>0){let Jt=bu(wt.width,wt.height,b.format,b.type);for(let M of b.layerUpdates){let P=wt.data.subarray(M*Jt/wt.data.BYTES_PER_ELEMENT,(M+1)*Jt/wt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,Pt,0,0,M,wt.width,wt.height,1,it,P)}b.clearLayerUpdates()}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,Pt,0,0,0,wt.width,wt.height,pt.depth,it,wt.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,Pt,St,wt.width,wt.height,pt.depth,0,wt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else X?Nt&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,Pt,0,0,0,wt.width,wt.height,pt.depth,it,Dt,wt.data):e.texImage3D(i.TEXTURE_2D_ARRAY,Pt,St,wt.width,wt.height,pt.depth,0,it,Dt,wt.data)}else{X&&Tt&&e.texStorage2D(i.TEXTURE_2D,Ht,St,Xt[0].width,Xt[0].height);for(let Pt=0,yt=Xt.length;Pt<yt;Pt++)wt=Xt[Pt],b.format!==Dn?it!==null?X?Nt&&e.compressedTexSubImage2D(i.TEXTURE_2D,Pt,0,0,wt.width,wt.height,it,wt.data):e.compressedTexImage2D(i.TEXTURE_2D,Pt,St,wt.width,wt.height,0,wt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):X?Nt&&e.texSubImage2D(i.TEXTURE_2D,Pt,0,0,wt.width,wt.height,it,Dt,wt.data):e.texImage2D(i.TEXTURE_2D,Pt,St,wt.width,wt.height,0,it,Dt,wt.data)}else if(b.isDataArrayTexture)if(X){if(Tt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,Ht,St,pt.width,pt.height,pt.depth),Nt)if(b.layerUpdates.size>0){let Pt=bu(pt.width,pt.height,b.format,b.type);for(let yt of b.layerUpdates){let Jt=pt.data.subarray(yt*Pt/pt.data.BYTES_PER_ELEMENT,(yt+1)*Pt/pt.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,yt,pt.width,pt.height,1,it,Dt,Jt)}b.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,pt.width,pt.height,pt.depth,it,Dt,pt.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,St,pt.width,pt.height,pt.depth,0,it,Dt,pt.data);else if(b.isData3DTexture)X?(Tt&&e.texStorage3D(i.TEXTURE_3D,Ht,St,pt.width,pt.height,pt.depth),Nt&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,pt.width,pt.height,pt.depth,it,Dt,pt.data)):e.texImage3D(i.TEXTURE_3D,0,St,pt.width,pt.height,pt.depth,0,it,Dt,pt.data);else if(b.isFramebufferTexture){if(Tt)if(X)e.texStorage2D(i.TEXTURE_2D,Ht,St,pt.width,pt.height);else{let Pt=pt.width,yt=pt.height;for(let Jt=0;Jt<Ht;Jt++)e.texImage2D(i.TEXTURE_2D,Jt,St,Pt,yt,0,it,Dt,null),Pt>>=1,yt>>=1}}else if(Xt.length>0){if(X&&Tt){let Pt=J(Xt[0]);e.texStorage2D(i.TEXTURE_2D,Ht,St,Pt.width,Pt.height)}for(let Pt=0,yt=Xt.length;Pt<yt;Pt++)wt=Xt[Pt],X?Nt&&e.texSubImage2D(i.TEXTURE_2D,Pt,0,0,it,Dt,wt):e.texImage2D(i.TEXTURE_2D,Pt,St,it,Dt,wt);b.generateMipmaps=!1}else if(X){if(Tt){let Pt=J(pt);e.texStorage2D(i.TEXTURE_2D,Ht,St,Pt.width,Pt.height)}Nt&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,it,Dt,pt)}else e.texImage2D(i.TEXTURE_2D,0,St,it,Dt,pt);m(b)&&d(tt),Et.__version=nt.version,b.onUpdate&&b.onUpdate(b)}C.__version=b.version}function st(C,b,B){if(b.image.length!==6)return;let tt=Zt(C,b),ot=b.source;e.bindTexture(i.TEXTURE_CUBE_MAP,C.__webglTexture,i.TEXTURE0+B);let nt=n.get(ot);if(ot.version!==nt.__version||tt===!0){e.activeTexture(i.TEXTURE0+B);let Et=Ie.getPrimaries(Ie.workingColorSpace),mt=b.colorSpace===ls?null:Ie.getPrimaries(b.colorSpace),Rt=b.colorSpace===ls||Et===mt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,b.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,b.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Rt);let gt=b.isCompressedTexture||b.image[0].isCompressedTexture,pt=b.image[0]&&b.image[0].isDataTexture,it=[];for(let yt=0;yt<6;yt++)!gt&&!pt?it[yt]=g(b.image[yt],!0,s.maxCubemapSize):it[yt]=pt?b.image[yt].image:b.image[yt],it[yt]=Wt(b,it[yt]);let Dt=it[0],St=a.convert(b.format,b.colorSpace),wt=a.convert(b.type),Xt=_(b.internalFormat,St,wt,b.colorSpace),X=b.isVideoTexture!==!0,Tt=nt.__version===void 0||tt===!0,Nt=ot.dataReady,Ht=T(b,Dt);Vt(i.TEXTURE_CUBE_MAP,b);let Pt;if(gt){X&&Tt&&e.texStorage2D(i.TEXTURE_CUBE_MAP,Ht,Xt,Dt.width,Dt.height);for(let yt=0;yt<6;yt++){Pt=it[yt].mipmaps;for(let Jt=0;Jt<Pt.length;Jt++){let M=Pt[Jt];b.format!==Dn?St!==null?X?Nt&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,Jt,0,0,M.width,M.height,St,M.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,Jt,Xt,M.width,M.height,0,M.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):X?Nt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,Jt,0,0,M.width,M.height,St,wt,M.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,Jt,Xt,M.width,M.height,0,St,wt,M.data)}}}else{if(Pt=b.mipmaps,X&&Tt){Pt.length>0&&Ht++;let yt=J(it[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,Ht,Xt,yt.width,yt.height)}for(let yt=0;yt<6;yt++)if(pt){X?Nt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,0,0,0,it[yt].width,it[yt].height,St,wt,it[yt].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,0,Xt,it[yt].width,it[yt].height,0,St,wt,it[yt].data);for(let Jt=0;Jt<Pt.length;Jt++){let P=Pt[Jt].image[yt].image;X?Nt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,Jt+1,0,0,P.width,P.height,St,wt,P.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,Jt+1,Xt,P.width,P.height,0,St,wt,P.data)}}else{X?Nt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,0,0,0,St,wt,it[yt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,0,Xt,St,wt,it[yt]);for(let Jt=0;Jt<Pt.length;Jt++){let M=Pt[Jt];X?Nt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,Jt+1,0,0,St,wt,M.image[yt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,Jt+1,Xt,St,wt,M.image[yt])}}}m(b)&&d(i.TEXTURE_CUBE_MAP),nt.__version=ot.version,b.onUpdate&&b.onUpdate(b)}C.__version=b.version}function _t(C,b,B,tt,ot,nt){let Et=a.convert(B.format,B.colorSpace),mt=a.convert(B.type),Rt=_(B.internalFormat,Et,mt,B.colorSpace),gt=n.get(b),pt=n.get(B);if(pt.__renderTarget=b,!gt.__hasExternalTextures){let it=Math.max(1,b.width>>nt),Dt=Math.max(1,b.height>>nt);ot===i.TEXTURE_3D||ot===i.TEXTURE_2D_ARRAY?e.texImage3D(ot,nt,Rt,it,Dt,b.depth,0,Et,mt,null):e.texImage2D(ot,nt,Rt,it,Dt,0,Et,mt,null)}e.bindFramebuffer(i.FRAMEBUFFER,C),lt(b)?r.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,tt,ot,pt.__webglTexture,0,ut(b)):(ot===i.TEXTURE_2D||ot>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&ot<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,tt,ot,pt.__webglTexture,nt),e.bindFramebuffer(i.FRAMEBUFFER,null)}function vt(C,b,B){if(i.bindRenderbuffer(i.RENDERBUFFER,C),b.depthBuffer){let tt=b.depthTexture,ot=tt&&tt.isDepthTexture?tt.type:null,nt=v(b.stencilBuffer,ot),Et=b.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,mt=ut(b);lt(b)?r.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,mt,nt,b.width,b.height):B?i.renderbufferStorageMultisample(i.RENDERBUFFER,mt,nt,b.width,b.height):i.renderbufferStorage(i.RENDERBUFFER,nt,b.width,b.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,Et,i.RENDERBUFFER,C)}else{let tt=b.textures;for(let ot=0;ot<tt.length;ot++){let nt=tt[ot],Et=a.convert(nt.format,nt.colorSpace),mt=a.convert(nt.type),Rt=_(nt.internalFormat,Et,mt,nt.colorSpace),gt=ut(b);B&&lt(b)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,gt,Rt,b.width,b.height):lt(b)?r.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,gt,Rt,b.width,b.height):i.renderbufferStorage(i.RENDERBUFFER,Rt,b.width,b.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function zt(C,b){if(b&&b.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(i.FRAMEBUFFER,C),!(b.depthTexture&&b.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let tt=n.get(b.depthTexture);tt.__renderTarget=b,(!tt.__webglTexture||b.depthTexture.image.width!==b.width||b.depthTexture.image.height!==b.height)&&(b.depthTexture.image.width=b.width,b.depthTexture.image.height=b.height,b.depthTexture.needsUpdate=!0),N(b.depthTexture,0);let ot=tt.__webglTexture,nt=ut(b);if(b.depthTexture.format===Hr)lt(b)?r.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,ot,0,nt):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,ot,0);else if(b.depthTexture.format===ta)lt(b)?r.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,ot,0,nt):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,ot,0);else throw new Error("Unknown depthTexture format")}function jt(C){let b=n.get(C),B=C.isWebGLCubeRenderTarget===!0;if(b.__boundDepthTexture!==C.depthTexture){let tt=C.depthTexture;if(b.__depthDisposeCallback&&b.__depthDisposeCallback(),tt){let ot=()=>{delete b.__boundDepthTexture,delete b.__depthDisposeCallback,tt.removeEventListener("dispose",ot)};tt.addEventListener("dispose",ot),b.__depthDisposeCallback=ot}b.__boundDepthTexture=tt}if(C.depthTexture&&!b.__autoAllocateDepthBuffer){if(B)throw new Error("target.depthTexture not supported in Cube render targets");let tt=C.texture.mipmaps;tt&&tt.length>0?zt(b.__webglFramebuffer[0],C):zt(b.__webglFramebuffer,C)}else if(B){b.__webglDepthbuffer=[];for(let tt=0;tt<6;tt++)if(e.bindFramebuffer(i.FRAMEBUFFER,b.__webglFramebuffer[tt]),b.__webglDepthbuffer[tt]===void 0)b.__webglDepthbuffer[tt]=i.createRenderbuffer(),vt(b.__webglDepthbuffer[tt],C,!1);else{let ot=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,nt=b.__webglDepthbuffer[tt];i.bindRenderbuffer(i.RENDERBUFFER,nt),i.framebufferRenderbuffer(i.FRAMEBUFFER,ot,i.RENDERBUFFER,nt)}}else{let tt=C.texture.mipmaps;if(tt&&tt.length>0?e.bindFramebuffer(i.FRAMEBUFFER,b.__webglFramebuffer[0]):e.bindFramebuffer(i.FRAMEBUFFER,b.__webglFramebuffer),b.__webglDepthbuffer===void 0)b.__webglDepthbuffer=i.createRenderbuffer(),vt(b.__webglDepthbuffer,C,!1);else{let ot=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,nt=b.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,nt),i.framebufferRenderbuffer(i.FRAMEBUFFER,ot,i.RENDERBUFFER,nt)}}e.bindFramebuffer(i.FRAMEBUFFER,null)}function Re(C,b,B){let tt=n.get(C);b!==void 0&&_t(tt.__webglFramebuffer,C,C.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),B!==void 0&&jt(C)}function k(C){let b=C.texture,B=n.get(C),tt=n.get(b);C.addEventListener("dispose",E);let ot=C.textures,nt=C.isWebGLCubeRenderTarget===!0,Et=ot.length>1;if(Et||(tt.__webglTexture===void 0&&(tt.__webglTexture=i.createTexture()),tt.__version=b.version,o.memory.textures++),nt){B.__webglFramebuffer=[];for(let mt=0;mt<6;mt++)if(b.mipmaps&&b.mipmaps.length>0){B.__webglFramebuffer[mt]=[];for(let Rt=0;Rt<b.mipmaps.length;Rt++)B.__webglFramebuffer[mt][Rt]=i.createFramebuffer()}else B.__webglFramebuffer[mt]=i.createFramebuffer()}else{if(b.mipmaps&&b.mipmaps.length>0){B.__webglFramebuffer=[];for(let mt=0;mt<b.mipmaps.length;mt++)B.__webglFramebuffer[mt]=i.createFramebuffer()}else B.__webglFramebuffer=i.createFramebuffer();if(Et)for(let mt=0,Rt=ot.length;mt<Rt;mt++){let gt=n.get(ot[mt]);gt.__webglTexture===void 0&&(gt.__webglTexture=i.createTexture(),o.memory.textures++)}if(C.samples>0&&lt(C)===!1){B.__webglMultisampledFramebuffer=i.createFramebuffer(),B.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,B.__webglMultisampledFramebuffer);for(let mt=0;mt<ot.length;mt++){let Rt=ot[mt];B.__webglColorRenderbuffer[mt]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,B.__webglColorRenderbuffer[mt]);let gt=a.convert(Rt.format,Rt.colorSpace),pt=a.convert(Rt.type),it=_(Rt.internalFormat,gt,pt,Rt.colorSpace,C.isXRRenderTarget===!0),Dt=ut(C);i.renderbufferStorageMultisample(i.RENDERBUFFER,Dt,it,C.width,C.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+mt,i.RENDERBUFFER,B.__webglColorRenderbuffer[mt])}i.bindRenderbuffer(i.RENDERBUFFER,null),C.depthBuffer&&(B.__webglDepthRenderbuffer=i.createRenderbuffer(),vt(B.__webglDepthRenderbuffer,C,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(nt){e.bindTexture(i.TEXTURE_CUBE_MAP,tt.__webglTexture),Vt(i.TEXTURE_CUBE_MAP,b);for(let mt=0;mt<6;mt++)if(b.mipmaps&&b.mipmaps.length>0)for(let Rt=0;Rt<b.mipmaps.length;Rt++)_t(B.__webglFramebuffer[mt][Rt],C,b,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+mt,Rt);else _t(B.__webglFramebuffer[mt],C,b,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+mt,0);m(b)&&d(i.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Et){for(let mt=0,Rt=ot.length;mt<Rt;mt++){let gt=ot[mt],pt=n.get(gt),it=i.TEXTURE_2D;(C.isWebGL3DRenderTarget||C.isWebGLArrayRenderTarget)&&(it=C.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(it,pt.__webglTexture),Vt(it,gt),_t(B.__webglFramebuffer,C,gt,i.COLOR_ATTACHMENT0+mt,it,0),m(gt)&&d(it)}e.unbindTexture()}else{let mt=i.TEXTURE_2D;if((C.isWebGL3DRenderTarget||C.isWebGLArrayRenderTarget)&&(mt=C.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(mt,tt.__webglTexture),Vt(mt,b),b.mipmaps&&b.mipmaps.length>0)for(let Rt=0;Rt<b.mipmaps.length;Rt++)_t(B.__webglFramebuffer[Rt],C,b,i.COLOR_ATTACHMENT0,mt,Rt);else _t(B.__webglFramebuffer,C,b,i.COLOR_ATTACHMENT0,mt,0);m(b)&&d(mt),e.unbindTexture()}C.depthBuffer&&jt(C)}function R(C){let b=C.textures;for(let B=0,tt=b.length;B<tt;B++){let ot=b[B];if(m(ot)){let nt=y(C),Et=n.get(ot).__webglTexture;e.bindTexture(nt,Et),d(nt),e.unbindTexture()}}}let z=[],W=[];function j(C){if(C.samples>0){if(lt(C)===!1){let b=C.textures,B=C.width,tt=C.height,ot=i.COLOR_BUFFER_BIT,nt=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Et=n.get(C),mt=b.length>1;if(mt)for(let gt=0;gt<b.length;gt++)e.bindFramebuffer(i.FRAMEBUFFER,Et.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,Et.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,Et.__webglMultisampledFramebuffer);let Rt=C.texture.mipmaps;Rt&&Rt.length>0?e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Et.__webglFramebuffer[0]):e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Et.__webglFramebuffer);for(let gt=0;gt<b.length;gt++){if(C.resolveDepthBuffer&&(C.depthBuffer&&(ot|=i.DEPTH_BUFFER_BIT),C.stencilBuffer&&C.resolveStencilBuffer&&(ot|=i.STENCIL_BUFFER_BIT)),mt){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,Et.__webglColorRenderbuffer[gt]);let pt=n.get(b[gt]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,pt,0)}i.blitFramebuffer(0,0,B,tt,0,0,B,tt,ot,i.NEAREST),c===!0&&(z.length=0,W.length=0,z.push(i.COLOR_ATTACHMENT0+gt),C.depthBuffer&&C.resolveDepthBuffer===!1&&(z.push(nt),W.push(nt),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,W)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,z))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),mt)for(let gt=0;gt<b.length;gt++){e.bindFramebuffer(i.FRAMEBUFFER,Et.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.RENDERBUFFER,Et.__webglColorRenderbuffer[gt]);let pt=n.get(b[gt]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,Et.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.TEXTURE_2D,pt,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Et.__webglMultisampledFramebuffer)}else if(C.depthBuffer&&C.resolveDepthBuffer===!1&&c){let b=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[b])}}}function ut(C){return Math.min(s.maxSamples,C.samples)}function lt(C){let b=n.get(C);return C.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&b.__useRenderToTexture!==!1}function Mt(C){let b=o.render.frame;h.get(C)!==b&&(h.set(C,b),C.update())}function Wt(C,b){let B=C.colorSpace,tt=C.format,ot=C.type;return C.isCompressedTexture===!0||C.isVideoTexture===!0||B!==es&&B!==ls&&(Ie.getTransfer(B)===Fe?(tt!==Dn||ot!==Ri)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",B)),b}function J(C){return typeof HTMLImageElement<"u"&&C instanceof HTMLImageElement?(l.width=C.naturalWidth||C.width,l.height=C.naturalHeight||C.height):typeof VideoFrame<"u"&&C instanceof VideoFrame?(l.width=C.displayWidth,l.height=C.displayHeight):(l.width=C.width,l.height=C.height),l}this.allocateTextureUnit=G,this.resetTextureUnits=U,this.setTexture2D=N,this.setTexture2DArray=F,this.setTexture3D=K,this.setTextureCube=$,this.rebindTextures=Re,this.setupRenderTarget=k,this.updateRenderTargetMipmap=R,this.updateMultisampleRenderTarget=j,this.setupDepthRenderbuffer=jt,this.setupFrameBufferTexture=_t,this.useMultisampledRTT=lt}function Ev(i,t){function e(n,s=ls){let a,o=Ie.getTransfer(s);if(n===Ri)return i.UNSIGNED_BYTE;if(n===Kc)return i.UNSIGNED_SHORT_4_4_4_4;if(n===jc)return i.UNSIGNED_SHORT_5_5_5_1;if(n===cu)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===lu)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===au)return i.BYTE;if(n===ou)return i.SHORT;if(n===jr)return i.UNSIGNED_SHORT;if(n===Jc)return i.INT;if(n===zs)return i.UNSIGNED_INT;if(n===Yn)return i.FLOAT;if(n===Bi)return i.HALF_FLOAT;if(n===hu)return i.ALPHA;if(n===uu)return i.RGB;if(n===Dn)return i.RGBA;if(n===Hr)return i.DEPTH_COMPONENT;if(n===ta)return i.DEPTH_STENCIL;if(n===ea)return i.RED;if(n===Qc)return i.RED_INTEGER;if(n===fu)return i.RG;if(n===tl)return i.RG_INTEGER;if(n===el)return i.RGBA_INTEGER;if(n===yo||n===_o||n===Mo||n===bo)if(o===Fe)if(a=t.get("WEBGL_compressed_texture_s3tc_srgb"),a!==null){if(n===yo)return a.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===_o)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Mo)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===bo)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(a=t.get("WEBGL_compressed_texture_s3tc"),a!==null){if(n===yo)return a.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===_o)return a.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Mo)return a.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===bo)return a.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===nl||n===il||n===sl||n===rl)if(a=t.get("WEBGL_compressed_texture_pvrtc"),a!==null){if(n===nl)return a.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===il)return a.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===sl)return a.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===rl)return a.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===al||n===ol||n===cl)if(a=t.get("WEBGL_compressed_texture_etc"),a!==null){if(n===al||n===ol)return o===Fe?a.COMPRESSED_SRGB8_ETC2:a.COMPRESSED_RGB8_ETC2;if(n===cl)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:a.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===ll||n===hl||n===ul||n===fl||n===dl||n===pl||n===ml||n===gl||n===xl||n===vl||n===yl||n===_l||n===Ml||n===bl)if(a=t.get("WEBGL_compressed_texture_astc"),a!==null){if(n===ll)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:a.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===hl)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:a.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===ul)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:a.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===fl)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:a.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===dl)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:a.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===pl)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:a.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===ml)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:a.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===gl)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:a.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===xl)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:a.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===vl)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:a.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===yl)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:a.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===_l)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:a.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Ml)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:a.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===bl)return o===Fe?a.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:a.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===wl||n===Sl||n===Tl)if(a=t.get("EXT_texture_compression_bptc"),a!==null){if(n===wl)return o===Fe?a.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:a.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Sl)return a.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Tl)return a.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===Al||n===El||n===Cl||n===Rl)if(a=t.get("EXT_texture_compression_rgtc"),a!==null){if(n===Al)return a.COMPRESSED_RED_RGTC1_EXT;if(n===El)return a.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Cl)return a.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Rl)return a.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Qr?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var Cv=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Rv=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Nu=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new Ka(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new on({vertexShader:Cv,fragmentShader:Rv,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new $t(new qn(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Fu=class extends ns{constructor(t,e){super();let n=this,s=null,a=1,o=null,r="local-floor",c=1,l=null,h=null,u=null,f=null,p=null,x=null,g=typeof XRWebGLBinding<"u",m=new Nu,d={},y=e.getContextAttributes(),_=null,v=null,T=[],A=[],E=new Lt,L=null,w=new Mn;w.viewport=new Ue;let S=new Mn;S.viewport=new Ue;let I=[w,S],U=new Fc,G=null,V=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Q){let st=T[Q];return st===void 0&&(st=new qr,T[Q]=st),st.getTargetRaySpace()},this.getControllerGrip=function(Q){let st=T[Q];return st===void 0&&(st=new qr,T[Q]=st),st.getGripSpace()},this.getHand=function(Q){let st=T[Q];return st===void 0&&(st=new qr,T[Q]=st),st.getHandSpace()};function N(Q){let st=A.indexOf(Q.inputSource);if(st===-1)return;let _t=T[st];_t!==void 0&&(_t.update(Q.inputSource,Q.frame,l||o),_t.dispatchEvent({type:Q.type,data:Q.inputSource}))}function F(){s.removeEventListener("select",N),s.removeEventListener("selectstart",N),s.removeEventListener("selectend",N),s.removeEventListener("squeeze",N),s.removeEventListener("squeezestart",N),s.removeEventListener("squeezeend",N),s.removeEventListener("end",F),s.removeEventListener("inputsourceschange",K);for(let Q=0;Q<T.length;Q++){let st=A[Q];st!==null&&(A[Q]=null,T[Q].disconnect(st))}G=null,V=null,m.reset();for(let Q in d)delete d[Q];t.setRenderTarget(_),p=null,f=null,u=null,s=null,v=null,fe.stop(),n.isPresenting=!1,t.setPixelRatio(L),t.setSize(E.width,E.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Q){a=Q,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Q){r=Q,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function(Q){l=Q},this.getBaseLayer=function(){return f!==null?f:p},this.getBinding=function(){return u===null&&g&&(u=new XRWebGLBinding(s,e)),u},this.getFrame=function(){return x},this.getSession=function(){return s},this.setSession=async function(Q){if(s=Q,s!==null){if(_=t.getRenderTarget(),s.addEventListener("select",N),s.addEventListener("selectstart",N),s.addEventListener("selectend",N),s.addEventListener("squeeze",N),s.addEventListener("squeezestart",N),s.addEventListener("squeezeend",N),s.addEventListener("end",F),s.addEventListener("inputsourceschange",K),y.xrCompatible!==!0&&await e.makeXRCompatible(),L=t.getPixelRatio(),t.getSize(E),g&&"createProjectionLayer"in XRWebGLBinding.prototype){let _t=null,vt=null,zt=null;y.depth&&(zt=y.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,_t=y.stencil?ta:Hr,vt=y.stencil?Qr:zs);let jt={colorFormat:e.RGBA8,depthFormat:zt,scaleFactor:a};u=this.getBinding(),f=u.createProjectionLayer(jt),s.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),v=new pi(f.textureWidth,f.textureHeight,{format:Dn,type:Ri,depthTexture:new Ja(f.textureWidth,f.textureHeight,vt,void 0,void 0,void 0,void 0,void 0,void 0,_t),stencilBuffer:y.stencil,colorSpace:t.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}else{let _t={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:a};p=new XRWebGLLayer(s,e,_t),s.updateRenderState({baseLayer:p}),t.setPixelRatio(1),t.setSize(p.framebufferWidth,p.framebufferHeight,!1),v=new pi(p.framebufferWidth,p.framebufferHeight,{format:Dn,type:Ri,colorSpace:t.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1})}v.isXRRenderTarget=!0,this.setFoveation(c),l=null,o=await s.requestReferenceSpace(r),fe.setContext(s),fe.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function K(Q){for(let st=0;st<Q.removed.length;st++){let _t=Q.removed[st],vt=A.indexOf(_t);vt>=0&&(A[vt]=null,T[vt].disconnect(_t))}for(let st=0;st<Q.added.length;st++){let _t=Q.added[st],vt=A.indexOf(_t);if(vt===-1){for(let jt=0;jt<T.length;jt++)if(jt>=A.length){A.push(_t),vt=jt;break}else if(A[jt]===null){A[jt]=_t,vt=jt;break}if(vt===-1)break}let zt=T[vt];zt&&zt.connect(_t)}}let $=new O,H=new O;function dt(Q,st,_t){$.setFromMatrixPosition(st.matrixWorld),H.setFromMatrixPosition(_t.matrixWorld);let vt=$.distanceTo(H),zt=st.projectionMatrix.elements,jt=_t.projectionMatrix.elements,Re=zt[14]/(zt[10]-1),k=zt[14]/(zt[10]+1),R=(zt[9]+1)/zt[5],z=(zt[9]-1)/zt[5],W=(zt[8]-1)/zt[0],j=(jt[8]+1)/jt[0],ut=Re*W,lt=Re*j,Mt=vt/(-W+j),Wt=Mt*-W;if(st.matrixWorld.decompose(Q.position,Q.quaternion,Q.scale),Q.translateX(Wt),Q.translateZ(Mt),Q.matrixWorld.compose(Q.position,Q.quaternion,Q.scale),Q.matrixWorldInverse.copy(Q.matrixWorld).invert(),zt[10]===-1)Q.projectionMatrix.copy(st.projectionMatrix),Q.projectionMatrixInverse.copy(st.projectionMatrixInverse);else{let J=Re+Mt,C=k+Mt,b=ut-Wt,B=lt+(vt-Wt),tt=R*k/C*J,ot=z*k/C*J;Q.projectionMatrix.makePerspective(b,B,tt,ot,J,C),Q.projectionMatrixInverse.copy(Q.projectionMatrix).invert()}}function bt(Q,st){st===null?Q.matrixWorld.copy(Q.matrix):Q.matrixWorld.multiplyMatrices(st.matrixWorld,Q.matrix),Q.matrixWorldInverse.copy(Q.matrixWorld).invert()}this.updateCamera=function(Q){if(s===null)return;let st=Q.near,_t=Q.far;m.texture!==null&&(m.depthNear>0&&(st=m.depthNear),m.depthFar>0&&(_t=m.depthFar)),U.near=S.near=w.near=st,U.far=S.far=w.far=_t,(G!==U.near||V!==U.far)&&(s.updateRenderState({depthNear:U.near,depthFar:U.far}),G=U.near,V=U.far),U.layers.mask=Q.layers.mask|6,w.layers.mask=U.layers.mask&3,S.layers.mask=U.layers.mask&5;let vt=Q.parent,zt=U.cameras;bt(U,vt);for(let jt=0;jt<zt.length;jt++)bt(zt[jt],vt);zt.length===2?dt(U,w,S):U.projectionMatrix.copy(w.projectionMatrix),Vt(Q,U,vt)};function Vt(Q,st,_t){_t===null?Q.matrix.copy(st.matrixWorld):(Q.matrix.copy(_t.matrixWorld),Q.matrix.invert(),Q.matrix.multiply(st.matrixWorld)),Q.matrix.decompose(Q.position,Q.quaternion,Q.scale),Q.updateMatrixWorld(!0),Q.projectionMatrix.copy(st.projectionMatrix),Q.projectionMatrixInverse.copy(st.projectionMatrixInverse),Q.isPerspectiveCamera&&(Q.fov=pc*2*Math.atan(1/Q.projectionMatrix.elements[5]),Q.zoom=1)}this.getCamera=function(){return U},this.getFoveation=function(){if(!(f===null&&p===null))return c},this.setFoveation=function(Q){c=Q,f!==null&&(f.fixedFoveation=Q),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=Q)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(U)},this.getCameraTexture=function(Q){return d[Q]};let Zt=null;function Yt(Q,st){if(h=st.getViewerPose(l||o),x=st,h!==null){let _t=h.views;p!==null&&(t.setRenderTargetFramebuffer(v,p.framebuffer),t.setRenderTarget(v));let vt=!1;_t.length!==U.cameras.length&&(U.cameras.length=0,vt=!0);for(let k=0;k<_t.length;k++){let R=_t[k],z=null;if(p!==null)z=p.getViewport(R);else{let j=u.getViewSubImage(f,R);z=j.viewport,k===0&&(t.setRenderTargetTextures(v,j.colorTexture,j.depthStencilTexture),t.setRenderTarget(v))}let W=I[k];W===void 0&&(W=new Mn,W.layers.enable(k),W.viewport=new Ue,I[k]=W),W.matrix.fromArray(R.transform.matrix),W.matrix.decompose(W.position,W.quaternion,W.scale),W.projectionMatrix.fromArray(R.projectionMatrix),W.projectionMatrixInverse.copy(W.projectionMatrix).invert(),W.viewport.set(z.x,z.y,z.width,z.height),k===0&&(U.matrix.copy(W.matrix),U.matrix.decompose(U.position,U.quaternion,U.scale)),vt===!0&&U.cameras.push(W)}let zt=s.enabledFeatures;if(zt&&zt.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&g){u=n.getBinding();let k=u.getDepthInformation(_t[0]);k&&k.isValid&&k.texture&&m.init(k,s.renderState)}if(zt&&zt.includes("camera-access")&&g){t.state.unbindTexture(),u=n.getBinding();for(let k=0;k<_t.length;k++){let R=_t[k].camera;if(R){let z=d[R];z||(z=new Ka,d[R]=z);let W=u.getCameraImage(R);z.sourceTexture=W}}}}for(let _t=0;_t<T.length;_t++){let vt=A[_t],zt=T[_t];vt!==null&&zt!==void 0&&zt.update(vt,st,l||o)}Zt&&Zt(Q,st),st.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:st}),x=null}let fe=new ep;fe.setAnimationLoop(Yt),this.setAnimationLoop=function(Q){Zt=Q},this.dispose=function(){}}},dr=new An,Iv=new ve;function Pv(i,t){function e(m,d){m.matrixAutoUpdate===!0&&m.updateMatrix(),d.value.copy(m.matrix)}function n(m,d){d.color.getRGB(m.fogColor.value,vu(i)),d.isFog?(m.fogNear.value=d.near,m.fogFar.value=d.far):d.isFogExp2&&(m.fogDensity.value=d.density)}function s(m,d,y,_,v){d.isMeshBasicMaterial||d.isMeshLambertMaterial?a(m,d):d.isMeshToonMaterial?(a(m,d),u(m,d)):d.isMeshPhongMaterial?(a(m,d),h(m,d)):d.isMeshStandardMaterial?(a(m,d),f(m,d),d.isMeshPhysicalMaterial&&p(m,d,v)):d.isMeshMatcapMaterial?(a(m,d),x(m,d)):d.isMeshDepthMaterial?a(m,d):d.isMeshDistanceMaterial?(a(m,d),g(m,d)):d.isMeshNormalMaterial?a(m,d):d.isLineBasicMaterial?(o(m,d),d.isLineDashedMaterial&&r(m,d)):d.isPointsMaterial?c(m,d,y,_):d.isSpriteMaterial?l(m,d):d.isShadowMaterial?(m.color.value.copy(d.color),m.opacity.value=d.opacity):d.isShaderMaterial&&(d.uniformsNeedUpdate=!1)}function a(m,d){m.opacity.value=d.opacity,d.color&&m.diffuse.value.copy(d.color),d.emissive&&m.emissive.value.copy(d.emissive).multiplyScalar(d.emissiveIntensity),d.map&&(m.map.value=d.map,e(d.map,m.mapTransform)),d.alphaMap&&(m.alphaMap.value=d.alphaMap,e(d.alphaMap,m.alphaMapTransform)),d.bumpMap&&(m.bumpMap.value=d.bumpMap,e(d.bumpMap,m.bumpMapTransform),m.bumpScale.value=d.bumpScale,d.side===pn&&(m.bumpScale.value*=-1)),d.normalMap&&(m.normalMap.value=d.normalMap,e(d.normalMap,m.normalMapTransform),m.normalScale.value.copy(d.normalScale),d.side===pn&&m.normalScale.value.negate()),d.displacementMap&&(m.displacementMap.value=d.displacementMap,e(d.displacementMap,m.displacementMapTransform),m.displacementScale.value=d.displacementScale,m.displacementBias.value=d.displacementBias),d.emissiveMap&&(m.emissiveMap.value=d.emissiveMap,e(d.emissiveMap,m.emissiveMapTransform)),d.specularMap&&(m.specularMap.value=d.specularMap,e(d.specularMap,m.specularMapTransform)),d.alphaTest>0&&(m.alphaTest.value=d.alphaTest);let y=t.get(d),_=y.envMap,v=y.envMapRotation;_&&(m.envMap.value=_,dr.copy(v),dr.x*=-1,dr.y*=-1,dr.z*=-1,_.isCubeTexture&&_.isRenderTargetTexture===!1&&(dr.y*=-1,dr.z*=-1),m.envMapRotation.value.setFromMatrix4(Iv.makeRotationFromEuler(dr)),m.flipEnvMap.value=_.isCubeTexture&&_.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=d.reflectivity,m.ior.value=d.ior,m.refractionRatio.value=d.refractionRatio),d.lightMap&&(m.lightMap.value=d.lightMap,m.lightMapIntensity.value=d.lightMapIntensity,e(d.lightMap,m.lightMapTransform)),d.aoMap&&(m.aoMap.value=d.aoMap,m.aoMapIntensity.value=d.aoMapIntensity,e(d.aoMap,m.aoMapTransform))}function o(m,d){m.diffuse.value.copy(d.color),m.opacity.value=d.opacity,d.map&&(m.map.value=d.map,e(d.map,m.mapTransform))}function r(m,d){m.dashSize.value=d.dashSize,m.totalSize.value=d.dashSize+d.gapSize,m.scale.value=d.scale}function c(m,d,y,_){m.diffuse.value.copy(d.color),m.opacity.value=d.opacity,m.size.value=d.size*y,m.scale.value=_*.5,d.map&&(m.map.value=d.map,e(d.map,m.uvTransform)),d.alphaMap&&(m.alphaMap.value=d.alphaMap,e(d.alphaMap,m.alphaMapTransform)),d.alphaTest>0&&(m.alphaTest.value=d.alphaTest)}function l(m,d){m.diffuse.value.copy(d.color),m.opacity.value=d.opacity,m.rotation.value=d.rotation,d.map&&(m.map.value=d.map,e(d.map,m.mapTransform)),d.alphaMap&&(m.alphaMap.value=d.alphaMap,e(d.alphaMap,m.alphaMapTransform)),d.alphaTest>0&&(m.alphaTest.value=d.alphaTest)}function h(m,d){m.specular.value.copy(d.specular),m.shininess.value=Math.max(d.shininess,1e-4)}function u(m,d){d.gradientMap&&(m.gradientMap.value=d.gradientMap)}function f(m,d){m.metalness.value=d.metalness,d.metalnessMap&&(m.metalnessMap.value=d.metalnessMap,e(d.metalnessMap,m.metalnessMapTransform)),m.roughness.value=d.roughness,d.roughnessMap&&(m.roughnessMap.value=d.roughnessMap,e(d.roughnessMap,m.roughnessMapTransform)),d.envMap&&(m.envMapIntensity.value=d.envMapIntensity)}function p(m,d,y){m.ior.value=d.ior,d.sheen>0&&(m.sheenColor.value.copy(d.sheenColor).multiplyScalar(d.sheen),m.sheenRoughness.value=d.sheenRoughness,d.sheenColorMap&&(m.sheenColorMap.value=d.sheenColorMap,e(d.sheenColorMap,m.sheenColorMapTransform)),d.sheenRoughnessMap&&(m.sheenRoughnessMap.value=d.sheenRoughnessMap,e(d.sheenRoughnessMap,m.sheenRoughnessMapTransform))),d.clearcoat>0&&(m.clearcoat.value=d.clearcoat,m.clearcoatRoughness.value=d.clearcoatRoughness,d.clearcoatMap&&(m.clearcoatMap.value=d.clearcoatMap,e(d.clearcoatMap,m.clearcoatMapTransform)),d.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=d.clearcoatRoughnessMap,e(d.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),d.clearcoatNormalMap&&(m.clearcoatNormalMap.value=d.clearcoatNormalMap,e(d.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(d.clearcoatNormalScale),d.side===pn&&m.clearcoatNormalScale.value.negate())),d.dispersion>0&&(m.dispersion.value=d.dispersion),d.iridescence>0&&(m.iridescence.value=d.iridescence,m.iridescenceIOR.value=d.iridescenceIOR,m.iridescenceThicknessMinimum.value=d.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=d.iridescenceThicknessRange[1],d.iridescenceMap&&(m.iridescenceMap.value=d.iridescenceMap,e(d.iridescenceMap,m.iridescenceMapTransform)),d.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=d.iridescenceThicknessMap,e(d.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),d.transmission>0&&(m.transmission.value=d.transmission,m.transmissionSamplerMap.value=y.texture,m.transmissionSamplerSize.value.set(y.width,y.height),d.transmissionMap&&(m.transmissionMap.value=d.transmissionMap,e(d.transmissionMap,m.transmissionMapTransform)),m.thickness.value=d.thickness,d.thicknessMap&&(m.thicknessMap.value=d.thicknessMap,e(d.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=d.attenuationDistance,m.attenuationColor.value.copy(d.attenuationColor)),d.anisotropy>0&&(m.anisotropyVector.value.set(d.anisotropy*Math.cos(d.anisotropyRotation),d.anisotropy*Math.sin(d.anisotropyRotation)),d.anisotropyMap&&(m.anisotropyMap.value=d.anisotropyMap,e(d.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=d.specularIntensity,m.specularColor.value.copy(d.specularColor),d.specularColorMap&&(m.specularColorMap.value=d.specularColorMap,e(d.specularColorMap,m.specularColorMapTransform)),d.specularIntensityMap&&(m.specularIntensityMap.value=d.specularIntensityMap,e(d.specularIntensityMap,m.specularIntensityMapTransform))}function x(m,d){d.matcap&&(m.matcap.value=d.matcap)}function g(m,d){let y=t.get(d).light;m.referencePosition.value.setFromMatrixPosition(y.matrixWorld),m.nearDistance.value=y.shadow.camera.near,m.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function Lv(i,t,e,n){let s={},a={},o=[],r=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function c(y,_){let v=_.program;n.uniformBlockBinding(y,v)}function l(y,_){let v=s[y.id];v===void 0&&(x(y),v=h(y),s[y.id]=v,y.addEventListener("dispose",m));let T=_.program;n.updateUBOMapping(y,T);let A=t.render.frame;a[y.id]!==A&&(f(y),a[y.id]=A)}function h(y){let _=u();y.__bindingPointIndex=_;let v=i.createBuffer(),T=y.__size,A=y.usage;return i.bindBuffer(i.UNIFORM_BUFFER,v),i.bufferData(i.UNIFORM_BUFFER,T,A),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,_,v),v}function u(){for(let y=0;y<r;y++)if(o.indexOf(y)===-1)return o.push(y),y;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(y){let _=s[y.id],v=y.uniforms,T=y.__cache;i.bindBuffer(i.UNIFORM_BUFFER,_);for(let A=0,E=v.length;A<E;A++){let L=Array.isArray(v[A])?v[A]:[v[A]];for(let w=0,S=L.length;w<S;w++){let I=L[w];if(p(I,A,w,T)===!0){let U=I.__offset,G=Array.isArray(I.value)?I.value:[I.value],V=0;for(let N=0;N<G.length;N++){let F=G[N],K=g(F);typeof F=="number"||typeof F=="boolean"?(I.__data[0]=F,i.bufferSubData(i.UNIFORM_BUFFER,U+V,I.__data)):F.isMatrix3?(I.__data[0]=F.elements[0],I.__data[1]=F.elements[1],I.__data[2]=F.elements[2],I.__data[3]=0,I.__data[4]=F.elements[3],I.__data[5]=F.elements[4],I.__data[6]=F.elements[5],I.__data[7]=0,I.__data[8]=F.elements[6],I.__data[9]=F.elements[7],I.__data[10]=F.elements[8],I.__data[11]=0):(F.toArray(I.__data,V),V+=K.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,U,I.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function p(y,_,v,T){let A=y.value,E=_+"_"+v;if(T[E]===void 0)return typeof A=="number"||typeof A=="boolean"?T[E]=A:T[E]=A.clone(),!0;{let L=T[E];if(typeof A=="number"||typeof A=="boolean"){if(L!==A)return T[E]=A,!0}else if(L.equals(A)===!1)return L.copy(A),!0}return!1}function x(y){let _=y.uniforms,v=0,T=16;for(let E=0,L=_.length;E<L;E++){let w=Array.isArray(_[E])?_[E]:[_[E]];for(let S=0,I=w.length;S<I;S++){let U=w[S],G=Array.isArray(U.value)?U.value:[U.value];for(let V=0,N=G.length;V<N;V++){let F=G[V],K=g(F),$=v%T,H=$%K.boundary,dt=$+H;v+=H,dt!==0&&T-dt<K.storage&&(v+=T-dt),U.__data=new Float32Array(K.storage/Float32Array.BYTES_PER_ELEMENT),U.__offset=v,v+=K.storage}}}let A=v%T;return A>0&&(v+=T-A),y.__size=v,y.__cache={},this}function g(y){let _={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(_.boundary=4,_.storage=4):y.isVector2?(_.boundary=8,_.storage=8):y.isVector3||y.isColor?(_.boundary=16,_.storage=12):y.isVector4?(_.boundary=16,_.storage=16):y.isMatrix3?(_.boundary=48,_.storage=48):y.isMatrix4?(_.boundary=64,_.storage=64):y.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",y),_}function m(y){let _=y.target;_.removeEventListener("dispose",m);let v=o.indexOf(_.__bindingPointIndex);o.splice(v,1),i.deleteBuffer(s[_.id]),delete s[_.id],delete a[_.id]}function d(){for(let y in s)i.deleteBuffer(s[y]);o=[],s={},a={}}return{bind:c,update:l,dispose:d}}var aa=class{constructor(t={}){let{canvas:e=wd(),context:n=null,depth:s=!0,stencil:a=!1,alpha:o=!1,antialias:r=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=n.getContextAttributes().alpha}else p=o;let x=new Uint32Array(4),g=new Int32Array(4),m=null,d=null,y=[],_=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=cs,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let v=this,T=!1;this._outputColorSpace=On;let A=0,E=0,L=null,w=-1,S=null,I=new Ue,U=new Ue,G=null,V=new te(0),N=0,F=e.width,K=e.height,$=1,H=null,dt=null,bt=new Ue(0,0,F,K),Vt=new Ue(0,0,F,K),Zt=!1,Yt=new $r,fe=!1,Q=!1,st=new ve,_t=new O,vt=new Ue,zt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},jt=!1;function Re(){return L===null?$:1}let k=n;function R(D,Z){return e.getContext(D,Z)}try{let D={alpha:!0,depth:s,stencil:a,antialias:r,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${zc}`),e.addEventListener("webglcontextlost",Nt,!1),e.addEventListener("webglcontextrestored",Ht,!1),e.addEventListener("webglcontextcreationerror",Pt,!1),k===null){let Z="webgl2";if(k=R(Z,D),k===null)throw R(Z)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(D){throw console.error("THREE.WebGLRenderer: "+D.message),D}let z,W,j,ut,lt,Mt,Wt,J,C,b,B,tt,ot,nt,Et,mt,Rt,gt,pt,it,Dt,St,wt,Xt;function X(){z=new J1(k),z.init(),St=new Ev(k,z),W=new H1(k,z,t,St),j=new Tv(k,z),W.reversedDepthBuffer&&f&&j.buffers.depth.setReversed(!0),ut=new Q1(k),lt=new fv,Mt=new Av(k,z,j,lt,W,St,ut),Wt=new X1(v),J=new Z1(v),C=new rm(k),wt=new V1(k,C),b=new K1(k,C,ut,wt),B=new ex(k,b,C,ut),pt=new tx(k,W,Mt),mt=new W1(lt),tt=new uv(v,Wt,J,z,W,wt,mt),ot=new Pv(v,lt),nt=new pv,Et=new _v(z),gt=new k1(v,Wt,J,j,B,p,c),Rt=new wv(v,B,W),Xt=new Lv(k,ut,W,j),it=new G1(k,z,ut),Dt=new j1(k,z,ut),ut.programs=tt.programs,v.capabilities=W,v.extensions=z,v.properties=lt,v.renderLists=nt,v.shadowMap=Rt,v.state=j,v.info=ut}X();let Tt=new Fu(v,k);this.xr=Tt,this.getContext=function(){return k},this.getContextAttributes=function(){return k.getContextAttributes()},this.forceContextLoss=function(){let D=z.get("WEBGL_lose_context");D&&D.loseContext()},this.forceContextRestore=function(){let D=z.get("WEBGL_lose_context");D&&D.restoreContext()},this.getPixelRatio=function(){return $},this.setPixelRatio=function(D){D!==void 0&&($=D,this.setSize(F,K,!1))},this.getSize=function(D){return D.set(F,K)},this.setSize=function(D,Z,at=!0){if(Tt.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}F=D,K=Z,e.width=Math.floor(D*$),e.height=Math.floor(Z*$),at===!0&&(e.style.width=D+"px",e.style.height=Z+"px"),this.setViewport(0,0,D,Z)},this.getDrawingBufferSize=function(D){return D.set(F*$,K*$).floor()},this.setDrawingBufferSize=function(D,Z,at){F=D,K=Z,$=at,e.width=Math.floor(D*at),e.height=Math.floor(Z*at),this.setViewport(0,0,D,Z)},this.getCurrentViewport=function(D){return D.copy(I)},this.getViewport=function(D){return D.copy(bt)},this.setViewport=function(D,Z,at,ct){D.isVector4?bt.set(D.x,D.y,D.z,D.w):bt.set(D,Z,at,ct),j.viewport(I.copy(bt).multiplyScalar($).round())},this.getScissor=function(D){return D.copy(Vt)},this.setScissor=function(D,Z,at,ct){D.isVector4?Vt.set(D.x,D.y,D.z,D.w):Vt.set(D,Z,at,ct),j.scissor(U.copy(Vt).multiplyScalar($).round())},this.getScissorTest=function(){return Zt},this.setScissorTest=function(D){j.setScissorTest(Zt=D)},this.setOpaqueSort=function(D){H=D},this.setTransparentSort=function(D){dt=D},this.getClearColor=function(D){return D.copy(gt.getClearColor())},this.setClearColor=function(){gt.setClearColor(...arguments)},this.getClearAlpha=function(){return gt.getClearAlpha()},this.setClearAlpha=function(){gt.setClearAlpha(...arguments)},this.clear=function(D=!0,Z=!0,at=!0){let ct=0;if(D){let et=!1;if(L!==null){let It=L.texture.format;et=It===el||It===tl||It===Qc}if(et){let It=L.texture.type,Gt=It===Ri||It===zs||It===jr||It===Qr||It===Kc||It===jc,Kt=gt.getClearColor(),qt=gt.getClearAlpha(),le=Kt.r,ue=Kt.g,se=Kt.b;Gt?(x[0]=le,x[1]=ue,x[2]=se,x[3]=qt,k.clearBufferuiv(k.COLOR,0,x)):(g[0]=le,g[1]=ue,g[2]=se,g[3]=qt,k.clearBufferiv(k.COLOR,0,g))}else ct|=k.COLOR_BUFFER_BIT}Z&&(ct|=k.DEPTH_BUFFER_BIT),at&&(ct|=k.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),k.clear(ct)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",Nt,!1),e.removeEventListener("webglcontextrestored",Ht,!1),e.removeEventListener("webglcontextcreationerror",Pt,!1),gt.dispose(),nt.dispose(),Et.dispose(),lt.dispose(),Wt.dispose(),J.dispose(),B.dispose(),wt.dispose(),Xt.dispose(),tt.dispose(),Tt.dispose(),Tt.removeEventListener("sessionstart",Y),Tt.removeEventListener("sessionend",ht),Ft.stop()};function Nt(D){D.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),T=!0}function Ht(){console.log("THREE.WebGLRenderer: Context Restored."),T=!1;let D=ut.autoReset,Z=Rt.enabled,at=Rt.autoUpdate,ct=Rt.needsUpdate,et=Rt.type;X(),ut.autoReset=D,Rt.enabled=Z,Rt.autoUpdate=at,Rt.needsUpdate=ct,Rt.type=et}function Pt(D){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",D.statusMessage)}function yt(D){let Z=D.target;Z.removeEventListener("dispose",yt),Jt(Z)}function Jt(D){M(D),lt.remove(D)}function M(D){let Z=lt.get(D).programs;Z!==void 0&&(Z.forEach(function(at){tt.releaseProgram(at)}),D.isShaderMaterial&&tt.releaseShaderCache(D))}this.renderBufferDirect=function(D,Z,at,ct,et,It){Z===null&&(Z=zt);let Gt=et.isMesh&&et.matrixWorld.determinant()<0,Kt=en(D,Z,at,ct,et);j.setMaterial(ct,Gt);let qt=at.index,le=1;if(ct.wireframe===!0){if(qt=b.getWireframeAttribute(at),qt===void 0)return;le=2}let ue=at.drawRange,se=at.attributes.position,Se=ue.start*le,ke=(ue.start+ue.count)*le;It!==null&&(Se=Math.max(Se,It.start*le),ke=Math.min(ke,(It.start+It.count)*le)),qt!==null?(Se=Math.max(Se,0),ke=Math.min(ke,qt.count)):se!=null&&(Se=Math.max(Se,0),ke=Math.min(ke,se.count));let cn=ke-Se;if(cn<0||cn===1/0)return;wt.setup(et,ct,Kt,at,qt);let Ye,Xe=it;if(qt!==null&&(Ye=C.get(qt),Xe=Dt,Xe.setIndex(Ye)),et.isMesh)ct.wireframe===!0?(j.setLineWidth(ct.wireframeLinewidth*Re()),Xe.setMode(k.LINES)):Xe.setMode(k.TRIANGLES);else if(et.isLine){let re=ct.linewidth;re===void 0&&(re=1),j.setLineWidth(re*Re()),et.isLineSegments?Xe.setMode(k.LINES):et.isLineLoop?Xe.setMode(k.LINE_LOOP):Xe.setMode(k.LINE_STRIP)}else et.isPoints?Xe.setMode(k.POINTS):et.isSprite&&Xe.setMode(k.TRIANGLES);if(et.isBatchedMesh)if(et._multiDrawInstances!==null)Wr("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),Xe.renderMultiDrawInstances(et._multiDrawStarts,et._multiDrawCounts,et._multiDrawCount,et._multiDrawInstances);else if(z.get("WEBGL_multi_draw"))Xe.renderMultiDraw(et._multiDrawStarts,et._multiDrawCounts,et._multiDrawCount);else{let re=et._multiDrawStarts,nn=et._multiDrawCounts,Pe=et._multiDrawCount,Qn=qt?C.get(qt).bytesPerElement:1,Er=lt.get(ct).currentProgram.getUniforms();for(let ti=0;ti<Pe;ti++)Er.setValue(k,"_gl_DrawID",ti),Xe.render(re[ti]/Qn,nn[ti])}else if(et.isInstancedMesh)Xe.renderInstances(Se,cn,et.count);else if(at.isInstancedBufferGeometry){let re=at._maxInstanceCount!==void 0?at._maxInstanceCount:1/0,nn=Math.min(at.instanceCount,re);Xe.renderInstances(Se,cn,nn)}else Xe.render(Se,cn)};function P(D,Z,at){D.transparent===!0&&D.side===Qe&&D.forceSinglePass===!1?(D.side=pn,D.needsUpdate=!0,Rn(D,Z,at),D.side=ts,D.needsUpdate=!0,Rn(D,Z,at),D.side=Qe):Rn(D,Z,at)}this.compile=function(D,Z,at=null){at===null&&(at=D),d=Et.get(at),d.init(Z),_.push(d),at.traverseVisible(function(et){et.isLight&&et.layers.test(Z.layers)&&(d.pushLight(et),et.castShadow&&d.pushShadow(et))}),D!==at&&D.traverseVisible(function(et){et.isLight&&et.layers.test(Z.layers)&&(d.pushLight(et),et.castShadow&&d.pushShadow(et))}),d.setupLights();let ct=new Set;return D.traverse(function(et){if(!(et.isMesh||et.isPoints||et.isLine||et.isSprite))return;let It=et.material;if(It)if(Array.isArray(It))for(let Gt=0;Gt<It.length;Gt++){let Kt=It[Gt];P(Kt,at,et),ct.add(Kt)}else P(It,at,et),ct.add(It)}),d=_.pop(),ct},this.compileAsync=function(D,Z,at=null){let ct=this.compile(D,Z,at);return new Promise(et=>{function It(){if(ct.forEach(function(Gt){lt.get(Gt).currentProgram.isReady()&&ct.delete(Gt)}),ct.size===0){et(D);return}setTimeout(It,10)}z.get("KHR_parallel_shader_compile")!==null?It():setTimeout(It,10)})};let q=null;function rt(D){q&&q(D)}function Y(){Ft.stop()}function ht(){Ft.start()}let Ft=new ep;Ft.setAnimationLoop(rt),typeof self<"u"&&Ft.setContext(self),this.setAnimationLoop=function(D){q=D,Tt.setAnimationLoop(D),D===null?Ft.stop():Ft.start()},Tt.addEventListener("sessionstart",Y),Tt.addEventListener("sessionend",ht),this.render=function(D,Z){if(Z!==void 0&&Z.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(T===!0)return;if(D.matrixWorldAutoUpdate===!0&&D.updateMatrixWorld(),Z.parent===null&&Z.matrixWorldAutoUpdate===!0&&Z.updateMatrixWorld(),Tt.enabled===!0&&Tt.isPresenting===!0&&(Tt.cameraAutoUpdate===!0&&Tt.updateCamera(Z),Z=Tt.getCamera()),D.isScene===!0&&D.onBeforeRender(v,D,Z,L),d=Et.get(D,_.length),d.init(Z),_.push(d),st.multiplyMatrices(Z.projectionMatrix,Z.matrixWorldInverse),Yt.setFromProjectionMatrix(st,Ai,Z.reversedDepth),Q=this.localClippingEnabled,fe=mt.init(this.clippingPlanes,Q),m=nt.get(D,y.length),m.init(),y.push(m),Tt.enabled===!0&&Tt.isPresenting===!0){let It=v.xr.getDepthSensingMesh();It!==null&&ee(It,Z,-1/0,v.sortObjects)}ee(D,Z,0,v.sortObjects),m.finish(),v.sortObjects===!0&&m.sort(H,dt),jt=Tt.enabled===!1||Tt.isPresenting===!1||Tt.hasDepthSensing()===!1,jt&&gt.addToRenderList(m,D),this.info.render.frame++,fe===!0&&mt.beginShadows();let at=d.state.shadowsArray;Rt.render(at,D,Z),fe===!0&&mt.endShadows(),this.info.autoReset===!0&&this.info.reset();let ct=m.opaque,et=m.transmissive;if(d.setupLights(),Z.isArrayCamera){let It=Z.cameras;if(et.length>0)for(let Gt=0,Kt=It.length;Gt<Kt;Gt++){let qt=It[Gt];Bt(ct,et,D,qt)}jt&&gt.render(D);for(let Gt=0,Kt=It.length;Gt<Kt;Gt++){let qt=It[Gt];Ct(m,D,qt,qt.viewport)}}else et.length>0&&Bt(ct,et,D,Z),jt&&gt.render(D),Ct(m,D,Z);L!==null&&E===0&&(Mt.updateMultisampleRenderTarget(L),Mt.updateRenderTargetMipmap(L)),D.isScene===!0&&D.onAfterRender(v,D,Z),wt.resetDefaultState(),w=-1,S=null,_.pop(),_.length>0?(d=_[_.length-1],fe===!0&&mt.setGlobalState(v.clippingPlanes,d.state.camera)):d=null,y.pop(),y.length>0?m=y[y.length-1]:m=null};function ee(D,Z,at,ct){if(D.visible===!1)return;if(D.layers.test(Z.layers)){if(D.isGroup)at=D.renderOrder;else if(D.isLOD)D.autoUpdate===!0&&D.update(Z);else if(D.isLight)d.pushLight(D),D.castShadow&&d.pushShadow(D);else if(D.isSprite){if(!D.frustumCulled||Yt.intersectsSprite(D)){ct&&vt.setFromMatrixPosition(D.matrixWorld).applyMatrix4(st);let Gt=B.update(D),Kt=D.material;Kt.visible&&m.push(D,Gt,Kt,at,vt.z,null)}}else if((D.isMesh||D.isLine||D.isPoints)&&(!D.frustumCulled||Yt.intersectsObject(D))){let Gt=B.update(D),Kt=D.material;if(ct&&(D.boundingSphere!==void 0?(D.boundingSphere===null&&D.computeBoundingSphere(),vt.copy(D.boundingSphere.center)):(Gt.boundingSphere===null&&Gt.computeBoundingSphere(),vt.copy(Gt.boundingSphere.center)),vt.applyMatrix4(D.matrixWorld).applyMatrix4(st)),Array.isArray(Kt)){let qt=Gt.groups;for(let le=0,ue=qt.length;le<ue;le++){let se=qt[le],Se=Kt[se.materialIndex];Se&&Se.visible&&m.push(D,Gt,Se,at,vt.z,se)}}else Kt.visible&&m.push(D,Gt,Kt,at,vt.z,null)}}let It=D.children;for(let Gt=0,Kt=It.length;Gt<Kt;Gt++)ee(It[Gt],Z,at,ct)}function Ct(D,Z,at,ct){let et=D.opaque,It=D.transmissive,Gt=D.transparent;d.setupLightsView(at),fe===!0&&mt.setGlobalState(v.clippingPlanes,at),ct&&j.viewport(I.copy(ct)),et.length>0&&oe(et,Z,at),It.length>0&&oe(It,Z,at),Gt.length>0&&oe(Gt,Z,at),j.buffers.depth.setTest(!0),j.buffers.depth.setMask(!0),j.buffers.color.setMask(!0),j.setPolygonOffset(!1)}function Bt(D,Z,at,ct){if((at.isScene===!0?at.overrideMaterial:null)!==null)return;d.state.transmissionRenderTarget[ct.id]===void 0&&(d.state.transmissionRenderTarget[ct.id]=new pi(1,1,{generateMipmaps:!0,type:z.has("EXT_color_buffer_half_float")||z.has("EXT_color_buffer_float")?Bi:Ri,minFilter:zi,samples:4,stencilBuffer:a,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Ie.workingColorSpace}));let It=d.state.transmissionRenderTarget[ct.id],Gt=ct.viewport||I;It.setSize(Gt.z*v.transmissionResolutionScale,Gt.w*v.transmissionResolutionScale);let Kt=v.getRenderTarget(),qt=v.getActiveCubeFace(),le=v.getActiveMipmapLevel();v.setRenderTarget(It),v.getClearColor(V),N=v.getClearAlpha(),N<1&&v.setClearColor(16777215,.5),v.clear(),jt&&gt.render(at);let ue=v.toneMapping;v.toneMapping=cs;let se=ct.viewport;if(ct.viewport!==void 0&&(ct.viewport=void 0),d.setupLightsView(ct),fe===!0&&mt.setGlobalState(v.clippingPlanes,ct),oe(D,at,ct),Mt.updateMultisampleRenderTarget(It),Mt.updateRenderTargetMipmap(It),z.has("WEBGL_multisampled_render_to_texture")===!1){let Se=!1;for(let ke=0,cn=Z.length;ke<cn;ke++){let Ye=Z[ke],Xe=Ye.object,re=Ye.geometry,nn=Ye.material,Pe=Ye.group;if(nn.side===Qe&&Xe.layers.test(ct.layers)){let Qn=nn.side;nn.side=pn,nn.needsUpdate=!0,Fn(Xe,at,ct,re,nn,Pe),nn.side=Qn,nn.needsUpdate=!0,Se=!0}}Se===!0&&(Mt.updateMultisampleRenderTarget(It),Mt.updateRenderTargetMipmap(It))}v.setRenderTarget(Kt,qt,le),v.setClearColor(V,N),se!==void 0&&(ct.viewport=se),v.toneMapping=ue}function oe(D,Z,at){let ct=Z.isScene===!0?Z.overrideMaterial:null;for(let et=0,It=D.length;et<It;et++){let Gt=D[et],Kt=Gt.object,qt=Gt.geometry,le=Gt.group,ue=Gt.material;ue.allowOverride===!0&&ct!==null&&(ue=ct),Kt.layers.test(at.layers)&&Fn(Kt,Z,at,qt,ue,le)}}function Fn(D,Z,at,ct,et,It){D.onBeforeRender(v,Z,at,ct,et,It),D.modelViewMatrix.multiplyMatrices(at.matrixWorldInverse,D.matrixWorld),D.normalMatrix.getNormalMatrix(D.modelViewMatrix),et.onBeforeRender(v,Z,at,ct,D,It),et.transparent===!0&&et.side===Qe&&et.forceSinglePass===!1?(et.side=pn,et.needsUpdate=!0,v.renderBufferDirect(at,Z,ct,et,D,It),et.side=ts,et.needsUpdate=!0,v.renderBufferDirect(at,Z,ct,et,D,It),et.side=Qe):v.renderBufferDirect(at,Z,ct,et,D,It),D.onAfterRender(v,Z,at,ct,et,It)}function Rn(D,Z,at){Z.isScene!==!0&&(Z=zt);let ct=lt.get(D),et=d.state.lights,It=d.state.shadowsArray,Gt=et.state.version,Kt=tt.getParameters(D,et.state,It,Z,at),qt=tt.getProgramCacheKey(Kt),le=ct.programs;ct.environment=D.isMeshStandardMaterial?Z.environment:null,ct.fog=Z.fog,ct.envMap=(D.isMeshStandardMaterial?J:Wt).get(D.envMap||ct.environment),ct.envMapRotation=ct.environment!==null&&D.envMap===null?Z.environmentRotation:D.envMapRotation,le===void 0&&(D.addEventListener("dispose",yt),le=new Map,ct.programs=le);let ue=le.get(qt);if(ue!==void 0){if(ct.currentProgram===ue&&ct.lightsStateVersion===Gt)return jn(D,Kt),ue}else Kt.uniforms=tt.getUniforms(D),D.onBeforeCompile(Kt,v),ue=tt.acquireProgram(Kt,qt),le.set(qt,ue),ct.uniforms=Kt.uniforms;let se=ct.uniforms;return(!D.isShaderMaterial&&!D.isRawShaderMaterial||D.clipping===!0)&&(se.clippingPlanes=mt.uniform),jn(D,Kt),ct.needsLights=Xi(D),ct.lightsStateVersion=Gt,ct.needsLights&&(se.ambientLightColor.value=et.state.ambient,se.lightProbe.value=et.state.probe,se.directionalLights.value=et.state.directional,se.directionalLightShadows.value=et.state.directionalShadow,se.spotLights.value=et.state.spot,se.spotLightShadows.value=et.state.spotShadow,se.rectAreaLights.value=et.state.rectArea,se.ltc_1.value=et.state.rectAreaLTC1,se.ltc_2.value=et.state.rectAreaLTC2,se.pointLights.value=et.state.point,se.pointLightShadows.value=et.state.pointShadow,se.hemisphereLights.value=et.state.hemi,se.directionalShadowMap.value=et.state.directionalShadowMap,se.directionalShadowMatrix.value=et.state.directionalShadowMatrix,se.spotShadowMap.value=et.state.spotShadowMap,se.spotLightMatrix.value=et.state.spotLightMatrix,se.spotLightMap.value=et.state.spotLightMap,se.pointShadowMap.value=et.state.pointShadowMap,se.pointShadowMatrix.value=et.state.pointShadowMatrix),ct.currentProgram=ue,ct.uniformsList=null,ue}function Kn(D){if(D.uniformsList===null){let Z=D.currentProgram.getUniforms();D.uniformsList=sa.seqWithValue(Z.seq,D.uniforms)}return D.uniformsList}function jn(D,Z){let at=lt.get(D);at.outputColorSpace=Z.outputColorSpace,at.batching=Z.batching,at.batchingColor=Z.batchingColor,at.instancing=Z.instancing,at.instancingColor=Z.instancingColor,at.instancingMorph=Z.instancingMorph,at.skinning=Z.skinning,at.morphTargets=Z.morphTargets,at.morphNormals=Z.morphNormals,at.morphColors=Z.morphColors,at.morphTargetsCount=Z.morphTargetsCount,at.numClippingPlanes=Z.numClippingPlanes,at.numIntersection=Z.numClipIntersection,at.vertexAlphas=Z.vertexAlphas,at.vertexTangents=Z.vertexTangents,at.toneMapping=Z.toneMapping}function en(D,Z,at,ct,et){Z.isScene!==!0&&(Z=zt),Mt.resetTextureUnits();let It=Z.fog,Gt=ct.isMeshStandardMaterial?Z.environment:null,Kt=L===null?v.outputColorSpace:L.isXRRenderTarget===!0?L.texture.colorSpace:es,qt=(ct.isMeshStandardMaterial?J:Wt).get(ct.envMap||Gt),le=ct.vertexColors===!0&&!!at.attributes.color&&at.attributes.color.itemSize===4,ue=!!at.attributes.tangent&&(!!ct.normalMap||ct.anisotropy>0),se=!!at.morphAttributes.position,Se=!!at.morphAttributes.normal,ke=!!at.morphAttributes.color,cn=cs;ct.toneMapped&&(L===null||L.isXRRenderTarget===!0)&&(cn=v.toneMapping);let Ye=at.morphAttributes.position||at.morphAttributes.normal||at.morphAttributes.color,Xe=Ye!==void 0?Ye.length:0,re=lt.get(ct),nn=d.state.lights;if(fe===!0&&(Q===!0||D!==S)){let Bn=D===S&&ct.id===w;mt.setState(ct,D,Bn)}let Pe=!1;ct.version===re.__version?(re.needsLights&&re.lightsStateVersion!==nn.state.version||re.outputColorSpace!==Kt||et.isBatchedMesh&&re.batching===!1||!et.isBatchedMesh&&re.batching===!0||et.isBatchedMesh&&re.batchingColor===!0&&et.colorTexture===null||et.isBatchedMesh&&re.batchingColor===!1&&et.colorTexture!==null||et.isInstancedMesh&&re.instancing===!1||!et.isInstancedMesh&&re.instancing===!0||et.isSkinnedMesh&&re.skinning===!1||!et.isSkinnedMesh&&re.skinning===!0||et.isInstancedMesh&&re.instancingColor===!0&&et.instanceColor===null||et.isInstancedMesh&&re.instancingColor===!1&&et.instanceColor!==null||et.isInstancedMesh&&re.instancingMorph===!0&&et.morphTexture===null||et.isInstancedMesh&&re.instancingMorph===!1&&et.morphTexture!==null||re.envMap!==qt||ct.fog===!0&&re.fog!==It||re.numClippingPlanes!==void 0&&(re.numClippingPlanes!==mt.numPlanes||re.numIntersection!==mt.numIntersection)||re.vertexAlphas!==le||re.vertexTangents!==ue||re.morphTargets!==se||re.morphNormals!==Se||re.morphColors!==ke||re.toneMapping!==cn||re.morphTargetsCount!==Xe)&&(Pe=!0):(Pe=!0,re.__version=ct.version);let Qn=re.currentProgram;Pe===!0&&(Qn=Rn(ct,Z,et));let Er=!1,ti=!1,Aa=!1,sn=Qn.getUniforms(),ui=re.uniforms;if(j.useProgram(Qn.program)&&(Er=!0,ti=!0,Aa=!0),ct.id!==w&&(w=ct.id,ti=!0),Er||S!==D){j.buffers.depth.getReversed()&&D.reversedDepth!==!0&&(D._reversedDepth=!0,D.updateProjectionMatrix()),sn.setValue(k,"projectionMatrix",D.projectionMatrix),sn.setValue(k,"viewMatrix",D.matrixWorldInverse);let Wn=sn.map.cameraPosition;Wn!==void 0&&Wn.setValue(k,_t.setFromMatrixPosition(D.matrixWorld)),W.logarithmicDepthBuffer&&sn.setValue(k,"logDepthBufFC",2/(Math.log(D.far+1)/Math.LN2)),(ct.isMeshPhongMaterial||ct.isMeshToonMaterial||ct.isMeshLambertMaterial||ct.isMeshBasicMaterial||ct.isMeshStandardMaterial||ct.isShaderMaterial)&&sn.setValue(k,"isOrthographic",D.isOrthographicCamera===!0),S!==D&&(S=D,ti=!0,Aa=!0)}if(et.isSkinnedMesh){sn.setOptional(k,et,"bindMatrix"),sn.setOptional(k,et,"bindMatrixInverse");let Bn=et.skeleton;Bn&&(Bn.boneTexture===null&&Bn.computeBoneTexture(),sn.setValue(k,"boneTexture",Bn.boneTexture,Mt))}et.isBatchedMesh&&(sn.setOptional(k,et,"batchingTexture"),sn.setValue(k,"batchingTexture",et._matricesTexture,Mt),sn.setOptional(k,et,"batchingIdTexture"),sn.setValue(k,"batchingIdTexture",et._indirectTexture,Mt),sn.setOptional(k,et,"batchingColorTexture"),et._colorsTexture!==null&&sn.setValue(k,"batchingColorTexture",et._colorsTexture,Mt));let fi=at.morphAttributes;if((fi.position!==void 0||fi.normal!==void 0||fi.color!==void 0)&&pt.update(et,at,Qn),(ti||re.receiveShadow!==et.receiveShadow)&&(re.receiveShadow=et.receiveShadow,sn.setValue(k,"receiveShadow",et.receiveShadow)),ct.isMeshGouraudMaterial&&ct.envMap!==null&&(ui.envMap.value=qt,ui.flipEnvMap.value=qt.isCubeTexture&&qt.isRenderTargetTexture===!1?-1:1),ct.isMeshStandardMaterial&&ct.envMap===null&&Z.environment!==null&&(ui.envMapIntensity.value=Z.environmentIntensity),ti&&(sn.setValue(k,"toneMappingExposure",v.toneMappingExposure),re.needsLights&&zn(ui,Aa),It&&ct.fog===!0&&ot.refreshFogUniforms(ui,It),ot.refreshMaterialUniforms(ui,ct,$,K,d.state.transmissionRenderTarget[D.id]),sa.upload(k,Kn(re),ui,Mt)),ct.isShaderMaterial&&ct.uniformsNeedUpdate===!0&&(sa.upload(k,Kn(re),ui,Mt),ct.uniformsNeedUpdate=!1),ct.isSpriteMaterial&&sn.setValue(k,"center",et.center),sn.setValue(k,"modelViewMatrix",et.modelViewMatrix),sn.setValue(k,"normalMatrix",et.normalMatrix),sn.setValue(k,"modelMatrix",et.matrixWorld),ct.isShaderMaterial||ct.isRawShaderMaterial){let Bn=ct.uniformsGroups;for(let Wn=0,fh=Bn.length;Wn<fh;Wn++){let Xs=Bn[Wn];Xt.update(Xs,Qn),Xt.bind(Xs,Qn)}}return Qn}function zn(D,Z){D.ambientLightColor.needsUpdate=Z,D.lightProbe.needsUpdate=Z,D.directionalLights.needsUpdate=Z,D.directionalLightShadows.needsUpdate=Z,D.pointLights.needsUpdate=Z,D.pointLightShadows.needsUpdate=Z,D.spotLights.needsUpdate=Z,D.spotLightShadows.needsUpdate=Z,D.rectAreaLights.needsUpdate=Z,D.hemisphereLights.needsUpdate=Z}function Xi(D){return D.isMeshLambertMaterial||D.isMeshToonMaterial||D.isMeshPhongMaterial||D.isMeshStandardMaterial||D.isShadowMaterial||D.isShaderMaterial&&D.lights===!0}this.getActiveCubeFace=function(){return A},this.getActiveMipmapLevel=function(){return E},this.getRenderTarget=function(){return L},this.setRenderTargetTextures=function(D,Z,at){let ct=lt.get(D);ct.__autoAllocateDepthBuffer=D.resolveDepthBuffer===!1,ct.__autoAllocateDepthBuffer===!1&&(ct.__useRenderToTexture=!1),lt.get(D.texture).__webglTexture=Z,lt.get(D.depthTexture).__webglTexture=ct.__autoAllocateDepthBuffer?void 0:at,ct.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(D,Z){let at=lt.get(D);at.__webglFramebuffer=Z,at.__useDefaultFramebuffer=Z===void 0};let qi=k.createFramebuffer();this.setRenderTarget=function(D,Z=0,at=0){L=D,A=Z,E=at;let ct=!0,et=null,It=!1,Gt=!1;if(D){let qt=lt.get(D);if(qt.__useDefaultFramebuffer!==void 0)j.bindFramebuffer(k.FRAMEBUFFER,null),ct=!1;else if(qt.__webglFramebuffer===void 0)Mt.setupRenderTarget(D);else if(qt.__hasExternalTextures)Mt.rebindTextures(D,lt.get(D.texture).__webglTexture,lt.get(D.depthTexture).__webglTexture);else if(D.depthBuffer){let se=D.depthTexture;if(qt.__boundDepthTexture!==se){if(se!==null&&lt.has(se)&&(D.width!==se.image.width||D.height!==se.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");Mt.setupDepthRenderbuffer(D)}}let le=D.texture;(le.isData3DTexture||le.isDataArrayTexture||le.isCompressedArrayTexture)&&(Gt=!0);let ue=lt.get(D).__webglFramebuffer;D.isWebGLCubeRenderTarget?(Array.isArray(ue[Z])?et=ue[Z][at]:et=ue[Z],It=!0):D.samples>0&&Mt.useMultisampledRTT(D)===!1?et=lt.get(D).__webglMultisampledFramebuffer:Array.isArray(ue)?et=ue[at]:et=ue,I.copy(D.viewport),U.copy(D.scissor),G=D.scissorTest}else I.copy(bt).multiplyScalar($).floor(),U.copy(Vt).multiplyScalar($).floor(),G=Zt;if(at!==0&&(et=qi),j.bindFramebuffer(k.FRAMEBUFFER,et)&&ct&&j.drawBuffers(D,et),j.viewport(I),j.scissor(U),j.setScissorTest(G),It){let qt=lt.get(D.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_CUBE_MAP_POSITIVE_X+Z,qt.__webglTexture,at)}else if(Gt){let qt=Z;for(let le=0;le<D.textures.length;le++){let ue=lt.get(D.textures[le]);k.framebufferTextureLayer(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0+le,ue.__webglTexture,at,qt)}}else if(D!==null&&at!==0){let qt=lt.get(D.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,qt.__webglTexture,at)}w=-1},this.readRenderTargetPixels=function(D,Z,at,ct,et,It,Gt,Kt=0){if(!(D&&D.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let qt=lt.get(D).__webglFramebuffer;if(D.isWebGLCubeRenderTarget&&Gt!==void 0&&(qt=qt[Gt]),qt){j.bindFramebuffer(k.FRAMEBUFFER,qt);try{let le=D.textures[Kt],ue=le.format,se=le.type;if(!W.textureFormatReadable(ue)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!W.textureTypeReadable(se)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}Z>=0&&Z<=D.width-ct&&at>=0&&at<=D.height-et&&(D.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+Kt),k.readPixels(Z,at,ct,et,St.convert(ue),St.convert(se),It))}finally{let le=L!==null?lt.get(L).__webglFramebuffer:null;j.bindFramebuffer(k.FRAMEBUFFER,le)}}},this.readRenderTargetPixelsAsync=async function(D,Z,at,ct,et,It,Gt,Kt=0){if(!(D&&D.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let qt=lt.get(D).__webglFramebuffer;if(D.isWebGLCubeRenderTarget&&Gt!==void 0&&(qt=qt[Gt]),qt)if(Z>=0&&Z<=D.width-ct&&at>=0&&at<=D.height-et){j.bindFramebuffer(k.FRAMEBUFFER,qt);let le=D.textures[Kt],ue=le.format,se=le.type;if(!W.textureFormatReadable(ue))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!W.textureTypeReadable(se))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Se=k.createBuffer();k.bindBuffer(k.PIXEL_PACK_BUFFER,Se),k.bufferData(k.PIXEL_PACK_BUFFER,It.byteLength,k.STREAM_READ),D.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+Kt),k.readPixels(Z,at,ct,et,St.convert(ue),St.convert(se),0);let ke=L!==null?lt.get(L).__webglFramebuffer:null;j.bindFramebuffer(k.FRAMEBUFFER,ke);let cn=k.fenceSync(k.SYNC_GPU_COMMANDS_COMPLETE,0);return k.flush(),await Sd(k,cn,4),k.bindBuffer(k.PIXEL_PACK_BUFFER,Se),k.getBufferSubData(k.PIXEL_PACK_BUFFER,0,It),k.deleteBuffer(Se),k.deleteSync(cn),It}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(D,Z=null,at=0){let ct=Math.pow(2,-at),et=Math.floor(D.image.width*ct),It=Math.floor(D.image.height*ct),Gt=Z!==null?Z.x:0,Kt=Z!==null?Z.y:0;Mt.setTexture2D(D,0),k.copyTexSubImage2D(k.TEXTURE_2D,at,0,0,Gt,Kt,et,It),j.unbindTexture()};let Ar=k.createFramebuffer(),uh=k.createFramebuffer();this.copyTextureToTexture=function(D,Z,at=null,ct=null,et=0,It=null){It===null&&(et!==0?(Wr("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),It=et,et=0):It=0);let Gt,Kt,qt,le,ue,se,Se,ke,cn,Ye=D.isCompressedTexture?D.mipmaps[It]:D.image;if(at!==null)Gt=at.max.x-at.min.x,Kt=at.max.y-at.min.y,qt=at.isBox3?at.max.z-at.min.z:1,le=at.min.x,ue=at.min.y,se=at.isBox3?at.min.z:0;else{let fi=Math.pow(2,-et);Gt=Math.floor(Ye.width*fi),Kt=Math.floor(Ye.height*fi),D.isDataArrayTexture?qt=Ye.depth:D.isData3DTexture?qt=Math.floor(Ye.depth*fi):qt=1,le=0,ue=0,se=0}ct!==null?(Se=ct.x,ke=ct.y,cn=ct.z):(Se=0,ke=0,cn=0);let Xe=St.convert(Z.format),re=St.convert(Z.type),nn;Z.isData3DTexture?(Mt.setTexture3D(Z,0),nn=k.TEXTURE_3D):Z.isDataArrayTexture||Z.isCompressedArrayTexture?(Mt.setTexture2DArray(Z,0),nn=k.TEXTURE_2D_ARRAY):(Mt.setTexture2D(Z,0),nn=k.TEXTURE_2D),k.pixelStorei(k.UNPACK_FLIP_Y_WEBGL,Z.flipY),k.pixelStorei(k.UNPACK_PREMULTIPLY_ALPHA_WEBGL,Z.premultiplyAlpha),k.pixelStorei(k.UNPACK_ALIGNMENT,Z.unpackAlignment);let Pe=k.getParameter(k.UNPACK_ROW_LENGTH),Qn=k.getParameter(k.UNPACK_IMAGE_HEIGHT),Er=k.getParameter(k.UNPACK_SKIP_PIXELS),ti=k.getParameter(k.UNPACK_SKIP_ROWS),Aa=k.getParameter(k.UNPACK_SKIP_IMAGES);k.pixelStorei(k.UNPACK_ROW_LENGTH,Ye.width),k.pixelStorei(k.UNPACK_IMAGE_HEIGHT,Ye.height),k.pixelStorei(k.UNPACK_SKIP_PIXELS,le),k.pixelStorei(k.UNPACK_SKIP_ROWS,ue),k.pixelStorei(k.UNPACK_SKIP_IMAGES,se);let sn=D.isDataArrayTexture||D.isData3DTexture,ui=Z.isDataArrayTexture||Z.isData3DTexture;if(D.isDepthTexture){let fi=lt.get(D),Bn=lt.get(Z),Wn=lt.get(fi.__renderTarget),fh=lt.get(Bn.__renderTarget);j.bindFramebuffer(k.READ_FRAMEBUFFER,Wn.__webglFramebuffer),j.bindFramebuffer(k.DRAW_FRAMEBUFFER,fh.__webglFramebuffer);for(let Xs=0;Xs<qt;Xs++)sn&&(k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,lt.get(D).__webglTexture,et,se+Xs),k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,lt.get(Z).__webglTexture,It,cn+Xs)),k.blitFramebuffer(le,ue,Gt,Kt,Se,ke,Gt,Kt,k.DEPTH_BUFFER_BIT,k.NEAREST);j.bindFramebuffer(k.READ_FRAMEBUFFER,null),j.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else if(et!==0||D.isRenderTargetTexture||lt.has(D)){let fi=lt.get(D),Bn=lt.get(Z);j.bindFramebuffer(k.READ_FRAMEBUFFER,Ar),j.bindFramebuffer(k.DRAW_FRAMEBUFFER,uh);for(let Wn=0;Wn<qt;Wn++)sn?k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,fi.__webglTexture,et,se+Wn):k.framebufferTexture2D(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,fi.__webglTexture,et),ui?k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Bn.__webglTexture,It,cn+Wn):k.framebufferTexture2D(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,Bn.__webglTexture,It),et!==0?k.blitFramebuffer(le,ue,Gt,Kt,Se,ke,Gt,Kt,k.COLOR_BUFFER_BIT,k.NEAREST):ui?k.copyTexSubImage3D(nn,It,Se,ke,cn+Wn,le,ue,Gt,Kt):k.copyTexSubImage2D(nn,It,Se,ke,le,ue,Gt,Kt);j.bindFramebuffer(k.READ_FRAMEBUFFER,null),j.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else ui?D.isDataTexture||D.isData3DTexture?k.texSubImage3D(nn,It,Se,ke,cn,Gt,Kt,qt,Xe,re,Ye.data):Z.isCompressedArrayTexture?k.compressedTexSubImage3D(nn,It,Se,ke,cn,Gt,Kt,qt,Xe,Ye.data):k.texSubImage3D(nn,It,Se,ke,cn,Gt,Kt,qt,Xe,re,Ye):D.isDataTexture?k.texSubImage2D(k.TEXTURE_2D,It,Se,ke,Gt,Kt,Xe,re,Ye.data):D.isCompressedTexture?k.compressedTexSubImage2D(k.TEXTURE_2D,It,Se,ke,Ye.width,Ye.height,Xe,Ye.data):k.texSubImage2D(k.TEXTURE_2D,It,Se,ke,Gt,Kt,Xe,re,Ye);k.pixelStorei(k.UNPACK_ROW_LENGTH,Pe),k.pixelStorei(k.UNPACK_IMAGE_HEIGHT,Qn),k.pixelStorei(k.UNPACK_SKIP_PIXELS,Er),k.pixelStorei(k.UNPACK_SKIP_ROWS,ti),k.pixelStorei(k.UNPACK_SKIP_IMAGES,Aa),It===0&&Z.generateMipmaps&&k.generateMipmap(nn),j.unbindTexture()},this.initRenderTarget=function(D){lt.get(D).__webglFramebuffer===void 0&&Mt.setupRenderTarget(D)},this.initTexture=function(D){D.isCubeTexture?Mt.setTextureCube(D,0):D.isData3DTexture?Mt.setTexture3D(D,0):D.isDataArrayTexture||D.isCompressedArrayTexture?Mt.setTexture2DArray(D,0):Mt.setTexture2D(D,0),j.unbindTexture()},this.resetState=function(){A=0,E=0,L=null,j.reset(),wt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Ai}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=Ie._getDrawingBufferColorSpace(t),e.unpackColorSpace=Ie._getUnpackColorSpace()}};var Me={uTime:{value:0},uWind:{value:1},uFocus:{value:new O},uFogCol:{value:new te("#bfe0f2")},uFogSun:{value:new te("#fff0d0")},uFogDen:{value:.0072},uSunDir:{value:new O(-.62,.66,-.3).normalize()},uSunCol:{value:new te(1,1,1)},uRim:{value:new te("#cfe6ff")},uCloud:{value:.3},uFade:{value:1},uNoise:{value:null},uFlash:{value:0},uPush:{value:Array.from({length:6},()=>new Ue(0,-99,0,1))}},Dv=`attribute vec3 aux; varying vec3 vAux; varying vec3 vW; uniform float uTime; uniform float uWind;
#define saturate01(x) clamp(x,0.,1.)
`,gr=`uniform vec3 uFogCol; uniform vec3 uFogSun; uniform float uFogDen; uniform vec3 uSunDir;
vec3 applyFog(vec3 c, vec3 w, vec3 cam){ vec3 d=w-cam; float l=length(d); d/=max(l,1e-4); float f=1.-exp(-pow(l*uFogDen,1.55)); f*=mix(1.,.55,clamp((w.y-4.)*.05,0.,1.)); float s=pow(max(dot(d,uSunDir),0.),6.); return mix(c, mix(uFogCol,uFogSun,s*.6), clamp(f,0.,1.)); }
`,Uv=`varying vec3 vAux; varying vec3 vW; uniform float uTime; uniform vec3 uRim; uniform vec3 uSunCol; uniform float uCloud; uniform sampler2D uNoise; uniform vec3 uFocus; uniform float uFade; uniform float uFlash;
uniform vec4 uTint; uniform vec4 uTint2; uniform float uDither;
${gr}
float cloudAt(vec2 p){ float n=texture2D(uNoise,p*.0065+vec2(uTime*.006,uTime*.0035)).r; return smoothstep(.42,.6,n); }
vec3 hue3(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
`;function Ul(i,{frag:t="",head:e="",fragHead:n="",vert:s="",uniforms:a={},key:o="",rim:r=.6}={}){let c={uTint:{value:new Ue(1,1,1,0)},uTint2:{value:new Ue(0,0,0,0)},uDither:{value:i.userData.fade?1:0},...a};return i.userData.u=c,i.onBeforeCompile=l=>{Object.assign(l.uniforms,Me,c),l.vertexShader=Dv+e+l.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vAux=aux;
      if(aux.y>.001){ vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;
        #endif
        q=modelMatrix*q; float ph=q.x*.33+q.z*.27; float a=(sin(uTime*1.5+ph)*.6+sin(uTime*3.7+ph*2.3+q.y)*.25)*aux.y*uWind;
        transformed.x+=a*.09; transformed.z+=a*.05; transformed.y+=sin(uTime*5.+q.x*3.+q.y*2.)*.012*aux.y*uWind; }
      ${s}`).replace("#include <project_vertex>",`#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;
        #endif
        vW=(modelMatrix*q).xyz; }`),l.fragmentShader=Uv+n+l.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
        if(uDither>.5){ vec3 a=cameraPosition, b=uFocus-a; float t=dot(vW-a,b)/dot(b,b); if(t<.93){ float d=length(vW-a-b*clamp(t,0.,1.)); float k=smoothstep(.7,2.1,d+max(0.,t-.75)*3.); k=max(k,.12); k=min(k,smoothstep(1.2,3.6,length(vW-a))); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(n>k) discard; } }`).replace("#include <color_fragment>",`#include <color_fragment>
        float glow=vAux.x; vec3 addE=vec3(0.);
        ${t}
        if(uTint.a>0.){ float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11)); vec3 tc=uTint.rgb; if(uTint2.a>.5) tc=hue3(fract(vW.y*.55+vW.x*.2+uTime*.25))*.9+.08; diffuseColor.rgb=mix(diffuseColor.rgb, tc*(.35+lum*1.1), uTint.a); }`).replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(roughness,.22,clamp(vAux.z+uTint.a*.6,0.,1.));").replace("#include <opaque_fragment>",`
        vec3 vN=normalize(vNormal); vec3 vD=normalize(vViewPosition); float fr=pow(1.-clamp(dot(vN,vD),0.,1.),3.);
        vec3 wN=inverseTransformDirection(vN,viewMatrix);
        float cl=mix(1.,1.-uCloud,cloudAt(vW.xz)); outgoingLight*=cl;
        outgoingLight+=diffuseColor.rgb*uRim*fr*(.35+.65*clamp(wN.y*.5+.5,0.,1.))*${r.toFixed(2)};
        vec3 wv=normalize(vW-cameraPosition); if(vAux.y>.2) outgoingLight+=diffuseColor.rgb*uSunCol*pow(max(dot(wv,uSunDir),0.),3.)*.55*cl;
        outgoingLight+=diffuseColor.rgb*glow*(1.5+.35*sin(uTime*2.+vW.x+vW.z))+addE;
        outgoingLight+=uTint2.rgb*fr*1.6+uTint2.rgb*uTint.a*.12;
        #include <opaque_fragment>
        gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vW,cameraPosition);`)},i.customProgramCacheKey=()=>"egg"+o,i}var So=(i={})=>{let{fade:t,...e}=i,n=new gi({vertexColors:!0,roughness:.82,metalness:0,envMapIntensity:.3,...e});return n.userData.fade=t,Ul(n,{key:e.side?"d":""})},ze=So(),To=So({fade:!0,side:Qe}),Bu=So({side:Qe}),ap=new Map,Nv=So({fade:!0});function xi(i,t){if(!i)return t?Nv:ze;let e=i.id+(t?"+":""),n=ap.get(e);return n||(n=So({fade:t}),n.userData.u.uTint.value.set(...i.tint,i.amt??.75),n.userData.u.uTint2.value.set(...i.rim,i.rainbow?1:0),ap.set(e,n)),n}var Fv="varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }";function op(i,t){let e=new or(-1,1,1,-1,0,1),n=new $t(new qn(2,2)),s=new Ui;n.frustumCulled=!1,s.add(n);let a=(m={})=>new pi(4,4,{type:Bi,minFilter:Sn,magFilter:Sn,depthBuffer:!1,...m}),o=a({depthBuffer:!0,samples:t.msaa}),r=Array.from({length:5},()=>a()),c=(m,d)=>new on({vertexShader:Fv,fragmentShader:m,uniforms:d,depthTest:!1,depthWrite:!1,toneMapped:!1}),l=c("varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.95,2.1,l); } return c; } void main(){ vec3 c=s(vec2(0.))*4.; c+=s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)); gl_FragColor=vec4(c/8.,1.); }",{t:{value:null},px:{value:new Lt},first:{value:0}}),h=c("varying vec2 v; uniform sampler2D t; uniform vec2 px; vec3 s(vec2 o){ return texture2D(t,v+o*px).rgb; } void main(){ vec3 c=(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*2.+s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)); gl_FragColor=vec4(c/12.,1.); }",{t:{value:null},px:{value:new Lt}});h.blending=Fi,h.transparent=!0;let u=c(`varying vec2 v; uniform sampler2D t,b; uniform float uTime,vig,kick,fade; uniform vec3 tintc;
    vec3 curve(vec3 x){ x*=.92; vec3 a=x*(2.51*x+.03), c=x*(2.43*x+.59)+.14; return clamp(a/c,0.,1.); }
    void main(){ vec2 d=v-.5; float r=dot(d,d); vec3 c; if(kick>.002){ vec2 o=d*r*kick; c=vec3(texture2D(t,v-o).r,texture2D(t,v).g,texture2D(t,v+o).b); } else c=texture2D(t,v).rgb; c+=texture2D(b,v).rgb*.2; c*=1.-vig*smoothstep(.12,.62,r); 
      vec3 k=curve(c*.78); float l=dot(k,vec3(.2126,.7152,.0722)); k=mix(vec3(l),k,1.06); k=mix(k,k*k*(3.-2.*k),.16); k+=tintc*r*.5; k=mix(k,vec3(1.),fade); k=pow(max(k,0.),vec3(1./2.2)); float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); gl_FragColor=vec4(k+(n-.5)/255.,1.); }`,{t:{value:null},b:{value:null},uTime:Me.uTime,vig:{value:.42},kick:{value:0},fade:{value:0},tintc:{value:new te(0,0,0)}}),f=(m,d)=>{n.material=m,i.setRenderTarget(d),i.render(s,e)},p=0,x=0,g={out:u.uniforms,main:o,bloom:t.bloom,size(m,d){p=m,x=d,o.setSize(m,d);let y=m,_=d;for(let v of r)y=Math.max(2,y>>1),_=Math.max(2,_>>1),v.setSize(y,_)},render(m,d){i.setRenderTarget(o),i.render(m,d);let y=g.bloom,_=i.autoClear;if(y){let v=o;for(let T=0;T<y;T++)l.uniforms.t.value=v.texture,l.uniforms.px.value.set(1/v.width,1/v.height),l.uniforms.first.value=T?0:1,f(l,r[T]),v=r[T];i.autoClear=!1;for(let T=y-1;T>0;T--)h.uniforms.t.value=r[T].texture,h.uniforms.px.value.set(1/r[T].width,1/r[T].height),f(h,r[T-1]);i.autoClear=_}u.uniforms.t.value=o.texture,u.uniforms.b.value=y?r[0].texture:null,f(u,null)}};return g}function Nl(i){let t=new Ui,e=new Ze(10,24,16),n=new on({side:pn,vertexShader:"varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",fragmentShader:"varying vec3 p; void main(){ vec3 v=normalize(p); vec3 c=mix(vec3(.42,.5,.36),vec3(.62,.8,1.),smoothstep(-.1,.5,v.y)); c+=vec3(6.,5.4,4.4)*smoothstep(.93,.97,dot(v,normalize(vec3(-.62,.66,-.3)))); c+=vec3(1.2)*smoothstep(.85,.95,dot(v,normalize(vec3(.7,.5,.6)))); gl_FragColor=vec4(c,1.); }"});t.add(new $t(e,n));let s=new ra(i),a=s.fromScene(t,.03).texture;return s.dispose(),a}var Hl={};of(Hl,{AXES:()=>$n,BATS:()=>Ii,EGGS:()=>Vi,GIANT_CHANCE:()=>Ou,GOALS:()=>Bs,MOUNTS:()=>yi,MUT:()=>Le,MUTS:()=>Ao,MUT_CHANCE:()=>zl,NZ:()=>Ve,OFFLINE:()=>Vl,PET:()=>ki,PETS:()=>vr,RAR:()=>hn,SPEED:()=>Gl,START_CASH:()=>ku,UP:()=>Ol,UPS:()=>xr,WEATHER:()=>Bl,ZL:()=>Ae,ZONES:()=>ye,fruitFood:()=>Gu,hitDamage:()=>Vu,income:()=>Pi,mutMult:()=>Fl,odds:()=>la,sellPrice:()=>ua,swingGain:()=>kl,trapCost:()=>Eo,upCost:()=>ha});var Ae=46,vi=(i,t,e)=>({name:i,fruit:t,...e}),ye=[vi("Apple Meadow","Apple",{sp:"puff",c:"#e8332b",leaf:["#2f8a34","#8ed84e"],trunk:"#8f5f3a",grass:["#4c9a3c","#8fbe4c"],path:"#cf9d64",rock:"#8d9a86",sky:["#2b86e4","#c4e9ff"],fog:"#bfe3f4",sun:["#fff0cf",3.3],hemi:["#cfe8ff","#8fae5a",1.05],h:.38,fl:.7,flc:"#fff6d8",edge:9}),vi("Lemon Terrace","Lemon",{sp:"dome",c:"#ffd92b",leaf:["#3f7f3c","#a9d455"],trunk:"#b79a78",grass:["#7d9836","#bdb552"],path:"#cd7f48",rock:"#d8b48a",sky:["#3a9fe8","#fff1cc"],fog:"#f3eccb",sun:["#ffeab8",3.5],hemi:["#dcecff","#b7a75e",1.05],h:.42,fl:.5,flc:"#ff9d5c",edge:8}),vi("Blossom Dell","Cherry",{sp:"cloud",c:"#d8123f",leaf:["#e8709f","#ffd3e4"],trunk:"#6d4a45",grass:["#4fa85c","#a4d674"],path:"#cfa08c",rock:"#a59bab",sky:["#6fb4f7","#ffe0ea"],fog:"#f7cfdd",sun:["#fff0e6",3.1],hemi:["#ffe3f0","#8fbf7a",1.1],h:.46,fl:.9,flc:"#ffb3d1",edge:9,fall:"#ffc2da"}),vi("Amber Wood","Pear",{sp:"birch",c:"#d3d93c",leaf:["#d24a17","#ffbe35"],trunk:"#efe7da",grass:["#a67c30","#d0a850"],path:"#a5714c",rock:"#93816f",sky:["#5b93d6","#ffd49b"],fog:"#f6d3a0",sun:["#ffd293",3.5],hemi:["#ffe6c4","#a8783c",1],h:.44,fl:.25,flc:"#ff7a3c",edge:11,fall:"#ff9b2e"}),vi("Palm Shore","Coconut",{sp:"palm",c:"#7b4a2a",leaf:["#1f9150","#a5e05f"],trunk:"#b58a5c",grass:["#dcb06a","#f2d596"],path:"#e9c98c",rock:"#c9b48c",sky:["#148fe8","#c9f5ff"],fog:"#b5e4f5",sun:["#fff6df",3.7],hemi:["#d6f3ff","#e2cf96",1.1],h:.12,fl:.12,flc:"#ff6f91",edge:-7,water:["#0fb5c9","#7ff0e6"]}),vi("Glowcap Hollow","Moonberry",{sp:"shroom",c:"#7d6bff",leaf:["#5a2fd0","#ff62c8"],trunk:"#e6dcff",grass:["#14594f","#2f9c86"],path:"#565a86",rock:"#4a5277",sky:["#141a48","#3d6796"],fog:"#2f5a80",sun:["#b4c8ff",1.7],hemi:["#7fa0ff","#1f7a6c",1.15],h:.42,fl:.8,flc:"#6ff5e6",flg:1.4,edge:12,stars:.5,motes:"#7ff8e8"}),vi("Frostpine Pass","Iceberry",{sp:"pine",c:"#6fd0ff",leaf:["#1f6a6e","#6cbfae"],trunk:"#6a4a3b",grass:["#aecbe8","#e9f3ff"],path:"#8fb2d4",rock:"#8fa6bd",sky:["#4f97e0","#eaf6ff"],fog:"#c9e0f5",sun:["#fff4e2",3],hemi:["#d5eaff","#c3d8ee",1],h:.1,fl:.06,flc:"#8fd8ff",edge:14,fall:"#ffffff"}),vi("Cactus Canyon","Dragonfruit",{sp:"cactus",c:"#ff2f86",leaf:["#2f7f45","#86c85c"],trunk:"#4b8f4c",grass:["#c96f3a","#e59d5c"],path:"#e3ad72",rock:"#b84f2c",sky:["#2f86d8","#ffdcae"],fog:"#fbd3a4",sun:["#ffe2b0",3.8],hemi:["#ffe9d0","#c9753f",1],h:.2,fl:.2,flc:"#ffd84a",edge:17,cliff:1}),vi("Candy Thicket","Gumball",{sp:"candy",c:"#ff5fa8",leaf:["#ff5a9d","#fff0f6"],trunk:"#fff6ee",grass:["#4fc4a4","#93e2c4"],path:"#d99a5c",rock:"#ff9cc6",sky:["#7d74f0","#ffd6f2"],fog:"#f5bfe6",sun:["#fff0f4",3.1],hemi:["#ffe0f7","#8fe0c8",1.1],h:.3,fl:.9,flc:"#fff27a",edge:9}),vi("Ember Ridge","Magma Melon",{sp:"ember",c:"#ff6a1a",leaf:["#e23a10","#ffcf4a"],trunk:"#33262a",grass:["#2b2024","#4b373a"],path:"#7d5b52",rock:"#3a2a30",sky:["#24111f","#ff7d3f"],fog:"#c4552f",sun:["#ffb98a",2.6],hemi:["#ff9f70","#5a2a26",.95],h:.18,fl:.4,flc:"#ff8a2a",flg:1.5,edge:-8,water:["#ff4a0a","#ffd34a"],lava:1,vein:"#ff5a14",motes:"#ff9a3c"}),vi("Crystal Grotto","Prism Plum",{sp:"crystal",c:"#c37bff",leaf:["#4fd8ff","#d79bff"],trunk:"#5b5aa8",grass:["#3d3d84","#6a74c8"],path:"#7a80c8",rock:"#5b4f9c",sky:["#14143f","#8577f2"],fog:"#6a62cf",sun:["#d9d0ff",2.1],hemi:["#a9b0ff","#4c4aa0",1.15],h:.22,fl:.7,flc:"#a4f4ff",flg:1.5,edge:13,cliff:1,stars:.6,vein:"#58c8ff",motes:"#c9b4ff"}),vi("Stargrove","Starfruit",{sp:"star",c:"#ffe35a",leaf:["#ffb52e","#fff3a8"],trunk:"#c9bfff",grass:["#1c2466","#4456c0"],path:"#5f68d0",rock:"#3a3585",sky:["#05061e","#40308a"],fog:"#2a2670",sun:["#cfd6ff",1.9],hemi:["#8f98ff","#2f3a9a",1.15],h:.34,fl:1,flc:"#fff3a0",flg:1.8,edge:-10,water:["#0a0a34","#6a5af0"],space:1,stars:1,vein:"#7a7cff",motes:"#fff0a0"})],Ve=ye.length,cp=[0,45,320,2200,15e3,1e5,68e4,46e5,31e6,21e7,145e7,1e10];ye.forEach((i,t)=>{i.req=cp[t],i.hp=Math.round(6.4*(5+cp[t])),i.xp=Math.round(3.05**t),i.gain=+(2.75**t).toPrecision(2)});var hn=[{name:"Common",c:"#b9c6b4",inc:1},{name:"Uncommon",c:"#56d15c",inc:6},{name:"Rare",c:"#36a8ff",inc:45},{name:"Epic",c:"#b45cff",inc:420},{name:"Legendary",c:"#ffb21e",inc:4600},{name:"Mythic",c:"#ff3f6e",inc:6e4},{name:"Cosmic",c:"#6ff2ff",inc:9e5}],Vi=["Speckled","Clover","Honey","Coral","Bark","Storm","Frosted","Sugar","Ember","Geode","Moonlit","Royal","Prism","Nebula","Solar","Eternal"].map((i,t)=>({name:i+" Egg",need:Math.round(3*2.5**t)}));function la(i,t=0){let e=-.6+i*.385+t*.09,n=hn.map((a,o)=>{let r=o-e;return r>0?Math.exp(-r*2.5):Math.exp(-r*r*.55)}),s=n.reduce((a,o)=>a+o);return n.map(a=>{let o=a/s;return o<5e-5?0:o})}var Ao=[{id:"dewy",name:"Dewy",x:1.5,w:30,tint:[.35,.72,1],rim:[.4,.8,1],amt:.45,c:"#7cc8ff"},{id:"gold",name:"Golden",x:2,w:22,tint:[1,.72,.12],rim:[1,.7,.15],amt:.88,c:"#ffc933"},{id:"frost",name:"Frozen",x:2.5,w:14,tint:[.62,.9,1],rim:[.7,.95,1],amt:.8,c:"#a9ecff"},{id:"honey",name:"Honeyed",x:3,w:11,tint:[1,.5,.06],rim:[1,.6,.1],amt:.7,c:"#ff9a1f"},{id:"volt",name:"Charged",x:4,w:7,tint:[.98,.95,.25],rim:[.4,.7,2],amt:.6,c:"#fff04a"},{id:"candy",name:"Candied",x:5,w:5,tint:[1,.42,.72],rim:[1,.8,.95],amt:.8,c:"#ff8cc6"},{id:"ember",name:"Molten",x:7,w:3.2,tint:[1,.24,.05],rim:[2,.7,.1],amt:.85,c:"#ff5a24"},{id:"prism",name:"Prismatic",x:10,w:1.7,tint:[.75,.55,1],rim:[.6,1.4,2],amt:.85,c:"#c99bff"},{id:"rainbow",name:"Rainbow",x:15,w:.8,tint:[1,1,1],rim:[.6,.6,.9],amt:.85,rainbow:!0,c:"#ff6bd0"},{id:"star",name:"Starlit",x:25,w:.3,tint:[.16,.1,.5],rim:[1.8,1.6,3],amt:.92,c:"#8f7bff"}],Le=Object.fromEntries(Ao.map(i=>[i.id,i])),Fl=i=>i.reduce((t,e)=>t+(Le[e]?.x??1)-1,1),zl=.09,Ou=.035,Bl=[{id:"rain",name:"Spring Rain",mut:"dewy",text:"Fruit can turn Dewy"},{id:"golden",name:"Golden Hour",mut:"gold",text:"Fruit can turn Golden"},{id:"snow",name:"Snow Flurry",mut:"frost",text:"Fruit can turn Frozen"},{id:"storm",name:"Thunderstorm",mut:"volt",text:"Lightning charges the trees"},{id:"meteor",name:"Meteor Shower",mut:"star",text:"Falling stars bless the trees"}],$n=[{id:"twig",name:"Twig Hatchet",cost:0,x:1,sp:1},{id:"stone",name:"Stone Chopper",cost:60,x:1.5,sp:1.05},{id:"copper",name:"Copper Axe",cost:700,x:2.2,sp:1.1},{id:"iron",name:"Iron Splitter",cost:6500,x:3.2,sp:1.15},{id:"steel",name:"Woodsman Steel",cost:6e4,x:4.6,sp:1.2},{id:"honey",name:"Honeycomb Axe",cost:55e4,x:6.5,sp:1.25},{id:"frost",name:"Frostbite",cost:5e6,x:9,sp:1.3},{id:"candy",name:"Candy Cleaver",cost:45e6,x:13,sp:1.35},{id:"ember",name:"Emberjaw",cost:4e8,x:18,sp:1.4},{id:"crystal",name:"Crystal Edge",cost:36e8,x:26,sp:1.45},{id:"star",name:"Starfall",cost:32e9,x:38,sp:1.5},{id:"root",name:"Worldroot Axe",cost:3e11,x:60,sp:1.6}],Ii=[{id:"stick",name:"Knobbly Stick",cost:0,pow:1,cd:1.1,reach:2.5},{id:"pan",name:"Frying Pan",cost:900,pow:1.3,cd:1,reach:2.6},{id:"bat",name:"Slugger Bat",cost:3e4,pow:1.6,cd:.9,reach:2.8},{id:"fish",name:"Frozen Fish",cost:15e5,pow:2,cd:.85,reach:3},{id:"pop",name:"Giant Lollipop",cost:9e7,pow:2.5,cd:.8,reach:3.2},{id:"comet",name:"Comet Hammer",cost:8e9,pow:3.4,cd:.75,reach:3.5}],yi=[{id:"goat",name:"Hill Goat",cost:1500,x:1.5,v:1.15},{id:"boar",name:"Mud Boar",cost:22e3,x:2,v:1.2},{id:"ostrich",name:"Dash Ostrich",cost:26e4,x:2.8,v:1.32},{id:"stag",name:"Moss Stag",cost:3e6,x:4,v:1.36},{id:"bear",name:"Honey Bear",cost:3e7,x:6,v:1.38},{id:"wolf",name:"Frost Wolf",cost:3e8,x:9,v:1.5},{id:"rhino",name:"Canyon Rhino",cost:3e9,x:14,v:1.5},{id:"tiger",name:"Ember Tiger",cost:28e9,x:22,v:1.62},{id:"griffin",name:"Dawn Griffin",cost:26e10,x:35,v:1.75},{id:"dragon",name:"Star Dragon",cost:24e11,x:60,v:1.9}],ca=(i,t,e,n,s,a)=>({id:i,name:t,text:e,base:n,grow:s,max:a}),xr=[ca("bag","Bigger Basket",i=>`Carry ${2+i} fruit at once`,40,7.5,8),ca("pads","Pet Pads",i=>`${4+i} pets can earn cash`,150,5.2,10),ca("luck","Lucky Nest",i=>`Luck ${i}: better hatch odds`,500,8.5,10),ca("shine","Shiny Soil",i=>`${Math.round(zl*100*(1+i*.25))}% of fruit mutates`,1200,9,8),ca("boots","Runner Boots",i=>`Run ${i*4}% faster`,250,6.5,8),ca("trap","Trap Pouch",i=>`Hold ${3+i*2} bear traps`,400,7,4)],Ol=Object.fromEntries(xr.map(i=>[i.id,i])),ha=(i,t)=>Math.round(i.base*i.grow**t),Eo=i=>Math.round(15*4.2**i),Te=(i,t,e,n=1)=>({id:i,name:t,r:e,x:n}),vr=[Te("mouse","Acorn Mouse",0,1),Te("chick","Dandelion Chick",0,1.2),Te("bunny","Clover Bunny",0,1.4),Te("pig","Truffle Piglet",0,1.7),Te("hog","Bramble Hog",0,2),Te("duck","Puddle Duck",1,1),Te("cat","Tabby Kit",1,1.2),Te("pup","Biscuit Pup",1,1.4),Te("frog","Lily Frog",1,1.7),Te("fox","Rusty Fox",1,2),Te("panda","Bamboo Panda",2,1),Te("owl","Hollow Owl",2,1.2),Te("otter","River Otter",2,1.4),Te("penguin","Snow Penguin",2,1.7),Te("koala","Drowsy Koala",2,2),Te("ram","Thistle Ram",3,1),Te("axo","Berry Axolotl",3,1.2),Te("croc","Mossback Croc",3,1.4),Te("tigerc","Amber Tiger",3,1.7),Te("turtle","Orchard Turtle",3,2),Te("lion","Sunmane Lion",4,1),Te("unicorn","Petal Unicorn",4,1.2),Te("peacock","Jewel Peacock",4,1.4),Te("wolfc","Thunder Wolf",4,1.7),Te("griff","Cloud Griffin",4,2),Te("drake","Cinder Dragon",5,1),Te("phoenix","Everburn Phoenix",5,1.2),Te("ice","Glacier Drake",5,1.4),Te("kirin","Jade Kirin",5,1.7),Te("moth","Lantern Moth",5,2),Te("whale","Star Whale",6,1),Te("cfox","Comet Fox",6,1.25),Te("jelly","Nebula Jelly",6,1.5),Te("stagc","Solar Stag",6,1.8),Te("sdragon","Galaxy Dragon",6,2.4)],ki=Object.fromEntries(vr.map(i=>[i.id,i])),Pi=i=>hn[ki[i.k].r].inc*ki[i.k].x*Fl(i.m)*(i.g?2.5:1),ua=i=>Math.round(Pi(i)*45),ku=0,Vu=i=>5+i,kl=(i,t,e)=>ye[i].gain*t.x*(e?e.x:1),Gu=i=>ye[i.z].xp*(i.g?5:1)*(i.m?1+(Le[i.m].x-1)*.35:1),Vl={rate:.5,cap:8*3600},Gl=8.6,Bs=[{id:"chop",text:"Chop down an apple tree",n:1,stat:"felled",cash:5},{id:"grab",text:"Pick up the fruit",n:1,stat:"picked",cash:5},{id:"feed",text:"Run home and feed your egg",n:1,stat:"fed",cash:10},{id:"grow",text:"Grow your egg to a Clover Egg",n:1,stat:"bestEgg",cash:15},{id:"hatch",text:"Hatch your egg",n:1,stat:"hatched",cash:25},{id:"axe",text:"Buy a Stone Chopper in the shop",n:1,stat:"axe",cash:20},{id:"z2",text:"Get strong enough for Lemon Terrace",n:1,stat:"zone",cash:60},{id:"bonk",text:"Bonk a rival",n:1,stat:"bonks",cash:80},{id:"pets4",text:"Own 4 pets",n:4,stat:"pets",cash:150},{id:"honey",text:"Grow a Coral Egg",n:3,stat:"bestEgg",cash:400},{id:"mount",text:"Buy a mount",n:1,stat:"mounts",cash:800},{id:"z3",text:"Reach Blossom Dell",n:2,stat:"zone",cash:1500},{id:"rare",text:"Hatch a Rare pet",n:2,stat:"bestRar",cash:3e3},{id:"mut",text:"Feed 5 mutated fruit",n:5,stat:"mutFed",cash:6e3},{id:"z5",text:"Reach Palm Shore",n:4,stat:"zone",cash:4e4},{id:"epic",text:"Hatch an Epic pet",n:3,stat:"bestRar",cash:2e5},{id:"z7",text:"Reach Frostpine Pass",n:6,stat:"zone",cash:3e6},{id:"leg",text:"Hatch a Legendary pet",n:4,stat:"bestRar",cash:2e7},{id:"dex",text:"Discover 20 pets",n:20,stat:"dex",cash:5e7},{id:"z10",text:"Reach Ember Ridge",n:9,stat:"zone",cash:4e8},{id:"myth",text:"Hatch a Mythic pet",n:5,stat:"bestRar",cash:2e8},{id:"z12",text:"Reach Stargrove",n:11,stat:"zone",cash:3e10},{id:"cos",text:"Hatch a Cosmic pet",n:6,stat:"bestRar",cash:1e10},{id:"all",text:"Discover all 35 pets",n:35,stat:"dex",cash:1e12}];var Co=new O;function _i(i,t,e,n,s,a){let o=2*Math.PI*s/4,r=Math.max(a-2*s,0),c=Math.PI/4;Co.copy(t),Co[n]=0,Co.normalize();let l=.5*o/(o+r),h=1-Co.angleTo(i)/c;return Math.sign(Co[e])===1?h*l:r/(o+r)+l+l*(1-h)}var Wl=class i extends Is{constructor(t=1,e=1,n=1,s=2,a=.1){let o=s*2+1;if(a=Math.min(t/2,e/2,n/2,a),super(1,1,1,o,o,o),this.type="RoundedBoxGeometry",this.parameters={width:t,height:e,depth:n,segments:s,radius:a},o===1)return;let r=this.toNonIndexed();this.index=null,this.attributes.position=r.attributes.position,this.attributes.normal=r.attributes.normal,this.attributes.uv=r.attributes.uv;let c=new O,l=new O,h=new O(t,e,n).divideScalar(2).subScalar(a),u=this.attributes.position.array,f=this.attributes.normal.array,p=this.attributes.uv.array,x=u.length/6,g=new O,m=.5/o;for(let d=0,y=0;d<u.length;d+=3,y+=2)switch(c.fromArray(u,d),l.copy(c),l.x-=Math.sign(l.x)*m,l.y-=Math.sign(l.y)*m,l.z-=Math.sign(l.z)*m,l.normalize(),u[d+0]=h.x*Math.sign(c.x)+l.x*a,u[d+1]=h.y*Math.sign(c.y)+l.y*a,u[d+2]=h.z*Math.sign(c.z)+l.z*a,f[d+0]=l.x,f[d+1]=l.y,f[d+2]=l.z,Math.floor(d/x)){case 0:g.set(1,0,0),p[y+0]=_i(g,l,"z","y",a,n),p[y+1]=1-_i(g,l,"y","z",a,e);break;case 1:g.set(-1,0,0),p[y+0]=1-_i(g,l,"z","y",a,n),p[y+1]=1-_i(g,l,"y","z",a,e);break;case 2:g.set(0,1,0),p[y+0]=1-_i(g,l,"x","z",a,t),p[y+1]=_i(g,l,"z","x",a,n);break;case 3:g.set(0,-1,0),p[y+0]=1-_i(g,l,"x","z",a,t),p[y+1]=1-_i(g,l,"z","x",a,n);break;case 4:g.set(0,0,1),p[y+0]=1-_i(g,l,"x","y",a,t),p[y+1]=1-_i(g,l,"y","x",a,e);break;case 5:g.set(0,0,-1),p[y+0]=_i(g,l,"x","y",a,t),p[y+1]=1-_i(g,l,"y","x",a,e);break}}static fromJSON(t){return new i(t.width,t.height,t.depth,t.segments,t.radius)}};function lp(i,t=1e-4){t=Math.max(t,Number.EPSILON);let e={},n=i.getIndex(),s=i.getAttribute("position"),a=n?n.count:s.count,o=0,r=Object.keys(i.attributes),c={},l={},h=[],u=["getX","getY","getZ","getW"],f=["setX","setY","setZ","setW"];for(let y=0,_=r.length;y<_;y++){let v=r[y],T=i.attributes[v];c[v]=new T.constructor(new T.array.constructor(T.count*T.itemSize),T.itemSize,T.normalized);let A=i.morphAttributes[v];A&&(l[v]||(l[v]=[]),A.forEach((E,L)=>{let w=new E.array.constructor(E.count*E.itemSize);l[v][L]=new E.constructor(w,E.itemSize,E.normalized)}))}let p=t*.5,x=Math.log10(1/t),g=Math.pow(10,x),m=p*g;for(let y=0;y<a;y++){let _=n?n.getX(y):y,v="";for(let T=0,A=r.length;T<A;T++){let E=r[T],L=i.getAttribute(E),w=L.itemSize;for(let S=0;S<w;S++)v+=`${~~(L[u[S]](_)*g+m)},`}if(v in e)h.push(e[v]);else{for(let T=0,A=r.length;T<A;T++){let E=r[T],L=i.getAttribute(E),w=i.morphAttributes[E],S=L.itemSize,I=c[E],U=l[E];for(let G=0;G<S;G++){let V=u[G],N=f[G];if(I[N](o,L[V](_)),w)for(let F=0,K=w.length;F<K;F++)U[F][N](o,w[F][V](_))}}e[v]=o,h.push(o),o++}}let d=i.clone();for(let y in i.attributes){let _=c[y];if(d.setAttribute(y,new _.constructor(_.array.slice(0,o*_.itemSize),_.itemSize,_.normalized)),y in l)for(let v=0;v<l[y].length;v++){let T=l[y][v];d.morphAttributes[y][v]=new T.constructor(T.array.slice(0,o*T.itemSize),T.itemSize,T.normalized)}}return d.setIndex(h),d}var Ot=(i,t=0,e=1)=>i<t?t:i>e?e:i,ne=(i,t,e)=>i+(t-i)*e,Be=(i,t,e)=>{let n=Ot((e-i)/(t-i));return n*n*(3-2*n)},be=(i,t,e,n)=>ne(i,t,1-Math.exp(-e*n)),he=Math.PI*2,hs=i=>(i=(i+Math.PI)%he,(i<0?i+he:i)-Math.PI),us=(i,t,e,n)=>i+hs(t-i)*(1-Math.exp(-e*n)),Je=(i,t,e,n)=>Math.hypot(i-e,t-n);function xn(i=1){let t=i>>>0,e=()=>{t=t+1831565813|0;let n=Math.imul(t^t>>>15,1|t);return n=n+Math.imul(n^n>>>7,61|n)^n,((n^n>>>14)>>>0)/4294967296};return e.r=(n,s)=>n+(s-n)*e(),e.i=n=>Math.floor(e()*n),e.pick=n=>n[Math.floor(e()*n.length)],e.s=(n=1)=>(e()*2-1)*n,e}var At=xn((Date.now()^1540483477)>>>0),Ro=(i,t)=>{let e=Math.imul(i,374761393)+Math.imul(t,668265263);return e=Math.imul(e^e>>>13,1274126177),((e^e>>>16)>>>0)/4294967296};function Nn(i,t){let e=Math.floor(i),n=Math.floor(t),s=i-e,a=t-n;return s=s*s*(3-2*s),a=a*a*(3-2*a),ne(ne(Ro(e,n),Ro(e+1,n),s),ne(Ro(e,n+1),Ro(e+1,n+1),s),a)}var ql=(i,t,e=3)=>{let n=.5,s=0,a=0;for(let o=0;o<e;o++)s+=n*Nn(i,t),a+=n,n*=.5,i=i*2.03+17,t=t*2.03+9;return s/a},Xl=(i,t,e)=>Ro(i+Math.imul(e,1013),t-Math.imul(e,577));function Os(i,t,e){let n=Math.floor(e),s=e-n;s=s*s*(3-2*s);let a=o=>{let r=Math.floor(i),c=Math.floor(t),l=i-r,h=t-c;return l=l*l*(3-2*l),h=h*h*(3-2*h),ne(ne(Xl(r,c,o),Xl(r+1,c,o),l),ne(Xl(r,c+1,o),Xl(r+1,c+1,o),l),h)};return ne(a(n),a(n+1),s)}var Hu=["","K","M","B","T","Qa","Qi","Sx","Sp"];function Oe(i){if(!isFinite(i))return"0";if(i<0)return"-"+Oe(-i);if(i<1e3)return i<10&&i%1?(Math.round(i*10)/10).toString():Math.floor(i+1e-6).toString();let t=Math.min(Hu.length-1,Math.floor(Math.log10(i)/3+1e-9)),e=i/10**(t*3);return e>=999.5&&t<Hu.length-1&&(t++,e/=1e3),(e<10?e.toFixed(2):e<100?e.toFixed(1):e.toFixed(0)).replace(/\.0+$|(\.\d*[1-9])0+$/,"$1")+Hu[t]}var hp=i=>(i=Math.max(0,Math.ceil(i)),i<60?i+"s":Math.floor(i/60)+"m "+i%60+"s");var up=new Map,_r=(i,t)=>{let e=up.get(i);return e||up.set(i,e=t()),e},fp=new Map,xt=i=>{let t=fp.get(i);if(!t){let e=new te(i);fp.set(i,t=[e.r,e.g,e.b])}return t},ie=(i,t,e)=>[i[0]+(t[0]-i[0])*e,i[1]+(t[1]-i[1])*e,i[2]+(t[2]-i[2])*e],pp=1,da=i=>pp=i,yr=(i,t=5)=>i<=t?i:Math.max(t,Math.round(i*pp)),ft=(i=14,t=yr(i,6))=>_r("b"+t,()=>new Ze(1,t,Math.max(6,Math.round(t*.7)))),Cn=(i=2)=>_r("i"+i,()=>{let t=new ir(1,i);t.deleteAttribute("uv"),t.deleteAttribute("normal");let e=lp(t,1e-4);return e.setAttribute("normal",e.attributes.position.clone()),e});var bn=i=>{let t=i.index?i.toNonIndexed():i.clone();return t.computeVertexNormals(),t},qe=(i,t,e,n=12,s=!1,a=1)=>(n=yr(n,6),_r)(`c${i},${t},${e},${n},${s},${a}`,()=>new je(i,t,e,n,a,s)),ge=(i,t,e=12)=>_r(`k${i},${t},${e}`,()=>new dn(i,t,e,1)),we=(i,t,e,n=.05,s=2)=>_r(`x${i},${t},${e},${n},${s}`,()=>new Wl(i,t,e,s,Math.min(n,i/2.01,t/2.01,e/2.01))),un=(i,t,e=10)=>_r(`p${i},${t},${e}`,()=>new ja(i,t,4,e)),pe=(i,t,e=8,n=20,s=Math.PI*2)=>(e=yr(e,4),n=yr(n,8),_r)(`t${i},${t},${e},${n},${s}`,()=>new ho(i,t,e,n,s)),Ge=(i,t=16,e=yr(t,8))=>new lo(i.map(n=>new Lt(Math.max(0,n[0]),n[1])),e),ae=(i,t,e=10,n=7)=>{e=yr(e,3),n=yr(n,4);let s=new Jr(i.map(l=>new O(...l))),a=new uo(s,e,1,n,!1),o=a.attributes.position,r=new O,c=new O;for(let l=0;l<=e;l++){let h=typeof t=="function"?t(l/e):t;s.getPointAt(l/e,c);for(let u=0;u<=n;u++){let f=l*(n+1)+u;r.fromBufferAttribute(o,f).sub(c).multiplyScalar(h).add(c),o.setXYZ(f,r.x,r.y,r.z)}}return a},fs=(i,t,e=.04)=>{let n=new Ls(i.map(a=>new Lt(a[0],a[1]))),s=new nr(n,{depth:t,bevelEnabled:e>0,bevelSize:e,bevelThickness:e,bevelSegments:2,steps:1,curveSegments:6});return s.translate(0,0,-t/2),s},vn=(i,t,e=2,n=0)=>{let s=i.clone(),a=s.attributes.position,o=s.attributes.normal;for(let r=0;r<a.count;r++){let c=a.getX(r),l=a.getY(r),h=a.getZ(r),u=(Os(c*e+n,l*e+n*1.7,h*e-n)-.5)*2*t;a.setXYZ(r,c+o.getX(r)*u,l+o.getY(r)*u,h+o.getZ(r)*u)}return s.computeVertexNormals(),s},fa=new ve,zv=new Tn,Bv=new An,oi=new O,Ov=new O,dp=new de,Ne=class{constructor(){this.P=[],this.N=[],this.C=[],this.A=[],this.B=[],this.I=[],this.base=null}add(t,e,n={}){let s=n.p||[0,0,0],a=n.r||[0,0,0],o=n.s===void 0?[1,1,1]:typeof n.s=="number"?[n.s,n.s,n.s]:n.s;n.m?fa.copy(n.m):fa.compose(oi.set(...s),zv.setFromEuler(Bv.set(a[0],a[1],a[2],n.o||"XYZ")),Ov.set(...o)),this.base&&fa.premultiply(this.base),dp.getNormalMatrix(fa);let r=fa.determinant()<0,c=t.attributes.position,l=t.attributes.normal,h=this.P.length/3,u=c.count,f=n.glow||0,p=n.gloss||0,x=n.sway||0,g=n.b||0,m=1e9,d=-1e9,y=this.P.length;for(let L=0;L<u;L++)oi.fromBufferAttribute(c,L).applyMatrix4(fa),this.P.push(oi.x,oi.y,oi.z),oi.y<m&&(m=oi.y),oi.y>d&&(d=oi.y),oi.fromBufferAttribute(l,L).applyMatrix3(dp).normalize(),this.N.push(oi.x,oi.y,oi.z);let _=Array.isArray(e)&&typeof e[0]=="string",v=_?xt(e[0]):typeof e=="string"?xt(e):Array.isArray(e)?e:null,T=_?xt(e[1]):null;for(let L=0;L<u;L++){let w=y+L*3,S=this.P[w],I=this.P[w+1],U=this.P[w+2],G=this.N[w+1],V=_?ie(v,T,(I-m)/(d-m||1)):v||e(S,I,U,this.N[w],G,this.N[w+2]),N=f>.3||n.flat?1:.87+.13*G;this.C.push(V[0]*N,V[1]*N,V[2]*N),this.A.push(V.length>3?V[3]:f,typeof x=="function"?x(S,I,U):x,p),this.B.push(g)}let A=t.index,E=A?A.count:u;for(let L=0;L<E;L+=3){let w=A?A.getX(L):L,S=A?A.getX(L+1):L+1,I=A?A.getX(L+2):L+2;r?this.I.push(h+w,h+I,h+S):this.I.push(h+w,h+S,h+I)}return this}pair(t,e,n){this.add(t,e,n);let s=n.p||[0,0,0],a=n.r||[0,0,0];return this.add(t,e,{...n,p:[-s[0],s[1],s[2]],r:[a[0],-a[1],-a[2]],b:n.b2??n.b})}tri(t,e,n,s=[0,0,0],a=0){let o=this.P.length/3;for(let r of t)this.P.push(...r),this.N.push(...e),this.C.push(...n),this.A.push(...s),this.B.push(a);for(let r=1;r<t.length-1;r++)this.I.push(o,o+r,o+r+1);return this}at(t,e=0,n=1,s){let a=this.base,o=new ve().compose(new O(...t),new Tn().setFromEuler(new An(0,e,0)),new O(n,n,n));return this.base=a?a.clone().multiply(o):o,s(this),this.base=a,this}geo(t=!1){let e=new Ee,n=this.P.length/3;if(e.setAttribute("position",new Qt(this.P,3)),e.setAttribute("normal",new Qt(this.N,3)),e.setAttribute("color",new Qt(this.C,3)),e.setAttribute("aux",new Qt(this.A,3)),t){let s=new Uint16Array(n*4),a=new Float32Array(n*4);for(let o=0;o<n;o++)s[o*4]=this.B[o],a[o*4]=1;e.setAttribute("skinIndex",new ln(s,4)),e.setAttribute("skinWeight",new ln(a,4))}return e.setIndex(n>65535?new ss(this.I,1):new is(this.I,1)),e.computeBoundingSphere(),e}};function Yl(i,t,e,n=1.6){let s=i.geo?i.geo(!0):i,a=t.map(([r])=>{let c=new Yr;return c.name=r,c});t.forEach(([,r,c,l,h],u)=>{if(r<0)a[u].position.set(c,l,h);else{let f=t[r];a[u].position.set(c-f[2],l-f[3],h-f[4]),a[r].add(a[u])}});let o=new Ya(s,e);return o.add(a[0]),o.updateMatrixWorld(!0),o.bind(new $a(a)),o.boundingSphere=new mi(new O(0,n*.5,0),n),o.castShadow=!0,o.receiveShadow=!0,{mesh:o,geo:s,bones:Object.fromEntries(a.map(r=>[r.name,r]))}}var ps=-76,$l=76,ks=-(Ve*46+70),Zl=116,ci=$l-ps+1,ds=Zl-ks+1,Vs=30,Vn=i=>i>0?0:(7*Math.sin(i*.045)+3.5*Math.sin(i*.021+1)-2.95)*Be(0,-24,i),mp="float pathX(float z){ return z>0.?0.:(7.*sin(z*.045)+3.5*sin(z*.021+1.)-2.95)*smoothstep(0.,24.,-z); }",kv={...ye[0],name:"Eggwood Village",edge:10,h:.36,path:"#d3a970"},Zn=[kv,...ye,{...ye[Ve-1]}];function Io(i){let t=Ot(-i/46+1,0,Ve+.999),e=Math.floor(t),n=Be(.88,1,t-e);return[e,Math.min(e+1,Zn.length-1),n]}var Mr=i=>i>0?-1:Math.min(Ve-1,Math.floor(-i/46)),gp=i=>-(i+.5)*46,Gn=10.4,tn=[-1,1].flatMap(i=>[17,43,69].map(t=>({x:i*21.5,z:t,ry:i<0?Math.PI/2:-Math.PI/2}))).sort((i,t)=>i.z-t.z||i.x-t.x),li={x:9.6,z:30};function yn(i,t,e){let n=tn[i],s=Math.sin(n.ry),a=Math.cos(n.ry);return[n.x+t*a+e*s,n.z-t*s+e*a]}var pa=new Float32Array(ci*ds);function Vv(i,t){let[e,n,s]=Io(t),a=Zn[e],o=Zn[n],r=ne(a.edge,o.edge,s),c=ne(a.cliff||0,o.cliff||0,s),l=Be(-4,6,t),h=Math.abs(i)+(Nn(i*.09,t*.09)-.5)*7*(1-l*.6),u=Math.abs(i-Vn(t)),f=Be(3,9,u)*(1-l),p=(ql(i*.055+40,t*.055,3)-.42)*2.6*f+(Nn(i*.25,t*.25)-.5)*.3*f,x=h-Vs-1.5;if(x>0){let d=Be(0,26,x);if(c>0){let y=x/6.5,_=(Math.floor(y)+Be(0,.32,y%1))/4;d=ne(d,Ot(_),c)}p=ne(p,p*.4,d)+r*d*(r>0?.8+ql(i*.045,t*.045+7,3)*.75:1)}let g=Be(88,108,t);p+=g*10*(.7+.6*ql(i*.05,t*.05));let m=Be(-(Ve*46+14),-(Ve*46+50),t);return p=ne(p,-12,m),p}for(let i=0;i<ds;i++)for(let t=0;t<ci;t++)pa[i*ci+t]=Vv(ps+t,ks+i);function _e(i,t){let e=Ot(i-ps,0,ci-1.001),n=Ot(t-ks,0,ds-1.001),s=Math.floor(e),a=Math.floor(n),o=e-s,r=n-a,c=a*ci+s;return ne(ne(pa[c],pa[c+1],o),ne(pa[c+ci],pa[c+ci+1],o),r)}function xp(){let i=new Uint16Array(ci*ds);for(let e=0;e<i.length;e++)i[e]=Wa.toHalfFloat(pa[e]);let t=new rs(i,ci,ds,ea,Bi);return t.minFilter=t.magFilter=Sn,t.needsUpdate=!0,t}function vp(){let i=Zn.length,t=new Float32Array(i*6*4),e=(a,o,r,c=0)=>{t.set([r[0],r[1],r[2],c],(a*i+o)*4)};Zn.forEach((a,o)=>{e(0,o,xt(a.grass[0])),e(1,o,xt(a.grass[1])),e(2,o,xt(a.path)),e(3,o,xt(a.rock)),e(4,o,[a.h,a.fl,a.flg||0],a.edge<0&&!a.space&&!a.lava?1:0),e(5,o,a.vein?xt(a.vein):[0,0,0],a.vein?1:0)});let n=new Float32Array(i*4);Zn.forEach((a,o)=>n.set([...xt(a.flc),1],o*4));let s=(a,o,r)=>{let c=new rs(a,o,r,Dn,Yn);return c.minFilter=c.magFilter=Ln,c.needsUpdate=!0,c};return{pal:s(t,i,6),flc:s(n,i,1)}}function yp(){let t=new Uint8Array(262144),e=xn(5),n=(h,u)=>{let f=xn(u),p=Float32Array.from({length:h*h},()=>f());return(x,g)=>{x*=h/256,g*=h/256;let m=Math.floor(x),d=Math.floor(g),y=x-m,_=g-d;y=y*y*(3-2*y),_=_*_*(3-2*_);let v=(T,A)=>p[A%h*h+T%h];return ne(ne(v(m,d),v(m+1,d),y),ne(v(m,d+1),v(m+1,d+1),y),_)}},s=(h,u)=>{let f=[0,1,2,3].map(p=>n(h<<p,u+p*7));return(p,x)=>(f[0](p,x)*8+f[1](p,x)*4+f[2](p,x)*2+f[3](p,x))/15},a=s(6,1),o=s(16,50),r=n(64,90),c=s(8,130);for(let h=0;h<256;h++)for(let u=0;u<256;u++){let f=(h*256+u)*4;t[f]=a(u,h)*255,t[f+1]=o(u,h)*255,t[f+2]=(r(u,h)*.6+e()*.4)*255,t[f+3]=(1-Math.abs(c(u,h)*2-1))*255}let l=new rs(t,256,256,Dn);return l.wrapS=l.wrapT=Gr,l.minFilter=zi,l.magFilter=Sn,l.generateMipmaps=!0,l.anisotropy=4,l.needsUpdate=!0,l}var{pal:Gv,flc:Hv}=vp(),Wv=xp(),Xv=yp();Me.uNoise.value=Xv;var Wu={uPal:{value:Gv},uFlc:{value:Hv},uH:{value:Wv}},_p=`uniform sampler2D uPal; uniform sampler2D uFlc; ${mp}
struct Zn{ int a; int b; float t; };
Zn zoneOf(float z, float wob){ float f=clamp(-z/${46}.+1.+wob,0.,${Ve}.999); float k=floor(f); Zn r; r.a=int(k); r.b=min(r.a+1,${Zn.length-1}); r.t=smoothstep(.88,1.,f-k); return r; }
vec4 pal(int row, Zn q){ return mix(texelFetch(uPal,ivec2(q.a,row),0),texelFetch(uPal,ivec2(q.b,row),0),q.t); }
float plotMask(vec2 p){ if(p.y<1.) return 0.; float m=0.; ${[...new Set(tn.map(i=>i.z))].map(i=>`m=max(m,step(abs(abs(p.x)-21.5),${Gn.toFixed(2)})*step(abs(p.y-${i}.),${Gn.toFixed(2)}));`).join("")} m=max(m,step(length((p-vec2(${li.x},${li.z}.))*vec2(1.,1.2)),4.6)); return m; }
vec3 groundCol(vec2 p, vec4 n1, vec4 n2, out float path, out Zn q){ q=zoneOf(p.y,(n2.r-.5)*.16); vec3 A=pal(0,q).rgb,B=pal(1,q).rgb; float g=smoothstep(.34,.66,n1.r*.62+n2.g*.42); vec3 c=mix(A,B,g);
  float w=p.y>0.?mix(5.2,3.,smoothstep(8.,0.,p.y)):2.9; float d=abs(p.x-pathX(p.y))+(n2.r-.5)*2.4+(n2.b-.5)*.35; path=1.-smoothstep(w-.35,w+.25,d); path=max(path,(1.-smoothstep(7.5,8.2,length(p-vec2(0.,82.))+(n2.r-.5)*2.)));
  return c; }
`;function qv(i){let t=new gi({roughness:.93,metalness:0,envMapIntensity:.12});Ul(t,{key:"ground",rim:.1,uniforms:Wu,fragHead:_p,frag:`
    vec2 p=vW.xz; vec4 n1=texture2D(uNoise,p*.013), n2=texture2D(uNoise,p*.07), n3=texture2D(uNoise,p*.45); float path; Zn q; vec3 c=groundCol(p,n1,n2,path,q);
    vec4 par=pal(4,q); c*=.86+.26*n3.g; vec3 pc=pal(2,q).rgb; float peb=smoothstep(.6,.72,n3.r)*.5; vec3 pth=pc*(.8+.3*n2.g+.14*n3.b)+peb*.08; float rim=path*(1.-path)*4.; c=mix(c,pth,path); c*=1.-.28*rim;
    vec3 gn=normalize(vWN); float st=1.-smoothstep(.62,.84,gn.y); vec3 rk=pal(3,q).rgb*(.62+.5*n2.g+.25*texture2D(uNoise,vec2(p.x+p.y,vW.y*3.)*.05).g); c=mix(c,rk,st);
    float wet=par.w*(1.-smoothstep(-2.1,-1.1,vW.y)); c*=1.-.35*wet;
    vec4 ve=pal(5,q); float vr=pow(n1.a,14.)*.6+pow(texture2D(uNoise,p*.031).a,22.); addE+=ve.rgb*ve.a*vr*(1.-path*.7)*(1.6+.5*sin(uTime*1.3+p.x*.2))*smoothstep(3.,-1.,vW.y);
    diffuseColor.rgb=c; `});let e=t.onBeforeCompile;t.onBeforeCompile=o=>{e(o),o.vertexShader=o.vertexShader.replace("varying vec3 vW;","varying vec3 vW; varying vec3 vWN;").replace("#include <project_vertex>",`vWN=normal;
#include <project_vertex>`),o.fragmentShader=o.fragmentShader.replace("varying vec3 vW;","varying vec3 vW; varying vec3 vWN;")};let n=[];for(let o=ps;o<-44;o+=4)n.push(o);for(let o=-44;o<=44;o++)n.push(o);for(let o=48;o<=$l;o+=4)n.push(o);let s=.75,a=[];for(let o=ks;o<Zl;o+=46){let r=Math.min(Zl,o+46),c=Math.round(r-o),l=[],h=[],u=[];for(let g=0;g<=c;g++)for(let m of n){let d=o+g,y=_e(m,d),_=_e(m-s,d)-_e(m+s,d),v=_e(m,d-s)-_e(m,d+s),T=Math.hypot(_,2*s,v);l.push(m,y,d),h.push(_/T,2*s/T,v/T)}let f=n.length;for(let g=0;g<c;g++)for(let m=0;m<f-1;m++){let d=g*f+m;u.push(d,d+f,d+1,d+1,d+f,d+f+1)}let p=new Ee;p.setAttribute("position",new Qt(l,3)),p.setAttribute("normal",new Qt(h,3)),p.setIndex(u);let x=new $t(p,t);x.receiveShadow=!0,i.add(x),a.push(x)}return a}function Yv(i){let t={uTop:{value:new te},uHor:{value:new te},uStar:{value:0},uCl:{value:1},...Object.fromEntries(["uTime","uNoise","uFogCol","uSunCol","uSunDir","uFlash","uFogSun"].map(s=>[s,Me[s]]))},e=new on({side:pn,depthWrite:!1,uniforms:t,vertexShader:"varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }",fragmentShader:`varying vec3 d; uniform vec3 uTop,uHor,uFogCol,uSunCol,uSunDir,uFogSun; uniform float uTime,uStar,uCl,uFlash; uniform sampler2D uNoise;
    float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5453); }
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.75,y),.62)); c=mix(uFogCol,c,smoothstep(-.01,.16,v.y));
      float s=max(dot(v,uSunDir),0.); c+=uSunCol*(smoothstep(.9985,.9992,s)*3.*(1.-uStar*.6)+pow(s,90.)*.35+pow(s,9.)*.13);
      if(uStar>0.){ vec3 g=floor(v*190.); float r=h(g); float tw=.6+.4*sin(uTime*2.+r*90.); c+=vec3(.9,.93,1.)*smoothstep(.9972,1.,r)*tw*uStar*2.2*smoothstep(.05,.3,v.y); vec2 mw=v.xz/(abs(v.y)+.5); float neb=texture2D(uNoise,mw*.22+.3).r*texture2D(uNoise,mw*.5).g; c+=(vec3(.55,.25,.9)*neb+vec3(.1,.45,.8)*neb*neb*1.5)*uStar*.8*smoothstep(0.,.4,v.y); }
      if(v.y>.02){ vec2 p=v.xz/(v.y+.18); float n=texture2D(uNoise,p*.055+vec2(uTime*.0011,0.)).r*.65+texture2D(uNoise,p*.17+vec2(uTime*.002,.4)).g*.35; float k=smoothstep(.52,.6,n), l=smoothstep(.5,.72,texture2D(uNoise,(p+uSunDir.xz*.5)*.055+vec2(uTime*.0011,0.)).r*.65+texture2D(uNoise,p*.17+vec2(uTime*.002,.4)).g*.35); vec3 cc=mix(mix(vec3(1.),uFogSun,.35),mix(uHor,uTop,.25)*.95,l*.75); c=mix(c,cc*mix(1.,.3,uStar),k*uCl*smoothstep(.02,.2,v.y)*.9); }
      c+=uFlash*vec3(.7,.8,1.); gl_FragColor=vec4(c,1.); }`}),n=new $t(new Ze(1,32,20),e);return n.frustumCulled=!1,n.renderOrder=-10,i.add(n),{mesh:n,u:t}}function $v(i){let t=[];return ye.forEach((e,n)=>{if(!e.water)return;let s={uA:{value:new te(e.water[0])},uB:{value:new te(e.water[1])},uK:{value:e.lava?1:e.space?2:0},uH:Wu.uH,...Me},a=new on({transparent:!0,uniforms:s,vertexShader:"varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }",fragmentShader:`varying vec3 w; uniform vec3 uA,uB,uSunCol; uniform float uK,uTime; uniform sampler2D uNoise,uH; ${gr}
      void main(){ vec2 p=w.xz; float n=texture2D(uNoise,p*.03+uTime*vec2(.006,.004)).r, m=texture2D(uNoise,p*.05-uTime*vec2(.005,.007)).g; float hh=texture2D(uH,(p-vec2(${ps}.,${ks}.)+.5)/vec2(${ci}.,${ds}.)).r; float dep=w.y-hh; vec3 v=normalize(cameraPosition-w); vec3 N=normalize(vec3((n-.5)*1.1,1.,(m-.5)*1.1)); float fr=pow(1.-max(dot(N,v),0.),3.);
        vec3 c; float a;
        if(uK<.5){ c=mix(uB,uA,clamp(dep*.32,0.,1.)); float ca=pow(1.-abs(n-m)*2.2,14.); c+=ca*.16; float fo=smoothstep(.55,.1,dep+sin(uTime*1.1+p.y*.25+n*6.)*.22); c=mix(c,vec3(1.),fo*smoothstep(.32,.55,n+.12)*.9); c=mix(c,uFogCol,fr*.55); c+=uSunCol*pow(max(dot(reflect(-uSunDir,N),v),0.),120.)*1.4; a=clamp(dep*2.2,0.,1.)*.9; }
        else if(uK<1.5){ float r=abs(n-m); c=mix(uB*2.6,uA*1.1,smoothstep(0.,.13,r)); c=mix(c,vec3(.09,.03,.03),smoothstep(.1,.24,r)*.88); c+=uB*smoothstep(.9,.0,dep)*1.1; a=1.; }
        else { c=mix(uA,uB,smoothstep(.35,.75,n*m*2.2)); float s=fract(sin(dot(floor(p*2.2),vec2(12.98,78.2)))*43758.5); c+=step(.994,s)*vec3(1.6)*(.5+.5*sin(uTime*2.+s*900.)); a=.96; }
        gl_FragColor=vec4(applyFog(c,w,cameraPosition),a); }`}),o=-(n+.5)*46,r=new $t(new qn($l-ps+160,52).rotateX(-Math.PI/2),a);r.position.set(0,e.space?-5.5:e.lava?-2.3:-1.7,o),r.renderOrder=2,i.add(r),t.push(r)}),t}function Zv(i,t,e){let n=(h,u,f)=>{let p=new Fs;p.index=h.index;for(let _ in h.attributes)p.setAttribute(_,h.attributes[_]);let x=xn(f?9:4),g=new Float32Array(u*4);for(let _=0;_<u;_++)g.set([x(),x(),x(),x()],_*4);p.setAttribute("seed",new si(g,4)),p.instanceCount=u;let m=new gi({side:Qe,roughness:.9,envMapIntensity:.1});Ul(m,{key:f?"flower":"grass",rim:.08,uniforms:{...Wu,uSpan:{value:e}}}),m.onBeforeCompile=(_=>v=>{_(v),v.vertexShader=v.vertexShader.replace("#include <common>",`#include <common>
        attribute vec4 seed; uniform float uSpan; uniform vec3 uFocus; uniform sampler2D uNoise; uniform sampler2D uH; uniform vec4 uPush[6]; varying vec3 vC; varying float vTip; varying float vGl; ${_p}`).replace("#include <beginnormal_vertex>","vec3 objectNormal=vec3(0.,1.,0.);").replace("#include <begin_vertex>",`vec2 q0=(seed.xy-.5)*uSpan; vec2 gp=q0+uSpan*floor((uFocus.xz-q0)/uSpan+.5); float dc=length(gp-uFocus.xz)/(uSpan*.5);
          vec4 n1=textureLod(uNoise,gp*.013,0.), n2=textureLod(uNoise,gp*.07,0.); float path; Zn zq; vec3 gc=groundCol(gp,n1,n2,path,zq); vec4 par=pal(4,zq);
          float hh=textureLod(uH,(gp-vec2(${ps}.,${ks}.)+.5)/vec2(${ci}.,${ds}.),0.).r; float hx=textureLod(uH,(gp+vec2(1.2,0.)-vec2(${ps}.,${ks}.)+.5)/vec2(${ci}.,${ds}.),0.).r; float slope=abs(hx-hh);
          float keep=(1.-smoothstep(.05,.5,path))*(1.-plotMask(gp))*(1.-smoothstep(.75,1.,dc))*(1.-smoothstep(.7,1.3,slope)); keep*=par.w>.5?smoothstep(-1.2,-.4,hh):smoothstep(-3.,-1.,hh);
          ${f?"keep*=step(seed.z,par.y*smoothstep(.35,.62,n2.r)*1.3); float sc=(.7+.6*seed.w)*keep;":"float sc=keep*(.55+.75*n2.g)*(.6+.8*seed.z);"}
          float an=seed.w*6.283; vec3 tp=position; ${f?"tp*=sc; tp.y+=max(par.x*.55,.1)*keep*step(.5,vUp);":"tp.y*=sc*par.x*1.55; tp.xz*=(.6+.5*seed.z)*step(.01,sc)*(par.x<.15?.6:1.);"}
          tp.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*tp.xz; float k=clamp(tp.y/max(par.x*1.2,.1),0.,1.4); float wv=sin(uTime*1.7+gp.x*.33+gp.y*.27)*.6+sin(uTime*4.1+gp.x*.9+seed.w*9.)*.25; tp.x+=k*k*(wv*.16+(seed.z-.5)*.3)*uWind*par.x*2.; tp.z+=k*k*(wv*.09+(seed.w-.5)*.25)*par.x*2.;
          for(int i=0;i<6;i++){ vec2 dv=gp-uPush[i].xz; float l=length(dv); float f=(1.-smoothstep(.15,uPush[i].w,l))*step(abs(hh-uPush[i].y),2.); tp.xz+=dv/max(l,.05)*f*k*.42; tp.y*=1.-f*.55; }
          vec3 transformed=vec3(gp.x,hh-.03,gp.y)+tp; vAux=vec3(0.,.5,0.); vTip=k; ${f?"vec4 fa=mix(texelFetch(uFlc,ivec2(zq.a,0),0),texelFetch(uFlc,ivec2(zq.b,0),0),zq.t); vC=mix(fa.rgb,vec3(1.),step(.72,seed.w)*.75); vC=mix(vC,vec3(1.,.78,.15),step(length(position.xz),.028)*step(par.z,.1)); vGl=par.z;":"vC=gc*mix(.42,1.12,k)*(.86+.28*seed.w); vGl=pal(5,zq).a*.0;"}`).replace("attribute vec3 aux;",f?`#define vUp 1.
const vec3 aux=vec3(0.);`:"const vec3 aux=vec3(0.);").replace("uniform vec3 uFocus; uniform sampler2D uNoise;","uniform vec3 uFocus; uniform sampler2D uNoise;"),v.fragmentShader=v.fragmentShader.replace("varying vec3 vAux;","varying vec3 vAux; varying vec3 vC; varying float vTip; varying float vGl;").replace("float glow=vAux.x;","diffuseColor.rgb=vC; float glow=vGl*.8;").replace("#include <normal_fragment_begin>","float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;")})(m.onBeforeCompile);let y=new $t(p,m);return y.frustumCulled=!1,y.receiveShadow=!0,i.add(y),y},s=[],a=[];for(let h=0;h<3;h++){let u=h*2.1+.3,f=Math.cos(u)*.09,p=Math.sin(u)*.09,x=Math.cos(u+1.5),g=Math.sin(u+1.5),m=[1,.8,.9][h],d=.052,y=s.length/3;for(let[_,v,T]of[[0,1,0],[.55,.8,.05],[1,0,.17]]){let A=Math.cos(u)*T,E=Math.sin(u)*T;s.push(f+x*d*v+A,_*m,p+g*d*v+E,f-x*d*v+A,_*m,p-g*d*v+E)}a.push(y,y+1,y+2,y+1,y+3,y+2,y+2,y+3,y+4)}let o=new Ee;o.setAttribute("position",new Qt(s,3)),o.setIndex(a);let r=[0,.02,0],c=[];for(let h=0;h<5;h++){let u=h*1.2566,f=r.length/3;r.push(Math.cos(u-.45)*.09,.05,Math.sin(u-.45)*.09,Math.cos(u)*.14,.055,Math.sin(u)*.14,Math.cos(u+.45)*.09,.05,Math.sin(u+.45)*.09),c.push(0,f+1,f,0,f+2,f+1)}let l=new Ee;return l.setAttribute("position",new Qt(r,3)),l.setIndex(c),{blades:n(o,t,!1),flowers:n(l,Math.round(t*.09),!0)}}var Mp=new te,Jv=new te,ma=(i,t,e,n)=>i.copy(Mp.set(t)).lerp(Jv.set(e),n);function bp(i,t){let e=qv(i),n=Yv(i),s=$v(i),a=Zv(i,t.grass,t.grassSpan),o=new Ns("#fff",3),r=new ar("#fff","#888",1);o.castShadow=!0,o.shadow.mapSize.set(t.shadow,t.shadow);let c=o.shadow.camera,l=30;c.left=-l,c.right=l,c.top=l,c.bottom=-l,c.near=1,c.far=130,o.shadow.bias=-6e-4,o.shadow.normalBias=.035,o.shadow.radius=3,i.add(o,o.target,r);let h={look:Zn[0],dim:0,stars:0,storm:0},u=new O,f=new O,p=new O;return{chunks:e,sk:n,wat:s,gr:a,sun:o,hemi:r,st:h,update(x,g,m){Me.uFocus.value.copy(g);let[d,y,_]=Io(g.z),v=Zn[d],T=Zn[y],A=h.dim,E=1-h.storm*.58;ma(n.u.uTop.value,v.sky[0],T.sky[0],_).multiplyScalar(E*(1-A*.75)),ma(n.u.uHor.value,v.sky[1],T.sky[1],_).multiplyScalar(E*(1-A*.75)),ma(Me.uFogCol.value,v.fog,T.fog,_).multiplyScalar(E*(1-A*.8)),n.u.uStar.value=Math.max(ne(v.stars||0,T.stars||0,_),A*.8),n.u.uCl.value=1-n.u.uStar.value*.6,ma(o.color,v.sun[0],T.sun[0],_),o.intensity=ne(v.sun[1],T.sun[1],_)*1.18*E*(1-A*.95),ma(r.color,v.hemi[0],T.hemi[0],_),ma(r.groundColor,v.hemi[1],T.hemi[1],_),r.intensity=ne(v.hemi[2],T.hemi[2],_)*1.2*(1-A*.8)*(1-h.storm*.3)+Me.uFlash.value*2,i.environmentIntensity=.24*(1-A*.75),Me.uSunCol.value.copy(o.color).multiplyScalar(o.intensity/3.2),Me.uFogSun.value.copy(Me.uFogCol.value).lerp(o.color,.5),Me.uRim.value.copy(n.u.uHor.value).lerp(Mp.set("#ffffff"),.25),Me.uCloud.value=.32*(1-n.u.uStar.value);let L=Me.uSunDir.value,w=l*2/o.shadow.mapSize.x;p.copy(g),u.set(L.z,0,-L.x).normalize(),f.crossVectors(L,u);let S=Math.round(p.dot(u)/w)*w,I=Math.round(p.dot(f)/w)*w,U=p.dot(L);o.target.position.set(0,0,0).addScaledVector(u,S).addScaledVector(f,I).addScaledVector(L,U),o.position.copy(o.target.position).addScaledVector(L,65);for(let G of e){let V=G.geometry.boundingSphere?.center.z??0;G.visible=Math.abs(V-g.z)<170}for(let G of s)G.visible=Math.abs(G.position.z-g.z)<150}}}var He=.95,Tp=["#f1cf96","#e2b476"],Po=(i,t=.62,e=9)=>{let n=xt(i),s=n.map(a=>a*t);return(a,o,r)=>{let c=Math.atan2(r,a),l=Nn(c*e*.7+30,o*1.3)*.65+Nn(c*e*2+9,o*5)*.35;return ie(s,n,Be(.32,.62,l))}};function Gi(i,t,{r:e=.34,top:n=.2,h:s=3,c:a,flare:o=1.6,bend:r=.12,rnd:c,wood:l=Tp,dark:h,seg:u=12}){let f=c()*he,p=Math.cos(f)*r,x=Math.sin(f)*r,g=Po(a,h),m=(w,S,I)=>{let U=[],G=[],V=[],N=u+1;for(let K=0;K<=I;K++){let $=ne(w,S,K/I),H=$/s,dt=ne(e,n,H)*(1+(o-1)*Math.exp(-$*3.4)),bt=p*H*H*s*.5,Vt=x*H*H*s*.5;for(let Zt=0;Zt<=u;Zt++){let Yt=Zt/u*he,fe=dt*(1+.13*Math.exp(-$*2.2)*Math.sin(Yt*5+f)+.05*Math.sin(Yt*3+$*2));U.push(bt+Math.cos(Yt)*fe,$,Vt+Math.sin(Yt)*fe),G.push(Math.cos(Yt),.12,Math.sin(Yt))}}for(let K=0;K<I;K++)for(let $=0;$<u;$++){let H=K*N+$;V.push(H,H+N,H+1,H+1,H+N,H+N+1)}let F=new Ee;return F.setAttribute("position",new Qt(U,3)),F.setAttribute("normal",new Qt(G,3)),F.setIndex(V),F};i.add(m(-.5,He,7),g),t.add(m(He,s,7),g);let d=ne(e,n,He/s)*(1+(o-1)*Math.exp(-He*3.4)),y=He/s,_=p*y*y*s*.5,v=x*y*y*s*.5,T=xt(l[0]),A=xt(l[1]),E=(w,S,I)=>ie(T,A,.5+.5*Math.sin(Math.hypot(w-_,I-v)*60)),L=new Ci(.001,d*.985,20,8).rotateX(-Math.PI/2);return i.add(L,E,{p:[_,He+.004,v]}),t.add(L,E,{p:[_,He-.004,v],r:[Math.PI,0,0]}),{r:d,at:w=>[p*(w/s)**2*s*.5,w,x*(w/s)**2*s*.5]}}function gs(i,t,[e,n],s,{leaf:a=.17,dens:o=34,amp:r=.16,glow:c=0,sway:l=.55,detail:h=3,third:u}={}){let f=xt(e),p=xt(n),x=u&&xt(u),g=1e9,m=-1e9;for(let y of t)g=Math.min(g,y[1]-y[3]),m=Math.max(m,y[1]+y[3]);let d=(y,_,v)=>ie(f,p,Ot(.02+.52*((y-g)/(m-g))+.34*_+(v-.5)*.5));t.forEach(([y,_,v,T,A=.86],E)=>i.add(vn(Cn(h),r,2.1,E*3.7+s()*9),(L,w,S,I,U,G)=>d(w,U,Nn(L*2.4+S*1.7,w*2.4+S)),{p:[y,_,v],s:[T,T*A,T],sway:l,glow:c}));for(let[y,[_,v,T,A,E=.86]]of t.entries())for(let L=0;L<o*A*A*2.2;L++){let w=s.s(),S=s()*he,I=Math.sqrt(1-w*w),U=[I*Math.cos(S),w,I*Math.sin(S)];if(w<-.6)continue;let G=[_+U[0]*A*1.02,v+U[1]*A*E*1.02,T+U[2]*A];if(t.some((vt,zt)=>zt!==y&&Math.hypot(G[0]-vt[0],(G[1]-vt[1])/(vt[4]||.86),G[2]-vt[2])<vt[3]*.94))continue;let V=a*s.r(.7,1.35),N=s()*he,F=Math.abs(U[1])>.9?[1,0,0]:[0,1,0],K=U[1]*F[2]-U[2]*F[1],$=U[2]*F[0]-U[0]*F[2],H=U[0]*F[1]-U[1]*F[0],dt=Math.hypot(K,$,H),bt=[K/dt,$/dt,H/dt],Vt=[U[1]*bt[2]-U[2]*bt[1],U[2]*bt[0]-U[0]*bt[2],U[0]*bt[1]-U[1]*bt[0]],Zt=Math.cos(N),Yt=Math.sin(N),fe=[0,1,2].map(vt=>(bt[vt]*Zt+Vt[vt]*Yt)*.86+U[vt]*.5),Q=[0,1,2].map(vt=>Vt[vt]*Zt-bt[vt]*Yt),st=x&&s()<.16?x:d(G[1],U[1]+.2,s()*.9+.2).map(vt=>vt*s.r(.98,1.32)),_t=(vt,zt)=>[0,1,2].map(jt=>G[jt]+fe[jt]*V*vt+Q[jt]*V*zt);i.tri([_t(0,0),_t(.5,.36),_t(1.15,0),_t(.5,-.36)],U,st,[c,Math.min(1,l*1.7),.1])}}var Kv={puff(i,t,e,n){let a=Gi(i,t,{h:2.7,c:e.trunk,rnd:n}).at(2.7);return gs(t,[[a[0],3.35,a[2],1.5],[1,3,.45,1.02],[-1.02,3.05,.25,1.05],[.15,2.95,-1.05,1.02],[.1,4.2,.1,1.05],[-.35,3,1,.92]],e.leaf,n),[[1.25,2.35,1],[-1.45,2.4,.75],[.35,2.15,1.55],[.55,2.2,-1.5],[-.6,2.2,-1.3],[1.75,3,-.2]]},dome(i,t,e,n){Gi(i,t,{h:2.6,c:e.trunk,rnd:n,r:.24,top:.16,bend:.3});for(let s of[.4,2.5,4.6])t.add(ae([[0,1.9,0],[Math.cos(s)*.4,2.3,Math.sin(s)*.4],[Math.cos(s)*.8,2.8,Math.sin(s)*.8]],.09),Po(e.trunk));return gs(t,[[0,3.15,0,1.55,.95],[.55,3.7,.2,1.05],[-.6,3.5,-.3,1.08]],e.leaf,n,{leaf:.21,amp:.1}),[[1.3,2.5,.6],[-1.1,2.4,1],[.1,2.25,1.45],[.9,2.45,-1.15],[-1.35,2.75,-.6],[1.6,3.2,-.3]]},cloud(i,t,e,n){Gi(i,t,{h:2.5,c:e.trunk,rnd:n,r:.3,bend:.5});for(let[s,a,o]of[[1.4,.3,3.1],[-1.4,-.2,3.3],[.2,1.2,3.4],[-.1,-1.3,3.2]])t.add(ae([[0,1.9,0],[s*.45,2.45,a*.45],[s,o,a]],r=>.13-r*.07),Po(e.trunk));return gs(t,[[1.5,3.35,.3,.98,.7],[-1.5,3.55,-.2,1.05,.7],[.2,3.65,1.25,.95,.7],[-.1,3.45,-1.35,.98,.7],[0,4.15,0,1.25,.72]],e.leaf,n,{third:"#ffffff",dens:42,leaf:.15,sway:.6}),[[1.6,2.6,.8],[-1.6,2.75,.4],[.4,2.8,1.8],[.2,2.6,-1.7],[-.6,2.9,1.3]]},birch(i,t,e,n){let s=xt(e.trunk),a=xt("#3b302b");Gi(i,t,{h:3.4,c:e.trunk,rnd:n,r:.25,top:.13,flare:1.35,dark:.86});for(let o=0;o<9;o++){let r=.25+o*.32,c=n()*he,l=ne(.25,.13,r/3.4)*(1+.35*Math.exp(-r*3.4));(r<He-.05?i:t).add(we(.2,.05,.03,.01,1),"#40342f",{p:[Math.cos(c)*l,r+(r>He-.05&&r<He+.05?.1:0),Math.sin(c)*l],r:[0,-c+Math.PI/2,0]})}return gs(t,[[0,3.2,0,1.15,1.05],[.35,4.1,.1,1,1.05],[-.35,3.8,-.3,1,1],[.05,4.95,0,.72,1.15],[.1,2.75,.55,.8]],e.leaf,n,{third:"#ffe27a",leaf:.2,dens:40}),[[1,2.6,.7],[-.95,2.6,.6],[.3,2.15,1.2],[.4,2.5,-1.05],[-.8,2.9,-.9]]},palm(i,t,e,n){let s=n()*he,a=Gi(i,t,{h:4.3,c:e.trunk,rnd:()=>s/he,r:.27,top:.17,flare:1.7,bend:.34}),o=a.at(4.3);for(let l=1;l<14;l++){let h=l*.32;if(Math.abs(h-He)<.07)continue;let u=a.at(h);(h<He?i:t).add(pe(ne(.27,.17,h/4.3)*(1+.7*Math.exp(-h*3.4))+.012,.035,5,14),"#8f6a42",{p:u,r:[Math.PI/2,0,0]})}let r=xt(e.leaf[0]),c=xt(e.leaf[1]);for(let l=0;l<11;l++){let h=l/11*he+n.s(.15),u=n.r(1.9,2.5),f=n.r(.9,1.7),p=l%2?.9:.45,x=Math.cos(h),g=Math.sin(h),m=9,d=-g,y=x,_=v=>[o[0]+x*u*v,o[1]+p*Math.sin(v*2.2)-f*v*v*1.25,o[2]+g*u*v];for(let v=0;v<m;v++){let T=_(v/m),A=_((v+1)/m),E=.52*Math.sin(v/m*2.7+.28),L=v===m-1?.02:.52*Math.sin((v+.72)/m*2.7+.28),w=ie(r,c,Ot(v/m*.75+l%2*.25)),S=.3+v/m;for(let I of[1,-1])t.tri([T,[T[0]+d*E*I+x*.12,T[1]-E*.42,T[2]+y*E*I+g*.12],[A[0]+d*L*I,A[1]-L*.42,A[2]+y*L*I],A],[d*I*.35,.93,y*I*.35],w.map(U=>U*(I>0?1.07:.9)),[0,S,.25])}}return t.add(ft(10),e.leaf[0],{p:[o[0],o[1]+.02,o[2]],s:.28}),[[o[0]+.32,4.02,o[2]+.18],[o[0]-.3,3.98,o[2]+.22],[o[0],3.95,o[2]-.34],[o[0]+.05,3.88,o[2]+.38]]},shroom(i,t,e,n){Gi(i,t,{h:2.9,c:e.trunk,rnd:n,r:.36,top:.25,flare:1.45,dark:.82,wood:["#fff3fb","#e2c9ee"]});let s=xt(e.leaf[0]),a=xt(e.leaf[1]),o=(r,c,l,h,u)=>{t.add(Ge([[0,u],[h*.35,u*.95],[h*.68,u*.72],[h*.92,u*.34],[h,.02],[h*.96,-.1],[h*.82,-.06]],28),(f,p)=>ie(a,s,Ot((p-c)/u+.02)),{p:[r,c,l],gloss:.55,sway:.12}),t.add(Ge([[h*.86,-.07],[h*.4,.12],[.1,.02]],28),"#8ff5ea",{p:[r,c,l],glow:.55});for(let f=0;f<13;f++){let p=Math.sqrt(n())*.82,x=n()*he,g=u*Math.sqrt(Math.max(0,1-p*p*1.02));t.add(ft(9),"#d6fff6",{p:[r+Math.cos(x)*h*p,c+g*.965,l+Math.sin(x)*h*p],s:[.13*n.r(.7,1.7),.05,.13*n.r(.7,1.7)],glow:.9})}};return o(0,2.75,0,1.75,1.25),t.add(ae([[.15,1.3,.1],[.7,1.55,.35],[.85,2,.42]],.09),e.trunk),o(.86,1.95,.43,.52,.4),[[1.25,2.35,.5],[-1.15,2.35,.75],[.1,2.3,1.4],[.6,2.35,-1.2],[-.9,2.35,-.85]]},pine(i,t,e,n){Gi(i,t,{h:4.6,c:e.trunk,rnd:n,r:.3,top:.06,flare:1.4,bend:.04});let s=xt(e.leaf[0]),a=xt(e.leaf[1]),o=xt("#ffffff");return[[1.55,1.75,1.65],[2.35,1.45,1.55],[3.1,1.15,1.45],[3.85,.82,1.35]].forEach(([r,c,l],h)=>{let f=[],p=[],x=[],m=new Ee,d=[];for(let y=0;y<=5;y++)for(let _=0;_<=30;_++){let v=y/5,T=_/30*he+h,A=1+.17*Math.abs(Math.sin(T*4.5))*v,E=c*Math.pow(v,.85)*A;f.push(Math.cos(T)*E,l*(1-v)-.16*v*v*(1+Math.abs(Math.sin(T*4.5))),Math.sin(T)*E)}for(let y=0;y<5;y++)for(let _=0;_<30;_++){let v=y*31+_;d.push(v,v+1,v+30+1,v+1,v+30+2,v+30+1)}m.setAttribute("position",new Qt(f,3)),m.setIndex(d),m.computeVertexNormals(),t.add(m,(y,_,v,T,A)=>{let E=(_-r)/l,L=Be(.4,.62,Nn(y*1.6+9,v*1.6+h*5)*.65+E*.55);return ie(ie(s,a,.2+Nn(y*4,v*4)*.6),o,L)},{p:[0,r,0],sway:.25})}),[[1.35,1.6,.75],[-1.3,1.55,.8],[.15,1.5,1.6],[.8,1.6,-1.35],[-.9,2.35,-1]]},cactus(i,t,e,n){let s=xt(e.leaf[0]),a=xt(e.leaf[1]),o=(h,u,f)=>ie(s,a,.5+.5*Math.sin(Math.atan2(f,h)*9)),r=(h,u,f,p)=>{let x=[];for(let d=0;d<=8;d++)x.push([f,h+(u-h)*(d/8)]);if(p)for(let d=1;d<=5;d++)x.push([f*Math.cos(d*.314),u+f*Math.sin(d*.314)]);let g=Ge(x,36),m=g.attributes.position;for(let d=0;d<m.count;d++){let y=Math.atan2(m.getZ(d),m.getX(d)),_=1+.07*Math.sin(y*9);m.setX(d,m.getX(d)*_),m.setZ(d,m.getZ(d)*_)}return g.computeVertexNormals(),g};i.add(r(-.4,He,.42),o),t.add(r(He,3.7,.42,1),o);let c=(h,u,f)=>ie(xt("#d9f0a0"),xt("#b6d877"),.5+.5*Math.sin(Math.hypot(h,f)*40)),l=new as(.42,24).rotateX(-Math.PI/2);i.add(l,c,{p:[0,He+.003,0]}),t.add(l,c,{p:[0,He-.003,0],r:[Math.PI,0,0]});for(let[h,u,f]of[[1,1.7,1.35],[-1,2.15,1.05]]){let p=[[0,u,0],[.62*h,u-.02,.05*h],[.92*h,u+.32,.08*h],[.95*h,u+f,.08*h]];t.add(ae(p,.25,16,14),(x,g,m)=>ie(s,a,.35+.35*Math.sin(Math.atan2(m-.08*h,x-.95*h)*7))),t.add(ft(14),jv(a),{p:p[3],s:.25}),t.add(ft(8),"#ff5a9b",{p:[p[3][0],p[3][1]+.26,p[3][2]],s:[.15,.1,.15]})}for(let h=0;h<70;h++){let u=n()*he,f=n.r(.2,3.9),p=.455;(f<He?i:t).add(ge(.012,.1,4),"#fff5cf",{p:[Math.cos(u)*p,f,Math.sin(u)*p],r:[0,-u,-Math.PI/2]})}return t.add(ft(10),"#ffd23f",{p:[.05,4.16,0],s:[.24,.13,.24]}),[[.5,3.6,.25],[-.42,3.75,.3],[.95,3.35,.2],[-.95,3.45,.1],[.1,3.4,.55]]},candy(i,t,e,n){let s=xt("#fffaf4"),a=xt(n()<.5?"#ff4f7d":"#22b8c9"),o=(f,p,x)=>Math.sin(Math.atan2(x,f)+p*5.2)>0?s:a,r=(f,p)=>new je(.2,.2,p-f,28,26).translate(0,(f+p)/2,0);i.add(r(-.4,He),o,{gloss:.7}),t.add(r(He,3),o,{gloss:.7});let c=xt(e.leaf[0]),l=xt(e.leaf[1]),h=xt(["#7be0c4","#ffd35c","#8fb4ff"][n.i(3)]),u=new Ze(1,60,34);return t.add(u,(f,p,x)=>{let g=p-3.75,m=Math.hypot(f,g),d=Math.atan2(g,f),y=Math.sin(d*3+m*5.2);return y>.25?c:y<-.45?h:l},{p:[0,3.75,0],s:[1.4,1.4,.62],gloss:.95,sway:.1}),t.add(pe(1.36,.1,10,46),"#ffffff",{p:[0,3.75,0],gloss:.9,sway:.1}),gs(t,[[.55,2.35,.1,.42],[-.5,2.5,.15,.4],[.05,2.2,-.45,.38]],["#8fe8cf","#e6fff4"],n,{detail:2,dens:20}),t.add(pe(.23,.09,8,18),"#ffffff",{p:[0,He+.35,0],r:[Math.PI/2,0,0]}),[[.95,2.45,.3],[-.95,2.6,.35],[.1,2.3,.65],[1.25,3.2,.5],[-1.2,3.3,-.5]]},ember(i,t,e,n){Gi(i,t,{h:3,c:e.trunk,rnd:n,r:.36,top:.18,flare:1.9,bend:.35,dark:.5,wood:["#ffb03a","#ff5a14"]});for(let s=0;s<8;s++){let a=n()*he,o=n.r(.1,2.4);(o<He-.2?i:t).add(we(.04,.4,.03,.01,1),"#ff6a1a",{p:[Math.cos(a)*ne(.4,.24,o/3),Math.max(o,o<He-.2?0:He+.25),Math.sin(a)*ne(.4,.24,o/3)],r:[0,-a,n.s(.4)],glow:1.6})}for(let s of[.3,1.9,3.5,5.1])t.add(ae([[.1,2.2,0],[Math.cos(s)*.7,2.8,Math.sin(s)*.7],[Math.cos(s)*1.35,3.3+s%1,Math.sin(s)*1.35]],a=>.13-a*.09),e.trunk);return gs(t,[[1.15,3.3,.35,.8,.75],[-.4,3.7,1,.85,.75],[-1.2,3.5,-.35,.82,.75],[.45,3.75,-1,.82,.75],[0,4.25,0,.95,.8]],e.leaf,n,{glow:.42,third:"#fff0a0",leaf:.2,dens:46}),[[1.15,2.65,.8],[-.5,2.95,1.45],[-1.4,2.8,.1],[.6,3,-1.4],[.2,2.75,.9]]},crystal(i,t,e,n){let s=xt(e.leaf[0]),a=xt(e.leaf[1]);Gi(i,t,{h:2.4,c:e.trunk,rnd:n,r:.32,top:.24,bend:.1,wood:["#c9f4ff","#8fb8ff"],seg:7});let o=(r,c,l,h,u)=>{let f=bn(new je(.62,1,1,6,1).translate(0,.5,0)),p=bn(new dn(.62,.5,6,1).translate(0,1.25,0)),x=n()*.6,g=(m,d,y,_,v,T)=>ie(ie(s,a,Ot(x+v*.4+_*.35)),[1,1,1],Ot(v*.35+.1));for(let m of[f,p])r.add(m,g,{p:c,r:l,s:[h,u,h],glow:.24,gloss:1})};o(t,[0,1.9,0],[0,.3,.04],.55,2.3);for(let r=0;r<8;r++){let c=r/8*he+n.s(.2),l=n.r(.5,.95);o(t,[Math.cos(c)*.18,n.r(1.75,2.35),Math.sin(c)*.18],[Math.sin(c)*l,0,-Math.cos(c)*l],n.r(.24,.38),n.r(1.15,1.75))}for(let r=0;r<4;r++){let c=n()*he;o(i,[Math.cos(c)*.45,-.1,Math.sin(c)*.45],[Math.sin(c)*.5,0,-Math.cos(c)*.5],.13,.45)}return[[1.25,2.3,.6],[-1.15,2.4,.7],[.1,2.2,1.35],[.8,2.4,-1.15],[-.95,2.6,-.8]]},star(i,t,e,n){Gi(i,t,{h:2.9,c:e.trunk,rnd:n,r:.3,top:.17,bend:.55,dark:.7,wood:["#fff6c0","#d8c4ff"]});for(let a=0;a<3;a++){let o=[];for(let r=0;r<=10;r++){let c=a*2.1+r*.62,l=.15+r*.29,h=.42-r*.017;o.push([Math.cos(c)*h,l,Math.sin(c)*h])}t.add(ae(o.slice(4),.03,24,5),"#ffe58a",{glow:1.4})}gs(t,[[.95,3.15,.3,.98,.8],[-.95,3.35,.35,1,.8],[.05,3.2,-1.05,.98,.8],[0,4.05,0,1.15,.82]],["#5a3fe0","#ff9be8"],n,{glow:.2,third:"#fff3a8",dens:40,leaf:.18});let s=br(.16,.07);for(let a=0;a<16;a++){let o=n()*he,r=n.r(-.3,1),c=Math.sqrt(1-Math.min(1,r*r)),l=1.95;t.add(s,"#fff2a0",{p:[Math.cos(o)*c*l,3.45+r*1.55,Math.sin(o)*c*l],r:[0,-o+Math.PI/2,n()*2],glow:2,sway:.7})}return t.add(pe(2.25,.025,5,60),"#fff0b0",{p:[0,3.4,0],r:[1.35,.25,0],glow:1.4}),[[1.2,2.45,.8],[-1.2,2.55,.9],[.1,2.4,-1.6],[1.5,2.7,-.5],[-.3,2.45,1.2]]}},jv=i=>()=>i;function br(i,t){let e=[];for(let n=0;n<10;n++){let s=Math.PI/2+n*Math.PI/5,a=n%2?i*.5:i;e.push([Math.cos(s)*a,Math.sin(s)*a])}return fs(e,t,i*.12)}var wp=new Map;function wr(i,t){let e=i*4+t,n=wp.get(e);if(n)return n;let s=ye[i],a=new Ne,o=new Ne,r=xn(100+i*17+t*5),c=Kv[s.sp](a,o,s,r);return n={stump:a.geo(),top:o.geo(),spots:c,r:{puff:.45,dome:.34,cloud:.42,birch:.34,palm:.4,shroom:.48,pine:.42,cactus:.46,candy:.26,ember:.5,crystal:.42,star:.4}[s.sp]},new Ne().add(Qv(n.stump),ty(n.stump),{sway:0}),n.full=ey([n.stump,n.top]),wp.set(e,n),n}var Qv=i=>i,ty=()=>()=>[1,1,1];function ey(i){let t=new Ee,e=0,n=[];for(let s of i){let a=s.index;for(let o=0;o<a.count;o++)n.push(a.getX(o)+e);e+=s.attributes.position.count}for(let s of["position","normal","color","aux"]){let a=new Float32Array(e*3),o=0;for(let r of i)a.set(r.attributes[s].array,o),o+=r.attributes[s].array.length;t.setAttribute(s,new ln(a,3))}return t.setIndex(e>65535?new ss(n,1):new is(n,1)),t.computeBoundingSphere(),t}var ms=(i,t,e,n=1,s=["#2f8a34","#7fd05a"])=>{i.add(ft(8),s,{p:t,r:e,s:[.2*n,.03*n,.11*n]})},ny={Apple(i){i.add(Ge([[.02,.33],[.12,.42],[.3,.46],[.47,.3],[.52,.05],[.44,-.24],[.27,-.43],[.12,-.45],[0,-.4]].reverse(),24),(t,e)=>ie(xt("#c81420"),xt("#ff5a3c"),Ot(e+.45+.25*Math.sin(t*7))),{gloss:.85}),i.add(ae([[0,.3,0],[.02,.45,0],[.09,.62,.02]],.035),"#6b4327"),ms(i,[.24,.56,.03],[0,.2,.3],1.1)},Lemon(i){let t=Ge([[0,-.58],[.07,-.54],[.13,-.46],[.33,-.32],[.42,0],[.33,.32],[.13,.46],[.06,.52],[0,.54]],24);i.add(vn(t,.012,14),["#f5b700","#ffee4f"],{gloss:.6,r:[0,0,.9]}),ms(i,[-.5,.4,0],[0,.4,.7],1.2),ms(i,[-.36,.55,.1],[.3,1.2,.3],1)},Cherry(i){for(let[t,e,n]of[[-.27,-.16,0],[.28,-.22,.05]])i.add(ft(20),["#8f0628","#f0284f"],{p:[t,e,n],s:[.33,.31,.33],gloss:1}),i.add(ae([[t,e+.27,n],[t*.7,.3,n],[.02,.62,0]],.025),"#5f8a35");ms(i,[.17,.62,0],[0,.2,.1],1.3),ms(i,[-.13,.64,.05],[.2,2.8,.1],1)},Pear(i){i.add(Ge([[0,-.5],[.2,-.48],[.4,-.3],[.45,-.08],[.36,.14],[.22,.32],[.17,.46],[.08,.54],[0,.53]],24),(t,e)=>ie(xt("#e2bb2a"),xt("#b9d640"),Ot(e+.6+.2*Math.sin(t*9))),{gloss:.6}),i.add(ae([[0,.5,0],[.03,.62,0],[.1,.74,0]],.03),"#6b4327"),ms(i,[.24,.66,0],[0,.1,.2],1)},Coconut(i){i.add(vn(ft(24),.05,7),Po("#7f5030",.6,14),{s:[.48,.5,.48]});for(let t of[0,2.1,4.2])i.add(ft(8),"#2c1a10",{p:[Math.cos(t)*.13,.46,Math.sin(t)*.13],s:[.06,.03,.06],gloss:.6});for(let t=0;t<12;t++)i.add(ge(.02,.2,4),"#c79a66",{p:[Math.cos(t)*.05,.53,Math.sin(t*1.7)*.05],r:[Math.sin(t)*.6,0,Math.cos(t)*.6]})},Moonberry(i){let t=xn(3);i.add(ft(14),["#3a2fae","#9a8bff"],{s:.33,glow:.3});for(let e=0;e<22;e++){let n=1-(e+.5)/11,s=e*2.4,a=Math.sqrt(1-n*n);i.add(ft(10),["#4a3fd0","#c0b4ff"],{p:[a*Math.cos(s)*.31,n*.33,a*Math.sin(s)*.31],s:.155,glow:.35,gloss:.9})}ms(i,[.16,.5,0],[0,0,.4],1.1,["#1f8f86","#7ff0dc"]),ms(i,[-.14,.5,.05],[0,2.7,.4],1,["#1f8f86","#7ff0dc"])},Iceberry(i){i.add(bn(new ir(.47,1)),(t,e,n,s,a,o)=>ie(xt("#3aa8ee"),xt("#e9fbff"),Ot(.45+a*.4+s*.25)),{gloss:1,glow:.12});for(let t=0;t<6;t++){let e=t*1.047;i.add(ge(.09,.32,5),"#ffffff",{p:[Math.cos(e)*.2,.47,Math.sin(e)*.2],r:[Math.sin(e)*.9,0,-Math.cos(e)*.9],gloss:.8})}},Dragonfruit(i){i.add(ft(22),["#d3125f","#ff5fa0"],{s:[.41,.52,.41],gloss:.4});for(let t=0;t<20;t++){let e=.8-t/20*1.6,n=t*2.4,s=Math.sqrt(1-e*e);i.add(ge(.1,.34,5),["#ff5fa0","#b6e65a"],{p:[s*Math.cos(n)*.43,e*.5+.08,s*Math.sin(n)*.43],r:[Math.sin(n)*.62,0,-Math.cos(n)*.62]})}for(let t=0;t<5;t++)i.add(ge(.07,.36,5),["#7fc84a","#d4f58a"],{p:[Math.cos(t*1.26)*.1,.6,Math.sin(t*1.26)*.1],r:[Math.sin(t*1.26)*.4,0,-Math.cos(t*1.26)*.4]})},Gumball(i,t){let e=["#ff4f93","#ffffff","#ffd23f","#ffffff"].map(xt);i.add(new Ze(.48,48*t,28*t),(n,s,a)=>e[Math.floor((Math.atan2(a,n)+s*3+20)/he*8)%4],{gloss:1}),i.add(ft(10),"#fff",{p:[0,.47,0],s:[.14,.06,.14],gloss:1})},"Magma Melon"(i,t){i.add(new Ze(.5,44*t,26*t),(e,n,s)=>Math.abs(Math.sin(Math.atan2(s,e)*4+Math.sin(n*9)*.5))<.24?[...xt("#ff8a1f"),1.5]:[...ie(xt("#2a1a1c"),xt("#5a2f2a"),Ot(n+.5)),0],{s:[1,.92,1],gloss:.4}),i.add(ae([[0,.42,0],[.04,.56,0],[.16,.62,0]],.045),"#ffb03a",{glow:.8})},"Prism Plum"(i){i.add(bn(new sr(.56,1)),(t,e,n,s,a,o)=>ie(ie(xt("#8f3fff"),xt("#5fe0ff"),Ot(.5+s*.6)),[1,1,1],Ot(a*.5)),{gloss:1,glow:.22}),i.add(ge(.05,.24,5),"#fff",{p:[0,.62,0],glow:.4}),ms(i,[.17,.6,0],[0,0,.4],1,["#4fd8ff","#d9fbff"])},Starfruit(i){let t=[];for(let e=0;e<10;e++){let n=Math.PI/2+e*Math.PI/5,s=e%2?.27:.5;t.push([Math.cos(n)*s,Math.sin(n)*s])}i.add(fs(t,.22,.1),["#ffb21e","#fff3a0"],{glow:.5,gloss:.7})}},Sp=new Map;function Hi(i,t){let e=i+(t?"l":""),n=Sp.get(e);if(!n){let s=new Ne;da(t?i===5?.42:.6:1),ny[ye[i].fruit](s,t?.5:1),da(1),Sp.set(e,n=s.geo())}return n}function Ap(i,t){let e=ye[i],n=new Ne,s=xn(700+i),a=w=>n.add(vn(L,.3,1.3,s()*40),(S,I,U,G,V)=>ie(xt(e.rock).map(N=>N*.7),ie(xt(e.rock),xt(e.grass[1]),V>.75?.45:.08),Ot(.5+V*.6)),{p:[0,w*.22,0],s:[w*s.r(.8,1.3),w*s.r(.55,.9),w],r:[0,s()*6,0]}),o=(w,S=e.leaf)=>gs(n,[[0,.32*w,0,.52*w],[.42*w,.22*w,.1,.38*w],[-.38*w,.24*w,.12,.4*w]],S,s,{detail:2,leaf:.13,dens:40}),r=()=>{let w=s()*3;n.add(new je(.26,.3,1.8,12).rotateZ(Math.PI/2),Po(e.trunk),{p:[0,.22,0],r:[0,w,0]});for(let S of[-1,1])n.add(new as(.265,12).rotateY(Math.PI/2*S),Tp[0],{p:[Math.cos(w)*.905*S,.22,-Math.sin(w)*.905*S],r:[0,w,0]})},c=(w,S,I=0)=>{for(let U=0;U<3;U++){let G=s.s(.35),V=s.s(.35),N=w*s.r(.5,1);n.add(qe(.05,.07,.3,8),"#fff2e0",{p:[G,.14*N,V],s:N}),n.add(ft(12),S,{p:[G,.3*N,V],s:[.2*N,.14*N,.2*N],glow:I,gloss:.5})}},l={puff:[()=>o(1),()=>c(1,"#e8442e")],dome:[()=>o(.9),()=>h()],cloud:[()=>o(1,["#4f9f58","#a9dd86"]),()=>r()],birch:[()=>r(),()=>o(.9,["#b8480f","#ffc24a"]),()=>c(1.2,"#d98a3a")],palm:[()=>f(),()=>o(.8),()=>p()],shroom:[()=>c(2.2,"#49e8e0",.9),()=>c(1.6,"#ff62c8",.5)],pine:[()=>x(),()=>g()],cactus:[()=>m(),()=>d()],candy:[()=>y(),()=>_()],ember:[()=>v(),()=>T()],crystal:[()=>A(),()=>A()],star:[()=>E(),()=>A()]}[e.sp],h=()=>{n.add(Ge([[.2,0],[.32,.3],[.36,.5],[.42,.52],[.42,.62],[.33,.62],[.3,.5]],16),["#a9522c","#d97a48"],{s:1}),u(0,.6,.6)},u=(w,S,I)=>gs(n,[[w,S+.25*I,0,.55*I]],e.leaf,s,{detail:2}),f=()=>n.add(Ge([[0,.3],[.12,.2],[.24,.05],[.28,-.05],[0,-.1]],14),["#ff9d8a","#fff1e0"],{p:[0,.1,0],r:[.7,s()*6,.4],s:1.1}),p=()=>n.add(br(.34,.06),"#ff7a4d",{p:[0,.06,0],r:[-Math.PI/2,0,s()*6]}),x=()=>n.add(ft(16),["#c9dcf0","#ffffff"],{p:[0,-.1,0],s:[s.r(.9,1.7),s.r(.35,.6),s.r(.8,1.2)]}),g=()=>{for(let w=0;w<4;w++)n.add(bn(new dn(.2,1,5)),["#6fc4f5","#f0fcff"],{p:[s.s(.4),.3,s.s(.4)],r:[s.s(.35),s()*6,s.s(.35)],s:s.r(.6,1.3),gloss:1,glow:.08})},m=()=>{n.add(ft(18),(w,S,I)=>ie(xt("#2f7f45"),xt("#8fce62"),.5+.5*Math.sin(Math.atan2(I,w)*10)),{p:[0,.32,0],s:[.42,.44,.42]}),n.add(ft(8),"#ff5a9b",{p:[0,.76,0],s:[.13,.08,.13]})},d=()=>{n.add(un(.06,.7),"#fff4df",{p:[0,.08,0],r:[Math.PI/2,0,.4]});for(let w=-2;w<3;w++)n.add(pe(.24,.035,5,10,2.6),"#fff4df",{p:[w*.04,.06,w*.17],r:[0,.4,.3]})},y=()=>{let w=(S,I,U)=>Math.sin((S+I*1.3+U)*12)>0?xt("#ff4f7d"):xt("#ffffff");n.add(ae([[0,0,0],[0,.8,0],[.02,1.25,0],[.22,1.48,0],[.45,1.3,0],[.46,1.12,0]],.085,40,9),w,{gloss:.9})},_=()=>{for(let w=0;w<3;w++)n.add(Ge([[0,.42],[.09,.38],[.2,.2],[.26,.02],[.22,0],[0,0]],14),s.pick([["#ff5fa8","#ffc0dd"],["#ffc02e","#fff0a0"],["#4fc8ff","#c9f3ff"]]),{p:[s.s(.5),0,s.s(.5)],s:s.r(.8,1.5),gloss:.9})},v=()=>{for(let w=0;w<4;w++)n.add(bn(new dn(.28,1.1,5)),["#1c1216","#5a4146"],{p:[s.s(.45),.35,s.s(.45)],r:[s.s(.25),s()*6,s.s(.25)],s:s.r(.6,1.5)})},T=()=>{n.add(Ge([[.62,0],[.4,.3],[.26,.42],[.2,.36],[.16,.2]],12),"#3b2a2e"),n.add(new as(.2,12).rotateX(-Math.PI/2),"#ff7a1a",{p:[0,.27,0],glow:2.5})},A=()=>{let w=xt(e.sp==="star"?"#6a5cff":e.leaf[0]),S=xt(e.sp==="star"?"#ffd9f7":e.leaf[1]);for(let I=0;I<5;I++){let U=s.r(0,.55),G=s()*he;n.add(bn(new dn(.2,1.25,5).translate(0,.5,0)),(V,N,F,K,$)=>ie(w,S,Ot(.5+K*.5+$*.3)),{p:[Math.cos(G)*.2,-.05,Math.sin(G)*.2],r:[Math.sin(G)*U,0,-Math.cos(G)*U],s:s.r(.7,1.5),gloss:1,glow:.35})}},E=()=>{n.add(qe(.05,.09,1.1,7),"#b9b0f5",{p:[0,.5,0]}),n.add(ft(14),"#fff3b0",{p:[0,1.2,0],s:.2,glow:1.8}),n.add(pe(.32,.02,5,24),"#ffe58a",{p:[0,1.2,0],r:[1.2,.3,0],glow:1.2})},L=Cn(1);return t(e,s,(w,S,I,U,G)=>n.at([w,S,I],s()*he,U,()=>{G==="rock"?a(1):l[s.i(l.length)]()})),n.geo()}var Ep=i=>{let t=i*Math.PI;return[Math.sin(t)*(.5+.075*Math.cos(t*1+.4)-.06*Math.cos(t)),.64-Math.cos(t)*.64]},iy=(i=88,t=64)=>{let e=[],n=[],s=i+1;for(let r=0;r<=t;r++){let[c,l]=Ep(r/t);for(let h=0;h<=i;h++){let u=h/i*he;e.push(Math.cos(u)*c,l,Math.sin(u)*c)}}for(let r=0;r<t;r++)for(let c=0;c<i;c++){let l=r*s+c;n.push(l,l+s,l+1,l+1,l+s,l+s+1)}let a=new Ee;a.setAttribute("position",new Qt(e,3)),a.setIndex(n),a.computeVertexNormals();let o=a.attributes.normal;for(let r=0;r<=t;r++){let c=r*s,l=c+i,h=o.getX(c)+o.getX(l),u=o.getY(c)+o.getY(l),f=o.getZ(c)+o.getZ(l),p=Math.hypot(h,u,f)||1;o.setXYZ(c,h/p,u/p,f/p),o.setXYZ(l,h/p,u/p,f/p)}return a},Jn=i=>xt(i),Hn=(i,t,e)=>ie(Jn(i),Jn(t),Ot(e)),Mi=(i,t,e,n,s=0)=>Os(i*n+s+40,t*n+40,e*n-s+40),xs=(i,t)=>Math.atan2(t,i),sy=[{f:(i,t,e)=>Mi(i,t,e,9)>.64?Jn("#a8784f"):Hn("#e9cfa6","#fff6e2",t)},{f:(i,t,e)=>Mi(i,t,e,6)>.6?Jn("#c9f27a"):Hn("#2f8f3c","#7fd858",t),add:"clover"},{f:(i,t,e)=>{let n=xs(i,e),s=n*3.8,a=t*8,o=Math.round(a);return Math.hypot(((s+o%2*.5)%1+1)%1-.5,a-o)>.4?Jn("#c9720c"):Hn("#ffb21e","#ffe58a",t)},gloss:.8,add:"drip"},{f:(i,t,e)=>Hn("#ff6a6e","#ffd9c4",.5+.5*Math.sin(t*16+Math.sin(xs(i,e)*5)*1.6)),add:"coral"},{f:(i,t,e)=>Hn("#5a3a24","#b07a4a",Be(.3,.7,Os(xs(i,e)*5+20,t*2,3)*.7+Mi(i,t,e,12)*.3)),add:"leaf"},{f:(i,t,e)=>Math.abs(((xs(i,e)*1.6+Math.abs(t*5%2-1)*.75)%1.25+1.25)%1.25-.5)<.075?[...Jn("#fff36a"),1.4]:Hn("#3a4a7a","#8fa6d8",t),add:"cloud"},{f:(i,t,e)=>Hn("#7fc8f5","#ffffff",Be(.35,.65,Mi(i,t,e,5)+(t-.6)*.3)),gloss:1,add:"ice"},{f:(i,t,e)=>{let n=Math.sin(xs(i,e)*4+t*9);return n>.3?Jn("#ff5f9f"):n<-.5?Jn("#8fe8d4"):Jn("#fff4f8")},gloss:1,add:"candy"},{f:(i,t,e)=>Math.abs(Mi(i,t,e,5)-.5)<.045?[...Jn("#ff8a1e"),1.7]:Hn("#1f1416","#5a2f2a",t),add:"ember"},{f:(i,t,e,n,s,a)=>{let o=Mi(i,t,e,4);return o>.56?[...Hn("#7f3fe0","#d9a0ff",Mi(i,t,e,14)),.4]:o>.51?Jn("#fff0ff"):Hn("#5a5a68","#9a98a8",t)},gloss:.7,add:"geode"},{f:(i,t,e)=>{let n=Math.hypot(i-.1,t-.75);return Mi(i,t,e,20)>.77?[1,1,.9,1.5]:Hn("#141a4a","#5a6fd0",t)},add:"moon"},{f:(i,t,e)=>Math.sin(xs(i,e)*6)*Math.sin(t*15)>.55?Jn("#ffe58a"):Hn("#7a1240","#e0305f",t),gloss:.8,add:"royal"},{f:(i,t,e,n,s,a)=>{let o=(xs(i,e)/he+t*.7+2)%1,r=[0,4,2].map(c=>Ot(Math.abs((o*6+c)%6-3)-1));return[...ie(r,[1,1,1],.42),.35]},gloss:1,add:"gems"},{f:(i,t,e)=>{let n=Mi(i,t,e,3);return Mi(i,t,e,24)>.8?[1,1,1,2]:[...ie(Hn("#1a0f4a","#c03fd0",Be(.35,.7,n)),Jn("#3fd8ff"),Be(.6,.85,Mi(i,t,e,4,9))),.4]},gloss:.8,add:"ring"},{f:(i,t,e)=>[...Hn("#ff6a0a","#fff0a0",Be(.3,.7,Mi(i,t,e,6)*.7+t*.25)),.9],add:"sun"},{f:(i,t,e)=>Math.abs(Math.sin(xs(i,e)*3+Math.sin(t*7)*1.4))<.16?[...Jn("#fff3b0"),2]:[...Hn("#e8fbff","#ffffff",t),.25],gloss:1,add:"eternal"}],Li=(i,t,e=0)=>{let[n,s]=Ep(i);return[Math.cos(t)*(n+e),s,Math.sin(t)*(n+e)]},ry={clover(i){for(let t=0;t<5;t++){let e=Li(.35+t%3*.2,t*1.27,.01);for(let n=0;n<3;n++)i.add(ft(8),"#e9ffb0",{p:[e[0]+Math.cos(n*2.1)*.05*-Math.sin(t*1.27),e[1]+Math.sin(n*2.1)*.05,e[2]+Math.cos(n*2.1)*.05*Math.cos(t*1.27)],s:.036})}},drip(i){for(let t=0;t<9;t++){let e=t*.7,n=.16+t%3*.12;i.add(un(.06,n,8),"#ff9a0a",{p:Li(.86-n*.35,e,0),r:[Math.sin(e)*.45,0,-Math.cos(e)*-.45],gloss:1,glow:.1})}i.add(ft(16),"#ff9a0a",{p:[0,1.14,0],s:[.3,.15,.3],gloss:1,glow:.1})},coral(i){for(let t=0;t<7;t++){let e=t*.9,n=Li(.12,e,.02);i.add(ae([n,[n[0]*1.35,.25,n[2]*1.35],[n[0]*1.5,.5+t%3*.08,n[2]*1.5]],s=>.05*(1-s*.5)),t%2?"#ff4f6e":"#ffb04a"),i.add(ft(8),"#fff0dc",{p:[n[0]*1.5,.52+t%3*.08,n[2]*1.5],s:.045})}},leaf(i){for(let t=0;t<6;t++){let e=t*1.05;i.add(ft(9),["#2f8a34","#a4e05a"],{p:[Math.cos(e)*.15,1.29,Math.sin(e)*.15],r:[Math.sin(e)*.4,-e,-Math.cos(e)*.4],s:[.17,.025,.08]})}},cloud(i){for(let t=0;t<8;t++){let e=t*.785;i.add(ft(10),"#f2f6ff",{p:[Math.cos(e)*.5,.2+t%2*.06,Math.sin(e)*.5],s:[.18,.12,.18]})}},ice(i){for(let t=0;t<9;t++){let e=t*.7,n=Li(.14+t%2*.08,e,0);i.add(bn(new dn(.08,.42,5)),["#8fdcff","#ffffff"],{p:n,r:[Math.sin(e)*.75,0,-Math.cos(e)*.75],gloss:1,glow:.15})}},candy(i){i.add(ft(14),"#ff3f6e",{p:[0,1.36,0],s:.11,gloss:1});for(let t=0;t<10;t++)i.add(ft(9),"#ffffff",{p:[Math.cos(t*.63)*.2,1.21,Math.sin(t*.63)*.2],s:[.09,.07,.09]})},ember(i){for(let t=0;t<8;t++){let e=t*.785;i.add(ge(.06,.3,5),["#2a1416","#ff7a1e"],{p:Li(.72,e,.05),r:[Math.sin(e)*.6,0,-Math.cos(e)*.6]})}},geode(i){for(let t=0;t<8;t++){let e=t*2.4,n=Li(.25+t*.07,e,0);i.add(bn(new dn(.06,.24,5)),["#a05fff","#f0d9ff"],{p:n,r:[Math.sin(e)*1.2,0,-Math.cos(e)*1.2],gloss:1,glow:.4})}},moon(i){let t=new Ls;t.absarc(0,0,.2,.6,he-.6,!1),t.absarc(.1,0,.15,he-.95,.95,!0),i.add(new nr(t,{depth:.04,bevelSize:.01,bevelThickness:.01,bevelSegments:1}),"#fff3b0",{p:[0,1.52,-.02],glow:1.3})},royal(i){i.add(Ge([[.27,0],[.31,.2],[.29,.2],[.25,0]],20),"#ffcf3a",{p:[0,1.13,0],gloss:1});for(let t=0;t<6;t++){let e=t*1.047;i.add(ge(.06,.16,4),"#ffcf3a",{p:[Math.cos(e)*.3,1.39,Math.sin(e)*.3],gloss:1}),i.add(ft(8),t%2?"#4fd8ff":"#ff4f6e",{p:[Math.cos(e)*.31,1.24,Math.sin(e)*.31],s:.035,gloss:1,glow:.6})}},gems(i){for(let t=0;t<12;t++){let e=t*2.4;i.add(bn(new sr(.08)),["#6ff2ff","#ffb0f0","#fff3a0"][t%3],{p:Li(.15+t*.062,e,.02),gloss:1,glow:.8})}},ring(i){i.add(pe(.72,.03,6,60),"#8fe8ff",{p:[0,.62,0],r:[1.35,.3,0],glow:1.6}),i.add(pe(.82,.018,6,60),"#ff9be8",{p:[0,.62,0],r:[1.35,.3,0],glow:1.4})},sun(i){for(let t=0;t<12;t++){let e=t/12*he;i.add(ge(.06,t%2?.34:.22,5),"#ffd23f",{p:[Math.cos(e)*.68,.62+Math.sin(e)*.76,0],r:[0,0,e-Math.PI/2],glow:1.4})}},eternal(i){for(let t of[1,-1])for(let e=0;e<4;e++)i.add(ft(10),["#ffffff","#fff3b0"],{p:[t*(.55+e*.11),.72+e*.12,-.1],r:[0,0,t*(.9-e*.2)],s:[.07,.26-e*.02,.03],glow:.8});i.add(pe(.3,.025,6,40),"#fff0a0",{p:[0,1.5,0],r:[1.4,0,0],glow:2})}},Xu=[];function Lo(i){if(!Xu[i]){let t=new Ne,e=sy[i];t.add(iy(),e.f,{gloss:e.gloss??.45}),e.add&&ry[e.add](t),Xu[i]=t.geo()}return Xu[i]}function Cp(){let i=xn(77),t=[],e=[],n=[];for(let r=0;r<9;r++){let c=r/9*he+i.s(.2),l=.6+i.s(.05),h=[[c,l]];for(let u=0;u<7;u++)c+=i.s(.34),l+=(r%2?1:-1)*i.r(.02,.06),h.push([c,Ot(l,.08,.93)]);n.push(h)}let s=[];for(let r=0;r<=26;r++)s.push([r/26*he,.6+(r%2?.035:-.035)*(r%26?1:0)]);n.unshift(s);for(let r of n)for(let c=0;c<r.length-1;c++){let[l,h]=r[c],[u,f]=r[c+1],p=t.length/3,x=.014;t.push(...Li(h-x,l,.012),...Li(h+x,l,.012),...Li(f-x,u,.012),...Li(f+x,u,.012)),e.push(p,p+1,p+2,p+1,p+3,p+2)}let a=new Ee;a.setAttribute("position",new Qt(t,3)),a.setIndex(e);let o=new $t(a,new Ei({color:"#fff",side:Qe,toneMapped:!1}));return o.visible=!1,o.setLevel=r=>{o.visible=r>0,a.setDrawRange(0,Math.floor(r*e.length/6)*6)},o.frustumCulled=!1,o}function Rp(){let i=new Ne,t=xn(12);i.add(new je(.86,1.05,.55,26,4),(e,n,s)=>ie(xt("#5f3d25"),xt("#9a6a42"),Os(xs(e,s)*6+30,n*2,1)),{p:[0,.28,0]}),i.add(new Ci(.01,.86,26,8).rotateX(-Math.PI/2),(e,n,s)=>ie(xt("#e2b476"),xt("#f3d39b"),.5+.5*Math.sin(Math.hypot(e,s)*40)),{p:[0,.558,0]});for(let e=0;e<110;e++){let n=t()*he,s=t.r(.5,.72);i.add(un(.017,t.r(.3,.6),4),t.pick(["#e8bd5a","#c9953a","#f7dc8f","#a8742c"]),{p:[Math.cos(n)*s,t.r(.6,.86),Math.sin(n)*s],r:[Math.PI/2+t.s(.35),-n+t.s(.5),0],o:"YXZ"})}return i.geo()}var Do=Array.from({length:14},(i,t)=>[t%7*2.65-7.95,t<7?.1:-3.1]);Do.sort((i,t)=>t[1]-i[1]||Math.abs(i[0])-Math.abs(t[0]));var jl=[0,5.4],Kl=[7.2,5.6],Ql=["#ffb21e","#e0483a","#2f8fd8","#9a5fd6","#30b3a6","#ee6aa0"],qu=(i,t,e=0)=>(n,s,a)=>{let o=Math.floor((n+50)/.62),r=Nn(o*7.3+e,a*.8)*.6+Nn(o*3.1,a*6)*.4;return ie(xt(i),xt(t),Ot(r*1.1+o%3*.08))};function Yu(i,t,e,n=128){let s=document.createElement("canvas");s.width=i*n,s.height=t*n;let a=s.getContext("2d");a.scale(n,n),e(a,i,t);let o=new Za(s);o.colorSpace=On,o.anisotropy=4;let r=new $t(new qn(i,t),new gi({map:o,transparent:!0,roughness:.8}));return r.userData.redraw=c=>{a.clearRect(0,0,i,t),c(a,i,t),o.needsUpdate=!0},r}var Jl=(i,t,e,n,s,a,o,r=.09)=>{i.font=`${s}px "Paytone One", "Arial Rounded MT Bold", sans-serif`;let c=Math.min(1,o/i.measureText(t).width);c<1&&(i.font=`${s*c}px "Paytone One", "Arial Rounded MT Bold", sans-serif`),i.textAlign="center",i.textBaseline="middle",i.lineJoin="round",r&&(i.lineWidth=s*r*2,i.strokeStyle="rgba(38,20,8,.85)",i.strokeText(t,e,n)),i.fillStyle=a,i.fillText(t,e,n)};function Ip(i){let t=x=>(x.castShadow=x.receiveShadow=!0,i.add(x),x),e=[],n=[],s=xn(31);da(.6),tn.forEach((x,g)=>{let m=new Ne,d=Ql[g],y=_e(x.x,x.z),_=xt(d).map(N=>N*.55);m.add(we(Gn*2,.5,Gn*2,.06),"#7a5030",{p:[0,.02,0]}),m.add(new qn(Gn*2-.3,Gn*2-.3,66,12).rotateX(-Math.PI/2),qu("#c08a55","#e6bb84",g*9),{p:[0,.275,0]});for(let N=-16;N<17;N++)m.add(we(.022,.012,Gn*2-.3,.004,1),"#7d5532",{p:[N*.62-0+.62*0+(Math.ceil(50/.62)*.62-50)%.62,.276,0],flat:1});let v=(N,F)=>{m.add(qe(.11,.13,1.15,8),["#8a5a34","#b98452"],{p:[N,.75,F]}),m.add(ft(10),d,{p:[N,1.36,F],s:.13,gloss:.5})},T=(N,F,K,$)=>{let H=Math.hypot(K-N,$-F),dt=Math.atan2(K-N,$-F);for(let bt of[.62,.98])m.add(we(.08,.13,H,.03,1),bt>.8?"#c9925c":"#b57f4b",{p:[(N+K)/2,bt,(F+$)/2],r:[0,dt,0]})},A=Gn-.35,E=[[-A,A],[-A,A/3],[-A,-A/3],[-A,-A],[-A/3,-A],[A/3,-A],[A,-A],[A,-A/3],[A,A/3],[A,A]];E.forEach(([N,F],K)=>{v(N,F),K&&T(...E[K-1],N,F)});for(let N of[-1,1])v(N*4.2,A),T(N*4.2,A,N*A,A);m.at([0,.25,-7.6],0,1,()=>{m.add(we(6.4,2.6,3.4,.12),(F,K,$)=>ie(xt("#f3e2c0"),xt("#fff6e2"),Nn(F*2+$,K*2)),{p:[0,1.3,0]});for(let F of[-3.1,-1.1,1.1,3.1])m.add(we(.24,2.7,.14,.04),"#7a4e2c",{p:[F,1.35,1.7]});m.add(we(6.6,.24,.16,.04),"#7a4e2c",{p:[0,2.55,1.7]});let N=F=>{for(let K=0;K<6;K++)m.add(we(7.4,.14,.72,.05),($,H,dt)=>ie(xt(d),_,Nn(Math.floor($*2.2+K*.5)*3.7,K*5+g)*.7),{p:[0,2.75+K*.33,F*(2.1-K*.37)],r:[F*.73,0,0]})};N(1),N(-1),m.add(un(.13,7.2),_,{p:[0,4.75,0],r:[0,0,Math.PI/2]});for(let F of[-1,1])m.add(fs([[-1.85,0],[1.85,0],[0,2.05]],.12,.02),"#e9d3a8",{p:[F*3.1,2.6,0],r:[0,Math.PI/2,0]});m.add(we(1.15,1.95,.12,.05),d,{p:[0,.98,1.74]}),m.add(new je(.575,.575,.12,20,1,!1,-Math.PI/2,Math.PI).rotateX(-Math.PI/2).rotateZ(Math.PI),d,{p:[0,1.95,1.74],r:[0,0,Math.PI]}),m.add(ft(8),"#ffd45a",{p:[.38,1,1.84],s:.06,gloss:1});for(let F of[-2.1,2.1]){m.add(we(1,.95,.1,.04),"#fff6e2",{p:[F,1.5,1.74]}),m.add(we(.82,.78,.06,.02),"#ffd98a",{p:[F,1.5,1.79],glow:.55,gloss:.8}),m.add(we(.06,.8,.08,.01,1),"#fff6e2",{p:[F,1.5,1.82]}),m.add(we(.84,.06,.08,.01,1),"#fff6e2",{p:[F,1.5,1.82]}),m.add(we(1.1,.22,.3,.05),"#8a5a34",{p:[F,.92,1.9]});for(let K=0;K<6;K++)m.add(ft(8),K%2?["#ff6f91","#ffd0dc"]:["#4f9b3a","#9be05a"],{p:[F-.42+K*.17,1.08+K%3*.03,1.94],s:.1})}m.add(we(.7,1.5,.7,.06),["#8f7a6a","#b8a493"],{p:[2.2,4.2,-.7]}),m.add(we(.86,.18,.86,.05),"#6f5d50",{p:[2.2,4.95,-.7]})});for(let[N,F]of Do)m.add(qe(1.02,1.12,.16,28),"#fff2d6",{p:[N,.33,F]}),m.add(qe(.86,.86,.05,28),d,{p:[N,.42,F]}),m.add(pe(.86,.045,6,30),"#ffffff",{p:[N,.43,F],r:[Math.PI/2,0,0],glow:.1});m.at([Kl[0],.27,Kl[1]],0,1,()=>{m.add(qe(1.5,1.6,.08,30),"#d8573f",{p:[0,.05,0]}),m.add(pe(1.42,.05,6,36),"#fff2d6",{p:[0,.1,0],r:[Math.PI/2,0,0]});for(let N of[-1,1])m.add(qe(.1,.13,.62,8),"#8a5a34",{p:[N*.75,.32,.78]})}),m.add(qe(.12,.14,2.5,8),["#8a5a34","#b98452"],{p:[-6.8,1.4,9.4]}),m.add(qe(.12,.14,2.5,8),["#8a5a34","#b98452"],{p:[-4.4,1.4,9.4]}),m.add(we(3.4,1.1,.16,.08),"#a86f3e",{p:[-5.6,2.35,9.42]}),m.add(we(3.15,.86,.1,.06),["#c98d55","#e2ad72"],{p:[-5.6,2.35,9.5]});let L=t(new $t(m.geo(),ze));L.position.set(x.x,y,x.z),L.rotation.y=x.ry;let w=t(new $t(Rp(),ze)),[S,I]=yn(g,...jl);w.position.set(S,y+.26,I),e.push({x:S,y:y+.26+.66,z:I});let U=Yu(3.1,.84,()=>{}),[G,V]=yn(g,-5.6,9.57);U.position.set(G,y+2.35,V),U.rotation.y=x.ry,i.add(U),n.push(U)}),da(1);let a=new Ne;a.add(we(5.4,.3,3.9,.06),"#8a5a34",{p:[0,.1,0]}),a.add(new qn(5.2,3.7,20,8).rotateX(-Math.PI/2),qu("#b57f4b","#dcae78",3),{p:[0,.255,0]});for(let[x,g]of[[-2.45,1.7],[2.45,1.7],[-2.45,-1.7],[2.45,-1.7]])a.add(qe(.13,.15,3,10),["#8a5a34","#c08a55"],{p:[x,1.7,g]});a.add(we(5,2.4,.16,.05),qu("#9a6a3e","#c48f5b",8),{p:[0,1.4,-1.75]}),a.add(we(4.6,1,.7,.08),["#a86f3e","#d49a60"],{p:[0,.72,1.35]}),a.add(we(4.9,.12,.95,.05),"#f0cf98",{p:[0,1.27,1.35]});for(let x=0;x<10;x++){let g=-2.7+x*.6;a.add(we(.6,.1,4.7,.03,1),x%2?"#fff6e2":"#e0483a",{p:[g,3.3,.1],r:[.12,0,0]}),a.add(new je(.3,.3,.09,14,1,!1,-Math.PI/2,Math.PI).rotateX(Math.PI/2),x%2?"#fff6e2":"#e0483a",{p:[g,3,2.44],r:[0,0,0]})}for(let[x,g]of[[-1.7,"#e8332b"],[-1.35,"#ffd92b"],[-1.5,"#7fc84a"],[1.4,"#d97a10"],[1.75,"#9a5fd6"]])a.add(ft(12),g,{p:[x,1.47,1.35+x*7%1*.2],s:.17,gloss:.8});a.add(Ge([[.3,0],[.42,.3],[.4,.7],[.3,.95]],16),["#7a4e2c","#b98452"],{p:[-3.1,.05,1.5]});let o=_e(li.x,li.z),r=t(new $t(a.geo(),ze));r.position.set(li.x,o,li.z),r.rotation.y=-Math.PI/2;let c=Yu(4.4,1,(x,g,m)=>{x.fillStyle="#6b3f22",x.beginPath(),x.roundRect(.05,.08,g-.1,m-.16,.2),x.fill(),x.lineWidth=.05,x.strokeStyle="#ffd98a",x.stroke(),Jl(x,"Timber Store",g/2,m*.53,.56,"#fff3d0",g-.5)});c.position.set(li.x-2.55,o+4,li.z),c.rotation.y=-Math.PI/2,i.add(c);let l=new Ne;l.add(Ge([[0,0],[2.6,0],[2.7,.5],[2.35,.55],[2.25,.25],[0,.2]],40),["#b8a58c","#e6d8bf"]),l.add(new as(2.3,36).rotateX(-Math.PI/2),"#4fc4e8",{p:[0,.4,0],gloss:1,glow:.15}),l.add(Ge([[.7,0],[.45,.4],[.35,1.2],[.8,1.6],[.9,1.75],[0,1.7]],24),["#a8957c","#e6d8bf"]),l.add(ft(26),(x,g,m)=>Math.sin(Math.atan2(m,x)*5)*Math.sin(g*9)>.5?xt("#ffd45a"):xt("#fff6e2"),{p:[0,2.6,0],s:[.75,1,.75],gloss:.8}),t(new $t(l.geo(),ze)).position.set(0,_e(0,82),82);let u=new Ne;for(let[x,g]of[[-7.4,5],[7.4,5],[-7.4,30],[-7.4,56],[7.4,56],[-9,80],[9,80]])u.at([x,_e(x,g),g],0,1,()=>{u.add(qe(.09,.16,3,8),"#5a3a26",{p:[0,1.5,0]}),u.add(ae([[0,2.9,0],[x<0?.3:-.3,3.25,0],[x<0?.6:-.6,3.1,0]],.05),"#5a3a26"),u.add(ft(14),"#ffe8a8",{p:[x<0?.62:-.62,2.8,0],s:[.2,.25,.2],glow:1.1}),u.add(ge(.27,.2,10),"#5a3a26",{p:[x<0?.62:-.62,3.08,0]})});for(let[x,g,m]of[[-5.4,76,.7],[5.4,76,-.7]])u.at([x,_e(x,g),g],m,1,()=>{u.add(we(2,.1,.55,.04),"#c9925c",{p:[0,.5,0]}),u.add(we(2,.5,.09,.04),"#c9925c",{p:[0,.88,.28],r:[.18,0,0]});for(let d of[-.8,.8])u.add(we(.12,.5,.5,.03),"#5a3a26",{p:[d,.25,0]})});t(new $t(u.geo(),ze));let f=[];for(let[x,g,m,d]of[[-14,86,0,1.3],[14,87,1,1.4],[-24,86,2,1.5],[25,85,0,1.3],[-10,95,1,1.5],[6,97,2,1.7],[-33.5,5,0,1.2],[33.5,6,1,1.2],[-34.5,30,2,1.3],[34,31,0,1.4],[-34.5,56,1,1.3],[34.5,57,2,1.3]]){let y=t(new $t(wr(0,m).full,To));y.position.set(x,_e(x,g),g),y.rotation.y=x,y.scale.setScalar(d),f.push(y)}let p=ye.map((x,g)=>{let m=-g*46,d=Vn(m),y=new Ne,_=g?x.leaf[0]:"#3f7f3c",v=g?x.leaf[1]:"#8ed84e",T=g?x.trunk:"#8f5f3a";for(let S of[-1,1]){let I=_e(d+S*4.6,m)-_e(d,m);y.add(new je(.34,.48,5.6,12,6),(U,G,V)=>ie(xt(T).map(N=>N*.62),xt(T),Nn(Math.atan2(V,U-S*4.6)*6+20,G*1.4)),{p:[S*4.6,2.4+I,0]}),y.add(vn(Cn(2),.2,2,g+S),[_,v],{p:[S*4.6,5.4+I,0],s:[.95,.75,.9]}),y.add(vn(Cn(2),.2,2,g*3+S),[_,v],{p:[S*4,5.75,.1],s:[.65,.5,.65]});for(let U=0;U<3;U++)y.add(vn(Cn(1),.25,2,U+g),x.rock,{p:[S*(4.6+Math.sin(U*2.2)*.7),I+.12,Math.cos(U*2.2)*.6],s:.35})}y.add(ae([[-4.7,4.9,0],[-2,5.5,0],[2,5.5,0],[4.7,4.9,0]],.27,14,10),T);for(let S of[-1.9,1.9])y.add(qe(.03,.03,.6,5),"#e8d5a8",{p:[S,5,0]});t(new $t(y.geo(),To)).position.set(d,_e(d,m),m);let E=Yu(5,1.5,()=>{});E.position.set(d,_e(d,m)+4.15,m+.05),i.add(E);let L=E.clone();L.rotation.y=Math.PI,L.position.z=m-.05,i.add(L);let w=new $t(new qn(130,14,1,1),new on({transparent:!0,depthWrite:!1,side:Qe,uniforms:{...Me,c:{value:new te(v)},a:{value:1},px:{value:d},pz:{value:0}},vertexShader:"varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }",fragmentShader:`varying vec3 w; uniform vec3 c; uniform float a,uTime,px; uniform sampler2D uNoise; ${gr} void main(){ float n=texture2D(uNoise,vec2(w.x*.03+uTime*.01,w.y*.05-uTime*.03)).r, m=texture2D(uNoise,vec2(w.x*.06-uTime*.014,w.y*.09-uTime*.05)).g; float l=pow(1.-abs(n-m)*2.4,9.); float h=1.-smoothstep(1.,8.5,w.y+n*2.); float k=(.09+l*.5)*h*a; gl_FragColor=vec4(mix(c,vec3(1.),l*.6)*(1.+l*1.3),k); }`}));return w.position.set(d,5,m-.2),w.renderOrder=4,w.visible=g>0,g&&i.add(w),{z:m,x:d,b:E,b2:L,w,open:g===0,t:0}});return{nests:e,signs:n,gates:p,vt:f,names(x){n.forEach((g,m)=>g.userData.redraw((d,y,_)=>Jl(d,x[m],y/2,_*.52,.5,"#fff3d0",y-.25)))},board(x,g){let m=ye[x];p[x].b.userData.redraw((d,y,_)=>{d.fillStyle="#6b4226",d.beginPath(),d.roundRect(.06,.06,y-.12,_-.12,.22),d.fill(),d.fillStyle="#8a5a34",d.beginPath(),d.roundRect(.14,.14,y-.28,_-.28,.17),d.fill(),Jl(d,m.name,y/2,g?_/2:_*.36,g?.62:.54,"#fff6dc",y-.6),g||Jl(d,Oe(m.req)+" strength to enter",y/2,_*.72,.32,"#ffd35a",y-.6)})}}}var ga=ye.map(()=>[]);function Pp(i){let t=[],e=[],n=125;ye.forEach((s,a)=>{let o=xn(900+a),r=-(a+.5)*46,c=new an,l=new $t(Ap(a,(f,p,x)=>{for(let g=0;g<64;g++){let m=r+p.s(46/2-1),d=p()<.42,y=p()<.45,_=y?(p()<.5?-1:1)*p.r(29.5,38):Vn(m)+(p()<.5?-1:1)*p.r(4.4,25),v=_e(_,m);if(Math.abs(m+a*46)<2.5&&Math.abs(_-Vn(m))<7||s.edge<0&&v<(s.space?-3:-1.4))continue;let T=y?p.r(1.2,2.6):p.r(.45,.95);d&&T>.6&&Math.abs(_)<34&&ga[a].push({x:_,z:m,r:T*.95}),x(_,v,m,T,d?"rock":"x")}}),ze);l.castShadow=l.receiveShadow=!0,c.add(l);let h=54,u=new Ke;for(let f=0;f<3;f++){let p=[];for(let g=0;g<h/3;g++){let m=(o()<.5?-1:1)*o.r(32.5,63),d=r+o.s(46/2),y=_e(m,d);s.edge<0&&y<(s.space?-3.5:-1.35)||p.push([m,y,d,o.r(1,1.9),o()*he])}if(!p.length)continue;let x=new Ps(wr(a,f).full,Bu,p.length);p.forEach(([g,m,d,y,_],v)=>{u.position.set(g,m-.1,d),u.rotation.set(0,_,0),u.scale.setScalar(y),u.updateMatrix(),x.setMatrixAt(v,u.matrix)}),x.receiveShadow=!0,x.computeBoundingSphere(),x.userData.n=p.length,e.push(x),c.add(x)}i.add(c),t.push({G:c,zc:r})});{let s=xn(5),a=new Ke,o=[];for(let r=0;r<60;r++){let c=s()<.4,l=c?s.s(60):(s()<.5?-1:1)*s.r(37,62),h=c?s.r(100,112):s.r(0,100);o.push([l,_e(l,h),h,s.r(1.1,2),s()*he])}for(let r=0;r<3;r++){let c=o.filter((h,u)=>u%3===r),l=new Ps(wr(0,r).full,Bu,c.length);c.forEach(([h,u,f,p,x],g)=>{a.position.set(h,u-.1,f),a.rotation.set(0,x,0),a.scale.setScalar(p),a.updateMatrix(),l.setMatrixAt(g,a.matrix)}),l.computeBoundingSphere(),l.receiveShadow=!0,i.add(l),t.push({G:l,zc:50})}}return{update(s){for(let a of t)a.G.visible=Math.abs(a.zc-s)<n},quality(s,a){n=a;for(let o of e)o.count=Math.ceil(o.userData.n*s)}}}var xa=420,th=520;function Lp(i,t){let e=we(.17,.06,.1,.02,1).clone();{let U=e.attributes.position.count;e.setAttribute("color",new ln(new Float32Array(U*3).fill(1),3)),e.setAttribute("aux",new ln(new Float32Array(U*3),3))}let n=new Ps(e,ze,xa);n.instanceColor=new si(new Float32Array(xa*3).fill(1),3),n.castShadow=!0,n.frustumCulled=!1,i.add(n);let s=Array.from({length:xa},()=>({l:0})),a=new Ke,o=0;a.scale.setScalar(0),a.updateMatrix();for(let U=0;U<xa;U++)n.setMatrixAt(U,a.matrix);let r=new Fs;r.setAttribute("position",new Qt([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),r.setIndex([0,1,2,0,2,3]);let c=new si(new Float32Array(th*4),4),l=new si(new Float32Array(th*4),4),h=new si(new Float32Array(th*2),2);for(let U of[c,l,h])U.setUsage(mu);r.setAttribute("p",c),r.setAttribute("c",l),r.setAttribute("k",h),r.instanceCount=0;let u=new on({transparent:!0,depthWrite:!1,uniforms:{...Me},blending:mo,blendSrc:go,blendDst:Qs,vertexShader:"attribute vec4 p,c; attribute vec2 k; varying vec2 u; varying vec4 vc; varying float vk; varying vec3 w; void main(){ u=position.xy; vc=c; vk=k.x; vec4 m=viewMatrix*vec4(p.xyz,1.); float s=sin(k.y),o=cos(k.y); m.xy+=mat2(o,s,-s,o)*position.xy*p.w; w=p.xyz; gl_Position=projectionMatrix*m; }",fragmentShader:`varying vec2 u; varying vec4 vc; varying float vk; varying vec3 w; uniform vec3 uSunCol; ${gr} void main(){ float r=length(u); if(r>1.) discard; float a; vec3 c=vc.rgb; float add=0.; if(vk<.5){ a=smoothstep(1.,.35,r)*vc.a; c*=(.75+.35*u.y)*max(uSunCol,vec3(.45)); c=applyFog(c,w,cameraPosition); } else if(vk<1.5){ a=(pow(1.-r,2.5)+smoothstep(.25,.1,r))*vc.a; add=1.; } else { float s=max(0.,1.-abs(u.x)*abs(u.y)*26.-r*.9); a=(s+smoothstep(.22,.0,r))*vc.a; add=1.; } gl_FragColor=vec4(c*a,a*(1.-add)); }`}),f=new $t(r,u);f.frustumCulled=!1,f.renderOrder=6,i.add(f);let p=[],x=new te,g=U=>{p.length<th&&p.push(U)},m=new Ci(.72,1,40).rotateX(-Math.PI/2),d=Array.from({length:10},()=>{let U=new $t(m,new Ei({transparent:!0,depthWrite:!1,side:Qe,blending:Fi}));return U.visible=!1,U.renderOrder=5,i.add(U),U}),y=0,_=new je(1,1,1,24,1,!0).translate(0,.5,0),v=Array.from({length:4},()=>{let U=new $t(_,new on({transparent:!0,depthWrite:!1,side:Qe,blending:Fi,uniforms:{c:{value:new te},a:{value:0},uTime:Me.uTime},vertexShader:"varying vec2 v; varying float e; void main(){ v=uv; vec4 p=modelViewMatrix*vec4(position,1.); vec2 n=normalize((modelViewMatrix*vec4(position.x,0.,position.z,0.)).xz); e=abs(dot(n,normalize(p.xz))); gl_Position=projectionMatrix*p; }",fragmentShader:"varying vec2 v; varying float e; uniform vec3 c; uniform float a,uTime; void main(){ float s=smoothstep(0.,.95,e)*(.6+.4*sin(v.x*37.7+uTime*3.)*sin(v.x*18.85-uTime*2.)); gl_FragColor=vec4(c*a*pow(1.-v.y,1.6)*s,1.); }"}));return U.visible=!1,U.frustumCulled=!1,U.renderOrder=5,i.add(U),U}),T=U=>{let G=new Fs;G.setAttribute("position",r.attributes.position),G.setIndex(r.index);let V=new Float32Array(U*4);for(let K=0;K<V.length;K++)V[K]=At();G.setAttribute("s",new si(V,4)),G.instanceCount=U;let N={uTime:Me.uTime,uFocus:Me.uFocus,c:{value:new te},a:{value:0},v:{value:new O(.6,-1,0)},sz:{value:new Lt(.06,.06)},kind:{value:0}},F=new $t(G,new on({transparent:!0,depthWrite:!1,uniforms:N,blending:mo,blendSrc:go,blendDst:Qs,vertexShader:"attribute vec4 s; uniform float uTime,kind; uniform vec3 uFocus,v; uniform vec2 sz; varying vec2 u; varying float f; void main(){ u=position.xy; vec3 B=vec3(34.,18.,34.); vec3 p=s.xyz*B+v*uTime*(.7+.6*s.w); if(kind<1.5) p+=vec3(sin(uTime*.9+s.w*20.),sin(uTime*.7+s.x*30.)*.5,cos(uTime*.8+s.y*20.))*.7; vec3 c=uFocus+vec3(0.,5.,-3.); p=c+mod(p-c+B*.5,B)-B*.5; vec4 m=viewMatrix*vec4(p,1.); float a=kind>1.5?0.:uTime*(1.+s.w*2.)+s.x*9.; vec2 q=position.xy*sz*(.6+.8*s.w); float cs=cos(a),sn=sin(a); if(kind<.5) q.y*=abs(sin(uTime*2.+s.z*20.))*.8+.2; m.xy+=mat2(cs,sn,-sn,cs)*q; f=smoothstep(-1.,-3.,m.z)*(kind>.5&&kind<1.5?.35+.65*pow(.5+.5*sin(uTime*2.+s.w*40.),2.):1.); gl_Position=projectionMatrix*m; }",fragmentShader:"varying vec2 u; varying float f; uniform vec3 c; uniform float a,kind; void main(){ float r=length(u); float k=kind>1.5?(1.-abs(u.x))*(1.-abs(u.y)):kind>.5?pow(max(0.,1.-r),2.)*1.6:smoothstep(1.,.8,r); k*=a*f; gl_FragColor=vec4(c*k,kind>.5&&kind<1.5?0.:k); }"}));return F.frustumCulled=!1,F.renderOrder=7,F.visible=!1,i.add(F),{m:F,u:N}},A=T(150),E=T(700),L=0,w=Array.from({length:26},()=>{let U=document.createElement("b");return U.className="pop",t.append(U),{e:U,l:0}}),S=0,I=new O;return{amb:A,wea:E,puff:g,get shake(){return L},set shake(U){L=Math.max(L,U)},calm(){L=0},chip(U,G,V,N={}){let{sp:F=3.4,up:K=3.6,size:$=1,dir:H,life:dt=1.5}=N;for(let bt=0;bt<G;bt++){let Vt=At()*he,Zt=s[o];Object.assign(Zt,{x:U.x+At.s(.12),y:U.y+At.s(.12),z:U.z+At.s(.12),vx:Math.cos(Vt)*F*At.r(.3,1)+(H?H.x*F:0),vy:K*At.r(.5,1.25),vz:Math.sin(Vt)*F*At.r(.3,1)+(H?H.z*F:0),rx:At()*6,ry:At()*6,wx:At.s(14),wy:At.s(14),s:$*At.r(.6,1.4),l:dt*At.r(.7,1.3),leaf:N.leaf?1:0,fl:N.flat?.4:1}),x.set(Array.isArray(V)?V[bt%V.length]:V),n.setColorAt(o,x),o=(o+1)%xa}n.instanceColor.needsUpdate=!0},dust(U,G,V="#e9dcc4",N={}){x.set(V);let{r:F,g:K,b:$}=x;for(let H=0;H<G;H++){let dt=At()*he,bt=(N.sp??2)*At.r(.3,1);g({x:U.x+Math.cos(dt)*(N.r||.2),y:U.y+At.r(0,.2),z:U.z+Math.sin(dt)*(N.r||.2),vx:Math.cos(dt)*bt,vy:At.r(.2,1.1)*(N.up??1),vz:Math.sin(dt)*bt,s:(N.size??.35)*At.r(.6,1.3),gr:1.1,l:At.r(.5,1)*(N.life??.8),m:0,r:F,g:K,b:$,a:N.a??.55,k:0,w:0,drag:3})}},spark(U,G,V,N={}){for(let F=0;F<G;F++){x.set(Array.isArray(V)?V[F%V.length]:V);let K=At()*he,$=At.s(1),H=(N.sp??4)*At.r(.3,1),dt=Math.sqrt(1-$*$);g({x:U.x+At.s(N.r||.1),y:U.y+At.s(N.r||.1),z:U.z+At.s(N.r||.1),vx:Math.cos(K)*dt*H,vy:$*H+(N.up??1.5),vz:Math.sin(K)*dt*H,s:(N.size??.17)*At.r(.6,1.5),gr:-.3,l:At.r(.5,1.1)*(N.life??.9),m:N.grav??4,r:x.r*2,g:x.g*2,b:x.b*2,a:1,k:N.k??2,w:At.s(4),drag:1.4})}},ring(U,G,V=3,N=.55,F=.1){let K=d[y];y=(y+1)%d.length,K.position.set(U.x,U.y+F,U.z),K.material.color.set(G),K.visible=!0,K.userData={l:N,t:N,s:V}},beam(U,G,V,N,F,K){let $=v[U];if(!K){$.visible=!1;return}$.visible=!0,$.position.copy(G),$.scale.set(N,F,N),$.material.uniforms.c.value.set(V),$.material.uniforms.a.value=K},text(U,G,V="",N=1){let F=w[S];S=(S+1)%w.length,F.e.textContent=G,F.e.className="pop "+V,F.l=F.t=N,F.x=U.x+At.s(.25),F.y=U.y,F.z=U.z+At.s(.25),F.vx=At.s(.5)},update(U,G,V,N){L=Math.max(0,L-U*(1.6+L*4));let F=!1;for(let $=0;$<xa;$++){let H=s[$];if(H.l<=0)continue;F=!0,H.l-=U,H.leaf?(H.vy=Math.max(H.vy-5*U,-1.5),H.vx+=Math.sin(Me.uTime.value*3+$)*U*2.5,H.vx*=1-U*1.5,H.vz*=1-U*1.5):H.vy-=17*U,H.x+=H.vx*U,H.y+=H.vy*U,H.z+=H.vz*U,H.rx+=H.wx*U,H.ry+=H.wy*U;let dt=_e(H.x,H.z)+.03;H.y<dt&&(H.y=dt,H.vy*=-.36,H.vx*=.55,H.vz*=.55,H.wx*=.4,H.wy*=.4),a.position.set(H.x,H.y,H.z),a.rotation.set(H.rx,H.ry,0),a.scale.setScalar(H.l<=0?0:H.s*Ot(H.l*4)),a.scale.y*=H.fl,a.updateMatrix(),n.setMatrixAt($,a.matrix)}F&&(n.instanceMatrix.needsUpdate=!0);let K=0;for(let $=0;$<p.length;$++){let H=p[$];if(H.t=(H.t||0)+U,H.t>=H.l)continue;H.vy-=H.m*U;let dt=Math.exp(-H.drag*U);H.vx*=dt,H.vy*=dt,H.vz*=dt,H.x+=H.vx*U,H.y+=H.vy*U,H.z+=H.vz*U;let bt=H.t/H.l;p[K]=H,c.setXYZW(K,H.x,H.y,H.z,H.s*(1+H.gr*bt)),l.setXYZW(K,H.r,H.g,H.b,H.a*(H.k?1-bt*bt:Math.min(1,bt*8)*(1-bt))),h.setXY(K,H.k,H.w*H.t),K++}p.length=K,r.instanceCount=K,f.visible=K>0,K&&(c.needsUpdate=l.needsUpdate=h.needsUpdate=!0);for(let $ of d)if($.visible){let H=$.userData;H.l-=U;let dt=1-H.l/H.t;dt>=1?$.visible=!1:($.scale.setScalar(.2+H.s*(1-(1-dt)**3)),$.material.opacity=(1-dt)*.9)}for(let $ of w){if($.l<=0)continue;if($.l-=U,$.l<=0){$.e.style.opacity=0;continue}let H=1-$.l/$.t;if(I.set($.x+$.vx*H,$.y+H*1.3,$.z).project(G),I.z>1){$.e.style.opacity=0;continue}let dt=H<.12?.6+H*5:1.2-Math.min(.2,(H-.12)*2);$.e.style.opacity=H>.65?(1-H)/.35:1,$.e.style.transform=`translate(${(I.x+1)/2*V}px,${(1-I.y)/2*N}px) translate(-50%,-50%) scale(${dt.toFixed(3)})`}}}}var ay=[["root",-1,0,0,0],["hips",0,0,.6,0],["torso",1,0,.7,0],["head",2,0,1.13,0],["armR",2,-.27,1.03,0],["foreR",4,-.33,.8,0],["armL",2,.27,1.03,0],["foreL",6,.33,.8,0],["legR",1,-.13,.58,0],["shinR",8,-.13,.33,0],["legL",1,.13,.58,0],["shinL",10,.13,.33,0]],ya=["#ffd3b0","#f2b98c","#d99868","#b0734a","#85502f","#5c3521"],nh=["beanie","cap","straw","leaf","mush","horns","none"],_a=["#3a2418","#8a4f25","#e0a93f","#d9552b","#2a2a36","#f2e7d8"],vs=["#e0483a","#2f8fd8","#f2b21e","#4fae4a","#9a5fd6","#f0763a","#ee6aa0","#30b3a6"];function ih(i={}){let{skin:t=ya[1],shirt:e=vs[0],pants:n="#3f5f8f",hat:s="beanie",hair:a=_a[1],hatc:o=vs[2]}=i,r=new Ne,c=(d,y)=>{let _=xt(d).map(v=>v*y);return()=>_},l=xt(e),h=l.map(d=>d*.55),u=(d,y,_)=>{let v=Math.sin(d*34)>.45,T=Math.sin(y*34)>.45;return v&&T?h:v||T?ie(l,h,.5):l};r.add(Ge([[0,.56],[.2,.57],[.245,.68],[.25,.8],[.235,.95],[.19,1.07],[.1,1.13],[0,1.14]],24),u,{s:[1,1,.8],b:2}),r.add(Ge([[0,.54],[.2,.545],[.25,.62],[.262,.74],[.255,.78],[.2,.785]],22),n,{s:[1,1,.83],b:1}),r.add(we(.27,.23,.05,.03),n,{p:[0,.88,.175],r:[-.08,0,0],b:2}),r.pair(ae([[.11,.98,.18],[.14,1.09,.1],[.14,1.09,-.08],[.1,.8,-.19]],.022,10,5),c(n,.8),{b:2}),r.pair(ft(8),"#ffd45a",{p:[.105,.965,.205],s:.024,gloss:1,b:2}),r.add(we(.12,.09,.02,.01),c(n,.82),{p:[0,.87,.205],r:[-.08,0,0],b:2});for(let[d,y,_]of[[-1,4,5],[1,6,7]])r.add(ft(12),u,{p:[.262*d,1,0],s:.098,b:y}),r.add(un(.08,.15),u,{p:[.297*d,.91,0],r:[0,0,.24*d],b:y}),r.add(un(.075,.1),u,{p:[.338*d,.74,0],b:_}),r.add(pe(.074,.026,6,14),c(e,.6),{p:[.342*d,.665,0],r:[Math.PI/2,0,0],b:_}),r.add(ft(12),t,{p:[.345*d,.6,0],s:[.085,.092,.088],b:_}),r.add(ft(8),t,{p:[.29*d,.61,.05],s:[.035,.05,.035],b:_});for(let[d,y,_]of[[-1,8,9],[1,10,11]])r.add(un(.105,.16),n,{p:[.13*d,.47,0],b:y}),r.add(un(.095,.12),n,{p:[.13*d,.27,0],b:_}),r.add(pe(.095,.03,6,14),c(n,1.35),{p:[.13*d,.2,0],r:[Math.PI/2,0,0],b:_}),r.add(ft(14),["#4d2d1a","#94582f"],{p:[.13*d,.105,.045],s:[.118,.1,.175],b:_,gloss:.3}),r.add(we(.225,.045,.34,.02),"#2c1a10",{p:[.13*d,.022,.045],b:_});let f=3,p=1.42;r.add(qe(.085,.095,.12,10),t,{p:[0,1.13,0],b:2}),r.add(ft(26),t,{p:[0,p,0],s:[.33,.315,.305],b:f}),r.add(ft(16),t,{p:[0,p-.12,.045],s:[.265,.19,.25],b:f}),r.pair(ft(12),t,{p:[.325,p-.03,-.01],s:[.05,.075,.055],b:f}),r.add(ft(10),c(t,.93),{p:[0,p-.045,.31],s:[.04,.034,.04],b:f}),r.pair(ft(14),"#1a1210",{p:[.118,p+.02,.272],s:[.042,.062,.028],gloss:1,flat:1,b:f}),r.pair(ft(8),"#ffffff",{p:[.129,p+.043,.297],s:[.014,.017,.008],glow:.7,b:f}),r.pair(ft(10),"#ff7f70",{p:[.195,p-.075,.222],s:[.05,.03,.03],r:[0,.6,0],b:f}),r.add(pe(.082,.016,6,18,2.5),"#5e211c",{p:[0,p-.062,.287],r:[.3,0,Math.PI+.32],b:f}),r.pair(un(.016,.062,6),a,{p:[.12,p+.122,.276],r:[0,.3,1.74],b:f}),r.add(ft(22),a,{p:[0,p+.045,-.055],s:[.348,.312,.302],b:f});for(let d=0;d<5;d++)r.add(ft(10),a,{p:[-.2+d*.1,p+.2-Math.abs(d-2)*.022,.21-Math.abs(d-2)*.03],s:[.085,.065,.07],r:[0,0,(d-2)*.25],b:f});let x=p+.15;if(s==="beanie"&&(r.add(Ge([[.345,0],[.345,.08],[.31,.18],[.22,.27],[.1,.32],[0,.325]],26),(d,y,_)=>ie(xt(o),xt(o).map(v=>v*.72),Math.sin(Math.atan2(_,d)*22)>0?1:0),{p:[0,x+.02,-.03],r:[-.14,0,0],b:f}),r.add(pe(.335,.052,8,28),c(o,.68),{p:[0,x+.035,-.03],r:[Math.PI/2-.14,0,0],b:f}),r.add(vn(Cn(2),.16,5),"#fff7ea",{p:[0,x+.36,-.08],s:.09,b:f})),s==="cap"&&(r.add(new Ze(.35,24,12,0,he,0,Math.PI/2),(d,y,_)=>_>.1?xt("#fff6e4"):xt(o),{p:[0,x-.03,-.03],s:[1,.86,1],b:f}),r.add(qe(.24,.25,.028,22),c(o,.85),{p:[0,x+.005,.24],s:[1.05,1,1],r:[.14,0,0],b:f}),r.add(ft(8),o,{p:[0,x+.27,-.03],s:.035,b:f})),s==="straw"){let d=(y,_,v)=>ie(xt("#e0ad4c"),xt("#fbdf92"),.5+.5*Math.sin(Math.hypot(y,v)*80));r.add(Ge([[.58,-.02],[.44,.03],[.33,.03],[.31,.17],[.2,.24],[0,.25]],28),d,{p:[0,x,-.03],r:[-.1,0,0],b:f}),r.add(pe(.325,.034,6,26),o,{p:[0,x+.055,-.035],r:[Math.PI/2-.1,0,0],b:f})}if(s==="leaf")for(let d=0;d<6;d++){let y=d*1.047;r.add(ft(10),["#3f9b3a","#a4e05a"],{p:[Math.cos(y)*.17,x+.13,Math.sin(y)*.17-.03],r:[Math.sin(y)*.6,0,-Math.cos(y)*.6],s:[.2,.045,.2],b:f})}if(s==="leaf"&&r.add(ae([[0,x+.16,-.03],[.03,x+.3,-.03],[.12,x+.4,0]],.025),"#6b8f35",{b:f}),s==="mush"){r.add(Ge([[0,.32],[.2,.29],[.38,.17],[.46,0],[.42,-.06],[.3,-.02]],26),["#b8232a","#ff5a48"],{p:[0,x+.03,-.03],b:f,gloss:.5});for(let d=0;d<8;d++){let y=d*2.4,_=.12+d%4*.09;r.add(ft(8),"#fff7ea",{p:[Math.cos(y)*_,x+.345-_*_*1.35,Math.sin(y)*_-.03],s:[.055,.025,.055],b:f})}}s==="horns"&&(r.add(new Ze(.352,24,10,0,he,0,Math.PI/2),["#8f98a8","#dfe6ee"],{p:[0,x-.04,-.03],s:[1,.85,1],gloss:.9,b:f}),r.add(pe(.345,.035,6,26),"#c08a3a",{p:[0,x-.02,-.03],r:[Math.PI/2,0,0],gloss:.8,b:f}),r.pair(ae([[.3,x+.06,-.03],[.46,x+.1,-.03],[.52,x+.27,0]],d=>.07-d*.062),["#fff2d4","#d9b98a"],{b:f}));let g=Yl(r,ay,ze,1.9),m=new Ke;return m.position.set(-.012,-.2,0),g.bones.foreR.add(m),{...g,grip:m}}var bi=(i,t,e="#a8713f",n=.03)=>{i.add(new je(n*.9,n*1.15,t,9,5).rotateX(Math.PI/2).translate(0,0,t/2-.16),e),i.add(ft(8),e,{p:[0,0,-.17],s:[n*1.5,n*1.5,n*1.2]})},Dp=(i,t,e)=>fs([[-.055,.075],[.06,.075],[.09,-t*.55],[i*.62,-t],[0,-t*1.09],[-i*.62,-t],[-.09,-t*.55]],e,.012).rotateY(Math.PI/2),eh=new Map;function Uo(i){let t=eh.get("a"+i);if(t)return t;let e=new Ne,n=.62,s=(a,o,r={},c=.3,l=.22,h=.05)=>{e.add(Dp(c,l,h),(u,f)=>f<-l*.8?xt(o):xt(a),{p:[0,0,n],gloss:.9,...r}),e.add(we(.085,.13,.13,.02),a,{p:[0,.03,n],gloss:.7,...r})};return{twig(){bi(e,.85,"#7d5733",.028),e.add(vn(Cn(1),.12,3),["#6f7a72","#a9b3a4"],{p:[0,-.07,n],s:[.055,.15,.1]});for(let a=-1;a<2;a++)e.add(pe(.045,.014,5,10),"#d8c49a",{p:[0,0,n+a*.035]})},stone(){bi(e,.9),s("#8b958f","#c5ccc2",{},.27,.2,.07),e.add(pe(.05,.016,5,10),"#d8c49a",{p:[0,.02,n-.08]})},copper(){bi(e,.92),s("#d8743a","#ffc08a")},iron(){bi(e,.95,"#8a5a34"),s("#7f8b9c","#e6eef7",{},.34,.24)},steel(){bi(e,.98,"#b3322a"),s("#5f7fa3","#ffffff",{},.4,.27),e.add(pe(.036,.012,5,12),"#ffd45a",{p:[0,0,.1]})},honey(){bi(e,.98,"#8a5a24"),s("#ffb01e","#fff0a0",{glow:.15},.4,.28,.07);for(let[a,o]of[[-.03,0],[-.1,.05],[-.1,-.05]])e.add(qe(.026,.026,.12,6).clone().rotateZ(Math.PI/2),"#d97a10",{p:[0,a,n+o]})},frost(){bi(e,1,"#4f7fa8"),s("#7fd0ff","#f4fdff",{glow:.25},.44,.3,.06);for(let a=0;a<4;a++)e.add(ge(.028,.16,5),"#e8faff",{p:[0,.11,n-.06+a*.04],r:[(a-1.5)*-.3,0,0],gloss:1})},candy(){let a=(o,r,c)=>Math.sin(c*46+Math.atan2(r,o))>0?xt("#ff4f86"):xt("#ffffff");e.add(new je(.033,.033,1.02,10,30).rotateX(Math.PI/2).translate(0,0,.35),a,{gloss:1}),s("#ff7ab8","#fff3fa",{glow:.1},.46,.31,.08),e.add(ft(10),"#ffd23f",{p:[0,.12,n],s:.06,gloss:1})},ember(){bi(e,1.02,"#2b1c1e",.034),s("#4a2a2a","#ffb02e",{},.5,.34,.07),e.add(Dp(.52,.355,.02),"#ff6a14",{p:[0,0,n],glow:1.6}),e.pair(ge(.03,.17,5),"#ff8a2a",{p:[.05,.13,n],r:[0,0,-.4],glow:1})},crystal(){bi(e,1.04,"#5a58b0",.034);for(let[a,o]of[[0,1],[.6,.75],[-.6,.75]])e.add(bn(new dn(.1,.46,5).rotateX(Math.PI)),(r,c,l,h,u,f)=>ie(xt("#5fd8ff"),xt("#d9a0ff"),Ot(.5+h*.6)),{p:[0,-.2*o,n+a*.2],r:[-a,0,0],s:[.6,o,1],gloss:1,glow:.45})},star(){bi(e,1.06,"#3a2fa0",.034),s("#ffd84a","#fffbe0",{glow:.6},.52,.36,.07),e.add(br(.13,.12),"#fff3a8",{p:[0,.05,n],r:[0,Math.PI/2,0],glow:1.8})},root(){e.add(ae([[0,0,-.18],[.03,.02,.1],[-.02,-.01,.35],[.02,.01,.6],[0,.03,.84]],.042,20,8),"#5a3a26"),s("#37b56a","#d8ffd0",{glow:.55},.58,.4,.08);for(let a=0;a<5;a++)e.add(ft(8),["#2f8a34","#a4f05a"],{p:[Math.sin(a*2.4)*.06,.08+a%2*.05,n-.14+a*.07],s:[.07,.02,.045],r:[a,a,0],glow:.3});e.add(pe(.1,.018,6,20),"#ffe58a",{p:[0,0,n],r:[0,Math.PI/2,0],glow:1.8})}}[i](),t=e.geo(),eh.set("a"+i,t),t}function sh(i){let t=eh.get("b"+i);if(t)return t;let e=new Ne;return{stick(){e.add(ae([[0,0,-.14],[.02,.01,.15],[-.02,.02,.4],[.01,0,.68]],n=>.03+n*.045,14,8),"#8a5f38"),e.add(vn(Cn(2),.14,3),"#7a5230",{p:[0,0,.7],s:.1}),e.add(ft(8),"#6b4327",{p:[.06,.03,.5],s:.04})},pan(){bi(e,.5,"#5a3a26",.032),e.add(Ge([[0,0],[.24,0],[.27,.07],[.25,.07],[.22,.02],[0,.02]],26),["#2b2f36","#5f6672"],{p:[0,0,.58],r:[0,0,0],gloss:.8})},bat(){e.add(Ge([[0,-.16],[.05,-.15],[.03,-.1],[.03,.15],[.06,.4],[.09,.65],[.085,.8],[0,.85]],18).rotateX(Math.PI/2),(n,s,a)=>a<.12?xt("#d8392b"):xt("#e8b56e"),{gloss:.5})},fish(){e.add(ft(20),(n,s,a)=>ie(xt("#dff6ff"),xt("#4fa8e0"),Ot(.5+s*6)),{p:[0,0,.42],s:[.09,.17,.38],gloss:1}),e.add(ge(.16,.2,4),"#4fa8e0",{p:[0,0,0],r:[Math.PI/2,0,0],s:[.3,1,1]}),e.pair(ft(8),"#16222c",{p:[.078,.05,.66],s:.024,gloss:1}),e.add(ge(.1,.14,4),"#8fd4f7",{p:[0,.18,.4],s:[.2,1,1.3]});for(let n=0;n<3;n++)e.add(ge(.03,.12,4),"#f2fcff",{p:[0,-.2,.3+n*.12],r:[Math.PI,0,0],gloss:1})},pop(){e.add(new je(.026,.026,.8,8).rotateX(Math.PI/2).translate(0,0,.24),"#ffffff"),e.add(new Ze(1,40,22),(n,s,a)=>{let o=Math.atan2(s,a-.75),r=Math.hypot(s,a-.75);return Math.sin(o*2+r*30)>0?xt("#ff4f93"):xt("#fff2c9")},{p:[0,0,.75],s:[.1,.26,.26],gloss:1})},comet(){bi(e,.9,"#3a2fa0",.036),e.add(vn(Cn(3),.16,3),(n,s,a)=>ie(xt("#3a2a7a"),xt("#8f7bff"),Ot(s*3+.5)),{p:[0,0,.75],s:.21}),e.add(pe(.23,.02,6,26),"#ffe58a",{p:[0,0,.75],r:[.4,.5,0],glow:2}),e.add(br(.1,.05),"#fff3a8",{p:[0,.2,.75],r:[-1.57,0,0],glow:2})}}[i](),t=e.geo(),eh.set("b"+i,t),t}var va=class{constructor(t){this.v=t,this.p=0,this.t=Math.random()*9,this.c=0,this.rest={};for(let e in t.bones)this.rest[e]=t.bones[e].position.clone();this.blink=3}update(t,e){let n=this.v.bones,s=16,a=(E,L=0,w=0,S=0,I=s)=>{let U=n[E].rotation;U.x=be(U.x,L,I,t),U.y=be(U.y,w,I,t),U.z=be(U.z,S,I,t)};this.t+=t;let o=Ot(e.speed),r=this.t;this.p+=t*(5+7.2*e.speed)*(o>.05?1:0);let c=this.p,l=Math.sin(c),h=Math.cos(c),u=this.rest,f=u.hips.y+(o>.05?Math.abs(h)*.075*o-.02:Math.sin(r*2.1)*.008),p=.16*o,x=-l*.2*o,g=0,m=[l*1*o,0,-.12],d=[-.35-.9*o,0,0],y=[-l*1*o,0,.12],_=[-.35-.9*o,0,0],v=[0,0,0],T=18;if(e.ride?(a("legR",-1.25,0,-.5),a("shinR",1.1),a("legL",-1.25,0,.5),a("shinL",1.1),f=u.hips.y,p=.1+.1*o,x=0,m=[-.9,0,-.1],y=[-.9,0,.1],d=_=[-.5,0,0]):e.air?(a("legR",-.7),a("shinR",1),a("legL",.25),a("shinL",.7),m=[-.6,0,-1.1],y=[-.6,0,1.1]):(a("legR",-l*.95*o,0,0,30),a("shinR",Math.max(.05,.75+h*-.85)*o,0,0,30),a("legL",l*.95*o,0,0,30),a("shinL",Math.max(.05,.75+h*.85)*o,0,0,30)),this.c=be(this.c,e.carry?1:0,10,t),this.c>.02){let E=(L,w)=>L.map((S,I)=>ne(S,w[I],this.c));m=E(m,[-2.75,0,-.34+l*.04*o]),y=E(y,[-2.75,0,.34-l*.04*o]),d=E(d,[-.3,0,.25]),_=E(_,[-.3,0,-.25]),x*=.4}if(e.swing>=0){let E=e.swing,L=E<.32?ne(.2,-1.15,Be(0,.32,E)):E<.5?ne(-1.15,.85,((E-.32)/.18)**1.6):ne(.85,.2,Be(.62,1,E));x=L,p=.18,m=[-1.3,0,-.12],y=[-1.25,-.5,.35],d=[-.25,0,0],_=[-.5,0,0],v=[0,-1.45,0],T=60,g=L*.05}if(e.bonk>=0){let E=e.bonk;m=[E<.35?ne(-1.2,-3.35,Be(0,.35,E)):E<.55?ne(-3.35,-.55,((E-.35)/.2)**1.5):ne(-.55,-.9,E),0,-.1],d=[E<.35?-.9:-.1,0,0],y=[-.4,0,.6],v=[.95,0,0],p=E<.35?-.18:.45,x=E<.35?-.3:.25,T=70}if(e.lift>=0){let E=Math.sin(e.lift*Math.PI);m=[-1-E*1.9,0,-.3],y=[-1-E*1.9,0,.3],d=_=[-1.2*(1-E),0,0],f-=.1*(1-E),T=40}if(e.cheer){let E=Math.sin(r*11);m=[-2.7,0,-.5+E*.2],y=[-2.7,0,.5-E*.2],d=_=[-.2,0,0],f+=Math.abs(E)*.1}if(e.stun){let E=r*13;m=[-1.6+Math.sin(E)*.8,0,-1.4+Math.cos(E*.8)*.5],y=[-1.4+Math.cos(E)*.8,0,1.4+Math.sin(E*.9)*.5],a("legR",Math.sin(E*.9)*.8,0,-.3),a("legL",Math.cos(E)*.8,0,.3),x=0,p=0}a("torso",p,x,g,T),a("head",-p*.6+(e.look||0)+Math.sin(r*1.3)*.02,-x*.55+(o<.1&&e.swing<0?Math.sin(r*.7)*.12:0),0,14),a("armR",...m,T),a("foreR",...d,T),a("armL",...y,T),a("foreL",..._,T),n.hips.position.y=be(n.hips.position.y,f,30,t);let A=this.v.grip.rotation;A.x=be(A.x,v[0],T,t),A.y=be(A.y,v[1],T,t)}};var oy={mouse:{c:"#b98a63",b:"#f6dfc4",a:"#ff9fa8",ears:"dish",tail:"thin",top:"acorn",hr:.36},chick:{c:"#ffd83f",b:"#fff0a0",a:"#ff9a2e",legs:2,face:"beak",wings:"stub",tail:"none",top:"fluff"},bunny:{c:"#f3ece2",b:"#ffffff",a:"#ffb3bf",ears:"long",tail:"puff",top:"clover"},pig:{c:"#ffab9d",b:"#ffd2c6",a:"#ff7f86",ears:"flop",face:"pig",tail:"curl"},hog:{c:"#8a6142",b:"#f2d4ac",a:"#3a271b",ears:"small",face:"long",tail:"none",spikes:["#5a3d28","#d9b98a"]},duck:{c:"#ffffff",b:"#eef6ff",a:"#ff9d2b",legs:2,face:"bill",wings:"stub",tail:"up",scarf:"#36a8ff"},cat:{c:"#f09a45",b:"#fff0dc",a:"#ff9fa8",d:"#b85f1e",ears:"point",tail:"long",pat:"stripe",whisk:1},pup:{c:"#c98a4c",b:"#fff0dc",a:"#5a3420",ears:"flop",eard:"#7a4a28",tail:"up",pat:"patch",face:"snout",tongue:1},frog:{c:"#5cc04a",b:"#e9f7a8",a:"#ff7f86",face:"wide",eyes:"top",tail:"none",ears:"none",top:"lily"},fox:{c:"#f0682c",b:"#fff3e4",a:"#3a2320",ears:"point",eart:"#3a2320",tail:"fox",face:"long",socks:"#3a2320",cheeks:1},panda:{c:"#fbfaf5",b:"#ffffff",a:"#23232b",ears:"round",earc:"#23232b",mask:"#23232b",socks:"#23232b",limb:"#23232b",tail:"puff",hold:"bamboo"},owl:{c:"#8a5f42",b:"#f0d9b2",a:"#ffab2e",legs:2,face:"beak",wings:"fold",ears:"tuft",tail:"fan",eyes:"big",pat:"chev"},otter:{c:"#7a4f35",b:"#eccfa6",a:"#3a2320",ears:"small",face:"snout",tail:"thick",whisk:1,hold:"shell"},penguin:{c:"#2c3a5a",b:"#ffffff",a:"#ffab2e",legs:2,face:"beak",wings:"flip",tail:"up",cheekc:"#ffcf4a",scarf:"#ff4f5e"},koala:{c:"#9aa3b2",b:"#e8ebf0",a:"#2f3340",ears:"fluff",face:"bignose",tail:"none",sleepy:1},ram:{c:"#f5efe2",b:"#ffffff",a:"#4a3a34",facec:"#5a463c",ears:"side",horn:"ram",wool:"#fff9ee",tail:"puff",socks:"#4a3a34"},axo:{c:"#ff9fbd",b:"#ffe0ea",a:"#ff4f86",ears:"gill",face:"wide",tail:"fin",glow:.1},croc:{c:"#4f8f4a",b:"#e6e59a",a:"#2f5f33",face:"croc",eyes:"top",tail:"thick",ridge:"#8fce5a",moss:1},tigerc:{c:"#ff9a2e",b:"#fff6e4",a:"#2f1c14",d:"#2f1c14",ears:"round",pat:"stripe",tail:"long",face:"snout",cheeks:1},turtle:{c:"#7fc05a",b:"#f0eaa8",a:"#3f7f3c",face:"wide",ears:"none",tail:"stub",shell:["#7a4a28","#c98a4c"],top:"tree"},lion:{c:"#f5b84a",b:"#fff0cf",a:"#7a3c1a",ears:"round",mane:["#c9541a","#ff9a2e"],tail:"tuft",face:"snout",crown:1},unicorn:{c:"#fffafc",b:"#ffffff",a:"#ff9fc8",ears:"point",horn:"uni",maneh:["#ff8fc0","#a98fff"],tail:"flow",face:"long",socks:"#ffc0da",glow:.05},peacock:{c:"#1f6fd0",b:"#30b3c9",a:"#ffc02e",legs:2,face:"beak",wings:"fold",tail:"peacock",top:"crest"},wolfc:{c:"#5f6f9a",b:"#dfe8ff",a:"#fff04a",ears:"point",face:"long",tail:"fox",pat:"bolt",cheeks:1,eyec:"#fff04a"},griff:{c:"#e0a24a",b:"#fff4dc",a:"#ffb21e",headc:"#ffffff",face:"beak",ears:"tuft",wings:"bird",wc:["#ffffff","#ffd98a"],tail:"tuft"},drake:{c:"#d8322a",b:"#ffd27a",a:"#5a1418",face:"drag",horn:"back",wings:"bat",wc:["#8f1a1e","#ff8a3a"],tail:"spade",ridge:"#ffb02e",glowb:.4},phoenix:{c:"#ff6a1e",b:"#ffe06a",a:"#ffd23f",legs:2,face:"beak",wings:"bird",wc:["#ff3f1a","#ffe06a"],tail:"flame",top:"flame",glow:.35},ice:{c:"#6fc8f5",b:"#f2fdff",a:"#2f6fb0",face:"drag",horn:"ice",wings:"bat",wc:["#4fa0e0","#e0f8ff"],tail:"ice",ridge:"#ffffff",glow:.12},kirin:{c:"#3fb58a",b:"#fff0b8",a:"#ffcf4a",face:"long",horn:"antler",hornc:"#ffd45a",maneh:["#ff7a3c","#ffd45a"],tail:"flame",scale:1,socks:"#ffd45a",ears:"point"},moth:{c:"#fff0d4",b:"#ffffff",a:"#ff9a4a",ears:"moth",wings:"moth",wc:["#7a4fd8","#ffb8f0"],tail:"none",wool:"#fff4e0",eyes:"big",glow:.1},whale:{c:"#2a3f9a",b:"#c9e4ff",a:"#6ff2ff",legs:0,face:"whale",tail:"fluke",wings:"fin",pat:"stars",ears:"none",glow:.1,halo:"#6ff2ff"},cfox:{c:"#4a2fc0",b:"#e9f4ff",a:"#6ff2ff",ears:"point",eart:"#6ff2ff",tail:"comet",face:"long",socks:"#6ff2ff",pat:"stars",eyec:"#6ff2ff",glow:.12,cheeks:1},jelly:{c:"#c06bff",b:"#ffd9ff",a:"#6ff2ff",legs:0,face:"none",body:"jelly",tail:"none",ears:"none",glow:.4,pat:"stars"},stagc:{c:"#ffb52e",b:"#fff6cf",a:"#ff6a1e",ears:"side",horn:"antler",hornc:"#fff3a8",horng:1.6,tail:"puff",face:"long",socks:"#ff6a1e",halo:"#fff0a0",glow:.22,pat:"dots"},sdragon:{c:"#1f1a5a",b:"#b8a0ff",a:"#ff6bd0",face:"drag",horn:"back",hornc:"#ffe58a",wings:"bat",wc:["#3a2fc0","#ff8ae0"],tail:"star",ridge:"#ffe58a",pat:"stars",eyec:"#ffe58a",glow:.12,halo:"#ffe58a"},goat:{M:1,c:"#d9d0c0",b:"#fff8ea",a:"#5a463c",horn:"back",hornc:"#8a7560",ears:"side",face:"long",tail:"up",beard:1,socks:"#5a463c"},boar:{M:1,c:"#6b4a38",b:"#a97f5f",a:"#2f1f18",ears:"point",face:"pig",tusk:1,tail:"thin",maneh:["#3a2820","#5a4030"],low:1},ostrich:{M:1,c:"#3a3442",b:"#fff5ea",a:"#ff9d6b",legs:2,neck:1,face:"beak",headc:"#ffc9ae",wings:"fold",tail:"fluff",ears:"none"},stag:{M:1,c:"#8a5f3a",b:"#f0dcb8",a:"#3a271b",horn:"antler",hornc:"#7fa04a",ears:"side",face:"long",tail:"puff",moss:1,tall:1},bear:{M:1,c:"#7a4a28",b:"#c98f5a",a:"#2f1c14",ears:"round",face:"snout",tail:"stub",big:1,chest:"#ffd27a"},wolf:{M:1,c:"#c5d8ee",b:"#ffffff",a:"#5f8fc0",ears:"point",face:"long",tail:"fox",cheeks:1,eyec:"#6fd8ff",ridge:"#e8faff",tall:1},rhino:{M:1,c:"#a86a4a",b:"#d9a07a",a:"#4a2a1e",ears:"point",face:"rhino",tail:"thin",big:1,plates:"#8a4f35"},tiger:{M:1,c:"#ff7a1e",b:"#fff0dc",a:"#2a1412",d:"#2a1412",pat:"stripe",ears:"round",face:"snout",tail:"long",cheeks:1,eyec:"#ffe04a",stripeg:1},griffin:{M:1,c:"#d99a3f",b:"#fff4dc",a:"#ffb21e",headc:"#ffffff",face:"beak",ears:"tuft",wings:"bird",wc:["#ffffff","#ffc04a"],tail:"tuft",tall:1},dragon:{M:1,c:"#2a2478",b:"#c9b4ff",a:"#ffe58a",face:"drag",horn:"back",hornc:"#ffe58a",wings:"bat",wc:["#4a3fe0","#ff9be8"],tail:"star",ridge:"#ffe58a",pat:"stars",eyec:"#ffe58a",big:1,glow:.08}},Up=new Map;function cy(i){let t=Up.get(i);if(t)return t;let e=oy[i],n=new Ne,s=!!e.M,a=e.legs??4,o=e.glow||0,r=e.hr||(s?.27:.34),c=e.body==="jelly"?[.4,.36,.4]:s?e.big?[.42,.42,.66]:e.low?[.34,.36,.56]:[.3,.33,.56]:a===2?[.26,.29,.25]:[.25,.23,.31],l=s?e.low?.42:e.tall?.78:e.big?.6:a===2?.95:.66:a===0?.35:a===2?.14:.17,h=l+c[1]*.86,u=s?h+c[1]*(e.big||e.low?.5:1.25)+(e.neck?.95:0):h+c[1]*.6+r*.72,f=s?c[2]+r*(e.big||e.low?.75:.62)-(e.neck?.28:0):a===2?.06:c[2]*.62,p=s?0:-.06;a===0&&e.face==="whale"&&(c[0]=.36,c[1]=.32,c[2]=.5);let x=[["root",-1,0,0,0],["body",0,0,h,p],["head",1,0,u-r*.55,f*.8],["l0",1,-c[0]*.6,l,c[2]*.6+p],["l1",1,c[0]*.6,l,c[2]*.6+p],["l2",1,-c[0]*.6,l,-c[2]*.6+p],["l3",1,c[0]*.6,l,-c[2]*.6+p],["tail",1,0,h+c[1]*.25,p-c[2]*.85],["wL",1,c[0]*.75,h+c[1]*.55,p+.02],["wR",1,-c[0]*.75,h+c[1]*.55,p+.02],["eL",2,r*.55,u+r*.6,f],["eR",2,-r*.55,u+r*.6,f]],g=Object.fromEntries(x.map((R,z)=>[R[0],z])),m=xt(e.c),d=xt(e.b),y=xt(e.a),_=xt(e.d||e.a),v=xt(e.headc||e.facec||e.c),T=Os,A=(R,z)=>(W,j,ut,lt,Mt,Wt)=>{let J=R,C=z?j-u:j-h,b=z?ut-f:ut-p,B=Ot(z?-C/r*1.3+(Wt>0?.15:-.6):(-Mt-.15)*2.2+(Wt>.5&&a===2?1.2:0));J=ie(J,d,B);let tt=o;if(e.pat==="stripe"&&Math.sin((z?W*1.1:b)*(s?17:27)+Math.sin(C*14)*.8)>.5&&C>(z?r*.28:-.02)&&B<.4&&(J=_,e.stripeg&&(J=xt("#ff3a0a"),tt=.8)),e.pat==="patch"&&T(W*6+3,j*6,ut*6)>.62&&(J=ie(d,J,.15)),e.pat==="dots"&&T(W*15,j*15,ut*15)>.7&&Mt>-.2&&(J=d,tt=.6),e.pat==="chev"&&!z&&Wt>.2&&Math.sin(j*60+Math.abs(W)*40)>.4&&(J=ie(m,d,.35)),e.pat==="bolt"&&!z&&Math.abs((b*7+Math.abs(j*9%2-1)*.9)%1.4)<.22&&Mt>-.3&&(J=y,tt=1.2),e.pat==="stars")if(T(W*26+5,j*26,ut*26)>.885&&Mt>-.5)J=[1,1,.9],tt=1.5;else{let nt=T(W*4,j*4+9,ut*4);J=ie(J,y,Ot((nt-.5)*1.6)*.55)}return e.scale&&Mt>-.4&&(J=ie(J,y,Math.sin(W*60)*Math.sin(ut*60+j*60)>.55?.5:0)),tt?[...J,tt]:J},E=e.body==="jelly"?Ge([[0,.95],[.5,.86],[.88,.5],[1,.05],[.94,-.12],[.7,-.02],[0,.1]],32):ft(26);if(n.add(E,A(m),{p:[0,h,p],s:c,b:1,gloss:e.body==="jelly"?.8:.1}),s&&!e.neck){let R=ae([[0,h+c[1]*.25,c[2]*.5],[0,h+c[1]*.75,c[2]*.85],[0,u-r*.2,f-r*.25]],z=>ne(c[0]*.78,r*.72,z),8,14);n.add(R,A(m),{b:1}),n.pair(ft(16),A(m),{p:[c[0]*.5,h-c[1]*.1,-c[2]*.55],s:[c[0]*.62,c[1]*.85,c[2]*.42],b:1}),n.pair(ft(16),A(m),{p:[c[0]*.48,h-c[1]*.1,c[2]*.55],s:[c[0]*.6,c[1]*.85,c[2]*.4],b:1})}if(e.neck&&n.add(ae([[0,h+.1,.35],[0,h+.5,.52],[0,h+.95,.42],[0,u-.1,f-.04]],.085,14,10),v,{b:2}),e.wool)for(let R=0;R<34;R++){let z=1-(R+.5)/17,W=R*2.4,j=Math.sqrt(1-z*z);n.add(ft(8),e.wool,{p:[j*Math.cos(W)*c[0],h+.02+z*c[1],p+j*Math.sin(W)*c[2]],s:c[0]*.36,b:1})}if(e.chest&&n.add(ft(14),e.chest,{p:[0,h-.02,c[2]*.8],s:[.2,.16,.12],b:1}),e.shell){let[R,z]=e.shell.map(xt);n.add(new Ze(1,26,12,0,he,0,1.75),(W,j,ut,lt,Mt)=>{let Wt=Math.sin(Math.atan2(ut,W)*6)*Math.sin(j*22);return ie(R,z,Ot(.35+Mt*.4+(Wt>.2?.45:0)))},{p:[0,h-.02,p-.02],s:[.34,.33,.38],b:1,gloss:.4}),n.add(pe(.35,.035,6,26),"#f0dca0",{p:[0,h-.05,p-.02],r:[Math.PI/2,0,0],s:[1,1.1,1],b:1})}if(e.plates)for(let R of[-.35,.02,.4])n.add(pe(c[0]*1,.035,6,26),e.plates,{p:[0,h,R],b:1,s:[1,1,1]});let L=s?e.big?.125:.078:.075,w=xt(e.limb||(a===2?e.a:e.c)),S=xt(e.socks||(a===2?e.a:e.c));if(a)for(let[R,z,W]of a===2?[[3,-1,0],[4,1,0]]:[[3,-1,1],[4,1,1],[5,-1,-1],[6,1,-1]]){let j=c[0]*.58*z,ut=p+c[2]*.6*W;if(a===2){x[R][3]=l+.05,x[R][4]=p,n.add(qe(s?.035:.025,s?.04:.025,l+.1,8),S,{p:[j,l/2+.03,p],b:R});for(let lt of[-.5,0,.5])n.add(ft(8),S,{p:[j+Math.sin(lt)*.08,.02,p+.06+Math.cos(lt)*.05],s:[.032,.022,.08],r:[0,lt,0],b:R});s&&n.add(ft(12),v,{p:[j,l*.8,p],s:[.12,.24,.13],b:R})}else{let lt=l+.04;n.add(new je(L*(s?1.25:1.05),L*.86,lt,12,6),(Mt,Wt)=>Wt<l*.42?S:w,{p:[j,lt/2,ut],b:R}),n.add(ft(12),S,{p:[j,L*.55,ut+L*.35],s:[L*1.12,L*.62,L*1.4],b:R})}}e.face!=="whale"&&e.body!=="jelly"&&n.add(ft(28),A(v,1),{p:[0,u,f],s:[r*1.06,r*(e.eyes==="top"?.82:.96),r*(s?1.05:.96)],b:2}),e.cheeks&&n.pair(ge(r*.42,r*.85,7),e.b,{p:[r*.78,u-r*.22,f-r*.05],r:[.2,0,-2],s:[1,1,.55],b:2});let I=f+r*(s?1:.88),U=(R,z,W=.05,j="#2a1a18")=>n.add(ft(10),j,{p:[0,R,z],s:[W*1.25,W*.85,W*.8],gloss:1,b:2}),G=(R,z,W=.05)=>n.pair(pe(W,.009,4,10,Math.PI),"#4a2320",{p:[W*.98,R,z],r:[0,0,Math.PI],b:2});({snout(){n.add(ft(16),e.b,{p:[0,u-r*.24,I-r*.08],s:[r*.48,r*.34,r*.4],b:2}),U(u-r*.08,I+r*.27,r*.15),G(u-r*.3,I+r*.27,r*.13)},long(){n.add(ft(16),(R,z)=>z>u-r*.2?v:d,{p:[0,u-r*.28,I+r*(s?.18:.02)],s:[r*.4,r*.34,r*(s?.72:.56)],b:2}),U(u-r*.13,I+r*(s?.84:.54),r*.13)},pig(){n.add(qe(r*.36,r*.42,r*.42,16).clone().rotateX(Math.PI/2),e.a,{p:[0,u-r*.2,I+r*.12],b:2}),n.pair(ft(8),"#7a2f35",{p:[r*.14,u-r*.18,I+r*.33],s:[r*.07,r*.12,.012],b:2})},beak(){n.add(ge(r*.24,r*.62,10),e.a,{p:[0,u-r*.12,I+r*.2],r:[Math.PI/2+.12,0,0],s:[1,1,.8],gloss:.5,b:2})},bill(){n.add(ft(14),e.a,{p:[0,u-r*.16,I+r*.14],s:[r*.42,r*.12,r*.42],gloss:.5,b:2}),n.add(ft(12),e.a,{p:[0,u-r*.27,I+r*.08],s:[r*.32,r*.08,r*.3],b:2})},wide(){n.add(pe(r*.42,.012,5,22,2.3),"#4a2320",{p:[0,u-r*.02,I+r*.06],r:[.3,0,Math.PI+.42],b:2}),n.pair(ft(6),"#4a2320",{p:[r*.08,u-r*.06,I+r*.07],s:.01,b:2})},bignose(){n.add(ft(14),"#2a2c38",{p:[0,u-r*.1,I+r*.1],s:[r*.2,r*.3,r*.16],gloss:.9,b:2}),G(u-r*.42,I+r*.02,r*.11)},croc(){n.add(ft(18),(R,z)=>z>u-r*.3?m:d,{p:[0,u-r*.32,I+r*.3],s:[r*.56,r*.32,r*.85],b:2}),n.pair(ft(8),(m.length,e.c),{p:[r*.2,u-r*.04,I+r*.92],s:r*.13,b:2});for(let R=0;R<5;R++)n.pair(ge(.022,.06,5),"#fffdf2",{p:[r*(.5-R*.05),u-r*.36,I+r*(.25+R*.17)],r:[Math.PI,0,0],b:2})},drag(){n.add(ft(18),(R,z)=>z>u-r*.32?v:d,{p:[0,u-r*.3,I+r*.16],s:[r*.56,r*.4,r*(s?.85:.6)],b:2}),n.pair(ft(8),e.a,{p:[r*.2,u-r*.08,I+r*(s?.88:.66)],s:[.03,.02,.03],b:2}),n.pair(ge(.022,.07,5),"#fffdf2",{p:[r*.32,u-r*.55,I+r*.42],r:[Math.PI,0,0],b:2})},rhino(){n.add(ft(18),(R,z)=>z>u-r*.5?m:d,{p:[0,u-r*.35,I+r*.4],s:[r*.7,r*.62,r*.95],b:2}),n.add(ge(.1,.5,10),["#d9c4a8","#fff6e4"],{p:[0,u+r*.4,I+r*.95],r:[.35,0,0],b:2}),n.add(ge(.07,.22,10),["#d9c4a8","#fff6e4"],{p:[0,u+r*.45,I+r*.4],r:[.1,0,0],b:2})},whale(){n.add(pe(.2,.012,5,22,2.2),"#0f1740",{p:[0,h-.04,p+.44],r:[.35,0,Math.PI+.47],b:2}),n.add(ae([[0,h+.3,.05],[0,h+.46,.05],[.1,h+.56,.05]],.025),"#aef4ff",{glow:1,b:1}),n.add(ae([[0,h+.3,.05],[0,h+.46,.05],[-.1,h+.56,.05]],.025),"#aef4ff",{glow:1,b:1})},none(){}}[e.face]||(()=>{n.add(ft(12),e.b,{p:[0,u-r*.26,I-r*.08],s:[r*.36,r*.24,r*.26],b:2}),U(u-r*.1,I+r*.13,r*.105,e.a),G(u-r*.26,I+r*.16,r*.1)}))();let N=e.eyec||"#17100e",F=e.eyec?1.4:0;if(e.face==="whale")n.pair(ft(12),"#0a0f2a",{p:[.29,h+.03,p+.3],s:[.035,.05,.045],gloss:1,b:1}),n.pair(ft(6),"#fff",{p:[.318,h+.05,p+.315],s:.014,glow:1,b:1});else if(e.body==="jelly"){n.pair(ft(12),"#2a1040",{p:[.13,h+.02,p+.385],s:[.04,.058,.03],gloss:1,b:1}),n.pair(ft(6),"#fff",{p:[.142,h+.04,p+.412],s:.014,glow:1,b:1});for(let R=0;R<8;R++){let z=R/8*he;n.add(ae([[Math.cos(z)*.24,h-.02,Math.sin(z)*.24],[Math.cos(z)*.3,h-.2,Math.sin(z)*.3],[Math.cos(z)*.2,h-.38,Math.sin(z)*.2],[Math.cos(z)*.3,h-.56,Math.sin(z)*.3]],W=>.035*(1-W*.7),12,6),R%2?e.a:e.b,{glow:.6,sway:.5,b:3+R%4})}n.add(pe(.39,.035,6,30),e.a,{p:[0,h,p],r:[Math.PI/2,0,0],glow:.7,b:1})}else if(e.eyes==="top")n.pair(ft(12),e.c,{p:[r*.52,u+r*.62,f+r*.28],s:r*.34,b:2}),n.pair(ft(12),"#17100e",{p:[r*.55,u+r*.68,f+r*.52],s:[r*.18,r*.22,r*.12],gloss:1,b:2}),n.pair(ft(6),"#fff",{p:[r*.6,u+r*.77,f+r*.62],s:r*.06,glow:1,b:2});else{let R=s?.72:1,z=r*(s?.6:.46),W=u+r*(s?.18:.1),j=f+r*(s?.72:.81);e.eyes==="big"&&(n.pair(ft(16),"#fffbe8",{p:[z,W+.01,j-.02],s:[r*.36,r*.38,r*.18],b:2}),n.pair(pe(r*.36,.014,5,20),e.a,{p:[z,W+.01,j+.012],b:2})),e.mask&&n.pair(ft(14),e.mask,{p:[z*1.04,W-.012,j-.02],s:[r*.25,r*.32,r*.14],r:[0,.3,-.5],b:2}),e.sleepy?n.pair(pe(r*.13,.013,5,12,Math.PI),"#2a2c38",{p:[z,W,j+.035],r:[0,.35,Math.PI],b:2}):(n.pair(ft(14),N,{p:[z,W,j+(e.eyes==="big"?.03:0)],s:[r*.135*R,r*.2*R,r*.1],r:[0,.25,0],gloss:1,glow:F,flat:1,b:2}),n.pair(ft(6),"#ffffff",{p:[z+r*.04,W+r*.08,j+r*.085+(e.eyes==="big"?.03:0)],s:r*.052*R,glow:1,b:2}))}if(!s&&e.face!=="whale"&&e.body!=="jelly"&&n.pair(ft(10),e.cheekc||"#ff8a86",{p:[r*.7,u-r*.2,f+r*.64],s:[r*.15,r*.09,r*.07],r:[0,.75,0],b:2}),e.whisk)for(let R of[-.15,.1])n.pair(un(.005,.2,4),"#fff6e8",{p:[r*.66,u-r*(.25-R),I],r:[0,.3,1.5+R],b:2});e.tongue&&n.add(ft(8),"#ff6b7e",{p:[0,u-r*.48,I+r*.2],s:[.045,.05,.02],b:2}),e.tusk&&n.pair(ae([[.1,u-r*.45,I+.02],[.17,u-r*.42,I+.1],[.17,u-r*.05,I+.12]],R=>.028*(1-R*.8)),"#fff6e0",{b:2}),e.beard&&n.add(ge(.06,.26,7),e.b,{p:[0,u-r*.85,I+.05],r:[Math.PI,0,0],b:2});let K=e.earc||e.eard||e.headc||e.c;({dish(){n.pair(ft(16),K,{p:[r*.78,u+r*.75,f],s:[r*.46,r*.46,r*.13],b:g.eL,b2:g.eR}),n.pair(ft(14),e.a,{p:[r*.79,u+r*.75,f+r*.08],s:[r*.33,r*.33,r*.09],b:g.eL,b2:g.eR})},round(){n.pair(ft(14),K,{p:[r*.68,u+r*.76,f],s:[r*.3,r*.3,r*.15],b:g.eL,b2:g.eR}),n.pair(ft(10),e.mask||e.b,{p:[r*.68,u+r*.75,f+r*.1],s:[r*.18,r*.18,r*.08],b:g.eL,b2:g.eR})},fluff(){for(let[R,z,W]of[[.98,.42,.42],[1.2,.56,.26],[1.22,.24,.26],[.94,.75,.24]])n.pair(ft(12),e.c,{p:[r*R,u+r*z,f-.02],s:[r*W,r*W,r*W*.55],b:g.eL,b2:g.eR});n.pair(ft(12),"#ffd6da",{p:[r*1.02,u+r*.42,f+r*.16],s:[r*.26,r*.26,r*.1],b:g.eL,b2:g.eR})},small(){n.pair(ft(12),e.c,{p:[r*.78,u+r*.62,f],s:[r*.2,r*.22,r*.12],b:g.eL,b2:g.eR})},point(){n.pair(ge(r*.32,r*.85,10),e.eart?(R,z)=>z>u+r*1.12?xt(e.eart):v:K,{p:[r*.56,u+r*1.02,f-r*.05],r:[0,0,-.3],s:[1,1,.5],b:g.eL,b2:g.eR}),n.pair(ge(r*.19,r*.58,8),s?e.b:"#ffb8b0",{p:[r*.555,u+r*.97,f+r*.07],r:[0,0,-.3],s:[1,1,.35],b:g.eL,b2:g.eR})},long(){n.pair(un(r*.2,r*.95),e.c,{p:[r*.38,u+r*1.42,f-r*.1],r:[-.12,0,-.16],s:[1,1,.55],b:g.eL,b2:g.eR}),n.pair(un(r*.11,r*.8),e.a,{p:[r*.38,u+r*1.42,f-r*.01],r:[-.12,0,-.16],s:[1,1,.5],b:g.eL,b2:g.eR})},flop(){n.pair(ft(14),K,{p:[r*.96,u+r*.18,f-.01],s:[r*.17,r*.5,r*.3],r:[0,0,.32],b:g.eL,b2:g.eR})},side(){n.pair(ft(12),K,{p:[r*1.18,u+r*.38,f-.02],s:[r*.38,r*.17,r*.12],r:[0,0,-.2],b:g.eL,b2:g.eR})},tuft(){for(let R of[0,1])n.pair(ge(r*.13,r*.62,7),e.headc||e.c,{p:[r*(.55+R*.18),u+r*(.98-R*.16),f-.02],r:[-.25,0,-.5-R*.4],b:g.eL,b2:g.eR})},gill(){for(let R of[-.35,.15,.65])n.pair(ae([[r*.85,u+R*r*.5,f-.02],[r*1.25,u+r*(.15+R*.8),f-.06],[r*1.6,u+r*(.25+R*1.25),f-.1]],z=>.05*(1-z*.55)),["#ff7fa8","#ff3f7e"],{b:g.eL,b2:g.eR})},moth(){n.pair(ae([[r*.3,u+r*.75,f],[r*.6,u+r*1.3,f+.05],[r*1.15,u+r*1.6,f+.02]],R=>.02+R*.03),["#c98a4a","#ffe0a0"],{b:g.eL,b2:g.eR})},none(){}}[e.ears]||(()=>{}))();let H=e.hornc||"#f2dfb8";if(({uni(){n.add(new dn(.055,.42,12,10),(R,z,W)=>Math.sin(z*70+Math.atan2(W-f,R)*1)>0?xt("#ffe58a"):xt("#fff6d0"),{p:[0,u+r*1.35,f+r*.45],r:[.42,0,0],gloss:.8,glow:.35,b:2})},ram(){let R=[];for(let z=0;z<=14;z++){let W=1.2-z*.36,j=r*(.62-z*.018);R.push([r*.72+z*.012,u+r*.28+Math.sin(W)*j,f-.03+Math.cos(W)*-j*.9])}n.pair(ae(R,z=>r*.24*(1-z*.75),26,9),["#c99a5f","#f7dda8"],{b:2})},back(){n.pair(ae([[r*.42,u+r*.75,f],[r*.62,u+r*1.35,f-r*.35],[r*.6,u+r*1.75,f-r*1]],R=>r*.17*(1-R*.85),14,8),H,{b:2,gloss:.4})},ice(){for(let[R,z,W]of[[.35,.2,1],[.7,.6,.75],[0,0,1.15]])(R?(j,ut,lt)=>n.pair(j,ut,lt):(j,ut,lt)=>n.add(j,ut,lt))(bn(new dn(r*.15,r*1.1*W,5)),["#8fdcff","#ffffff"],{p:[r*R,u+r*1.15,f-.03],r:[-.4,0,-z],gloss:1,glow:.3,b:2})},antler(){let R=s?1.5:1,z=e.horng||0,W=(j,ut)=>n.pair(ae(j.map(([lt,Mt,Wt])=>[r*lt*R,u+r*(.7+Mt*R),f+r*Wt*R]),lt=>r*ut*(1-lt*.6),10,7),H,{b:2,glow:z});W([[.3,0,-.1],[.62,.6,-.25],[.95,.95,-.2],[1,1.5,.05]],.1),W([[.5,.42,-.2],[.45,.85,.15],[.5,1.1,.4]],.075),W([[.82,.82,-.22],[1.3,1.05,-.35],[1.42,1.35,-.3]],.07)}}[e.horn]||(()=>{}))(),e.mane)for(let R=0;R<2;R++)for(let z=0;z<16;z++){let W=z/16*he+R*.2,j=r*(1.02+R*.2);n.add(ft(9),e.mane[R?0:1],{p:[Math.cos(W)*j,u+Math.sin(W)*j*.98,f-r*(.1+R*.26)],s:[r*.32,r*.24,r*.2],r:[0,0,W],b:2})}if(e.maneh)for(let R=0;R<9;R++){let z=R/8,W=ne(u+r*.95,h+c[1]*.9,z),j=ne(f-r*.1,s?f-.55:p-.05,z);n.add(ft(10),ly(e.maneh,z),{p:[Math.sin(R*2)*.03,W-r*.1*Math.sin(z*3),j-r*.32],s:[r*.17,r*.32,r*.27],r:[.5,0,0],b:z<.5?2:1})}if(e.ridge){let R=s?9:6;for(let z=0;z<R;z++){let W=z/(R-1),j=ne(c[2]*.55,-c[2]*.85,W)+p,ut=h+c[1]*Math.sqrt(Math.max(.05,1-((j-p)/c[2])**2));n.add(bn(new dn(.05,.16,4)),e.ridge,{p:[0,ut+.04,j],r:[-.35,.78,0],s:(s?1.7:1)*(1-Math.abs(W-.4)*.7),glow:e.pat==="stars"?.9:.1,b:1})}}if(e.spikes)for(let R=0;R<90;R++){let z=1-(R+.5)/75,W=R*2.4,j=Math.sqrt(Math.max(0,1-z*z)),ut=j*Math.sin(W);if(z<-.15||ut>.62)continue;let lt=new O(j*Math.cos(W),z,ut-.35).normalize(),Mt=new An().setFromQuaternion(new Tn().setFromUnitVectors(new O(0,1,0),lt));n.add(ge(.024,.2,5),e.spikes,{p:[j*Math.cos(W)*c[0]*1.12,h+z*c[1]*1.12,p+ut*c[2]*1.1],r:[Mt.x,Mt.y,Mt.z],b:1})}if(e.moss)for(let R=0;R<7;R++){let z=R*2.4;n.add(vn(Cn(1),.2,4,R),["#4f8f34","#a4dc5a"],{p:[Math.cos(z)*c[0]*.45,h+c[1]*.86,p+Math.sin(z)*c[2]*.6],s:[.1,.05,.1].map(W=>W*(s?1.6:1)),b:1})}let bt=e.wc?.map(xt),Vt=h+c[1]*.55,Zt=c[0]*.75,Yt=s?1.75:1;({stub(){n.pair(ft(12),e.c,{p:[c[0]*.98,h+.02,p],s:[.06,.13,.15],r:[.25,0,.25],b:g.wL,b2:g.wR})},flip(){n.pair(ft(12),e.c,{p:[c[0]*1.06,h,p],s:[.045,.2,.09],r:[0,0,.32],b:g.wL,b2:g.wR})},fin(){n.pair(ft(12),e.c,{p:[.46,h-.12,.05],s:[.22,.035,.11],r:[0,.3,-.35],b:g.wL,b2:g.wR})},fold(){for(let R=0;R<3;R++)n.pair(ft(12),(z,W)=>ie(m,R?y:d,R*.18),{p:[c[0]*(.98+R*.02),h+c[1]*(.18-R*.2),p-c[2]*(.1+R*.2)],s:[.055*Yt,c[1]*(.62-R*.1),c[2]*.72],r:[.5,0,.1],b:g.wL,b2:g.wR})},bird(){for(let R=0;R<2;R++)for(let z=0;z<6;z++){let W=z/5,j=(.34+W*.34)*(R?.62:1)*Yt,ut=.95-W*.95;n.pair(ft(10),Np(bt,R?.15:.35+W*.65,o),{p:[Zt+(.08+W*.34)*Yt+Math.cos(ut)*0,Vt+(.1+W*.26)*Yt-j*.32,p-(.05+(1-W)*.05)-R*-.03],s:[.075*Yt,j*.55,.022*Yt],r:[.12,0,.62-W*.35],b:g.wL,b2:g.wR})}n.pair(ae([[Zt,Vt,p],[Zt+.2*Yt,Vt+.2*Yt,p],[Zt+.46*Yt,Vt+.36*Yt,p]],R=>.055*Yt*(1-R*.5)),bt[0]&&e.wc[0],{b:g.wL,b2:g.wR,glow:o})},bat(){let z=fs([[0,0],[.24,.34],[.72,.3],[.62,.02],[.46,.06],[.36,-.2],[.22,-.06],[.05,-.24]].map(W=>[W[0]*Yt,W[1]*Yt]),.012,.008);n.pair(z,(W,j)=>Np(bt,Ot((j-Vt)*1.6/Yt+.5),o)(),{p:[Zt*.9,Vt,p],r:[0,.32,.06],b:g.wL,b2:g.wR});for(let W of[[.72,.3],[.46,.06],[.22,-.06]]){let j=new ve().makeRotationFromEuler(new An(0,.32,.06)),ut=new O(.24*Yt,.34*Yt,.01).applyMatrix4(j),lt=new O(W[0]*Yt,W[1]*Yt,.01).applyMatrix4(j);n.pair(ae([[Zt*.9+ut.x,Vt+ut.y,p+ut.z],[Zt*.9+(ut.x+lt.x)/2,Vt+(ut.y+lt.y)/2+.02,p+(ut.z+lt.z)/2],[Zt*.9+lt.x,Vt+lt.y,p+lt.z]],.018*Yt,5,5),e.c,{b:g.wL,b2:g.wR})}},moth(){for(let[R,z,W,j,ut]of[[.36,.2,.32,.26,0],[.28,-.14,.22,.2,.4]])n.pair(new Ze(1,26,14),(lt,Mt)=>{let Wt=Math.hypot((lt-Zt-R)/W,(Mt-Vt-z)/j),J=Math.hypot((Math.abs(lt)-Zt-R)/W,(Mt-Vt-z)/j);return J<.3?[...xt("#fff2a0"),1.4]:J<.42?xt("#2a1a4a"):[...ie(bt[1],bt[0],Ot(J+ut*.3)),.25]},{p:[Zt+R,Vt+z,p],s:[W,j,.02],b:g.wL,b2:g.wR})}}[e.wings]||(()=>{}))();let Q=h+c[1]*.25,st=p-c[2]*.85,_t=g.tail,vt=s?1.7:1;({puff(){n.add(vn(Cn(2),.12,4),e.b,{p:[0,Q,st-.05],s:.1*vt,b:_t})},stub(){n.add(ge(.05*vt,.14*vt,8),e.c,{p:[0,Q-.02,st-.05],r:[-1.9,0,0],b:_t})},up(){n.add(ge(.07*vt,.2*vt,8),e.c,{p:[0,Q+.06,st-.03],r:[-.8,0,0],b:_t})},thin(){n.add(ae([[0,Q,st],[0,Q-.02,st-.16*vt],[.05,Q+.12*vt,st-.3*vt]],.018*vt),e.a,{b:_t})},curl(){let R=[];for(let z=0;z<=14;z++)R.push([Math.sin(z*.75)*.045,Q+Math.cos(z*.75)*.045,st-z*.012]);n.add(ae(R,.018,24,6),e.a,{b:_t})},long(){n.add(ae([[0,Q,st],[0,Q+.05*vt,st-.2*vt],[.03,Q+.28*vt,st-.3*vt],[0,Q+.44*vt,st-.2*vt]],.035*vt,16,9),e.d?(R,z,W)=>Math.sin((z+W)*30/vt)>.35?_:m:e.c,{b:_t})},thick(){n.add(ae([[0,Q-.02,st+.1],[0,Q-.08,st-.16],[.02,Q-.12,st-.4]],R=>.11*(1-R*.7),12,10),e.c,{b:_t})},tuft(){n.add(ae([[0,Q,st],[0,Q+.02,st-.2*vt],[0,Q+.2*vt,st-.3*vt]],.026*vt),e.c,{b:_t}),n.add(vn(Cn(2),.15,4),e.mane?e.mane[0]:e.a,{p:[0,Q+.25*vt,st-.31*vt],s:[.07*vt,.1*vt,.07*vt],b:_t})},fox(){n.add(Ge([[0,0],[.07,.08],[.13,.26],[.11,.42],[.05,.54],[0,.6]],16),(R,z)=>z>Q+.27*vt?d:m,{p:[0,Q,st+.02],r:[-.95,0,0],s:vt,b:_t})},fin(){n.add(ae([[0,Q,st+.1],[0,Q-.05,st-.3]],R=>.1*(1-R*.7),8,9),e.c,{b:_t}),n.add(ft(12),e.a,{p:[0,Q+.03,st-.17],s:[.016,.14,.24],b:_t})},fan(){for(let R of[-.45,0,.45])n.add(ft(9),e.c,{p:[Math.sin(R)*.1,Q-.08,st-.1],s:[.05,.02,.14],r:[.4,-R,0],b:_t})},fluff(){for(let R=0;R<9;R++)n.add(ft(9),e.b,{p:[Math.sin(R*2.4)*.16,Q+Math.cos(R*1.7)*.14+.08,st-.08-R%3*.05],s:[.12,.17,.12],b:_t})},flow(){for(let R=0;R<4;R++)n.add(ae([[0,Q+.02,st+.02],[Math.sin(R)*.05,Q+.04,st-.16],[Math.sin(R*2)*.1,Q-.12,st-.27],[Math.sin(R*2)*.14,Q-.3,st-.24]],z=>.05*(1-z*.7),12,7),R%2?"#ff8fc0":"#a98fff",{b:_t})},spade(){n.add(ae([[0,Q,st+.08],[0,Q-.05,st-.18],[.03,Q+.1,st-.4]],R=>.085*(1-R*.75),12,9),e.c,{b:_t}),n.add(ge(.09,.17,4),e.ridge,{p:[.03,Q+.17,st-.45],r:[-.6,0,0],s:[1,1,.35],b:_t})},ice(){n.add(ae([[0,Q,st+.08],[0,Q-.05,st-.18],[.03,Q+.05,st-.38]],R=>.085*(1-R*.6),12,9),e.c,{b:_t});for(let R of[-.7,0,.7])n.add(bn(new dn(.04,.24,5)),"#ffffff",{p:[.03+Math.sin(R)*.08,Q+.12,st-.42],r:[-.8,0,-R],gloss:1,glow:.3,b:_t})},star(){n.add(ae([[0,Q,st+.08],[0,Q-.05*vt,st-.2*vt],[.03,Q+.12*vt,st-.42*vt]],R=>.09*vt*(1-R*.75),14,9),e.c,{b:_t}),n.add(br(.12*vt,.04),"#ffe58a",{p:[.03,Q+.17*vt,st-.45*vt],r:[0,Math.PI/2,0],glow:1.8,b:_t})},flame(){for(let R=0;R<6;R++)n.add(ae([[0,Q,st+.03],[(R-2.5)*.05,Q+.06,st-.15],[(R-2.5)*.1,Q+.1+R%2*.12,st-.32],[(R-2.5)*.1,Q+.3+R%3*.06,st-.4]],z=>.05*(1-z*.85),10,6),R%2?"#ff7a1e":"#ffd23f",{glow:.9,b:_t})},comet(){n.add(ft(14),"#e8fdff",{p:[0,Q+.14,st-.18],s:.12,glow:1.4,b:_t});for(let R=0;R<7;R++)n.add(ae([[0,Q,st],[(R-3)*.035,Q+.18,st-.2],[(R-3)*.08,Q+.34+R%2*.1,st-.48-R%3*.08]],z=>.055*(1-z*.9),10,6),R%2?"#6ff2ff":"#8f7bff",{glow:.9,b:_t})},fluke(){n.add(ae([[0,h-.02,p-.4],[0,h+.06,p-.62],[0,h+.18,p-.78]],R=>.14*(1-R*.6),10,10),e.c,{b:_t}),n.pair(ft(12),e.c,{p:[.15,h+.22,p-.86],s:[.18,.035,.09],r:[0,.5,.25],b:_t})},peacock(){for(let R=0;R<2;R++)for(let z=0;z<11-R*2;z++){let W=10-R*2,j=(z/W-.5)*2.7,ut=R?.52:.78;n.add(un(.02,ut,5),"#1f8f6a",{p:[Math.sin(j)*ut*.5,Q+Math.cos(j)*ut*.5,st-.03-R*-.03],r:[-.12,0,-j],b:_t});let lt=Math.sin(j)*ut,Mt=Q+Math.cos(j)*ut;n.add(ft(12),"#30c98a",{p:[lt,Mt,st-.05+R*.03],s:[.085,.11,.02],r:[-.12,0,-j],b:_t}),n.add(ft(10),"#ffc02e",{p:[lt,Mt,st-.035+R*.03],s:[.055,.07,.02],r:[0,0,-j],b:_t}),n.add(ft(10),"#2a3fd0",{p:[lt,Mt,st-.02+R*.03],s:[.034,.045,.02],glow:.4,b:_t})}},none(){}}[e.tail]||(()=>{}))();let jt=u+r*.9;if(({acorn(){n.add(new Ze(.2,18,8,0,he,0,1.5),(R,z,W)=>ie(xt("#7a4a24"),xt("#b0733a"),.5+.5*Math.sin(z*90)*Math.sin(Math.atan2(W-f,R)*14)),{p:[0,jt-.09,f],b:2}),n.add(qe(.018,.024,.1,6),"#6b4327",{p:[0,jt+.14,f],b:2})},fluff(){for(let R of[-.5,0,.5])n.add(ge(.035,.18,6),"#fff0a0",{p:[Math.sin(R)*.05,jt+.08,f],r:[0,0,-R],b:2})},clover(){for(let R=0;R<4;R++)n.add(ft(10),["#3fae3a","#8fe05a"],{p:[r*.3+Math.cos(R*1.57)*.055,jt+.03,f+.1+Math.sin(R*1.57)*.055],s:[.055,.02,.055],r:[.2,0,0],b:2})},lily(){n.add(qe(.17,.17,.02,18),"#2f9a4a",{p:[0,u+r*.78,f-.03],b:2});for(let R=0;R<7;R++)n.add(ft(8),["#ff8fc0","#ffffff"],{p:[Math.cos(R*.9)*.05,u+r*.78+.06,f-.03+Math.sin(R*.9)*.05],s:[.03,.07,.03],r:[Math.sin(R*.9)*.6,0,-Math.cos(R*.9)*.6],b:2})},tree(){n.add(qe(.03,.045,.2,8),"#7a4a28",{p:[0,h+.38,p],b:1});for(let[R,z,W]of[[0,.55,0],[.1,.48,.05],[-.1,.48,-.03]])n.add(vn(Cn(2),.16,3,R*9),["#2f8a34","#9be05a"],{p:[R,h+z,p+W],s:.13,b:1});for(let[R,z]of[[.12,.13],[-.13,.08],[.02,-.13]])n.add(ft(8),"#ff4a3a",{p:[R,h+.46,p+z],s:.035,gloss:1,b:1})},crest(){for(let R of[-.4,0,.4])n.add(un(.008,.16,4),"#1f8f6a",{p:[Math.sin(R)*.09,jt+.09,f],r:[0,0,-R],b:2}),n.add(ft(8),"#ffc02e",{p:[Math.sin(R)*.17,jt+.18,f],s:.03,glow:.5,b:2})},flame(){for(let R of[-.5,0,.5])n.add(ae([[0,jt-.04,f],[Math.sin(R)*.1,jt+.12,f-.04],[Math.sin(R)*.12,jt+.3,f-.12]],z=>.05*(1-z*.85)),"#ffd23f",{glow:1,b:2})}}[e.top]||(()=>{}))(),e.scarf&&(n.add(pe(r*.72,.05,8,24),e.scarf,{p:[0,u-r*.86,f-.02],r:[Math.PI/2,0,0],b:1}),n.add(hy(),e.scarf,{p:[.13,u-r*1.12,f+.2],r:[.1,0,.2],b:1})),e.crown){n.add(qe(.12,.11,.07,14,!0),"#ffd23f",{p:[0,u+r*1.14,f],gloss:1,b:2});for(let R=0;R<5;R++)n.add(ge(.035,.08,4),"#ffd23f",{p:[Math.cos(R*1.257)*.115,u+r*1.14+.07,f+Math.sin(R*1.257)*.115],gloss:1,glow:.2,b:2})}e.hold==="bamboo"&&(n.add(un(.022,.34,7),(R,z)=>Math.sin(R*60)>.92?xt("#3f7f2c"):xt("#8fce4a"),{p:[0,h-.02,p+.36],r:[0,0,1.4],b:1}),n.pair(ft(8),"#5fb03a",{p:[.2,h+.04,p+.36],s:[.07,.012,.03],b:1})),e.hold==="shell"&&n.add(ft(12),["#ffb0a0","#fff0e4"],{p:[0,h+.02,p+.34],s:[.08,.07,.035],b:1}),e.halo&&n.add(pe(r*1,.018,6,40),e.halo,{p:[0,e.face==="whale"?h+.62:u+r*(e.horn?1:1.55),e.face==="whale"?p:f-.12],r:[Math.PI/2-.25,0,0],glow:1.8,b:e.face==="whale"?1:2});let k=h+c[1]*.95;return s&&(n.add(ft(16),["#8f2f2a","#d9553f"],{p:[0,h+c[1]*.86,.02],s:[c[0]*.8,.09,.27],b:1}),n.add(pe(c[0]*1.02,.028,6,26),"#5a3420",{p:[0,h,.05],b:1,s:[1,c[1]/c[0],1]}),n.add(ft(10),"#ffd23f",{p:[0,h+c[1]*.9+.12,.26],s:.05,gloss:1,b:1}),n.add(ft(12),"#7a2824",{p:[0,h+c[1]*.94,-.24],s:[c[0]*.66,.13,.07],b:1})),t={geo:n.geo(!0),bones:x,seat:k,big:s,float:a===0,two:a===2,h:u+r,spec:e},Up.set(i,t),t}var ly=(i,t)=>{let e=ie(xt(i[0]),xt(i[1]),t);return()=>e},Np=(i,t,e)=>{let n=[...ie(i[0],i[1],t),e];return()=>n},hy=()=>un(.04,.12,8);function Gs(i,t=ze){let e=cy(i),n=Yl({geo:()=>e.geo},e.bones,t,e.big?2.4:1.3),s=Math.random()*20,a=Math.random()*6,o=0;return{...n,info:e,id:i,look:0,update(r,c,l=0,h=0){let u=n.bones,f=c+s,p=Ot(l);a+=r*(e.big?6+6.5*l:9+6*l)*(p>.05?1:0);let x=Math.sin(a),g=Math.cos(a);o=Math.max(0,o-r*2);let m=e.bones[1][3];u.body.position.y=m+(e.float?Math.sin(f*1.6)*.07+.1:p>.05?Math.abs(x)*(e.big?.11:.09)*p:Math.sin(f*2.4)*.012)+h*Math.abs(Math.sin(f*7))*.16,u.body.rotation.x=p*x*.1*(e.big?1:.6),u.body.rotation.z=e.float?Math.sin(f)*.06:e.two?x*.14*p:0;let d=1+Math.sin(f*2.4)*.018;if(u.body.scale.set(d,2-d,d),e.two)u.l0.rotation.x=x*.9*p,u.l1.rotation.x=-x*.9*p;else if(e.float)for(let T=0;T<4;T++)u["l"+T].rotation.x=Math.sin(f*2+T)*.15;else{let T=.85*p;u.l0.rotation.x=x*T,u.l1.rotation.x=Math.sin(a+.6)*T,u.l2.rotation.x=-Math.sin(a+.3)*T,u.l3.rotation.x=-Math.sin(a+.9)*T}u.head.rotation.x=-p*x*.07+Math.sin(f*1.1)*.05,u.head.rotation.y=be(u.head.rotation.y,(1-p)*Math.sin(f*.53)*Math.sin(f*.31)*.7,4,r),u.head.rotation.z=(1-p)*Math.sin(f*.77)*.09,u.tail.rotation.y=Math.sin(f*(4+h*8))*.3,u.tail.rotation.x=p*.2;let _=e.spec.wings==="bird"||e.spec.wings==="bat"||e.spec.wings==="moth"?Math.sin(f*(p>.1?10:3.2))*(p>.1?.55:.2):Math.sin(f*9)*.35*Math.max(p*.5,h);u.wL.rotation.z=_,u.wR.rotation.z=-_;let v=Math.max(0,Math.sin(f*1.7)-.93)*4;u.eL.rotation.z=-v*.3-p*.15,u.eR.rotation.z=v*.3+p*.15}}}var Ce,Ma,Sr,Fo,Ju,ba={sound:!0,music:!0,on:!1},wa=ba;function rh(){if(Ce){Ce.state==="suspended"&&Ce.resume().catch(()=>{});return}let i=window.AudioContext||window.webkitAudioContext;if(!i)return;try{Ce=new i}catch{return}let t=Ce.createDynamicsCompressor();t.threshold.value=-16,t.ratio.value=5,Ma=Ce.createGain(),Ma.gain.value=.8,Ma.connect(t).connect(Ce.destination),Fo=Ce.createGain(),Sr=Ce.createGain(),Sr.gain.value=.2,Fo.connect(Ma);let e=Ce.createDelay(1),n=Ce.createGain(),s=Ce.createBiquadFilter();e.delayTime.value=.33,n.gain.value=.34,s.type="lowpass",s.frequency.value=2200,Sr.connect(Ma),Sr.connect(e),e.connect(s).connect(n).connect(e),n.connect(Ma),Ju=Ce.createBuffer(1,Ce.sampleRate,Ce.sampleRate);let a=Ju.getChannelData(0);for(let o=0;o<a.length;o++)a[o]=Math.random()*2-1;ba.on=!0,Ku(),No=Ce.currentTime+.4}function Ku(){Ce&&(Fo.gain.value=ba.sound?1:0,Sr.gain.setTargetAtTime(ba.music?.2:0,Ce.currentTime,.2))}var Fp=i=>{Ce&&(i?Ce.suspend().catch(()=>{}):Ce.resume().catch(()=>{}))},zp=()=>Ce&&ba.sound&&Ce.state==="running";function De(i,t,e=.2,{type:n="sine",to:s,at:a=0,a:o=.004,dest:r=Fo}={}){let c=Ce.currentTime+a,l=Ce.createOscillator(),h=Ce.createGain();l.type=n,l.frequency.setValueAtTime(i,c),s&&l.frequency.exponentialRampToValueAtTime(Math.max(20,s),c+t),h.gain.setValueAtTime(0,c),h.gain.linearRampToValueAtTime(e,c+o),h.gain.exponentialRampToValueAtTime(8e-4,c+t),l.connect(h).connect(r),l.start(c),l.stop(c+t+.02)}function wn(i,t,e,{q:n=1,to:s,type:a="bandpass",at:o=0}={}){let r=Ce.currentTime+o,c=Ce.createBufferSource(),l=Ce.createGain(),h=Ce.createBiquadFilter();c.buffer=Ju,c.loop=!0,h.type=a,h.Q.value=n,h.frequency.setValueAtTime(e,r),s&&h.frequency.exponentialRampToValueAtTime(s,r+i),l.gain.setValueAtTime(t,r),l.gain.exponentialRampToValueAtTime(8e-4,r+i),c.connect(h).connect(l).connect(Fo),c.start(r,At()),c.stop(r+i+.02)}var Bp={chop(i=1,t=0){let e=At.r(.92,1.1)*(1+t*.05);De(190*e,.12,.34*i,{to:75,type:"triangle"}),wn(.07,.4*i,1500*e,{q:1.2,to:700}),De(820*e,.05,.1*i,{type:"square",to:300})},crit(){Bp.chop(1.2),De(1250,.16,.12,{to:1900,type:"triangle"})},swing(i=1){wn(.14,.09*i,700,{to:2200,q:1.5})},crack(){for(let i=0;i<6;i++)wn(.05,.4,At.r(900,2600),{q:2,at:i*.055+At()*.03});De(130,.5,.16,{type:"sawtooth",to:60})},crash(i=1){wn(.7,.55*i,500,{type:"lowpass",to:90}),De(72,.45,.55*i,{to:32});for(let t=0;t<5;t++)wn(.12,.14*i,At.r(1800,5e3),{q:.8,at:t*.07})},pop(i=0){De(420*1.0595**i,.12,.22,{to:900*1.0595**i})},feed(i=0){let t=392*1.122**Math.min(i,12);De(t,.18,.2,{type:"triangle"}),De(t*1.5,.2,.1,{at:.04}),wn(.06,.12,900)},coin(){De(988,.08,.1,{type:"square"}),De(1319,.22,.1,{type:"square",at:.07})},buy(){[523,659,784,1047].forEach((i,t)=>De(i,.22,.14,{type:"triangle",at:t*.06})),wn(.2,.06,6e3,{at:.2})},no(){De(200,.12,.16,{type:"square",to:150}),De(150,.16,.16,{type:"square",at:.1,to:110})},tap(){De(620,.05,.1,{type:"triangle",to:780})},bonk(i=1){De(330,.24,.45*i,{to:95}),De(880,.09,.22*i,{type:"square",to:420}),wn(.06,.4*i,2400)},trap(){wn(.04,.6,3600,{q:3}),De(1900,.16,.2,{type:"square",to:1300}),De(90,.12,.4,{to:50})},alarm(){for(let i=0;i<2;i++)De(740,.09,.16,{type:"square",at:i*.18}),De(988,.09,.16,{type:"square",at:i*.18+.09})},land(i=1){De(110,.1,.16*i,{to:55}),wn(.07,.1*i,500)},step(i=1){wn(.045,.05*i,At.r(500,900),{q:.8})},jump(){De(280,.16,.13,{to:560,type:"triangle"})},evolve(i=0){let t=330*1.03**i;[1,1.25,1.5,2,2.5].forEach((e,n)=>De(t*e,.5,.13,{type:"triangle",at:n*.07})),wn(.6,.09,3e3,{to:9e3})},beat(i){De(110*1.19**i,.35,.4,{to:60}),De(330*1.19**i,.3,.15,{type:"triangle"}),wn(.1,.2,1500+i*500)},hatch(i){wn(.5,.4,1800,{to:6e3}),[[0,4,7],[0,4,7,12],[0,4,7,11,14],[0,5,9,12,16],[0,4,7,12,16,19],[0,3,7,10,14,19,22],[0,4,7,11,14,18,21,26]][i].forEach((e,n)=>{De(392*2**(e/12),.9+i*.15,.13,{type:"triangle",at:n*.085}),De(196*2**(e/12),1+i*.15,.08,{type:"sawtooth",at:n*.085})})},zap(){wn(.3,.6,5e3,{to:300}),De(60,.9,.5,{to:28,at:.05}),wn(1.2,.3,200,{type:"lowpass",at:.08})},gate(){[262,330,392,523,659,784].forEach((i,t)=>De(i,.7,.14,{type:"triangle",at:t*.08})),wn(.9,.14,2e3,{to:8e3})},whoosh(){wn(.5,.25,400,{to:3e3})}},ce=(i,...t)=>{if(zp())try{Bp[i](...t)}catch{}},No=0,$u=0,Zu=0,uy=[[0,2,4,7,9],[0,2,3,7,9],[0,2,5,7,10],[0,3,5,7,10]],fy=[[0,9,5,7],[0,3,10,5],[0,10,5,7],[0,8,3,10]];function Op(i){if(!zp()||!ba.music){Ce&&(No=Ce.currentTime+.2);return}for(Zu=i<0||i<4?0:i===5||i===10?1:i===7||i===9?3:i===11?2:i===8?0:2;No<Ce.currentTime+.25;){let t=$u%32,e=Math.max(0,No-Ce.currentTime),n=fy[Zu][Math.floor($u/8)%4],s=(a,o,r=.9)=>{let c=196*2**((a+n-0)/12);De(c,r,o,{at:e,dest:Sr,a:.003}),De(c*3.01,r*.3,o*.18,{at:e,dest:Sr})};if(t%8===0&&(s(-12,.75,1.8),s(0,.3,1.5)),t%8===4&&s(-5,.4,1.2),At()<(t%2?.26:.6)){let a=uy[Zu],o=Math.floor(At()*10);s(a[o%5]+12*Math.floor(o/5)+12-n,.42*At.r(.6,1))}$u++,No+=.23}}var zo=class{constructor(t,e,n,s){this.scene=t,this.name=n,this.plot=s,this.x=0,this.z=0,this.y=0,this.vx=this.vz=this.vy=0,this.yaw=Math.PI,this.root=new an,this.tilt=new an,this.root.add(this.tilt),t.add(this.root),this.stack=[],this.swing=this.bonk=this.lift=-1,this.stun=0,this.safe=0,this.trapped=0,this.ground=!0,this.spin=0,this.lean=0,this.sq=0,this.sqv=0,this.mount=null,this.axe=0,this.bat=0,this.tool="axe",this.cd=0,this.setLook(e)}setLook(t){this.v&&(this.tilt.remove(this.v.mesh),this.v.geo.dispose()),this.look=t,this.v=ih(t),this.anim=new va(this.v),this.tm=new $t(Uo($n[this.axe].id),ze),this.tm.castShadow=!0,this.v.grip.add(this.tm),this.tilt.add(this.v.mesh),this.setTool(this.tool,!0)}setTool(t,e){!e&&this.tool===t||(this.tool=t,this.tm.geometry=t==="bat"?sh(Ii[this.bat].id):Uo($n[this.axe].id))}setMount(t){this.mount?.id!==t&&(this.mount&&(this.tilt.remove(this.mount.mesh),this.mount=null),t&&(this.mount=Gs(t),this.tilt.add(this.mount.mesh)))}get busy(){return this.stun>0||this.trapped>0}pos(t=0){return new O(this.x,this.y+t,this.z)}seat(){return this.mount?this.mount.info.seat-.5:0}give(t,e){let n=new $t(Hi(t.z),xi(t.m&&Le[t.m]));n.castShadow=!0,n.scale.setScalar(t.g?1.15:.72),this.scene.add(n),n.position.copy(e||this.pos(2.4)),this.stack.push({f:t,m:n,x:n.position.x,y:n.position.y,z:n.position.z,vx:0,vz:0,t:0})}shed(){let t=this.stack.pop();return t&&this.scene.remove(t.m),t}knock(t,e,n){this.stun=1.35+n*.25,this.vx=t*(5+n*3.2),this.vz=e*(5+n*3.2),this.vy=4.6+n*1.3,this.ground=!1,this.spinV=(At()<.5?-1:1)*(7+n*2),this.kd=Math.atan2(t,e),this.swing=this.bonk=this.lift=-1,this.land=0}move(t,e,n,s,a,o,r=11){if(this.safe=Math.max(0,this.safe-t),this.cd=Math.max(0,this.cd-t),this.trapped>0&&(this.trapped-=t,e=n=0,this.vx=this.vz=0),this.stun>0)this.stun-=t,this.ground&&(this.vx=be(this.vx,0,5,t),this.vz=be(this.vz,0,5,t)),this.stun<=0&&(this.safe=2.6,this.spin=0);else{let h=this.ground?r:3.5;this.vx=be(this.vx,e*s,h,t),this.vz=be(this.vz,n*s,h,t)}this.x+=this.vx*t,this.z+=this.vz*t;let c=this.mount?.62:.4;for(let h of a){let u=this.x-h.x,f=this.z-h.z;if(u>2||u<-2||f>2||f<-2)continue;let p=Math.hypot(u,f),x=c+h.r*.95;p<x&&p>1e-4&&(this.x=h.x+u/p*x,this.z=h.z+f/p*x)}if(this.z<0){let h=Math.min(ga.length-1,Math.floor(-this.z/46));for(let u of ga[h]){let f=this.x-u.x,p=this.z-u.z,x=u.r+c;if(Math.abs(f)>x||Math.abs(p)>x)continue;let g=Math.hypot(f,p);g<x&&g>1e-4&&(this.x=u.x+f/g*x,this.z=u.z+p/g*x)}}this.x=Ot(this.x,-Vs+.4,Vs-.4),this.z>0&&dy(this,c),this.z=Ot(this.z,o,98);for(let h of[-4.6,4.6]){let u=Math.round(this.z/46)*46;if(u<=0&&Math.abs(this.z-u)<.95){let f=Vn(u)+h,p=this.x-f,x=this.z-u,g=Math.hypot(p,x);g<.95&&g>.001&&(this.x=f+p/g*.95,this.z=u+x/g*.95)}}let l=Sa(this.x,this.z);this.vy-=24*t,this.y+=this.vy*t,this.y<=l||this.ground&&this.vy<=0&&this.y-l<.45?(!this.ground&&this.vy<-4&&(this.sqv-=Ot(-this.vy*.35,1,4.5),this.landed=-this.vy,this.stun>0&&(this.vy*=-.35)),this.y=l,this.vy<0&&(this.vy=0),this.ground=!0):this.ground=!1}draw(t,e,n={}){let s=Math.hypot(this.vx,this.vz),a=s/8.6,o={speed:this.stun>0?0:Math.min(1.7,a),swing:this.swing,bonk:this.bonk,lift:this.lift,carry:this.stack.length>0&&this.bonk<0&&this.swing<0,stun:this.stun>.35,ride:!!this.mount&&this.stun<=0,air:!this.ground&&this.stun<=0,...n};this.anim.update(t,o),this.sqv+=(-this.sq*190-this.sqv*13)*t,this.sq+=this.sqv*t;let r=Ot(this.sq,-.32,.3);this.root.position.set(this.x,this.y,this.z),this.root.rotation.y=this.yaw,this.root.scale.set(1-r*.5,1+r,1-r*.5);let c=this.seat();if(this.mount?(this.mount.update(t,e,Math.min(1.6,a*.8)),this.mount.mesh.visible=!0,this.v.mesh.position.set(0,be(this.v.mesh.position.y,c+(this.stun>0?0:this.mount.bones.body.position.y-this.mount.info.bones[1][3]),20,t),-.05)):this.v.mesh.position.y=be(this.v.mesh.position.y,0,20,t),this.stun>0){this.ground?this.spin=be(this.spin,Math.round(this.spin/Math.PI-.5)*Math.PI+Math.PI/2,12,t):this.spin+=this.spinV*t;let f=Be(.32,0,this.stun);this.tilt.rotation.x=ne(this.spin,Math.round(this.spin/(Math.PI*2))*Math.PI*2,f),this.tilt.position.y=.42*Math.abs(Math.sin(this.tilt.rotation.x))}else this.tilt.rotation.x=be(hs(this.tilt.rotation.x),Ot(a*.06),14,t),this.tilt.position.y=be(this.tilt.position.y,0,14,t);this.tilt.rotation.z=be(this.tilt.rotation.z,this.stun>0?0:this.lean,8,t);let l=this.x,h=this.z,u=this.y+c+1.98*(1+r)+(this.mount,0);for(let[f,p]of this.stack.entries()){p.t+=t;let x=p.f.g?1.08:.68;u+=x*.5;let g=210/(1+f*.12);p.vx+=((l-p.x)*g-(p.vx-this.vx)*15)*t,p.vz+=((h-p.z)*g-(p.vz-this.vz)*15)*t,p.x+=p.vx*t,p.z+=p.vz*t;let m=.4;p.t>.35&&(p.x=Ot(p.x,l-m,l+m),p.z=Ot(p.z,h-m,h+m)),p.y=p.t<.35?ne(p.y,u,Ot(t*14)):u,p.m.position.set(p.x,p.y,p.z),p.m.rotation.set((p.z-h)*.9,this.yaw+f*.7,-(p.x-l)*.9),l=p.x,h=p.z,u+=x*.46}}};function Sa(i,t){let e=_e(i,t);if(t>0&&Math.abs(Math.abs(i)-21.5)<Gn){for(let n of tn)if(Math.abs(i-n.x)<Gn&&Math.abs(t-n.z)<Gn)return _e(n.x,n.z)+.275}return e}var ah=[];for(let i=0;i<6;i++){let[t,e]=yn(i,0,-7.6),[n,s]=yn(i,0,5.4);ah.push({x:t,z:e,w:1.95,d:3.45},{x:n,z:s,r:1});let a=Gn-.35;for(let[o,r,c,l]of[[0,-a,a,.12],[-a,0,.12,a],[a,0,.12,a],[-(a+4.2)/2,a,(a-4.2)/2,.12],[(a+4.2)/2,a,(a-4.2)/2,.12]]){let[h,u]=yn(i,o,r);ah.push({x:h,z:u,w:l,d:c})}}ah.push({x:li.x,z:li.z,w:2.1,d:2.85},{x:0,z:82,r:2.7});function dy(i,t){for(let e of ah){let n=i.x-e.x,s=i.z-e.z;if(e.r){let a=Math.hypot(n,s),o=e.r+t;a<o&&a>.001&&(i.x=e.x+n/a*o,i.z=e.z+s/a*o)}else{let a=e.w+t-Math.abs(n),o=e.d+t-Math.abs(s);a>0&&o>0&&(a<o?i.x+=Math.sign(n||1)*a:i.z+=Math.sign(s||1)*o)}}}var ju=new Map,py=(i,t)=>{let e=i*4+t;if(!ju.has(e)){let n=[],s=wr(i,t),a=Hi(i,!0),o=a.attributes.position.count,r=[],c=new Ee,l={position:[],normal:[],color:[],aux:[]};s.spots.forEach(([h,u,f],p)=>{let g=p*1.9,m=Math.cos(g),d=Math.sin(g),y=a.attributes.position,_=a.attributes.normal;for(let v=0;v<o;v++){let T=y.getX(v)*.62,A=y.getY(v)*.62,E=y.getZ(v)*.62;l.position.push(h+T*m+E*d,u+A,f-T*d+E*m);let L=_.getX(v),w=_.getZ(v);l.normal.push(L*m+w*d,_.getY(v),-L*d+w*m)}l.color.push(...a.attributes.color.array),l.aux.push(...a.attributes.aux.array);for(let v=0;v<a.index.count;v++)r.push(a.index.getX(v)+p*o)});for(let h in l)c.setAttribute(h,new Qt(l[h],3));c.setIndex(r),ju.set(e,c)}return ju.get(e)};function my(i=0){let t=0;for(let n of Ao)t+=n.w**(1-i*.03);let e=At()*t;for(let n of Ao)if((e-=n.w**(1-i*.03))<0)return n.id;return"dewy"}function kp(i,t,e){let n=[],s=(()=>{let f=new Ne;return f.add(new Ze(1,14,8),["#ffe3ae","#f1c487"],{}),f.geo()})();for(let f=0;f<Ve;f++){let p=xn(50+f),x=14,g=0,m=0;for(;m<x&&g++<900;){let d=gp(f)+p.s(46/2-4),y=Vn(d),_=y+(p()<.5?-1:1)*p.r(4.6,25);if(Math.abs(_)>Vs-3||n.some(K=>K.zone===f&&Math.hypot(K.x-_,K.z-d)<6.6)||ga[f].some(K=>Math.hypot(K.x-_,K.z-d)<K.r+1.6))continue;let v=m%3,T=wr(f,v),A=_e(_,d),E=new an,L=new an,w=p()*he,S=p.r(.92,1.14),I=(K,$=To)=>{let H=new $t(K,$);return H.castShadow=H.receiveShadow=!0,H},U=I(T.stump),G=I(T.top),V=I(py(f,v),ze),N=new $t(s,ze),F=new an;N.visible=!1,L.add(G,V),G.position.y=V.position.y=-He,L.position.y=He,F.add(U,L,N),F.rotation.y=w,E.add(F),E.position.set(_,A,d),E.scale.setScalar(S),i.add(E),n.push({i:n.length,zone:f,x:_,z:d,y:A,a:w,r:T.r*S,G:E,piv:F,stump:U,top:L,crown:G,fr:V,nt:N,sc:S,hp:ye[f].hp,max:ye[f].hp,state:"up",t:0,sh:0,shv:0,sdx:0,sdz:0,mut:null,giant:!1}),a(n[n.length-1],0),m++}}function a(f,p){f.mut=At()<zl*(1+p*.25)?my():null,f.giant=At()<Ou,o(f)}function o(f){f.fr.material=xi(Le[f.mut],!0)}let r=new O,c=new Tn,l=new Tn,h=new O,u={list:n,range:105,setMut(f,p){return f.state!=="up"?!1:(f.mut=p,o(f),!0)},near(f,p,x,g,m=0,d=0){let y=null,_=1e9;for(let v of n){if(v.state!=="up")continue;let T=v.x-f,A=v.z-p,E=Math.hypot(T,A)-v.r;if(E>x)continue;let L=m||d?(T*m+A*d)/(E+v.r+.01):0,w=E-L*1.1;w<_&&(_=w,y=v)}return y},hit(f,p,x,g,m){if(f.state!=="up")return!1;f.hp-=p;let d=f.x-x.x,y=f.z-x.z,_=Math.hypot(d,y)||1;f.shv+=g?1.5:.95,f.sdx=d/_,f.sdz=y/_;let v=ye[f.zone],T=[v.trunk,"#f1cf96","#e2b476"];h.set(f.x-d/_*f.r,f.y+He*f.sc,f.z-y/_*f.r),t.chip(h,m?g?16:9:4,T,{dir:{x:-d/_*.5,z:-y/_*.5},size:.85}),t.dust(h,2,"#ffe9c4",{size:.22,sp:1.4}),h.set(f.x,f.y+3.4*f.sc,f.z),t.chip(h,m?5:2,v.leaf,{leaf:!0,flat:!0,sp:1.6,up:.6,life:2.4,size:1});let A=Ot(1-f.hp/f.max),E=Math.atan2(-d,-y)-f.a;f.nt.visible=!0;let L=f.r*.92;return f.nt.position.set(Math.sin(E)*L/f.sc,He,Math.cos(E)*L/f.sc),f.nt.rotation.y=E,f.nt.scale.set(.2+.16*A,.05+.13*A,.1+.26*A),f.hp<=0?(f.state="fall",f.t=0,f.ang=.02,f.av=.35,f.bounced=0,f.fdx=d/_,f.fdz=y/_,f.mine=m,f.by=x,f.nt.visible=!1,ce("crack"),!0):!1},update(f,p,x){for(let g of n){let m=Math.abs(g.z-p.z)>u.range;if(g.G.visible=!m,!(m&&g.state!=="fall"&&g.state==="up"&&!g.sh))if(g.shv+=(-g.sh*260-g.shv*9)*f,g.sh+=g.shv*f,Math.abs(g.sh)<1e-4&&Math.abs(g.shv)<.001&&(g.sh=g.shv=0),g.state==="up"){if(g.grow<1){g.grow=Math.min(1,g.grow+f*1.1);let d=1-2**(-9*g.grow)*Math.cos(g.grow*9);g.top.scale.setScalar(Math.max(.01,d))}r.set(g.sdz,0,-g.sdx),c.setFromAxisAngle(r,g.sh*.1),l.setFromAxisAngle(r.set(0,1,0),-g.a),g.top.quaternion.copy(l).multiply(c).multiply(l.invert())}else if(g.state==="fall"){g.t+=f,g.av+=5.2*Math.sin(Math.max(.12,g.ang))*f,g.ang+=g.av*f;let d=g.x+g.fdx*3.4*g.sc,y=g.z+g.fdz*3.4*g.sc,_=Math.PI/2-.12-Math.atan2(_e(d,y)-g.y,3.4*g.sc)*.9;if(g.ang>_)if(g.ang=_,g.av>.7){let v=g.bounced===0;if(g.av*=-.3,g.bounced++,v){let T=ye[g.zone];for(let A of[1.2,2.4,3.6])h.set(g.x+g.fdx*A*g.sc,0,g.z+g.fdz*A*g.sc),h.y=_e(h.x,h.z)+.2,t.dust(h,7,"#f0e3cc",{size:.6,sp:3.4,r:.8,life:1.1}),t.chip(h,13,T.leaf,{leaf:!0,flat:!0,sp:4.2,up:4,life:2.6,size:1.15}),t.chip(h,4,T.trunk,{sp:3.5,up:4.5});t.ring({x:d,y:_e(d,y),z:y},"#fff3d0",4.5,.5),e.onCrash(g,d,y)}}else g.av=0;r.set(g.fdz,0,-g.fdx),c.setFromAxisAngle(r,g.ang),l.setFromAxisAngle(r.set(0,1,0),-g.a),g.top.quaternion.copy(l).multiply(c).multiply(l.invert()),g.bounced&&g.t>1.55&&g.av<.05&&(g.state="down",g.t=0),g.t>5&&(g.state="down",g.t=0)}else{g.t+=f;let d=1-Be(0,.35,g.t);g.top.visible=d>.02,d>.02&&g.top.scale.setScalar(d),g.t>(e.onlyOnce?4:13)&&(g.state="up",g.hp=g.max,g.top.visible=!0,g.grow=.01,g.top.scale.setScalar(.01),g.top.quaternion.identity(),a(g,x))}}return n}};return u}function Vp(i,t,e){let n=[],s=new Ci(.5,.78,30).rotateX(-Math.PI/2);return{list:n,make(a,o,r={}){let c=new $t(Hi(a.z),xi(Le[a.m]));c.castShadow=!0;let l=a.g?1.7:.95;c.scale.setScalar(l),c.position.copy(o),i.add(c);let h=new $t(s,new Ei({color:a.m?Le[a.m].c:"#fff3b0",transparent:!0,opacity:0,depthWrite:!1,blending:Fi}));i.add(h);let u={f:a,m:c,g:h,x:o.x,y:o.y,z:o.z,vx:r.x||0,vy:r.y||0,vz:r.z||0,s:l,t:0,wait:r.wait??.45,life:45,spin:At.s(8),claim:r.claim||null};return n.push(u),u},take(a){let o=n.indexOf(a);o<0||(n.splice(o,1),i.remove(a.m,a.g),a.g.material.dispose(),a.dead=!0)},update(a){for(let o=n.length-1;o>=0;o--){let r=n[o];r.t+=a,r.wait-=a,r.life-=a;let c=_e(r.x,r.z)+.5*r.s;r.vy-=19*a,r.x=Ot(r.x+r.vx*a,-Vs+.5,Vs-.5),r.y+=r.vy*a,r.z+=r.vz*a,r.y<c&&(r.vy<-2.4&&(t.dust({x:r.x,y:c-.4*r.s,z:r.z},4,"#eadfc8",{size:.28}),Math.abs(r.z-e.P.z)<25&&ce("land",Ot(-r.vy/9,.3,1.2))),r.y=c,r.vy=Math.abs(r.vy)>1.6?-r.vy*.48:0,r.vx*=.7,r.vz*=.7,r.spin*=.6);let l=Math.abs(r.vx)+Math.abs(r.vz)<.3&&r.vy===0,h=l?Math.sin(r.t*3)*.08+.12:0;r.m.position.set(r.x,r.y+h,r.z),r.m.rotation.y+=a*(l?1.1:r.spin),r.m.rotation.x=be(r.m.rotation.x,0,4,a),r.g.position.set(r.x,c-.5*r.s+.06,r.z),r.g.scale.setScalar(r.s*(1.05+Math.sin(r.t*4)*.12)),r.g.material.opacity=l?.75:0,r.f.m&&At()<a*5&&t.spark(r.m.position,1,Le[r.f.m].c,{sp:1,size:.14,r:.4}),r.life<4&&(r.m.visible=Math.sin(r.life*14)>-.3),r.life<=0&&this.take(r)}}}}var We=(i,t,e)=>new O(i,t,e),gy=["Bramble","Tilda","Pocket","Juniper","Odd Olaf","Marlo","Figgy","Wren","Dumpling","Hazel","Rusty","Pip"],xy=()=>{let i=new Ne;return i.add(pe(.42,.045,6,24),"#6f7885",{p:[0,.05,0],r:[Math.PI/2,0,0],gloss:.8}),i.add(qe(.17,.19,.05,14),"#e0483a",{p:[0,.07,0]}),i.geo()},vy=()=>{let i=new Ne;i.add(pe(.42,.04,6,14,Math.PI),"#aab4c2",{r:[Math.PI/2,0,0],gloss:.9});for(let t=1;t<8;t++){let e=t/8*Math.PI;i.add(ge(.045,.16,4),"#e8eef5",{p:[Math.cos(e)*.42,.07,Math.sin(e)*.42],gloss:.9})}return i.geo()};function Gp({scene:i,cam:t,fx:e,village:n,S:s,hooks:a}){let o=s.look||{skin:ya[1],shirt:vs[0],pants:"#3f5f8f",hat:"beanie",hair:_a[1],hatc:vs[2]};s.look=o;let r=new zo(i,o,"You",0);r.me=!0,r.axe=s.axe,r.bat=s.bat,r.setTool("axe",!0);{let[M,P]=yn(0,2.6,7.8);r.x=M,r.z=P,r.y=Sa(M,P)}r.setMount(yi[s.mount]?.id||null);let c={P:r,S:s,pathX:Vn,onlyOnce:!1,time:0,inp:{mx:0,mz:0,chop:!1,jump:!1,bonk:!1,trap:!1,use:!1},yaw:0,pitch:.36,dist:8.4,near:{},weather:null,wt:75,hatch:null,slow:0,combo:0},l=kp(i,e,c),h=Vp(i,e,c);c.trees=l,c.drops=h;let u=M=>s.ups[M]||0,f=()=>2+u("bag"),p=()=>4+u("pads"),x=()=>3+u("trap")*2;Object.assign(c,{lv:u,bagMax:f,padMax:p,trapMax:x});let g=()=>yi[s.mount],m=()=>[...s.pets].sort((M,P)=>Pi(P)-Pi(M));c.best=m,c.income=()=>m().slice(0,p()).reduce((M,P)=>M+Pi(P),0);let d=c.income(),y=()=>Gl*(r.mount&&g()?.v||1)*(1+u("boots")*.04)*(1-Math.min(.14,r.stack.length*.015)),_=Cp(),v=(M,P)=>{let q=new an,rt=new $t(Lo(P),ze),Y=n.nests[M];return rt.castShadow=rt.receiveShadow=!0,q.add(rt),q.position.set(Y.x,Y.y-.06,Y.z),q.rotation.y=tn[M].ry,i.add(q),{g:q,m:rt,w:0,wv:0,sq:0,sqv:0,s:P,set(ht,Ft){this.s=ht,rt.geometry=Lo(ht),rt.material=xi(Ft&&Le[Ft])}}},T=v(0,s.egg.s);T.g.add(_);let A=()=>s.egg.m[0];T.set(s.egg.s,A()),c.egg=T;let E=n.nests[0],L=[];function w(M){let P=m().slice(0,p());for(let q=0;q<Math.max(P.length,L.length);q++){let rt=P[q],Y=L[q],ht=rt&&rt.k+rt.m.join()+rt.g;if(Y&&Y.k===ht){Y.p=rt;continue}if(Y&&(i.remove(Y.c.mesh),Y.c.mesh.skeleton.dispose()),!rt){L[q]=null;continue}let Ft=Gs(rt.k,xi(rt.m[0]&&Le[rt.m[0]])),[ee,Ct]=yn(0,...Do[q]),Bt=rt.g?1.55:1.12;Ft.mesh.position.set(ee,_e(tn[0].x,tn[0].z)+.45,Ct),Ft.mesh.rotation.y=tn[0].ry,Ft.mesh.scale.setScalar(Bt),i.add(Ft.mesh),L[q]={k:ht,p:rt,c:Ft,sc:Bt,x:ee,z:Ct,happy:M?1.6:0,t:At()*4}}L.length=P.length,d=c.income(),a.hud()}c.layPets=w;let S=M=>({axe:s.axe,zone:s.zone,pets:s.pets.length+0,dex:s.dex.length,mounts:s.mounts,...s.st})[M]??0;c.val=S;function I(){let M=Bs[s.goal];M&&(S(M.stat)>=M.n&&(s.goal++,s.cash+=M.cash,a.goal(M),ce("buy"),e.spark(r.pos(1.6),22,["#ffd23f","#fff6c0","#8fe05a"],{sp:5}),setTimeout(I,900)),a.hud())}let U=(M,P=1)=>{s.st[M]+=P,I()};function G(M,P){for(s.str+=M;s.zone<Ve-1&&s.str>=ye[s.zone+1].req;)V(s.zone+1);P&&e.text(P,"+"+Oe(M),"str",.8)}function V(M){s.zone=M,n.gates[M].open=!0,n.board(M,!0),ce("gate"),a.big(ye[M].name+" is open","You are strong enough. New trees, better fruit.",ye[M].leaf[1]),e.shake=.35,I()}n.gates.forEach((M,P)=>{M.open=P<=s.zone,M.w.visible=!M.open,M.w.material.uniforms.a.value=M.open?0:1,n.board(P,M.open)});let N=[...gy].sort(()=>At()-.5),F=[];for(let M=1;M<6;M++){let P=new zo(i,{skin:ya[(M*2+1)%6],shirt:vs[(M*3+1)%8],pants:["#5a4634","#39543a","#5b3f6b","#2f4a5f","#6b3a34"][M-1],hat:nh[M%6],hair:_a[M*5%6],hatc:Ql[M]},N[M],M),[q,rt]=yn(M,2,7);P.x=q,P.z=rt,P.y=Sa(q,rt),P.st="idle",P.wait=1+M*2.2,P.eggS=At.i(3),P.eggF=0,P.pets=[],P.egg=v(M,P.eggS),P.tag=a.tag(P.name,Ql[M]),F.push(P);let Y=1+At.i(3);for(let ht=0;ht<Y;ht++)K(P)}c.bots=F,n.names(["Your Grove",...F.map(M=>M.name+(/s$/.test(M.name)?"' Grove":"'s Grove"))]);function K(M){let P=la(Math.min(15,s.zone+1+At.i(3))),q=At(),rt=0;for(;rt<6&&(q-=P[rt])>0;)rt++;let Y=At.pick(vr.filter(oe=>oe.r===rt));if(M.pets.length>=7){let oe=M.pets.shift();i.remove(oe.mesh),oe.mesh.skeleton.dispose()}let ht=Gs(Y.id),Ft=M.pets.map(oe=>oe.pad),ee=[0,1,2,3,4,5,6].find(oe=>!Ft.includes(oe)),[Ct,Bt]=yn(M.plot,...Do[ee]);return ht.pad=ee,ht.mesh.position.set(Ct,_e(tn[M.plot].x,tn[M.plot].z)+.45,Bt),ht.mesh.rotation.y=tn[M.plot].ry,ht.mesh.scale.setScalar(1.1),i.add(ht.mesh),M.pets.push(ht),Y}let $=40,H={b:null,t:0};c.threat=H;function dt(M,P,q,rt,Y,ht=.4){let Ft=P-M.x,ee=q-M.z,Ct=Math.hypot(Ft,ee),Bt=Ft/(Ct||1),oe=ee/(Ct||1);if(Ct>ht){for(let Kn of l.list){let jn=Kn.x-M.x,en=Kn.z-M.z;if(Math.abs(jn)>3||Math.abs(en)>3||Kn===M.tree)continue;let zn=Math.hypot(jn,en);if((jn*Bt+en*oe)/(zn||1)>.5&&zn<2.8){let qi=jn*oe-en*Bt>0?1:-1;Bt+=oe*-qi*.9*-1*(1-zn/3)*-1,oe+=Bt*qi*.9*(1-zn/3)*-1}}let Rn=Math.hypot(Bt,oe)||1;Bt/=Rn,oe/=Rn,M.yaw=us(M.yaw,Math.atan2(Bt,oe),9,rt)}let Fn=Ct>ht?1:0;return M.move(rt,Bt*Fn,oe*Fn,Y,l.list,-Ve*46+2),Ct}function bt(M,P,q){let[rt,Y]=yn(M.plot,0,12),[ht,Ft]=yn(M.plot,0,7.4);if(M.z<3){let Ct=Math.min(4,M.z+9);return dt(M,Ot(M.z<-4?Vn(Ct)+M.off*.5:rt*.35,-9,9),Ct,P,q,.1),99}return!(Math.abs(M.x-tn[M.plot].x)<11)&&Math.abs(M.z-Y)>2.2?(dt(M,Math.sign(rt)*5,Y,P,q,.1),99):dt(M,ht,Ft,P,q,.5)}function Vt(M,P,q,rt,Y){let ht=tn[M.plot],[Ft,ee]=yn(M.plot,0,13.5);if(M.z>0&&Math.abs(M.x)>9.6&&Math.abs(M.z-ht.z)<11)return dt(M,Ft,ee,P,q,.3);if(M.z>2)return dt(M,Ot(M.x,-4,4),Math.max(0,M.z-8),P,q,.1);if(M.z-Y>12){let Ct=M.z-7;return dt(M,Vn(Ct)+M.off,Ct,P,q,.1)}return dt(M,rt,Y,P,q,.1)}function Zt(M,P,q,rt,Y){let ht=Math.min(P,M.stack.length);for(let Ft=0;Ft<ht;Ft++){let ee=M.shed();h.make(ee.f,ee.m.position,{x:q*2.5+At.s(3),y:5+At()*3,z:rt*2.5+At.s(3),wait:.75,claim:Y})}return M.me&&a.hud(),ht}function Yt(M,P,q){let rt=P.x-M.x,Y=P.z-M.z,ht=Math.hypot(rt,Y)||1;P.knock(rt/ht,Y/ht,q),P.trapped=0;let Ft=Zt(P,P.me?Math.ceil(P.stack.length/2):99,rt/ht,Y/ht,M.me?null:M),ee=P.pos(1.5);return e.ring(P.pos(.2),"#fff6c0",3.2,.4,.5),e.spark(ee,16,["#fff3a8","#ffffff","#ffb21e"],{sp:7,size:.26}),e.dust(P.pos(.2),6,"#eadfc8",{sp:3}),M.me||P.me?(e.text(ee,"BONK!","bonk",.9),ce("bonk"),e.shake=M.me?.55:.8,c.slow=.09):Je(P.x,P.z,r.x,r.z)<25&&ce("bonk",.4),Ft}function fe(M,P){let q=Gl*(s.zone>3?1.12:.92)*(M.fast||1);if(M.t=(M.t||0)+P,M.act=M.act||0,M.busy){M.move(P,0,0,0,l.list,-Ve*46+2),M.st==="hunt"&&Q(M);return}if(M.swing>=0){let Y=M.swing;if(M.swing+=P/.62,Y<.5&&M.swing>=.5&&M.tree?.state==="up"){let ht=M.tree;if(Je(M.x,M.z,ht.x,ht.z)<3.4){let Ft=Je(M.x,M.z,r.x,r.z);Ft<28&&ce("chop",.35*(1-Ft/30)),l.hit(ht,ht.max*.17,M,!1,!1)&&(M.st="loot",M.t=0)}}M.swing>=1&&(M.swing=-1)}if(M.bonk>=0){let Y=M.bonk;M.bonk+=P/.55;let ht=M.mark;ht&&!ht.busy&&(M.yaw=us(M.yaw,Math.atan2(ht.x-M.x,ht.z-M.z),6,P)),Y<.5&&M.bonk>=.5&&ht&&!ht.busy&&ht.safe<=0&&Je(M.x,M.z,ht.x,ht.z)<2.7&&ht.z<.5&&(Yt(M,ht,.8),M.st="loot",M.t=0,M.greedy=1,ht.me&&(a.toast(`${M.name} bonked you! Bonk back or grab your fruit.`,"bad"),Q(M,!0))),M.bonk>=1&&(M.bonk=-1,M.st==="hunt"&&(M.st="tired",M.t=0,Q(M)))}let rt=(Y,ht)=>Je(M.x,M.z,Y,ht);switch(M.st){case"idle":M.setTool("axe"),dt(M,M.x,M.z,P,0,1),(M.wait-=P)<0&&(M.zone=Ot(s.zone+At.pick([0,0,-1,-1,-2,1]),0,Ve-1),s.st.fed<2&&(M.zone=0),M.off=At.s(3),M.tree=At.pick(l.list.filter(Y=>Y.zone===M.zone&&Y.state==="up"&&!F.some(ht=>ht.tree===Y)))||null,M.st=M.tree?"go":"idle",M.wait=2,M.need=1+At.i(Math.min(4,1+s.zone)));break;case"go":{let Y=M.tree;if(!Y||Y.state!=="up"){M.tree=l.list.filter(ht=>ht.zone===M.zone&&ht.state==="up"&&!F.some(Ft=>Ft.tree===ht)).sort((ht,Ft)=>rt(ht.x,ht.z)-rt(Ft.x,Ft.z))[0]||null,M.tree||(M.st=M.stack.length?"home":"idle",M.wait=3);break}Vt(M,P,q,Y.x,Y.z),rt(Y.x,Y.z)<Y.r+1.35&&(M.st="chop",M.t=0);break}case"chop":{let Y=M.tree;if(dt(M,M.x,M.z,P,0,1),!Y||Y.state!=="up"||M.t>14){M.st=Y?.state==="fall"?"loot":"go",M.t=0;break}M.yaw=us(M.yaw,Math.atan2(Y.x-M.x,Y.z-M.z),10,P),M.swing<0&&(M.swing=0);break}case"loot":{let Y=h.list.filter(ht=>ht.wait<.3&&(ht.claim===M||rt(ht.x,ht.z)<9)).sort((ht,Ft)=>rt(ht.x,ht.z)-rt(Ft.x,Ft.z))[0];Y?(dt(M,Y.x,Y.z,P,q,.3),rt(Y.x,Y.z)<1.3&&Y.wait<=0&&(M.give(Y.f,Y.m.position),h.take(Y),M.t=0,M.greedy&&(M.t=3.2))):dt(M,M.x,M.z,P,0,1),M.t>3.4&&(M.stack.length>=(M.need||1)||M.greedy||M.stack.length&&At()<.3?M.st="home":(M.tree=null,M.st=M.stack.length||s.st.fed>1?"go":"idle",M.wait=3),M.greedy=0,M.t=0,M.off=At.s(3));break}case"home":{bt(M,P,q*.93)<1.2&&(M.st="feed",M.t=0),!M.stack.length&&M.z<0&&(M.st="go",M.tree=null),s.zone>1&&!M.trapDone&&M.z<-30&&At()<P*.02&&_t.filter(ht=>!ht.mine).length<3&&(M.trapDone=1,jt(M));break}case"feed":if(dt(M,M.x,M.z,P,0,1),M.yaw=us(M.yaw,Math.atan2(n.nests[M.plot].x-M.x,n.nests[M.plot].z-M.z),8,P),M.t>.35){M.t=0;let Y=M.shed();if(Y)k.push({m:null,f:Y.f,a:Y.m.position.clone(),b:We(n.nests[M.plot].x,n.nests[M.plot].y+.7,n.nests[M.plot].z),t:0,bot:M});else{if(M.trapDone=0,M.eggS>3+s.zone&&At()<.6){let ht=K(M);M.egg.set(M.eggS=0),ht.r>1&&a.feed(`${M.name} hatched a ${hn[ht.r].name} ${ht.name}`,hn[ht.r].c)}M.st="idle",M.wait=2+At()*7}}break;case"hunt":{let Y=M.mark;if(M.setTool("bat"),!Y||!Y.stack.length||Y.busy||Y.z>-.5||M.t>15){Q(M),M.st="tired",M.t=0;break}let ht=rt(Y.x,Y.z),Ft=Ot(ht/12,0,.7);if(M.t<1.1){M.move(P,0,0,0,l.list,-Ve*46+2),M.yaw=us(M.yaw,Math.atan2(Y.x-M.x,Y.z-M.z),12,P);break}M.bonk<0?(dt(M,Y.x+Y.vx*Ft,Y.z+Y.vz*Ft,P,Math.max(q,(Y.me?y():q)*1.09),.6),ht<2.1&&Y.safe<=0&&(M.bonk=0,ce("swing",.8))):M.move(P,Math.sin(M.yaw)*.55,Math.cos(M.yaw)*.55,q,l.list,-Ve*46+2);break}case"tired":dt(M,M.x,M.z,P,0,1),M.setTool("axe"),M.t>1.8&&(M.st=M.stack.length?"home":"go",M.t=0);break}}function Q(M,P){H.b===M&&(H.b=null,$=P?At.r(38,60):At.r(24,42),a.threat(null)),M.mark=null,M.st==="hunt"&&!M.busy&&(M.st="tired")}function st(M){if(s.st.fed<3||H.b||r.busy||!r.stack.length||r.z>-14||c.hatch||($-=M*(1+r.stack.length*.12),$>0))return;let P=F.filter(rt=>!rt.busy&&rt.stack.length<2&&["idle","go","chop","home","tired"].includes(rt.st)),q=P.filter(rt=>Je(rt.x,rt.z,r.x,r.z)<34&&Je(rt.x,rt.z,r.x,r.z)>8&&rt.z<0).sort((rt,Y)=>Je(rt.x,rt.z,r.x,r.z)-Je(Y.x,Y.z,r.x,r.z))[0];if(!q&&P.length){q=At.pick(P);let rt=Ot(r.z+(At()<.6?21:-21),-Ve*46+6,-3);q.x=Vn(rt)+At.s(8),q.z=rt,q.y=_e(q.x,q.z),q.stack.length&&Zt(q,9,0,0)}q&&(q.st="hunt",q.t=0,q.mark=r,q.swing=-1,q.vy=5,q.ground=!1,e.text(q.pos(2.8),"!","bonk",1.1),H.b=q,$=60,ce("alarm"),a.threat(q),s.seen.hunt||(s.seen.hunt=1,a.toast(`${q.name} wants your fruit! Bonk first, or run for the village.`,"bad")))}let _t=[],vt=xy(),zt=vy();function jt(M){let P=new an,q=new $t(vt,ze),rt=new $t(zt,ze),Y=new $t(zt,ze);Y.rotation.y=Math.PI;for(let ee of[q,rt,Y])ee.castShadow=!0,P.add(ee);let ht=M.x-Math.sin(M.yaw)*.9,Ft=M.z-Math.cos(M.yaw)*.9;P.position.set(ht,_e(ht,Ft),Ft),i.add(P),_t.push({g:P,j1:rt,j2:Y,x:ht,z:Ft,a:M,mine:M.me,t:0,shut:0,life:M.me?120:60}),e.dust(P.position,5)}function Re(M){for(let P=_t.length-1;P>=0;P--){let q=_t[P];if(q.t+=M,q.life-=M,!q.shut&&q.t>.9){for(let Y of[r,...F])if(Y!==q.a&&!Y.busy&&Y.safe<=0&&Y.ground&&Je(Y.x,Y.z,q.x,q.z)<.7){q.shut=.001,q.life=3,Y.trapped=Y.me?2.2:4.5,Y.x=q.x,Y.z=q.z,Y.swing=Y.bonk=-1;let ht=Zt(Y,Y.me?1:99,0,0,null);ce("trap"),e.spark(Y.pos(.4),10,"#ffffff",{sp:4}),Y.me?(e.shake=.5,a.toast("Caught in a bear trap!","bad"),H.b&&(H.b.t+=4)):(H.b===Y&&Q(Y),q.mine&&(a.toast(`Your trap caught ${Y.name}`+(ht?" and shook loose some fruit!":"!"),"good"),s.st.bonks++,I()));break}}q.shut&&(q.shut=Math.min(1,q.shut+M*9));let rt=q.shut?1.35*q.shut:0;q.j1.rotation.x=-rt,q.j2.rotation.x=-rt,q.life<=0&&(i.remove(q.g),_t.splice(P,1))}}let k=[],R=0,z=0;function W(M){for(let P=k.length-1;P>=0;P--){let q=k[P];q.m||(q.m=new $t(Hi(q.f.z),xi(q.f.m&&Le[q.f.m])),q.m.castShadow=!0,i.add(q.m)),q.t+=M*2.6;let rt=Math.min(1,q.t);if(q.m.position.lerpVectors(q.a,q.b,rt),q.m.position.y+=Math.sin(rt*Math.PI)*1.7,q.m.scale.setScalar((q.f.g?1.1:.7)*(1-rt*rt*.75)),q.m.rotation.x+=M*9,rt>=1){i.remove(q.m),k.splice(P,1);let Y=q.bot?q.bot.egg:T;Y.sqv-=3.2,Y.wv+=At.s(3),e.chip(q.b,q.bot?4:9,ye[q.f.z].c,{sp:2.4,size:.6}),q.bot?(q.bot.eggF++,q.bot.eggF>1+q.bot.eggS*.4&&(q.bot.eggF=0,q.bot.eggS=Math.min(15,q.bot.eggS+1),q.bot.egg.set(q.bot.eggS))):j(q.f)}}}function j(M){let P=Gu(M);s.egg.f+=P,ce("feed",z++),e.text(We(E.x,E.y+1.7,E.z),"+"+Oe(P)+" food",M.m?"mut":"food",1),M.g&&(s.egg.g=1),M.m&&(s.st.mutFed++,s.egg.m.includes(M.m)||(s.egg.m.push(M.m),s.egg.m.sort((rt,Y)=>Le[Y].x-Le[rt].x),s.egg.m.length=Math.min(3,s.egg.m.length),T.set(s.egg.s,A()),e.spark(We(E.x,E.y+.7,E.z),26,Le[M.m].c,{sp:5,size:.24}),a.toast(`Your egg is now ${Le[M.m].name}: pet earns x${Le[M.m].x}`,"good"))),s.st.fed++;let q=0;for(;s.egg.s<15&&s.egg.f>=Vi[s.egg.s].need;)s.egg.f-=Vi[s.egg.s].need,s.egg.s++,q=1;q&&ut(),I(),a.nest(!0)}function ut(){s.st.bestEgg=Math.max(s.st.bestEgg,s.egg.s),T.set(s.egg.s,A()),T.sqv+=6;let M=We(E.x,E.y,E.z);ce("evolve",s.egg.s),e.ring(M,"#fff3b0",5,.7,.3),e.ring(M,"#ffffff",3,.5,.8),e.spark(We(E.x,E.y+.7,E.z),40,["#fff6c0","#ffd23f","#ffffff"],{sp:6,size:.26}),e.beam(0,M,"#ffe9a0",.9,9,1.2),c.beamT=.8,e.shake=.3,a.toast(`${Vi[s.egg.s].name}!`+(s.egg.s===1?" You can hatch it now, or keep feeding for better odds.":""),"good")}let lt=[],Mt=(()=>{let M=[];for(let P=0;P<6;P++)M.push(new Ze(.54,7,5,P*1.047,1,.5+P%2*.9,1));return M})();c.startHatch=()=>{if(c.hatch||s.egg.s<1)return;let M=la(s.egg.s,u("luck")),P=At(),q=0;for(;q<6&&(P-=M[q])>0;)q++;for(;!M[q];)q--;let rt=At.pick(vr.filter(Ft=>Ft.r===q)),Y={k:rt.id,m:[...s.egg.m],g:s.egg.g&&At()<.45?1:0},ht=!s.dex.includes(rt.id);c.hatch={t:0,r:q,pet:Y,isNew:ht,stage:0,col:hn[0].c,open:!1,done:!1,from:s.egg.s},s.pets.push(Y),ht&&s.dex.push(rt.id),s.st.hatched++,s.st.bestRar=Math.max(s.st.bestRar,q),s.egg={s:0,f:0,m:[],g:0},a.save(),r.swing=r.bonk=r.lift=-1,r.vx=r.vz=0;{let[Ft,ee]=yn(0,jl[0]+2.1,jl[1]-.9);r.x=Ft,r.z=ee,r.yaw=Math.atan2(E.x-Ft,E.z-ee)+.5}a.cine(!0),ce("whoosh")},c.skipHatch=()=>{let M=c.hatch;M&&(!M.open&&M.t>.5?M.t=Math.max(M.t,M.end||0):M.open&&M.t>M.end+.9&&(M.done=!0))};function Wt(M){let P=c.hatch;P.t+=M;let q=.85,rt=2+P.r;P.end=.9+rt*q;let Y=We(E.x,E.y,E.z);if(X.st.dim=be(X.st.dim,P.open?.5:.85,4,M),P.open){let ht=P.t-P.end,Ft=(P.pet.g?1.7:1.25)*(1-2**(-8*ht)*Math.cos(ht*8));P.c.mesh.scale.setScalar(Math.max(.01,Ft)),P.c.mesh.position.y=Y.y+.05+Math.abs(Math.sin(Math.min(ht,.7)*4.5))*1.1*(ht<.7?1:0),P.c.mesh.rotation.y=tn[0].ry+Math.sin(ht*1.2)*.35,P.c.update(M,c.time,0,ht>.8?.8:0),e.beam(1,Y,hn[P.r].c,1.3+P.r*.12,14,.16+P.r*.09+.05*Math.sin(ht*5)),P.r>2&&At()<M*22&&e.spark(We(Y.x+At.s(1.6),Y.y+At.r(0,2),Y.z+At.s(1.6)),1,[hn[P.r].c],{sp:.6,up:2,grav:-1}),P.done&&(e.beam(1,Y,"#fff",1,1,0),i.remove(P.c.mesh),P.c.mesh.skeleton.dispose(),c.hatch=null,T.g.visible=!0,T.set(0),T.sq=-.9,a.cine(!1),w(!0),I(),a.nest(!0),ce("pop"))}else{if(Math.floor((P.t-.6)/q)>=P.stage&&P.stage<rt){P.stage++;let Ft=Math.min(P.r,P.stage-1-(P.stage>rt-1?1:0));P.col=hn[Ot(Ft,0,6)].c,ce("beat",P.stage),e.ring(Y,P.col,2.5+P.stage*.7,.55,.2),e.spark(We(Y.x,Y.y+.7,Y.z),8+P.stage*5,[P.col,"#ffffff"],{sp:3+P.stage*.6}),e.shake=.12+P.stage*.06,T.wv+=(P.stage%2?1:-1)*(4+P.stage),T.sqv+=3,e.chip(We(Y.x,Y.y+.7,Y.z),5,"#fff6e2",{size:.5})}if(_.setLevel(Ot((P.t-.6)/(rt*q))),_.material.color.set(P.col).multiplyScalar(2.2),T.wv+=Math.sin(P.t*34)*(.12+P.t*.09),e.beam(1,Y,P.col,.55+P.stage*.14,12,.12+P.stage*.1),P.t>=P.end){P.open=!0;let Ft=hn[P.r].c;_.setLevel(0),T.g.visible=!1,ce("hatch",P.r),e.calm(),e.shake=.5+P.r*.12,a.flash(.75),e.ring(Y,Ft,6+P.r,.8,.5),e.ring(Y,"#ffffff",4,.6,.7),e.spark(We(Y.x,Y.y+.7,Y.z),60+P.r*22,[Ft,"#ffffff","#fff3b0"],{sp:7+P.r,size:.28,life:1.5});for(let Ct=0;Ct<12;Ct++){let Bt=new $t(Mt[Ct%6],new gi({color:["#fff6e2","#f3dcb8"][Ct%2],side:Qe,roughness:.6}));Bt.castShadow=!0,Bt.position.set(Y.x,Y.y+.6,Y.z),Bt.scale.setScalar(At.r(.5,.9)),i.add(Bt);let oe=Ct/12*he;lt.push({m:Bt,vx:Math.cos(oe)*At.r(2,5),vy:At.r(4,8),vz:Math.sin(oe)*At.r(2,5),wx:At.s(12),wy:At.s(12),t:2.6})}let ee=Gs(P.pet.k,xi(P.pet.m[0]&&Le[P.pet.m[0]]));ee.mesh.position.set(Y.x,Y.y+.05,Y.z),ee.mesh.rotation.y=tn[0].ry,i.add(ee.mesh),P.c=ee,a.reveal(P)}}}let J={rain:["#a9d4ff",.5,[2,-17,0],[.012,.34],2],snow:["#ffffff",.9,[1,-1.8,.4],[.06,.06],0],storm:["#b9ccff",.55,[5,-20,0],[.012,.4],2],golden:["#ffd98a",1,[.5,.4,.2],[.09,.09],1],meteor:["#c9b8ff",1,[-.4,-.5,.2],[.08,.08],1]},C=0,b=0,B=[];c.setWeather=M=>{c.weather=Bl.find(P=>P.id===M)||null,c.wt=c.weather?55:At.r(110,170),a.weather(c.weather)};function tt(M){c.wt-=M,c.wt<0&&c.setWeather(c.weather||s.st.fed<3?null:At.pick(Bl).id);let P=c.weather;C=be(C,P?1:0,1.4,M);let q=e.wea.u;if(P){let[rt,Y,ht,Ft,ee]=J[P.id];q.c.value.set(rt),q.v.value.set(...ht),q.sz.value.set(...Ft),q.kind.value=ee,q.a.value=Y*C}else q.a.value=q.a.value*(1-M*2);if(e.wea.m.visible=C>.02,X.st.storm=be(X.st.storm,P?.id==="storm"?1:P?.id==="rain"?.5:0,1.2,M),c.hatch||(X.st.dim=be(X.st.dim,P?.id==="meteor"?.5:0,1.2,M)),Me.uWind.value=be(Me.uWind.value,P?.id==="storm"?2.6:P?.id==="rain"?1.6:1,1,M),Me.uFlash.value*=Math.exp(-M*7),!!P&&(b-=M,b<0)){b=P.id==="meteor"?3.4:P.id==="storm"?5:3;let rt=l.list.filter(ht=>ht.state==="up"&&!ht.mut&&Math.abs(ht.z-r.z)<40&&ht.zone<=s.zone),Y=rt.length&&At.pick(rt);if(!Y)return;if(P.id==="storm"){Me.uFlash.value=.9,ce("zap");let ht=We(Y.x,Y.y,Y.z);e.beam(2,ht,"#cfe0ff",.22,26,5),c.beam2=.16,e.spark(We(Y.x,Y.y+3,Y.z),36,["#fff04a","#ffffff","#8fd0ff"],{sp:7}),e.ring(ht,"#fff9c0",5,.5),e.shake=.35,l.setMut(Y,P.mut)}else if(P.id==="meteor"){let ht=new $t(Hi(11),ze);i.add(ht),B.push({m:ht,t:0,tr:Y})}else At()<.75&&(l.setMut(Y,P.mut),e.spark(We(Y.x,Y.y+3,Y.z),20,Le[P.mut].c,{sp:3.4,r:1.2}))}}function ot(M){for(let P=B.length-1;P>=0;P--){let q=B[P];q.t+=M/1.1;let rt=Math.min(1,q.t),Y=q.tr;q.m.position.set(Y.x+(1-rt)*22,Y.y+3.6+(1-rt)*30,Y.z-(1-rt)*12),q.m.rotation.x+=M*9,q.m.scale.setScalar(.8),e.spark(q.m.position,2,["#c9b8ff","#fff3a8"],{sp:.7,size:.4,grav:0}),rt>=1&&(i.remove(q.m),B.splice(P,1),l.setMut(Y,"star"),e.spark(We(Y.x,Y.y+3.4,Y.z),46,["#8f7bff","#fff3a8","#ffffff"],{sp:7,size:.26}),e.ring(We(Y.x,Y.y,Y.z),"#b9a8ff",6,.6),ce("crash",.6),e.shake=.3)}}c.onCrash=(M,P,q)=>{let rt=Je(P,q,r.x,r.z);ce("crash",Ot(1.1-rt/45,.05,1)),rt<22&&(e.shake=(M.mine?.7:.4)*(1-rt/30));let Y=M.mut||!M.mine?1:1+(At()<.06?1:0);for(let ht=0;ht<Y;ht++)h.make({z:M.zone,m:M.mut,g:M.giant?1:0},We(P,_e(P,q)+1.3,q),{x:-M.fdx*(M.mine?2.6:1.2)+At.s(1),y:6.5,z:-M.fdz*(M.mine?2.6:1.2)+At.s(1),claim:M.mine?null:M.by});M.mine&&(M.giant&&a.toast("A giant "+ye[M.zone].fruit+"!","good"),U("felled"));for(let ht of F)if(!ht.busy&&ht.safe<=0&&M.mine){let Ft=ht.x-M.x,ee=ht.z-M.z,Ct=Ft*M.fdx+ee*M.fdz;Ct>.4&&Ct<5.4*M.sc&&Math.abs(Ft*M.fdz-ee*M.fdx)<1.3&&(ht.knock(M.fdz,-M.fdx,1),Zt(ht,99,0,0),e.text(ht.pos(1.8),"TIMBER!","bonk",1),ce("bonk"),U("bonks"),H.b===ht&&Q(ht))}c.falling=null};function nt(){let M=c.target;if(!M||M.state!=="up")return;let P=At()<.12,q=Vu(s.str)*(P?2:1),rt=M.zone,Y=kl(rt,$n[s.axe],r.mount&&g());c.combo++,ce(P?"crit":"chop",1,Math.min(6,c.combo)),P&&(c.slow=.05,e.text(We(M.x,M.y+3.4,M.z),"Crit!","crit",.7),e.ring(We(r.x+(M.x-r.x)*.6,M.y+.9,r.z+(M.z-r.z)*.6),"#fff3b0",1.5,.25,0)),e.shake=P?.3:.14,G(Y,We((r.x+M.x)/2,r.y+2.2,(r.z+M.z)/2)),l.hit(M,q,{x:r.x,z:r.z},P,!0)&&(c.combo=0,c.slow=.1,c.falling=M,c.fallT=0),a.treebar(M)}function Et(){let M=kl(s.zone,$n[s.axe],r.mount&&g())*1.15;G(M,r.pos(2.4)),ce("chop",.5),r.sqv-=2,e.dust(r.pos(.1),3)}function mt(){if(r.busy||r.cd>0||r.bonk>=0)return;let M=Ii[s.bat];r.setTool("bat"),r.bonk=0,r.swing=r.lift=-1,r.cd=M.cd,ce("swing",1.4);let P=null,q=M.reach+1.4;for(let rt of F){let Y=Je(rt.x,rt.z,r.x,r.z);Y<q&&rt.stun<=0&&(q=Y,P=rt)}P&&(r.yaw=Math.atan2(P.x-r.x,P.z-r.z)),c.prey=P}c.doTrap=()=>{if(!(r.busy||c.hatch)){if(s.traps<1){a.toast("No traps left. Buy more in the shop.","bad"),ce("no");return}if(r.z>-1){a.toast("Traps only work out in the forest.","bad");return}s.traps--,jt(r),ce("tap"),a.hud()}},c.travel=M=>{if(r.stack.length)return a.toast("You must run fruit home on foot.","bad"),ce("no"),!1;if(c.hatch||r.busy)return!1;if(a.flash(1),ce("whoosh"),M<0){let[P,q]=yn(0,0,9);r.x=P+0,r.z=q}else r.z=-M*46-12,r.x=Vn(r.z);return r.vx=r.vz=0,r.y=Sa(r.x,r.z),r.yaw=Math.PI,c.yaw=0,c.snap=1,e.ring(r.pos(0),"#ffffff",3),!0},c.buy=(M,P)=>{let q={axe:$n,bat:Ii,mount:yi},rt;if(M==="up"?rt=ha(Ol[P],u(P)):M==="trap"?rt=Eo(s.zone):rt=q[M][P].cost,s.cash<rt)return ce("no"),!1;if(M==="up"){if(u(P)>=Ol[P].max)return!1;s.ups[P]=u(P)+1}else if(M==="trap"){if(s.traps>=x())return ce("no"),!1;s.traps++}else M==="axe"?(s.axe=r.axe=P,r.setTool("axe",!0)):M==="bat"?(s.bat=r.bat=P,r.setTool("bat",!0)):(s.mounts=Math.max(s.mounts,P+1),s.mount=P,r.setMount(yi[P].id),e.dust(r.pos(.2),14));return s.cash-=rt,ce("buy"),e.spark(r.pos(1.4),26,["#ffd23f","#fff6c0"],{sp:5}),P==="pads"&&w(),I(),a.hud(),a.save(),!0},c.ride=M=>{s.mount=M,r.setMount(M<0?null:yi[M].id),ce("pop"),e.dust(r.pos(.2),10),a.hud()},c.sell=M=>{let P=s.pets.indexOf(M);P<0||(s.pets.splice(P,1),s.cash+=ua(M),ce("coin"),w())},c.setLook=M=>{s.look={...s.look,...M},r.setLook(s.look),r.anim.update(.1,{speed:0,swing:-1,bonk:-1,lift:-1}),a.save()};let Rt=(()=>{let M=new Ne;M.add(ge(.34,.6,4),["#ff9a0a","#ffc53a"],{p:[0,0,.35],r:[Math.PI/2,0,0],s:[1,1,.4],glow:.2}),M.add(we(.24,.12,.5,.04),"#ffb21e",{p:[0,0,-.15],glow:.2});let P=new $t(M.geo(),ze);return i.add(P),P})(),gt=(()=>{let M=new Ne;M.add(ge(.36,.72,4),["#ff9a0a","#ffc53a"],{r:[Math.PI,.78,0],glow:.25});let P=new $t(M.geo(),ze);return i.add(P),P})();function pt(){let M=Bs[s.goal];if(c.hatch||!M||s.goal>12)return null;if(r.stack.length&&(s.goal<6||r.stack.length>=f()))return{x:E.x,y:E.y+1.9,z:E.z};if(M.id==="hatch"||M.id==="grow"&&s.egg.s>0)return{x:E.x,y:E.y+1.9,z:E.z};if(M.id==="bonk"){let rt=F.filter(Y=>Y.z<-1&&Y.stun<=0).sort((Y,ht)=>Je(Y.x,Y.z,r.x,r.z)-Je(ht.x,ht.z,r.x,r.z))[0];return rt?{x:rt.x,y:rt.y+2.9,z:rt.z}:null}if(s.goal>4)return null;let P=h.list.filter(rt=>!rt.claim).sort((rt,Y)=>Je(rt.x,rt.z,r.x,r.z)-Je(Y.x,Y.z,r.x,r.z))[0];if(P&&Je(P.x,P.z,r.x,r.z)<30)return{x:P.x,y:P.y+1.4,z:P.z};if(c.falling)return null;let q=l.list.filter(rt=>rt.zone===0&&rt.state==="up").sort((rt,Y)=>Je(rt.x,rt.z,r.x,r.z)-Je(Y.x,Y.z,r.x,r.z))[0];return q?{x:q.x,y:q.y+5.6,z:q.z}:null}let it={x:r.x,y:r.y+1.6,z:r.z,d:9,fov:52,yaw:0,pitch:.36,side:0,hx:0,hy:0,hz:0,k:0,sx:0,sy:0},Dt=We(0,0,0),St=We(0,0,0),wt=We(0,0,0);function Xt(M){let P=Math.hypot(r.vx,r.vz),q=r.swing>=0&&c.target,rt=c.falling&&(c.fallT+=M)<2.2?Be(0,.4,c.fallT)*(1-Be(1.7,2.2,c.fallT)):0,Y=t.aspect<.8?1.22:1,ht=r.mount&&r.mount.info.big?1.25:1,Ft=c.dist*ht*Y*(q?.86:1)*(1+rt*.32)+r.stack.length*.16;it.d=be(it.d,Ft,4.5,M);let ee=50+Ot((P-6)*.9,0,13)-(q?3:0);it.fov=be(it.fov,ee,4,M),it.yaw=us(it.yaw,c.yaw,16,M),it.pitch=be(it.pitch,c.pitch,16,M),c.snap&&(it.yaw=c.yaw,it.x=r.x,it.z=r.z,it.y=r.y+1.6,c.snap=0);let Ct=r.x+r.vx*.12,Bt=r.y+1.45+(r.mount?.7:0)+r.stack.length*.12,oe=r.z+r.vz*.12;if(rt){let en=c.falling;Ct=ne(Ct,en.x+en.fdx*2,rt*.42),oe=ne(oe,en.z+en.fdz*2,rt*.42),Bt+=rt*.5}else q&&(Ct=ne(Ct,c.target.x,.3),oe=ne(oe,c.target.z,.3));it.x=be(it.x,Ct,9,M),it.y=be(it.y,Bt,7,M),it.z=be(it.z,oe,9,M);let Fn=Math.cos(it.pitch);if(St.set(it.x+Math.sin(it.yaw)*Fn*it.d,it.y+Math.sin(it.pitch)*it.d,it.z+Math.cos(it.yaw)*Fn*it.d),Dt.set(it.x,it.y,it.z),St.y=Math.max(St.y,_e(St.x,St.z)+.7),St.z>0)for(let en of tn){let[zn,Xi]=yn(en===tn[0]?0:tn.indexOf(en),0,-7.6);Math.abs(St.x-zn)<2.6&&Math.abs(St.z-Xi)<4.2&&(St.y=Math.max(St.y,_e(en.x,en.z)+6.1))}let Rn=c.hatch;if(it.k=be(it.k,Rn?1:0,Rn?3.6:3,M),it.k>.003){let en=Rn?Rn.t:it.lt;it.lt=en;let zn=Rn?.open,Xi=tn[0].ry+(zn?.35*Math.cos(en*.4):-.75+en*.2),qi=(zn?5:5.1-Math.min(1.6,en*.32))*(t.aspect<.8?1.3:1),Ar=it.k*it.k*(3-2*it.k);St.lerp(We(E.x+Math.sin(Xi)*qi,E.y+(zn?1.5:1.25),E.z+Math.cos(Xi)*qi),Ar),Dt.lerp(We(E.x,E.y+(zn?t.aspect<.8?.35:.8:.68),E.z),Ar)}let Kn=e.shake*e.shake*(s.set.shake===!1?0:1),jn=c.time*38;return it.sx=Math.sin(jn*1.1)*Kn,it.sy=Math.sin(jn*1.37+2)*Kn,t.position.copy(St),t.lookAt(Dt),t.rotateZ(it.sx*.05),t.rotateX(it.sy*.045),t.rotateY(it.sx*.04),t.fov=ne(it.fov,38,it.k)*(t.aspect<.8?1.12:1),t.updateProjectionMatrix(),wt.lerpVectors(We(r.x,r.y+1.2,r.z),We(E.x,E.y+.6,E.z),it.k),wt}let X=null,Tt=0,Nt=0,Ht=0,Pt=null,yt=0;c.attach=M=>{X=M};function Jt(M){let P=c.inp,q=Ii[s.bat],rt=$n[s.axe],Y=c.hatch||c.menu,ht=Y?0:P.mx,Ft=Y?0:P.mz,ee=Math.hypot(ht,Ft);ee>1&&(ht/=ee,Ft/=ee);let Ct=Math.sin(c.yaw),Bt=Math.cos(c.yaw),oe=ht*Bt+Ft*Ct,Fn=-ht*Ct+Ft*Bt,Rn=s.zone<Ve-1?-(s.zone+1)*46+.75:-Ve*46+2.5,Kn=r.swing>=0,jn=Kn||r.lift>=0?.25:r.bonk>=0?.6:1;if(r.move(M,oe*jn,Fn*jn,y(),l.list,Rn),r.z<=Rn+.02&&Fn<-.3&&s.zone<Ve-1&&(Ht-=M)<0&&(Ht=4,a.toast(`${ye[s.zone+1].name} needs ${Oe(ye[s.zone+1].req)} strength. Chop trees or lift the log at home.`,"bad"),ce("no")),r.landed&&(ce("land",Ot(r.landed/12)),e.dust(r.pos(.05),5,"#eadfc8",{size:.25}),r.landed=0),!r.busy&&!Y){if(ee>.12&&!Kn&&r.bonk<0){let Z=Math.atan2(oe,Fn),at=hs(Z-r.yaw);r.yaw+=at*(1-Math.exp(-13*M)),r.lean=Ot(-at*.3,-.2,.2)}else r.lean=0;P.jump&&r.ground&&(r.vy=8.6,r.ground=!1,r.sqv+=4,ce("jump"),e.dust(r.pos(.05),4,"#eadfc8",{size:.22})),P.bonk&&mt(),P.trap&&c.doTrap()}if(P.jump=P.bonk=P.trap=!1,c.lookT=Math.max(0,(c.lookT||0)-M),ee>.3&&!r.busy&&!Y&&!Kn&&!(c.lookT>0)){let Z=hs(Math.atan2(r.vx,r.vz)+Math.PI-c.yaw);Math.abs(Z)<2.4&&(c.yaw=hs(c.yaw+Math.sin(Z)*M*1.15))}let en=Math.sin(r.yaw),zn=Math.cos(r.yaw),Xi=Je(r.x,r.z,E.x,E.z),[qi,Ar]=yn(0,...Kl),uh=Je(r.x,r.z,qi,Ar);if(c.near={nest:Xi<3.6,lift:uh<1.9,tree:Y||r.busy?null:l.near(r.x,r.z,r.mount?1.9:1.65,0,en,zn),shop:Je(r.x,r.z,6.4,30)<3},P.chop&&!Y&&!r.busy&&r.bonk<0&&r.swing<0&&r.lift<0&&(c.near.tree?(c.target=c.near.tree,r.setTool("axe"),r.swing=0,ce("swing")):c.near.lift?r.lift=0:(c.target=null,r.setTool("axe"),(!c.idleSwing||c.time-c.idleSwing>.5)&&(r.swing=0,ce("swing"),c.idleSwing=c.time))),r.swing>=0){let Z=c.target,at=r.swing;Z&&(r.yaw=us(r.yaw,Math.atan2(Z.x-r.x,Z.z-r.z),18,M)),r.swing+=M*rt.sp/.55,at<.5&&r.swing>=.5&&nt(),r.swing>=1&&(r.swing=-1,P.chop||(c.combo=0))}if(r.lift>=0){let Z=r.lift;r.lift+=M*rt.sp/.75,r.yaw=us(r.yaw,tn[0].ry,10,M),Z<.5&&r.lift>=.5&&Et(),r.lift>=1&&(r.lift=P.chop&&c.near.lift?0:-1)}if(r.bonk>=0){let Z=r.bonk;if(r.bonk+=M/.42,Z<.5&&r.bonk>=.5)for(let at of F){let ct=at.x-r.x,et=at.z-r.z,It=Math.hypot(ct,et);if(It<q.reach&&at.stun<=0&&(ct*Math.sin(r.yaw)+et*Math.cos(r.yaw))/(It||1)>.25){if(at.z>0){a.toast("No bonking inside the village!","bad");break}H.b===at&&Q(at),Yt(r,at,q.pow),U("bonks")}}r.bonk>=1&&(r.bonk=-1)}else r.tool==="bat"&&r.cd<=0&&!H.b&&r.setTool("axe");if(!r.busy){for(let Z of[...h.list])if(!(Z.wait>0||Je(Z.x,Z.z,r.x,r.z)>1.8+(r.mount?.3:0)||Math.abs(Z.y-r.y)>2.6)){if(r.stack.length>=f()){c.time-(c.fullT||-9)>5&&(c.fullT=c.time,a.toast(`Basket full (${f()}). Run it home!`,"info"));continue}r.give(Z.f,Z.m.position),h.take(Z),ce("pop",r.stack.length*2),e.spark(r.pos(2),6,"#fff3b0",{sp:2}),Z.f.m&&e.text(r.pos(2.7),Le[Z.f.m].name+"!","mut",1.1),U("picked"),a.hud()}}if(c.near.nest&&r.stack.length&&!c.hatch){if(R-=M,R<=0){R=Math.max(.09,.2-z*.01);let Z=r.shed();k.push({f:Z.f,a:Z.m.position.clone(),b:We(E.x,E.y+.7,E.z),t:0}),a.hud()}}else k.length||(z=0);P.use&&(P.use=!1,Y||(c.near.nest&&s.egg.s>=1&&!r.stack.length&&!k.length?c.startHatch():c.near.shop&&a.open("shop")));let D=Math.hypot(r.vx,r.vz);r.ground&&D>2&&!r.busy&&(Tt-=M*D,Tt<0&&(Tt=r.mount?3.6:2.5,ce("step",r.mount?1.6:1),e.dust(r.pos(.05),D>10?3:1,Zn[Ot(Mr(r.z)+1,0,12)].grass[1],{size:.2,sp:.8,a:.35})))}return c.update=M=>{let P=M;c.slow>0&&(c.slow-=M,P*=.12),c.time+=P;let q=c.time;Me.uTime.value+=P,st(P),Jt(P);for(let Ct of F){fe(Ct,P),Ct.draw(P,q,{}),Ct.root.visible=Math.abs(Ct.z-r.z)<95;for(let Bt of Ct.pets)Bt.mesh.visible=r.z>-60,Bt.mesh.visible&&Bt.update(P,q)}r.draw(P,q,{cheer:c.hatch?.open}),l.update(P,r,u("shine")),h.update(P),W(P),Re(P),tt(P),ot(P),c.hatch&&Wt(P),c.beamT>0&&(c.beamT-=P)<=0&&e.beam(0,r.pos(),"#fff",1,1,0),c.beam2>0&&(c.beam2-=P)<=0&&e.beam(2,r.pos(),"#fff",1,1,0);for(let Ct=lt.length-1;Ct>=0;Ct--){let Bt=lt[Ct];Bt.t-=P,Bt.vy-=16*P;let oe=Bt.m.position;oe.x+=Bt.vx*P,oe.y+=Bt.vy*P,oe.z+=Bt.vz*P;let Fn=Sa(oe.x,oe.z)+.1;oe.y<Fn&&(oe.y=Fn,Bt.vy*=-.35,Bt.vx*=.6,Bt.vz*=.6,Bt.wx*=.5),Bt.m.rotation.x+=Bt.wx*P,Bt.m.rotation.y+=Bt.wy*P,Bt.t<.4&&Bt.m.scale.multiplyScalar(.86),Bt.t<0&&(i.remove(Bt.m),Bt.m.material.dispose(),lt.splice(Ct,1))}for(let Ct of[T,...F.map(Bt=>Bt.egg)]){Ct.wv+=(-Ct.w*90-Ct.wv*4.5)*P,Ct.w+=Ct.wv*P,Ct.sqv+=(-Ct.sq*210-Ct.sqv*9)*P,Ct.sq+=Ct.sqv*P,Ct===T&&!c.hatch&&At()<P*.35&&(Ct.wv+=At.s(1.6));let Bt=Ot(Ct.sq*.12,-.9,.35),oe=1+Ct.s/15*.55;Ct.g.rotation.z=Ot(Ct.w*.1,-.35,.35),Ct.g.scale.set(oe*(1-Bt*.5),oe*(1+Bt),oe*(1-Bt*.5))}s.cash+=d*P;for(let Ct of L)Ct&&(Ct.happy=Math.max(0,Ct.happy-P),r.z>-45?(Ct.c.mesh.visible=!0,Ct.c.update(P,q,0,Ct.happy>0?1:0),(Ct.t-=P)<0&&(Ct.t=3.2,r.z>0&&Je(r.x,r.z,Ct.x,Ct.z)<15&&(e.text(We(Ct.x,Ct.c.mesh.position.y+1.3*Ct.sc,Ct.z),"+"+Oe(Pi(Ct.p)*3.2),"cash",1),Ct.happy=.35))):Ct.c.mesh.visible=!1);for(let[Ct,Bt]of n.gates.entries())Bt.b.visible=Bt.b2.visible=Math.hypot(t.position.x-Bt.x,t.position.z-Bt.z)>5.5,Bt.open&&Bt.w.visible?(Bt.t+=P,Bt.w.material.uniforms.a.value=Math.max(0,1+Bt.t*2-Bt.t*5),Bt.t>.5&&(Bt.w.visible=!1)):Bt.open||(Bt.w.visible=Math.abs(Bt.z-r.z)<70);let rt=pt();if(gt.visible=Rt.visible=!!rt,rt){gt.position.set(rt.x,rt.y+Math.sin(q*4)*.22,rt.z),gt.rotation.y=q*2;let Ct=rt.x-r.x,Bt=rt.z-r.z,oe=Math.hypot(Ct,Bt);Rt.visible=oe>5,Rt.position.set(r.x+Ct/oe*1.7,r.y+.35,r.z+Bt/oe*1.7),Rt.rotation.y=Math.atan2(Ct,Bt),Rt.scale.setScalar(1+Math.sin(q*6)*.08)}let Y=Me.uPush.value;[r,...F].forEach((Ct,Bt)=>Y[Bt].set(Ct.x,Ct.y,Ct.z,Ct.mount?1.7:1.15));let ht=Io(r.z),Ft=Zn[ht[0]],ee=e.amb.u;if(Ft.fall||Ft.motes){ee.c.value.set(Ft.fall||Ft.motes),ee.kind.value=Ft.fall?0:1;let Ct=Ft.sp==="pine";ee.v.value.set(Ct?.8:.9,Ft.fall?-1.1:.25,.3),ee.sz.value.set(Ft.fall?Ct?.05:.085:.11,Ft.fall?Ct?.05:.06:.11),ee.a.value=be(ee.a.value,1,1.5,P)}else ee.a.value=be(ee.a.value,0,3,P);return e.amb.m.visible=ee.a.value>.02,(Nt-=M)<0&&(Nt=.12,a.tick()),Xt(M)},c.rate=()=>d,w(),setTimeout(I,400),c}var Hs,Ws,oh,Hp,Bo=new Map,Qu=[];function yy(){Hs=new aa({alpha:!0,antialias:!0,preserveDrawingBuffer:!0}),Hs.setSize(176,176,!1),Hs.toneMapping=qc,Hs.toneMappingExposure=.8,Ws=new Ui,Hp=Nl(Hs),Ws.environment=Hp,Ws.environmentIntensity=.45;let i=new Ns("#fff2dc",3.4);i.position.set(-3,4.5,4),Ws.add(i,new ar("#e2efff","#8a7a66",.9));let t=new Ns("#bfe0ff",2.2);t.position.set(3,2,-4),Ws.add(t),oh=new Mn(24,1,.1,60)}function _y(i,t,e){let n=e?xi(Le[e]):ze;if(i==="pet"||i==="mount"){let s=Gs(t,n);return s.update(.016,2.2,0),[s.mesh,i==="mount"?.75:.45,.16]}if(i==="axe"||i==="bat"){let s=new an,a=new $t(i==="axe"?Uo(t):sh(t),n);a.rotation.set(0,-Math.PI/2,0),s.add(a),a.position.x=.32;let o=new an;return o.add(s),s.rotation.z=-2.2,[o,.35,.05]}if(i==="egg")return[new $t(Lo(+t),n),.4,.12];if(i==="fruit")return[new $t(Hi(+t),n),.4,.2];if(i==="me"){let s=ih(t),a=new va(s);for(let o=0;o<30;o++)a.update(.03,{speed:0,swing:-1,bonk:-1,lift:-1});return[s.mesh,.4,.06]}}function My(i,t,e){Hs||yy();let[n,s,a]=_y(i,t,e),o=new an;o.add(n),Ws.add(o),o.rotation.y=s,o.updateMatrixWorld(!0);let r=new ii,c=new O;n.traverse(g=>{if(!g.isMesh)return;let m=g.geometry.attributes.position;for(let d=0;d<m.count;d+=3)g.isSkinnedMesh?g.getVertexPosition(d,c):c.fromBufferAttribute(m,d),r.expandByPoint(c.applyMatrix4(g.matrixWorld))});let l=r.getCenter(new O),h=r.getSize(new O),u=Math.max(h.x,h.y,h.z*.7)*.56,f=u/Math.tan(12*Math.PI/180);oh.position.set(l.x,l.y+f*Math.sin(a),l.z+f*Math.cos(a)+.2),oh.lookAt(l);let p=Me.uFogDen.value,x=Me.uCloud.value;return Me.uFogDen.value=0,Me.uCloud.value=0,Hs.render(Ws,oh),Me.uFogDen.value=p,Me.uCloud.value=x,Ws.remove(o),n.traverse(g=>{g.isSkinnedMesh&&g.skeleton.dispose()}),Hs.domElement.toDataURL("image/webp",.9)}var by=(i,t,e)=>i+":"+(typeof t=="object"?JSON.stringify(t):t)+":"+(e||"");function Tr(i,t,e,n){let s=by(t,e,n);Bo.has(s)?i.src=Bo.get(s):Qu.push({img:i,kind:t,id:e,mut:n,k:s})}function Wp(i=1){for(;i-- >0&&Qu.length;){let t=Qu.shift();if(!Bo.has(t.k))try{Bo.set(t.k,My(t.kind,t.id,t.mut))}catch{continue}(t.kind!=="me"||t.img.isConnected)&&(t.img.src=Bo.get(t.k))}}var af={};of(af,{away:()=>lh,clean:()=>ef,fresh:()=>Oo,fromCode:()=>rf,load:()=>nf,store:()=>ch,toCode:()=>sf,wipe:()=>wy});var tf="eggwood.v1",Oo=()=>({v:1,cash:ku,str:0,axe:0,bat:0,mount:-1,mounts:0,ups:{},pets:[],egg:{s:0,f:0,m:[],g:0},traps:2,zone:0,st:{felled:0,picked:0,fed:0,bestEgg:0,hatched:0,bonks:0,mutFed:0,bestRar:-1},dex:[],goal:0,look:null,set:{sound:!0,music:!0,gfx:"auto",sens:1},seen:{},t:Date.now()}),Ta=(i,t=0,e=0,n=1e30)=>typeof i=="number"&&isFinite(i)?Math.min(n,Math.max(e,i)):t,ys=(...i)=>Math.floor(Ta(...i));function ef(i){let t=Oo();if(!i||typeof i!="object"||i.v!==1)return t;let e=n=>Array.isArray(n)?n.filter(s=>Le[s]).slice(0,3):[];for(let n of["cash","str"])t[n]=Ta(i[n]);t.axe=ys(i.axe,0,0,$n.length-1),t.bat=ys(i.bat,0,0,Ii.length-1),t.mounts=ys(i.mounts,0,0,yi.length),t.mount=ys(i.mount,-1,-1,t.mounts-1),t.zone=ys(i.zone,0,0,Ve-1),t.goal=ys(i.goal,0,0,Bs.length),t.traps=ys(i.traps,0,0,99);for(let n of xr)t.ups[n.id]=ys(i.ups?.[n.id],0,0,n.max);Array.isArray(i.pets)&&(t.pets=i.pets.filter(n=>n&&ki[n.k]).slice(0,400).map(n=>({k:n.k,m:e(n.m),g:n.g?1:0}))),i.egg&&(t.egg={s:ys(i.egg.s,0,0,Vi.length-1),f:Ta(i.egg.f),m:e(i.egg.m),g:i.egg.g?1:0});for(let n in t.st)t.st[n]=Ta(i.st?.[n],t.st[n],-1);if(Array.isArray(i.dex)&&(t.dex=[...new Set(i.dex.filter(n=>ki[n]))]),i.look&&typeof i.look=="object"&&(t.look=Object.fromEntries(["skin","shirt","pants","hat","hair","hatc"].filter(n=>typeof i.look[n]=="string"&&/^[#\w]{2,12}$/.test(i.look[n])).map(n=>[n,i.look[n]]))),i.set&&(t.set={sound:i.set.sound!==!1,music:i.set.music!==!1,gfx:["auto","low","medium","high"].includes(i.set.gfx)?i.set.gfx:"auto",sens:Ta(i.set.sens,1,.3,2.5),shake:i.set.shake!==!1}),i.seen&&typeof i.seen=="object")for(let n in i.seen)t.seen[n]=1;return t.t=Ta(i.t,Date.now()),t}function nf(){try{return ef(JSON.parse(localStorage.getItem(tf)))}catch{return Oo()}}function ch(i){i.t=Date.now();try{return localStorage.setItem(tf,JSON.stringify(i)),!0}catch{return!1}}var wy=()=>{try{localStorage.removeItem(tf)}catch{}},sf=i=>"EGG1."+btoa(unescape(encodeURIComponent(JSON.stringify(i))));function rf(i){try{let t=/EGG1\.([A-Za-z0-9+/=]+)/.exec(i.replace(/\s/g,"")),e=JSON.parse(decodeURIComponent(escape(atob(t[1]))));return e.v===1?ef(e):null}catch{return null}}var lh=(i,t)=>{let e=Math.min(Vl.cap,Math.max(0,(Date.now()-i.t)/1e3));return e<60?null:{dt:e,cash:Math.floor(t*e*Vl.rate)}};var Sy={coin:'<circle cx="12" cy="12" r="9.2" fill="currentColor"/><path d="M12 7.6c2.2 1.9 3 3.7 3 5.3a3 3 0 0 1-6 0c0-1.600.8-3.400 3-5.300z" fill="#fff" fill-opacity=".85"/>',arm:'<path d="M2.500 9.500h2.300v5H2.500zM19.200 9.500h2.300v5h-2.300zM5.600 6.800h3.200v10.400H5.600zM15.200 6.800h3.200v10.400h-3.200zM8.800 10.600h6.400v2.800H8.800z" fill="currentColor"/>',bag:'<path d="M4 10h16l-1.700 9a2 2 0 0 1-2 1.600H7.700a2 2 0 0 1-2-1.600z" fill="currentColor"/><path d="M7.500 10a4.500 4.500 0 0 1 9 0" fill="none" stroke="currentColor" stroke-width="2"/>',axe:'<path d="M13.300 6.500 15 8.200 6.200 20.300a1.700 1.700 0 0 1-2.500-2.300z" fill="currentColor" fill-opacity=".6"/><path d="M10.200 4.600C13 2.400 17 2.300 20.600 5c-.3 1.700-.6 2.400-1.500 3.500 1 1.400 1.300 3 1 5.300-3.700-.2-7-1.900-8.300-4.300z" fill="currentColor"/>',paw:'<ellipse cx="6" cy="10.500" rx="2" ry="2.700" fill="currentColor"/><ellipse cx="10" cy="6.500" rx="2" ry="2.800" fill="currentColor"/><ellipse cx="14.500" cy="6.500" rx="2" ry="2.800" fill="currentColor"/><ellipse cx="18.300" cy="10.500" rx="2" ry="2.700" fill="currentColor"/><path d="M12.200 11.300c3 0 5.300 3 5.300 5.600 0 2-1.500 2.900-3 2.900-1 0-1.500-.4-2.300-.4s-1.300.4-2.300.4c-1.500 0-3-.900-3-2.900 0-2.600 2.300-5.600 5.300-5.600z" fill="currentColor"/>',map:'<path d="M3 6.500 9 4l6 2.500L21 4v13.500L15 20l-6-2.500L3 20z" fill="currentColor" fill-opacity=".45"/><path d="M9 4v13.500M15 6.500V20" stroke="currentColor" stroke-width="2"/><path d="M12 6.300a3 3 0 0 1 3 3c0 2-3 5.200-3 5.200s-3-3.200-3-5.200a3 3 0 0 1 3-3z" fill="currentColor"/>',gear:'<path fill-rule="evenodd" d="m10.300 2.500-.5 2.600-1.700.7-2.200-1.500-2.400 2.400L5 8.900l-.7 1.700-2.600.5v3.400l2.600.5L5 16.700l-1.500 2.200 2.400 2.400 2.200-1.500 1.700.7.5 2.600h3.400l.5-2.600 1.700-.7 2.200 1.500 2.400-2.400-1.500-2.200.7-1.700 2.600-.5v-3.400l-2.600-.5-.7-1.700 1.500-2.200-2.400-2.400-2.200 1.500-1.700-.7-.5-2.600zM12 9a3.800 3.800 0 1 1 0 7.600A3.800 3.800 0 0 1 12 9z" fill="currentColor"/>',bonk:'<path d="M14.500 3.500a3.700 3.700 0 0 1 5.700 4.700l-8 7.700-3.600.9L5 20.500 3.500 19l3.700-3.600.900-3.600z" fill="currentColor"/>',trap:'<path d="M3 13a9 9 0 0 1 18 0h-2.500l-1.300-3-1.700 3-1.700-3.700L12 13l-1.800-3.700L8.500 13l-1.700-3-1.300 3z" fill="currentColor"/><path d="M3 15h18v3H3z" fill="currentColor" fill-opacity=".6"/>',jump:'<path d="m12 3.500 7 7.500h-4v5.500H9V11H5z" fill="currentColor"/><path d="M6 19h12v2H6z" fill="currentColor" fill-opacity=".5"/>',x:'<path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>',tri:'<path d="M12 2 21 20H3z" fill="currentColor" stroke="#fff" stroke-width="1.500"/>',luck:'<path d="M12 12c-5-1-8-3-6.500-6S11 5 12 12c1-7 5-9 6.500-6S17 11 12 12c5 1 8 3 6.500 6S13 19 12 12c-1 7-5 9-6.500 6S7 13 12 12z" fill="currentColor"/>',star:'<path d="m12 2.500 2.900 6.300 6.800.8-5 4.700 1.300 6.800-6-3.400-6 3.400 1.300-6.800-5-4.700 6.800-.8z" fill="currentColor"/>',boot:'<path d="M7 3h7v8l5.500 3a3 3 0 0 1 1.500 2.600V19H7z" fill="currentColor"/><path d="M7 20h14v1.800H7z" fill="currentColor" fill-opacity=".6"/>'},Wi=i=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${Sy[i]}</svg>`,Ut=(i,t="",e="",n={})=>{let s=document.createElement(i);t&&(s.className=t),e&&(s.innerHTML=e);for(let a in n)a==="on"?s.addEventListener("click",n[a]):s.setAttribute(a,n[a]);return s},Ty=i=>(i>=.1?Math.round(i*100):i>=.01?(i*100).toFixed(1):(i*100).toFixed(2))+"%",Ay={bag:"bag",pads:"paw",luck:"luck",shine:"star",boots:"boot",trap:"trap"};function Xp(i,t){let e=document.getElementById("ui"),n=document.getElementById("flash"),s=document.body,a,o=null,r=null,c="axe",l={},h=(J,C,b)=>(l[C]=b,J.append(b),b);e.append(Ut("div","bars"));let u=h(e,"hud",Ut("div","hud")),f=h(u,"danger",Ut("div","danger hide")),p=Ut("div");u.append(p);let x=Ut("div","tl"),g=(J,C)=>{let b=Ut("div","chip "+J,Wi(C)+"<b>0</b><small></small>");x.append(b),l[J]=b,l[J+"B"]=b.querySelector("b"),l[J+"S"]=b.querySelector("small")};g("cash","coin"),g("str","arm"),g("bag","bag");let m=Ut("div","goal",'<p></p><div class="bar"><i></i></div>');x.append(m),u.append(x);let d=Ut("div","zone",'<b></b><div class="bar"><i></i><span></span></div><div class="wx hide"></div>');u.append(d);let y=Ut("div","tr");for(let[J,C,b]of[["shop","Shop","axe"],["pets","Pets","paw"],["map","Map","map"],["set","More","gear"]])y.append(l["n"+J]=Ut("button","nav",Wi(b)+`<span>${C}</span>`,{on:()=>Wt.open(J),"aria-label":C}));u.append(y);let _=Ut("div","toasts");e.append(_);let v=Ut("div","tree hide",'<div class="bar"><i></i></div>');u.append(v);let T=Ut("div","edge hide",Wi("tri"));u.append(T);let A=Ut("div","act"),E=Ut("div","hint hide"),L=Ut("div","nest hide",'<header><img alt=""><div><h3></h3><div class="bar"><i></i></div><small></small></div></header><div class="odds"></div>'),w=Ut("button","btn","<kbd>E</kbd>Hatch",{on:()=>a.startHatch()});L.querySelector("header").append(w),A.append(E,L),u.append(A),u.append(Ut("div","keys",[["Move","WASD"],["Chop","Hold click"],["Jump","Space"],["Bonk","F"],["Trap","R"]].map(([J,C])=>`<span>${J}<kbd>${C}</kbd></span>`).join("")));let S=Ut("div","touch"),I=Ut("div","stick hide","<i></i>");S.append(I),u.append(S);let U=(J,C,b)=>{let B=Ut("button","tb "+J,Wi(C),{"aria-label":b});return S.append(B),l["t"+J]=B,B};U("chop","axe","Chop"),U("bonk","bonk","Bonk"),U("jump","jump","Jump"),U("trap","trap","Trap").append(Ut("small")),G(l.tchop,"chop",!0),G(l.tbonk,"bonk"),G(l.tjump,"jump"),G(l.ttrap,"trap");function G(J,C,b){J.addEventListener("pointerdown",B=>{if(B.preventDefault(),a.inp[C]=!0,J.classList.add("on"),b)try{J.setPointerCapture(B.pointerId)}catch{}});for(let B of["pointerup","pointercancel","lostpointercapture"])J.addEventListener(B,()=>{J.classList.remove("on"),b&&(a.inp[C]=!1)});J.addEventListener("contextmenu",B=>B.preventDefault())}let V=null,N=()=>{V&&(V.remove(),V=null,o=null,r=null,a.menu=!1,ce("tap"),t.save())};function F(J,C){V?.remove(),V=Ut("div","veil"),V.addEventListener("pointerdown",nt=>{nt.target===V&&N()});let b=Ut("div","panel","",{role:"dialog","aria-label":J}),B=Ut("header","",`<h2>${J}</h2>`),tt=Ut("div","chip",Wi("coin")+`<b>${Oe(i.cash)}</b>`);if(l.pc=tt.querySelector("b"),B.append(tt,Ut("button","x",Wi("x"),{on:N,"aria-label":"Close"})),b.append(B),C){let nt=Ut("div","tabs");for(let[Et,mt]of C)nt.append(Ut("button",Et===c?"on":"",mt,{on:()=>{c=Et,r=null,ce("tap"),zt()}}));b.append(nt)}let ot=Ut("div","body");return b.append(ot),V.append(b),e.append(V),ot}let K=null,$=(J,C,b)=>(J.addEventListener("click",()=>{if(K===J)K=null,b();else{K=J;let B=J.innerHTML;J.textContent=C,setTimeout(()=>{K===J&&(K=null,J.innerHTML=B)},2600)}}),J),H=J=>Wi("coin")+Oe(J),dt=0;function bt(J,C,b){let B=Ut("button","btn",b||(i.cash>=J?"Buy "+H(J):"Need "+Oe(J-i.cash)+" more"));return(b||i.cash<J)&&(B.disabled=!0),B.dataset.cost=b?"":J,B.addEventListener("click",()=>{C()&&zt()}),B}let Vt=(J,C,b,B,tt=ot=>"x"+ot)=>{let ot=mt=>Ot(Math.log(mt+1e-4)/Math.log(B))*88+12,nt=Math.min(ot(C),ot(b)),Et=Math.max(ot(C),ot(b));return`<div><span>${J}</span><span>${tt(b)}${C!==b?` <s>to ${tt(C)}</s>`:""}</span><div class="bar"><u style="width:${Et}%;opacity:${C>b?1:.25}"></u><i style="width:${nt}%;position:relative"></i></div></div>`},Zt={axe:$n,mount:yi,bat:Ii};function Yt(){let J=F("Timber Store",[["axe","Axes"],["mount","Mounts"],["bat","Bonkers"],["up","Upgrades"]]);if(c==="up"){let it=Ut("div","scroll"),Dt=Ut("div","rows");for(let wt of xr){let Xt=a.lv(wt.id),X=Xt>=wt.max,Tt=Ut("div","row",`<div class="ic">${Wi(Ay[wt.id])}</div><div class="t"><b>${wt.name}</b><span>${wt.text(Xt)}${X?"":`, then ${wt.text(Xt+1).replace(/^(Carry|Hold|Luck|Run) /,"").replace(/( fruit at once| pets can earn cash|: better hatch odds| of fruit mutates| faster| bear traps)$/,"")}`}</span><div class="pips">${Array.from({length:wt.max},(Nt,Ht)=>`<i class="${Ht<Xt?"f":""}"></i>`).join("")}</div></div>`);Tt.append(X?bt(0,null,"Full"):bt(ha(wt,Xt),()=>a.buy("up",wt.id))),Dt.append(Tt)}let St=Ut("div","row",`<div class="ic">${Wi("trap")}</div><div class="t"><b>Bear Trap</b><span>You have ${i.traps} of ${a.trapMax()}. Drop one behind you when a rival gives chase.</span></div>`);St.append(i.traps>=a.trapMax()?bt(0,null,"Full"):bt(Eo(i.zone),()=>a.buy("trap"))),Dt.append(St),it.append(Dt),J.append(it),it.scrollTop=dt,it.addEventListener("scroll",()=>dt=it.scrollTop);return}J.classList.add("two");let C=Zt[c],b=i[c],B=it=>c==="mount"?it<i.mounts:it<=b;r===null&&(r=Math.min(C.length-1,c==="mount"?i.mounts:b+1));let tt=Ut("div","scroll"),ot=Ut("div","grid"),nt=null;C.forEach((it,Dt)=>{let St=Dt===b?c==="mount"?"Riding":"Using":B(Dt)?"Owned":H(it.cost),wt=Ut("button",`card ${B(Dt)?"own":i.cash<it.cost?"poor":""} ${Dt===r?"on":""}`,`<img alt=""><b>${it.name}</b><em class="${!B(Dt)&&i.cash>=it.cost?"can":""}">${St}</em>`,{on:()=>{r=Dt,ce("tap"),zt()}});Tr(wt.querySelector("img"),c,it.id),ot.append(wt),Dt===r&&(nt=wt)}),tt.append(ot),J.append(tt);let Et=C[r],mt=C[b],Rt=Ut("div","side",`<img class="show" alt=""><h3>${Et.name}</h3>`);Tr(Rt.querySelector("img"),c,Et.id);let gt=Ut("div","stats");c==="axe"?gt.innerHTML=Vt("Strength per chop",Et.x,mt.x,60)+Vt("Swing speed",Et.sp,mt.sp,1.7):c==="mount"?gt.innerHTML=Vt("Strength boost",Et.x,mt?.x||1,60)+Vt("Run speed",Et.v,mt?.v||1,2):gt.innerHTML=Vt("Knock-back",Et.pow,mt.pow,3.5)+Vt("Reach",Et.reach,mt.reach,3.6,it=>it+" m")+Vt("Bonks each second",+(1/Et.cd).toFixed(2),+(1/mt.cd).toFixed(2),1.4,it=>it),Rt.append(gt);let pt=Ut("div","go");c==="mount"&&B(r)?pt.append(Ut("button","btn"+(r===b?" alt":""),r===b?"Hop off":"Ride",{on:()=>{a.ride(r===b?-1:r),zt()}})):pt.append(B(r)?bt(0,null,r===b?"Using now":"Outgrown"):bt(Et.cost,()=>a.buy(c,r))),Rt.append(pt),J.append(Rt),tt.scrollTop=dt,tt.addEventListener("scroll",()=>dt=tt.scrollTop),nt&&!dt&&nt.scrollIntoView({block:"nearest"})}let fe=J=>J.m.map(C=>Le[C].name).join(", ");function Q(){c!=="dex"&&(c="mine");let J=F("Pets",[["mine",`My pets ${i.pets.length}`],["dex",`Collection ${i.dex.length}/35`]]),C=Ut("div","scroll"),b=Ut("div","grid");if(c==="dex"){for(let gt of vr){let pt=i.dex.includes(gt.id),it=Ut("div","card rar"+(pt?"":" un"),`<img alt=""><b>${pt?gt.name:"???"}</b><em>${hn[gt.r].name}</em>`,{style:`--c:${hn[gt.r].c}`});Tr(it.querySelector("img"),"pet",gt.id),b.append(it)}C.append(b),J.append(C);return}let B=a.best(),tt=a.padMax();if(!B.length){C.append(Ut("div","modal",'<h2>No pets yet</h2><p style="margin-top:10px">Feed fruit to your egg until it grows, then hatch it. Pets on your pads earn cash all the time, even while you are away.</p>',{style:"margin:8vh auto;animation:none"})),J.append(C);return}J.classList.add("two"),(!r||!B.includes(r))&&(r=B[0]),B.slice(0,200).forEach((gt,pt)=>{let it=ki[gt.k],Dt=Ut("button","card rar"+(gt===r?" on":""),`${pt<tt?'<span class="pin">On pad</span>':""}<img alt=""><b>${gt.g?"Giant ":""}${it.name}</b><em>${Wi("coin")}${Oe(Pi(gt))}/s</em>`,{style:`--c:${hn[it.r].c}`,on:()=>{r=gt,ce("tap"),zt()}});Tr(Dt.querySelector("img"),"pet",gt.k,gt.m[0]),b.append(Dt)}),C.append(b),J.append(C);let ot=ki[r.k],nt=Ut("div","side",`<img class="show" alt=""><h3>${r.g?"Giant ":""}${ot.name}</h3><span class="rr" style="--c:${hn[ot.r].c}">${hn[ot.r].name}</span>`);Tr(nt.querySelector("img"),"pet",r.k,r.m[0]),nt.append(Ut("div","stats",`<div><span>Earns</span><span>${Oe(Pi(r))} a second</span></div>`+(r.m.length?`<div><span>${fe(r)}</span><span>x${+Fl(r.m).toFixed(1)}</span></div>`:"")+(r.g?"<div><span>Giant</span><span>x2.5</span></div>":"")));let Et=Ut("div","go"),mt=B.indexOf(r);Et.append($(Ut("button","btn alt sm",`Sell for ${Oe(ua(r))}`),"Tap again to sell",()=>{let gt=B[mt+1]||B[mt-1];a.sell(r),r=gt||null,zt()}));let Rt=B.slice(tt);Rt.length&&Et.append($(Ut("button","btn alt sm",`Sell ${Rt.length} not on pads (${Oe(Rt.reduce((gt,pt)=>gt+ua(pt),0))})`),"Tap again to sell them all",()=>{Rt.forEach(gt=>a.sell(gt)),r=null,zt()})),nt.append(Et),J.append(nt),C.scrollTop=dt,C.addEventListener("scroll",()=>dt=C.scrollTop)}function st(){let J=F("Map"),C=Ut("div","scroll"),b=Ut("div","rows"),B=Mr(a.P.z),tt=a.P.stack.length>0;b.append(Ut("p","",tt?"You are carrying fruit, so you have to run. Drop it at your nest first.":"Jump to any place you have opened."));let ot=(nt,Et,mt,Rt,gt)=>{let pt=Ut("div","row"+(gt?"":" lock"),`<div class="ic" style="background:${Rt}"></div><div class="t"><b>${Et}</b><span>${mt}</span></div>`);if(nt===B)pt.append(Ut("button","btn sm alt","You are here",{disabled:""}));else if(gt){let it=Ut("button","btn sm","Go",{on:()=>{a.travel(nt)&&N()}});tt&&(it.disabled=!0),pt.append(it)}b.append(pt)};ot(-1,"Eggwood Village","Your nest, pets and the store","#d3a970",!0),ye.forEach((nt,Et)=>{let mt=Et<=i.zone;Et>i.zone+2||ot(Et,nt.name,mt?`${nt.fruit}s worth ${Oe(nt.xp)} food each`.replace("Cherrys","Cherries").replace(/rrys/,"rries"):`Needs ${Oe(nt.req)} strength`,nt.leaf[0],mt)}),i.zone+3<Ve&&b.append(Ut("p","",`${Ve-i.zone-3} more places are waiting further on.`)),C.append(b),J.append(C)}function _t(){let J=F("More"),C=Ut("div","scroll"),b=Ut("div","rows"),B=(St,wt,Xt)=>{let X=Ut("div","row",`<div class="t"><b>${St}</b>${wt?`<span>${wt}</span>`:""}</div>`);X.append(Xt),b.append(X)},tt=(St,wt=!0)=>{let Xt=i.set[St]??wt;return Ut("button","sw","",{role:"switch","aria-checked":Xt,"aria-label":St,on:()=>{i.set[St]=!Xt,wa.sound=i.set.sound,wa.music=i.set.music,Ku(),ce("tap"),zt()}})},ot=(St,wt,Xt)=>{let X=Ut("div","seg");for(let[Tt,Nt]of St)X.append(Ut("button",Tt===wt?"on":"",Nt,{on:()=>{Xt(Tt),ce("tap"),zt()}}));return X},nt=(St,wt,Xt)=>{let X=Ut("div","sws");return St.forEach((Tt,Nt)=>X.append(Ut("button",Tt===wt?"on":"","",{style:`--c:${Tt}`,"aria-label":"Colour "+(Nt+1),on:()=>{Xt(Tt),ce("tap"),zt()}}))),X};B("Sound","",tt("sound")),B("Music","",tt("music")),B("Camera shake","",tt("shake")),B("Graphics","Auto picks what runs smoothly on this device",ot([["auto","Auto"],["low","Low"],["medium","Medium"],["high","High"]],i.set.gfx,St=>{i.set.gfx=St,t.gfx()}));let Et=Ut("input","","",{type:"range",min:.3,max:2.5,step:.1,value:i.set.sens,"aria-label":"Look speed"});Et.addEventListener("input",()=>i.set.sens=+Et.value),B("Look speed","",Et);let mt=Ut("claude-share","",'<button class="btn sm">Share the game</button>',{hidden:""});b.append(mt),b.append(Ut("div","h","Your look"));let Rt=i.look,gt=St=>wt=>a.setLook({[St]:wt});B("Hat","",ot(nh.map(St=>[St,St[0].toUpperCase()+St.slice(1)]),Rt.hat,gt("hat"))),B("Hat colour","",nt(vs,Rt.hatc,gt("hatc"))),B("Shirt","",nt(vs,Rt.shirt,gt("shirt"))),B("Skin","",nt(ya,Rt.skin,gt("skin"))),B("Hair","",nt(_a,Rt.hair,gt("hair"))),b.append(Ut("div","h","Your save"));let pt=Ut("div","row",'<div class="t"><b>Save code</b><span>The game saves by itself on this device. Copy this code to move to another one, or paste a code here and load it.</span></div>'),it=Ut("textarea","","",{"aria-label":"Save code",spellcheck:"false"});it.value=sf(i);let Dt=Ut("div","","",{style:"display:flex;gap:9px;flex-wrap:wrap"});Dt.append(Ut("button","btn sm","Copy code",{on:async()=>{it.select();try{await navigator.clipboard.writeText(it.value),Wt.toast("Code copied","good")}catch{Wt.toast("Select the code and copy it","info")}}}),$(Ut("button","btn sm alt","Load this code"),"Tap again to replace your save",()=>{let St=rf(it.value);St?t.replace(St):Wt.toast("That code does not work","bad")}),$(Ut("button","btn sm red","Start over"),"Tap again to erase everything",()=>t.replace(null))),pt.append(it,Dt),pt.style.flexWrap="wrap",b.append(pt),C.append(b),J.append(C),C.scrollTop=dt,C.addEventListener("scroll",()=>dt=C.scrollTop)}let vt={shop:Yt,pets:Q,map:st,set:_t},zt=()=>{K=null,o&&vt[o]()},jt={},Re="",k=null,R=(J,C,b)=>{if(jt[C]!==b)return jt[C]=b,J.textContent=b,!0},z=J=>{J.classList.remove("bump"),J.offsetWidth,J.classList.add("bump")},W=new O,j=0,ut=null,lt=null,Mt=[],Wt={bind(J){a=J},el:l,stick:I,close:N,get isOpen(){return!!V},open(J){a.hatch||(dt=0,r=null,o=J,c={shop:"axe",pets:"mine"}[J],a.menu=!0,Object.assign(a.inp,{mx:0,mz:0,chop:!1}),ce("tap"),zt())},tab(J){c=J,zt()},hud(){},save:()=>t.save(),toast(J,C="info"){if([..._.children].find(tt=>tt.textContent===J&&!tt.classList.contains("out")))return;_.children.length>2&&_.firstChild.remove();let B=Ut("div","toast "+C);B.textContent=J,_.append(B),setTimeout(()=>B.classList.add("out"),2600+J.length*22),setTimeout(()=>B.remove(),3e3+J.length*22)},feed(J){Wt.toast(J,"info")},big(J,C,b){e.querySelector(".big")?.remove();let B=Ut("div","big","<h2></h2><p></p>");B.firstChild.textContent=J,B.firstChild.style.color=b,B.lastChild.textContent=C,e.append(B),setTimeout(()=>B.remove(),3400)},goal(J){Wt.toast(`Done: ${J.text}. +${Oe(J.cash)} cash`,"good")},flash(J){n.style.transition="none",n.style.opacity=J,n.offsetWidth,n.style.transition="opacity .55s",n.style.opacity=0},tag(J,C){let b=Ut("div","tag","",{style:`--c:${C}`});return b.textContent=J,p.append(b),Mt.push(b),b},threat(J){lt=J,f.classList.toggle("hide",!J)},weather(J){let C=d.querySelector(".wx");C.classList.toggle("hide",!J),J&&(C.textContent=`${J.name}: ${J.text}`,Wt.toast(`${J.name}! ${J.text}.`,"info"))},treebar(J){ut=J,j=1.8,v.querySelector("i").style.width=Ot(J.hp/J.max)*100+"%"},nest(){Re=""},cine(J){s.classList.toggle("cine",J),e.querySelector(".skip")?.remove(),e.querySelector(".rev")?.remove(),_.innerHTML="",J&&e.append(Ut("button","btn alt sm skip","Skip",{on:()=>a.skipHatch()}))},reveal(J){e.querySelector(".skip")?.remove();let C=ki[J.pet.k],b=Ut("div","rev",`<div class="r">${hn[C.r].name}${J.pet.m.length?", "+fe(J.pet):""}</div><h2>${J.pet.g?"Giant ":""}${C.name}</h2><p>${J.isNew?'<span class="new">New!</span>':""}Earns ${Oe(Pi(J.pet))} cash a second</p>`,{style:`--c:${hn[C.r].c}`});b.append(Ut("button","btn","Nice!",{on:()=>a.skipHatch()})),e.append(b)},welcome(J,C){let b=Ut("div","veil"),B=Ut("div","modal",`<h2>Welcome back</h2><p style="margin-top:8px">Your pets worked for ${hp(J.dt)} while you were away and earned</p><div class="sum">${Oe(J.cash)} cash</div>`);B.append(Ut("button","btn","Collect",{on:()=>{b.remove(),C()}})),b.append(B),e.append(b)},title(J){s.classList.add("title");let C=Ut("div","start","<div><h1>Eggwood</h1><p>Chop trees. Feed your egg. Hatch something wonderful.</p></div>");C.append(Ut("button","btn","Play",{on:()=>{C.remove(),s.classList.remove("title"),J()}})),e.append(C)},tick(){let J=a.P;if(R(l.cashB,"c",Oe(i.cash))&&V&&l.pc){l.pc.textContent=Oe(i.cash);for(let Dt of V.querySelectorAll(".btn[data-cost]"))Dt.dataset.cost&&Dt.disabled&&i.cash>=+Dt.dataset.cost&&(Dt.disabled=!1,Dt.innerHTML="Buy "+H(+Dt.dataset.cost))}let C=a.rate();R(l.cashS,"r",C?`+${Oe(C)}/s`:""),R(l.strB,"s",Oe(i.str))&&z(l.str),R(l.strS,"ss","strength");let b=J.stack.length,B=a.bagMax();R(l.bagB,"b",`${b}/${B}`)&&z(l.bag),R(l.bagS,"bs",b>=B?"run home!":"fruit"),l.bag.classList.toggle("full",b>=B);let tt=Bs[i.goal];if(m.classList.toggle("hide",!tt),tt){R(m.firstChild,"g",tt.text);let Dt=Ot(a.val(tt.stat)/tt.n);m.children[1].classList.toggle("hide",tt.n<2||["zone","bestRar","bestEgg"].includes(tt.stat)),m.querySelector("i").style.width=Dt*100+"%"}let ot=Mr(J.z);R(d.firstChild,"z",ot<0?"Eggwood Village":ye[ot].name);let nt=ye[i.zone+1],Et=d.children[1];Et.classList.toggle("hide",!nt),nt&&(Et.firstChild.style.width=Ot(i.str/nt.req)*100+"%",R(Et.lastChild,"zn",`${Oe(i.str)} / ${Oe(nt.req)} for ${nt.name}`)),k!==null&&ot!==k&&ot>=0&&!i.seen["z"+ot]&&(i.seen["z"+ot]=1,ot&&Wt.big(ye[ot].name,`${ye[ot].fruit} trees grow here`,"#fff6e2")),k=ot;let mt=$n[i.axe+1],Rt=yi[i.mounts];l.nshop.classList.toggle("dot",!!(mt&&i.cash>=mt.cost||Rt&&i.cash>=Rt.cost||xr.some(Dt=>a.lv(Dt.id)<Dt.max&&i.cash>=ha(Dt,a.lv(Dt.id)))));let gt=a.near,pt=gt.nest&&!a.hatch&&!b;if(L.classList.toggle("hide",!pt),pt){let Dt=[i.egg.s,i.egg.f,i.egg.m.join(),i.egg.g,a.lv("luck")].join("|");if(Dt!==Re){Re=Dt;let St=Vi[i.egg.s],wt=i.egg.s===15;L.querySelector("h3").textContent=St.name,Tr(L.querySelector("img"),"egg",i.egg.s,i.egg.m[0]),L.querySelector("i").style.width=wt?"100%":Ot(i.egg.f/St.need)*100+"%",L.querySelector("small").textContent=wt?"Fully grown":`${Oe(i.egg.f)} of ${Oe(St.need)} food to become a ${Vi[i.egg.s+1].name}`,L.querySelector(".odds").innerHTML=la(i.egg.s,a.lv("luck")).map((Xt,X)=>Xt?`<span style="--c:${hn[X].c}">${hn[X].name} ${Ty(Xt)}</span>`:"").join("")+i.egg.m.map(Xt=>`<span class="mu" style="--c:${Le[Xt].c}">${Le[Xt].name} x${Le[Xt].x}</span>`).join("")+(i.egg.g?'<span class="mu" style="--c:#fff">May be giant</span>':""),L.classList.toggle("young",i.egg.s<1)}}let it="";!pt&&!J.busy&&(gt.lift&&J.lift<0?it="<kbd>Hold click</kbd>Lift the log for strength":gt.shop?it="<kbd>E</kbd>Open the store":gt.tree&&i.st.felled<2&&J.swing<0?it="<kbd>Hold click</kbd>Chop":J.mount===null&&i.st.felled<1&&J.z>4&&(it="Follow the arrow to the apple trees")),J.trapped>0&&(it="Stuck in a trap!"),jt.h!==it&&(jt.h=it,E.innerHTML=it,E.classList.toggle("hide",!it)),R(l.ttrap.lastChild,"tr",String(i.traps)),l.tchop.style.opacity=gt.tree||gt.lift?1:.8,gt.shop!==jt.sh&&(jt.sh=gt.shop,E.style.pointerEvents=gt.shop?"auto":"",E.onclick=gt.shop?()=>Wt.open("shop"):null)},frame(J,C,b,B){let tt=a.P,ot=(mt,Rt,gt)=>(W.set(mt,Rt,gt).project(C),W.z<1);a.bots.forEach((mt,Rt)=>{let gt=Mt[Rt],pt=Math.hypot(mt.x-tt.x,mt.z-tt.z),it=pt<34&&ot(mt.x,mt.y+2.5+mt.stack.length*.66,mt.z);gt.style.display=it?"":"none",it&&(gt.style.transform=`translate(${(W.x+1)/2*b}px,${(1-W.y)/2*B}px) translate(-50%,-100%)`,gt.style.opacity=Ot((36-pt)/10),gt.classList.toggle("hunt",mt===lt))}),j-=J;let nt=j>0&&ut?.state==="up"&&ot(ut.x,ut.y+2.5,ut.z);v.classList.toggle("hide",!nt),nt&&(v.style.transform=`translate(${(W.x+1)/2*b}px,${(1-W.y)/2*B}px) translate(-50%,-50%)`);let Et=!1;if(lt){W.set(lt.x,lt.y+1.4,lt.z).applyMatrix4(C.matrixWorldInverse);let mt=W.z>0;W.applyMatrix4(C.projectionMatrix);let Rt=W.x,gt=W.y;if(mt&&(Rt=-Rt,gt=-gt),mt||Math.abs(Rt)>.95||Math.abs(gt)>.95){Et=!0;let pt=Math.atan2(gt*B,Rt*b),it=b/2-44,Dt=B/2-60,St=Math.min(it/Math.abs(Math.cos(pt)||.001),Dt/Math.abs(Math.sin(pt)||.001));T.style.transform=`translate(${b/2+Math.cos(pt)*St}px,${B/2-Math.sin(pt)*St}px) rotate(${Math.PI/2-pt}rad)`}}T.classList.toggle("hide",!Et)}};return Wt}var hh={low:{forest:.32,range:70,grass:8e3,span:36,shadow:1024,msaa:0,bloom:3,dpr:1,soft:!1},medium:{forest:.75,range:95,grass:24e3,span:46,shadow:1536,msaa:2,bloom:4,dpr:1.35,soft:!0},high:{forest:1,range:125,grass:6e4,span:60,shadow:2048,msaa:4,bloom:5,dpr:2,soft:!0}},Ey=document.getElementById("view"),ko=document.getElementById("pad"),qp=matchMedia("(pointer:coarse)").matches,Yp=location.hash.includes("test"),hi=nf();async function Cy(){try{await Promise.all([document.fonts.load('40px "Paytone One"'),document.fonts.load('700 16px "Nunito"')])}catch{}let i;try{i=new aa({canvas:Ey,antialias:!1,powerPreference:"high-performance"})}catch{document.getElementById("ui").innerHTML='<div class="veil"><div class="modal"><h2>3D is switched off</h2><p style="margin-top:10px">Eggwood needs WebGL. Try another browser, or turn on hardware acceleration.</p></div></div>';return}i.outputColorSpace=es,i.shadowMap.enabled=!0,i.shadowMap.type=Bc,i.info.autoReset=!0;let t=new Ui,e=bp(t,{grass:hh.high.grass,grassSpan:hh.high.span,shadow:2048}),n=op(i,{msaa:4,bloom:5}),s=new Mn(50,1,.12,420);t.environment=Nl(i),t.environmentIntensity=.24;let a=Ip(t),o=Pp(t),r=Lp(t,document.getElementById("pops")),c,l="high",h=1,u=1,f=1,p=()=>{u=innerWidth,f=innerHeight;let V=Math.min(devicePixelRatio||1,hh[l].dpr)*h;i.setPixelRatio(1),i.setSize(Math.max(2,Math.round(u*V)),Math.max(2,Math.round(f*V)),!1),n.size(Math.max(2,Math.round(u*V)),Math.max(2,Math.round(f*V))),s.aspect=u/f,s.updateProjectionMatrix()};function x(V){l=V;let N=hh[V];for(let[K,$]of[[e.gr.blades,1],[e.gr.flowers,.09]])K.geometry.instanceCount=Math.round(N.grass*$),K.material.userData.u.uSpan.value=N.span;n.main.samples!==N.msaa&&(n.main.samples=N.msaa,n.main.dispose()),n.bloom=N.bloom,o.quality(N.forest,N.range),c&&(c.trees.range=Math.min(105,N.range));let F=e.sun.shadow;F.mapSize.x!==N.shadow&&(F.mapSize.set(N.shadow,N.shadow),F.map?.dispose(),F.map=null),p()}let g=()=>hi.set.gfx==="auto",m=()=>{h=1,x(g()?qp?(navigator.hardwareConcurrency||4)>=6&&(navigator.deviceMemory||8)>=6?"medium":"low":"high":hi.set.gfx)};wa.sound=hi.set.sound,wa.music=hi.set.music;let d=!1,y=()=>{d||ch(hi)},_=Xp(hi,{save:y,gfx:m,replace(V){ch(V||Oo()),d=!0,location.reload()}});c=Gp({scene:t,cam:s,fx:r,village:a,S:hi,hooks:_}),c.attach(e),_.bind(c),c.menu=!0,document.body.classList.toggle("is-touch",qp),m(),addEventListener("resize",p),Ry(c,_,()=>hi.set.sens);let v=!1,T=()=>{v=!0,I=1.5,c.menu=!1,rh(),c.yaw=Math.PI/2*.75,c.pitch=.36;let V=lh(hi,c.rate());V&&V.cash>0&&(c.menu=!0,_.welcome(V,()=>{hi.cash+=V.cash,c.menu=!1,y()}))};location.hash.includes("play")?setTimeout(T,0):_.title(T);let A=0,E=performance.now(),L=0,w=0,S=0,I=3,U=V=>{v||(c.yaw=.5+Math.sin(performance.now()*12e-5)*.6,c.pitch=.2);let N=c.update(V),F=u/f<.8?c.near.nest&&!c.hatch&&!c.P.stack.length?.13:.06:f<480&&c.near.nest&&!c.hatch&&!c.P.stack.length?.12:0;A+=(F-A)*Math.min(1,V*4),A>.002?s.setViewOffset(u,f,0,f*A,u,f):s.view&&s.clearViewOffset(),e.update(V,N,s),o.update(N.z),r.update(V,s,u,f),_.frame(V,s,u,f);let K=n.out;K.kick.value=Math.max(0,r.shake-.3)*.05,n.render(t,s),Op(v?Mr(c.P.z):0)};function G(V){if(d)return;requestAnimationFrame(G);let N=(V-E)/1e3;if(E=V,!document.hidden&&(U(Ot(N,.001,.05)),Wp(_.isOpen?2:1),(L+=N)>8&&v&&(L=0,y()),N<.25&&(w+=N,S++),I-=N,w>1.5)){let F=w/S*1e3;w=S=0,g()&&I<0&&!Yp&&(F>23?(I=2,h>.72&&!(F>36&&l!=="low")?(h-=.14,p()):l!=="low"&&(h=1,x(l==="high"?"medium":"low"))):F<17.5&&h<1&&(I=9,h=Math.min(1,h+.07),p()))}}i.compile(t,s),Yp&&(window.eggwood={data:Hl,save:af,G:c,S:hi,ui:_,world:e,fx:r,pipe:n,cam:s,r:i,scene:t,frame:U,begin:T,quality:x,stop:()=>d=!0,step(V,N=1/30){for(let F=0;F<V/N;F++)c.update(N),r.update(N,s,u,f);U(1/60)}}),requestAnimationFrame(V=>{E=V,G(V)}),document.addEventListener("visibilitychange",()=>{if(Fp(document.hidden),document.hidden)v&&y();else if(v){let V=lh(hi,c.rate());V&&(hi.cash+=V.cash),E=performance.now()}}),addEventListener("pagehide",()=>v&&y())}function Ry(i,t,e){let n={},s=i.inp,a={KeyW:"u",ArrowUp:"u",KeyS:"d",ArrowDown:"d",KeyA:"l",ArrowLeft:"l",KeyD:"r",ArrowRight:"r"},o=()=>{s.mx=(n.r?1:0)-(n.l?1:0),s.mz=(n.d?1:0)-(n.u?1:0)},r=d=>/TEXTAREA|INPUT/.test(d.target.tagName)&&d.target.type!=="range";addEventListener("keydown",d=>{if(r(d))return;if(d.code==="Escape"){t.close();return}if(t.isOpen||document.body.classList.contains("title"))return;document.body.classList.remove("is-touch");let y=a[d.code];if(y&&(n[y]=1,o(),d.preventDefault()),d.repeat){d.code==="Space"&&d.preventDefault();return}d.code==="Space"&&(d.preventDefault(),i.hatch?i.skipHatch():s.jump=!0),d.code==="KeyJ"&&(s.chop=!0),d.code==="KeyF"&&(s.bonk=!0),d.code==="KeyR"&&(s.trap=!0),(d.code==="KeyE"||d.code==="Enter")&&(i.hatch?i.skipHatch():s.use=!0),d.code==="KeyB"&&t.open("shop"),d.code==="KeyP"&&t.open("pets"),d.code==="KeyM"&&t.open("map")}),addEventListener("keyup",d=>{let y=a[d.code];y&&(n[y]=0,t.isOpen||o()),d.code==="KeyJ"&&(s.chop=!1)});let c=()=>{for(let d in n)n[d]=0;o(),s.chop=!1};addEventListener("blur",c);let l=null,h=null,u=null,f=new Map,p=t.stick,x=p.firstChild,g=(d,y)=>{let _=.0052*e();i.yaw=hs(i.yaw-d*_),i.pitch=Ot(i.pitch+y*_,.06,1.15),i.lookT=2.2};ko.addEventListener("pointerdown",d=>{rh();try{ko.setPointerCapture(d.pointerId)}catch{}if(d.pointerType==="mouse"){document.body.classList.remove("is-touch"),h={id:d.pointerId,x:d.clientX,y:d.clientY},d.button===0&&(s.chop=!0);return}document.body.classList.add("is-touch"),f.set(d.pointerId,d),!l&&d.clientX<innerWidth*.46?(l={id:d.pointerId,x:d.clientX,y:d.clientY},p.style.left=d.clientX+"px",p.style.top=d.clientY+"px",x.style.transform="",p.classList.remove("hide")):h||(h={id:d.pointerId,x:d.clientX,y:d.clientY})}),ko.addEventListener("pointermove",d=>{if(l?.id===d.pointerId){let y=d.clientX-l.x,_=d.clientY-l.y,v=Math.hypot(y,_),T=52;if(v>T){let L=v-T;L>40&&(l.x+=y/v*(L-40),l.y+=_/v*(L-40),p.style.left=l.x+"px",p.style.top=l.y+"px"),y*=T/v,_*=T/v}x.style.transform=`translate(${y}px,${_}px)`;let E=Math.min(1,v/T)<.16?0:1/T;s.mx=y*E,s.mz=_*E}else h?.id===d.pointerId&&(g((d.clientX-h.x)*(d.pointerType==="mouse"?1:1.35),(d.clientY-h.y)*(d.pointerType==="mouse"?1:1.35)),h.x=d.clientX,h.y=d.clientY)});let m=d=>{f.delete(d.pointerId),l?.id===d.pointerId&&(l=null,s.mx=s.mz=0,p.classList.add("hide")),h?.id===d.pointerId&&(h=null,d.pointerType==="mouse"&&(s.chop=!1))};for(let d of["pointerup","pointercancel"])ko.addEventListener(d,m);ko.addEventListener("contextmenu",d=>d.preventDefault()),addEventListener("wheel",d=>{t.isOpen||(i.dist=Ot(i.dist*(1+Math.sign(d.deltaY)*.09),4.5,14))},{passive:!0}),document.addEventListener("gesturestart",d=>d.preventDefault()),addEventListener("pointerdown",()=>rh(),{capture:!0})}Cy();})();
