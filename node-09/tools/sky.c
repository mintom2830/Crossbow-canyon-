// Offline sky renderer: ray-marched cumulus over a hazy Mediterranean horizon.
// gcc -O3 -march=native -fopenmp tools/sky.c -lm -o sky && ./sky 4096 out.ppm
// Output is equirect, u=atan2(z,x)/2pi+.5, top 53% of the sphere only; stored as pow(radiance/2, 1/2.2).
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <stdint.h>
typedef struct{float x,y,z;}v3; static v3 V(float x,float y,float z){v3 r={x,y,z};return r;}
static v3 add(v3 a,v3 b){return V(a.x+b.x,a.y+b.y,a.z+b.z);} static v3 mul(v3 a,float s){return V(a.x*s,a.y*s,a.z*s);} static float dot(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static v3 mix(v3 a,v3 b,float t){return add(mul(a,1-t),mul(b,t));} static float cl(float x,float a,float b){return x<a?a:x>b?b:x;} static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static uint32_t H(int x,int y,int z,int s){uint32_t h=x*374761393u+y*668265263u+z*2147483647u+s*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2246822519u;return h^(h>>13);}
static float hf(int x,int y,int z,int s){return H(x,y,z,s)/4294967296.f;}
static float gr(int x,int y,int z,int s,float a,float b,float c){float u=hf(x,y,z,s)*2-1,t=hf(x,y,z,s+7)*6.2831853f,r=sqrtf(1-u*u);return a*r*cosf(t)+b*r*sinf(t)+c*u;}
static float q(float t){return t*t*t*(t*(t*6-15)+10);}
static float perlin(float x,float y,float z,int p,int s){int i=floorf(x),j=floorf(y),k=floorf(z);float a=x-i,b=y-j,c=z-k,u=q(a),v=q(b),w=q(c),r=0;
 for(int n=0;n<8;n++){int dx=n&1,dy=n>>1&1,dz=n>>2;r+=gr((i+dx)%p,(j+dy)%p,(k+dz)%p,s,a-dx,b-dy,c-dz)*(dx?u:1-u)*(dy?v:1-v)*(dz?w:1-w);}return r;}
static float worley(float x,float y,float z,int p,int s){int i=floorf(x),j=floorf(y),k=floorf(z);float m=9;for(int c=-1;c<=1;c++)for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){int X=(i+a+p)%p,Y=(j+b+p)%p,Z=(k+c+p)%p;float dx=i+a+hf(X,Y,Z,s)-x,dy=j+b+hf(X,Y,Z,s+1)-y,dz=k+c+hf(X,Y,Z,s+2)-z;float d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}return 1-cl(sqrtf(m),0,1);}
#define N 128
static float A[N*N*N],B[N*N*N];
static float smp(float*T,v3 p){float x=p.x-floorf(p.x),y=p.y-floorf(p.y),z=p.z-floorf(p.z);x*=N;y*=N;z*=N;int i=x,j=y,k=z;float a=x-i,b=y-j,c=z-k;i&=N-1;j&=N-1;k&=N-1;int I=(i+1)&(N-1),J=(j+1)&(N-1),K=(k+1)&(N-1);
#define G(i,j,k) T[((k)*N+(j))*N+(i)]
 return ((G(i,j,k)*(1-a)+G(I,j,k)*a)*(1-b)+(G(i,J,k)*(1-a)+G(I,J,k)*a)*b)*(1-c)+((G(i,j,K)*(1-a)+G(I,j,K)*a)*(1-b)+(G(i,J,K)*(1-a)+G(I,J,K)*a)*b)*c;}
static const float LO=1250,HI=3100; static v3 SUN;
static float dens(v3 p,int det){float h=(p.y-LO)/(HI-LO);if(h<0||h>1)return 0;
 float cov=smp(A,V(p.x/17000+.31,.37,p.z/17000+.12)); cov=ss(.325,.68,cov);
 float s=smp(A,V(p.x/5200,p.y/5200,p.z/5200)); float prof=ss(0,.07,h)*(1-ss(.18+.75*cov,.30+.85*cov,h));
 float d=s*prof-(1-cov*.62); if(d<=0)return 0; d/=.62;
 if(det){float e=smp(B,V(p.x/1150,p.y/1150,p.z/1150))*.68+smp(B,V(p.x/370,p.y/370,p.z/370))*.32; float k=mix(V(1-e,0,0),V(e,0,0),ss(.0,.25,h)).x; d-=k*.42*(1-ss(.0,.8,d)); }
 return d<=0?0:cl(d*2.2,0,1);}
static float hg(float c,float g){return (1-g*g)/(12.566f*powf(1+g*g-2*g*c,1.5f));}
static v3 skycol(v3 d){float y=fmaxf(d.y,0),c=dot(d,SUN);float t=powf(1-y,3.6f);v3 z=V(.062f,.19f,.56f),h=V(.58f,.74f,.93f);v3 s=mix(z,h,t*.88f);s=mix(s,V(.13f,.30f,.66f),.42f*powf(1-y,1.3f)*(1-t));
 s=add(s,mul(V(1.0f,.86f,.62f),.16f*powf(cl(c,0,1),7)+.55f*powf(cl(c,0,1),90)+.10f*t*powf(cl(c*.5f+.5f,0,1),3)));return s;}
static float ridge(float u,int f,int s){float r=0,a=.5;for(int i=0;i<7;i++){r+=a*(1-fabsf(perlin(u*f,3.3f+i,s*.7f,f,s+i))*2.2f);f*=2;a*=.52f;}return r;}
int main(int c,char**v){int WW=atoi(v[1]),HF=WW/2,HH=HF*.53;float l=sqrtf(.66f*.66f+.70f*.70f+.36f*.36f);SUN=V(.66f/l,.70f/l,-.36f/l);
#pragma omp parallel for
 for(int k=0;k<N;k++)for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=(float)i/N,y=(float)j/N,z=(float)k/N,p=0,a=.55f;int f=4;for(int o=0;o<5;o++){p+=a*perlin(x*f,y*f,z*f,f,o*11);f*=2;a*=.5f;}
  float w=worley(x*4,y*4,z*4,4,50)*.6f+worley(x*8,y*8,z*8,8,60)*.27f+worley(x*16,y*16,z*16,16,70)*.13f; float pp=cl(p*.95f+.5f,0,1);A[(k*N+j)*N+i]=cl(pp*.55f+w*.62f-.06f,0,1);
  B[(k*N+j)*N+i]=worley(x*6,y*6,z*6,6,80)*.55f+worley(x*12,y*12,z*12,12,90)*.3f+worley(x*24,y*24,z*24,24,99)*.15f;}
 unsigned char*O=malloc(WW*HH*3);
#pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<HH;j++)for(int i=0;i<WW;i++){float ph=((i+.5f)/WW-.5f)*6.2831853f,th=(j+.5f)/HF*3.14159265f;v3 d=V(sinf(th)*cosf(ph),cosf(th),sinf(th)*sinf(ph));v3 col=skycol(d);
  float T=1;v3 L=V(0,0,0);float el=asinf(d.y);
  if(d.y>.012f){float t0=LO/d.y,t1=HI/d.y;if(t0<60000){t1=fminf(t1,t0+16000);int n=d.y>.25f?110:170;float dt=(t1-t0)/n;float t=t0+dt*hf(i,j,3,1);float mu=dot(d,SUN);float ph1=.62f*hg(mu,.62f)+.38f*hg(mu,-.22f);float tm=t0;float wsum=0;
    for(int s=0;s<n&&T>.01f;s++,t+=dt){v3 p=mul(d,t);float e=dens(p,1);if(e<=.001f)continue;float sig=.026f*e;float od=0,st=45;v3 q2=p;for(int m=0;m<7;m++){q2=add(q2,mul(SUN,st));od+=dens(q2,m<4)*st*.026f;st*=1.55f;}
     float hgt=(p.y-LO)/(HI-LO);float be=expf(-od)+.42f*expf(-od*.28f)+.14f*expf(-od*.07f);float pw=1-.55f*expf(-e*6);v3 lit=mul(V(1.0f,.93f,.83f),be*pw*(ph1*15.f+.80f));v3 amb=mix(V(.36f,.42f,.54f),V(.58f,.70f,.90f),ss(0,.7f,hgt));v3 S=add(lit,amb);float a=1-expf(-sig*dt);L=add(L,mul(S,T*a));tm+=0;wsum+=T*a;T*=1-a;}
    float hz=1-expf(-t0/15000.f);L=add(mul(L,1-hz),mul(skycol(d),hz*(1-T)));}
    col=add(mul(col,T),L);}
  float u=(float)i/WW; v3 hor=V(.58f,.68f,.80f);
  // far mountains, two hazy layers, then sea / haze below the horizon
  float m1=.040f+.20f*powf(ridge(u,5,4),1.7f)*(.35f+.65f*ss(.35f,.7f,perlin(u*4,.5f,.5f,4,77)+.5f)),m2=.012f+.10f*powf(ridge(u,9,23),1.8f)*(.3f+.7f*ss(.4f,.7f,perlin(u*6,.5f,.5f,6,99)+.5f));
  float sl1=ridge(u+.0006f,5,4)-ridge(u-.0006f,5,4);
  float a1=ss(0,.0016f,m1-el),a2=ss(0,.0016f,m2-el); float rk=perlin(u*160,el*260,1,160,5)*.5f+perlin(u*320,el*520,1,320,6)*.35f;
  col=mix(col,mix(V(.30f,.40f,.55f),hor,.42f+.3f*ss(m1,0,el)),a1*.96f); col=add(col,mul(V(.05f,.045f,.035f),a1*(rk+sl1*7)*(1-a2)));
  col=mix(col,mix(V(.17f,.23f,.21f),hor,.30f+.35f*ss(m2,0,el)),a2); col=add(col,mul(V(.05f,.055f,.035f),a2*rk));
  if(el<0){v3 sea=mix(V(.10f,.26f,.36f),hor,expf(el*22));col=mix(col,sea,ss(0,-.004f,el));}
  float cc[3]={col.x,col.y,col.z};for(int k=0;k<3;k++){float x=powf(cl(cc[k]*.5f,0,1),1/2.2f)*255+(hf(i,j,k,9)-.5f)*1.2f;O[(j*WW+i)*3+k]=(unsigned char)cl(x+.5f,0,255);}}
 FILE*f=fopen(v[2],"wb");fprintf(f,"P6\n%d %d\n255\n",WW,HH);fwrite(O,3,WW*HH,f);fclose(f);return 0;}
