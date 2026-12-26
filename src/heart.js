// The Heart: sculpted stem and foot, lace veil, true gills, pearl warts, dew. All parts share one living deformation.
import * as THREE from 'three';
import {unzlibSync} from 'fflate';
import packed from './heart.bin';
import {U,mat} from './gfx.js';
import {height,HEART,rng,vnoise} from './terrain.js';
import {Build,envMushroom} from './geo.js';
const CAPY=4.525,R=3.5;
export const HU={uHit:{value:0},uBase:{value:new THREE.Vector3(HEART.x,height(HEART.x,HEART.z)-.06,HEART.z)}};
// ---------- shared shader code ----------
const VH=/*glsl*/`
uniform vec3 uBase;
vec3 breathe(vec3 p){float s=.5+.5*sin(uTime*1.7);float q=(sin(uTime*1.7+.6)*.5+uBeat*.7);float r=length(p.xz);
 float c=smoothstep(4.25,5.6,p.y);p.xz*=1.+.022*q*c;p.y+=.075*q*c*(1.-.35*r/3.5);
 float st=smoothstep(.15,1.,p.y)*(1.-smoothstep(3.8,4.5,p.y));p.xz*=1.+st*.045*pulse(-p.y*1.1).w;
 float sw=p.y*p.y*.0022*(.25+.75*uSway);p.x+=sw*sin(uTime*.9);p.z+=sw*cos(uTime*.75);
 float g=smoothstep(1.3,3.,r)*(1.-smoothstep(1.2,2.4,p.y));p.y+=g*(groundH(uBase.xz+p.xz)-.06-uBase.y);return p;}
vec3 place(vec3 p){return living(uBase+breathe(p));}`;
const LIT=/*glsl*/`
uniform float uHit;uniform vec3 uBase;
float D(float nh,float a){float a2=a*a;float d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
vec3 lobe(vec3 N,vec3 V,vec3 L,vec3 C,vec3 alb,float ro,float f0,float sss,float wrap){float nl=dot(N,L);vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);float F=f0+(1.-f0)*pow(1.-vh,5.);float d=max((nl+wrap)/((1.+wrap)*(1.+wrap)),0.);vec3 c=alb*d*.32;c+=min(D(nh,max(ro*ro,.012)),24.)*F*max(nl,0.)*.25;c+=alb*alb*sss*pow(max(dot(V,-normalize(L+N*.35)),0.),3.)*.9;return c*C;}
// a small studio rig that travels with the Heart, so relief is always readable
vec3 heartLight(vec3 P,vec3 N,vec3 V,vec3 alb,float ro,float f0,float sss,float ao,float h){
 float sh=shadowAt(P,N);vec3 c=vec3(0);
 c+=lobe(N,V,normalize(vec3(-.62+.10*sin(uTime*.5),.52,.60)),vec3(3.25,2.55,2.75),alb,ro,f0,sss,.12)*mix(ao,1.,.15);
 c+=lobe(N,V,normalize(vec3(.88,.30,-.32)),vec3(.40,1.70,2.75),alb,ro,f0,sss,.05)*mix(ao,1.,.25);
 c+=lobe(N,V,normalize(vec3(.35,-.25,.9)),vec3(.34,.12,.42),alb,ro*1.1,f0,sss,.4)*ao;
 c+=lobe(N,V,uMoonDir,uMoonCol*1.1,alb,ro,f0,sss,.05)*sh;
 float gl=smoothstep(.6,4.2,h)*(1.-smoothstep(4.3,4.6,h));c+=alb*vec3(1.6,.42,.85)*gl*(.5+.5*N.y+.35)*.55*ao; // glow falling from the gills
 vec3 L0=texture2D(uLight,fuv(P.xz)).rgb;L0=mix(vec3(lum(L0)),L0,.65);c+=alb*L0*exp(-h*.42)*(.5-.5*N.y*.6)*.40*ao;
 c+=alb*mix(vec3(.05,.025,.10),vec3(.07,.10,.20),N.y*.5+.5)*uAmb*ao*1.2;
 float fr=pow(1.-max(dot(N,V),0.),4.);vec3 rf=reflect(-V,N);float env=texture2D(uNoise,rf.xz*.21+rf.y*.17+.4).r;c+=fr*(1.-ro)*env*vec3(.5,.55,.95)*.55*ao;
 float bd;waveBump(P.xz,bd);c+=alb*bd*vec3(1.,.5,.9)*.35;c+=vec3(1.,.2,.12)*uHit*(.10+.7*fr);return c;}
vec3 bump(vec3 P,vec3 N,float dx,float dy,float s){vec3 sx=dFdx(P),sy=dFdy(P);vec3 r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dx*r1+dy*r2);return normalize(abs(det)*N-s*g);}
// angle around an axis with clean derivatives over the wrap
void ang(vec2 q,out float a,out vec2 da){a=atan(q.y,q.x)/6.28318;float b=fract(a+.5);vec2 d1=vec2(dFdx(a),dFdy(a)),d2=vec2(dFdx(b),dFdy(b));da=dot(d1,d1)<=dot(d2,d2)?d1:d2;}
`;
const DFS=`void main(){gl_FragColor=vec4(1.);}`;
const m2=(vs,fs,o={})=>mat(VH+vs,LIT+fs,{uniforms:HU,...o});
const dm=(vs)=>mat(VH+vs,DFS,{uniforms:HU});
// ---------- sculpted body ----------
function unpack(){const b=unzlibSync(packed),dv=new DataView(b.buffer,b.byteOffset);const nv=dv.getInt32(0,true),nt=dv.getInt32(4,true);let o=8;
 const p16=()=>{const a=new Int16Array(nv);let s=0;for(let i=0;i<nv;i++){s=(s+(b[o+i]|b[o+nv+i]<<8))<<16>>16;a[i]=s;}o+=nv*2;return a;};
 const d8=()=>{const a=new Uint8Array(nv);let s=0;for(let i=0;i<nv;i++){s=(s+b[o+i])&255;a[i]=s;}o+=nv;return a;};const s8=x=>x<<24>>24;
 const P=[p16(),p16(),p16()],N=[d8(),d8(),d8()],ao=d8(),th=d8(),bl=d8(),vi=d8(),rc=d8(),rs=d8(),rl=p16();const n3=nt/3;
 const i24=()=>{const a=new Int32Array(n3);for(let i=0;i<n3;i++)a[i]=(b[o+i]|b[o+n3+i]<<8|b[o+2*n3+i]<<16)<<8>>8;o+=n3*3;return a;};const B=i24(),e1=i24(),e2=i24();
 const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),A=new Float32Array(nv*4),C=new Float32Array(nv*3),ix=new Uint32Array(nt);
 for(let i=0;i<nv;i++){for(let k=0;k<3;k++){pos[i*3+k]=P[k][i]/4000;nor[i*3+k]=s8(N[k][i])/127;}A.set([ao[i]/255,th[i]/255,bl[i]/255,vi[i]/255],i*4);C.set([s8(rc[i])/127,s8(rs[i])/127,rl[i]/4000],i*3);}
 let s=0;for(let i=0;i<n3;i++){s+=B[i];ix[i*3]=s;ix[i*3+1]=s+e1[i];ix[i*3+2]=s+e2[i];}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('aA',new THREE.BufferAttribute(A,4));g.setAttribute('aC',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(ix,1));const vn=dv.getInt32(o,true);o+=4;const vines=[];for(let i=0;i<vn;i++){const L=[];for(let k=0;k<70;k++){L.push([dv.getInt16(o,true)/4000,dv.getInt16(o+2,true)/4000,dv.getInt16(o+4,true)/4000]);o+=6;}vines.push(L);}return{vines,g,pos,nor,A,C,nv};}
const BODYV=`attribute vec4 aA;attribute vec3 aC;varying vec3 vP,vN,vO,vC;varying vec4 vA;void main(){vO=position;vA=aA;vC=aC;vN=normal;vec3 p=place(position);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const BODYF=/*glsl*/`varying vec3 vP,vN,vO,vC;varying vec4 vA;
vec4 TG(vec2 u,vec2 g1,vec2 g2){u=u*512.+.5;vec2 i=floor(u),f=u-i;f=f*f*f*(f*(f*6.-15.)+10.);return textureGrad(uNoise,(i+f-.5)/512.,g1,g2);}
struct S{float h,scale,vein,fib;};
S skin(float a,vec2 da,float l,vec2 dl,float root,float lo){S s;vec2 X=vec2(da.x,dl.x),Y=vec2(da.y,dl.y);
 #define N4(fa,fl) TG(vec2(a*fa,l*fl),vec2(X.x*fa,X.y*fl),vec2(Y.x*fa,Y.y*fl))
 
 #ifdef LITE
 float w=.5;vec4 A=N4(4.,.085),C=N4(21.,.55);float fib=A.g*.70+C.r*.52;
 #else
 float w=N4(2.,.21).r;vec4 A=N4(4.,.085),B=N4(9.,.23),C=N4(21.,.55),E=N4(47.,1.3);
 float fib=A.g*.46+B.g*.34+C.r*.26+E.r*.16;
 #endif

 vec2 q=vec2(a*(root>.5?1.:2.),l*(root>.5?.17:.30)+w*.05);vec2 gq=vec2(root>.5?1.:2.,root>.5?.17:.30);float cell=TG(q,X*gq,Y*gq).b;
 float pl=smoothstep(.02,.42,cell);s.scale=pl*lo;s.fib=fib;
 vec2 g3=vec2(1.,.105);float v1=TG(vec2(a,l*.105)+w*.035,X*g3,Y*g3).b;
 #ifdef LITE
 float v2=1.;
 #else
 vec2 g4=vec2(3.,.31);float v2=TG(vec2(a*3.,l*.31)+w*.06,X*g4,Y*g4).b;
 #endif

 s.vein=pow(smoothstep(.12,.0,v1),1.6)+.40*pow(smoothstep(.13,.0,v2),1.6);
 s.h=fib*1.05+s.scale*(.20+.12*C.r)-.42*smoothstep(.10,.0,v1)-.10*smoothstep(.12,.0,v2);return s;}
// value plus its true slope towards the next pixel right and up
S full(vec2 q1,vec2 q2,vec3 O,float l,float bl,out vec2 dh){float a,b;vec2 da,db;ang(q1,a,da);vec2 dy=vec2(dFdx(O.y),dFdy(O.y)),dl=vec2(dFdx(l),dFdy(l));a+=O.y*.035;da+=dy*.035;ang(q2,b,db);
 float lo=smoothstep(3.0,1.2,O.y);float k=smoothstep(.3,.7,bl);S A,B;A.h=0.;A.scale=0.;A.vein=0.;A.fib=0.;B=A;vec2 ha=vec2(0),hb=vec2(0);
 if(k<.996){A=skin(a,da,O.y,dy,0.,lo);ha=vec2(skin(a+da.x,da,O.y+dy.x,dy,0.,lo).h,skin(a+da.y,da,O.y+dy.y,dy,0.,lo).h)-A.h;}
 if(k>.004){B=skin(b,db,l,dl,1.,.8);hb=vec2(skin(b+db.x,db,l+dl.x,dl,1.,.8).h,skin(b+db.y,db,l+dl.y,dl,1.,.8).h)-B.h;}
 S r;r.h=mix(A.h,B.h,k);r.scale=mix(A.scale,B.scale,k);r.vein=mix(A.vein,B.vein,k);r.fib=mix(A.fib,B.fib,k);dh=mix(ha,hb,k);return r;}
void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.05);
 float ao=vA.x,bl=vA.z,vine=vA.w;float y=vO.y;
 vec2 dh;S s=full(vO.xz,vC.xy,vO,vC.z,bl,dh);
 float hd=s.h;vec3 N0=N;float dist=length(cameraPosition-vP);
 // height differences between neighbouring pixels give the normal
 N=bump(vP,N,dh.x,dh.y,.060*(1.-vine*.8)*smoothstep(90.,18.,dist));
 vec3 g3=texture2D(uNoise,vO.xz*.8+vO.y*.31).rgb;
 float cav=smoothstep(.22,.95,s.h);float up=smoothstep(.2,4.2,y);
 // flesh: ivory and lilac above, wine and umber in the foot, plum in every crevice
 vec3 ivory=vec3(1.,.86,.84),lilac=vec3(.64,.40,.95),wine=vec3(.92,.30,.62),umber=vec3(.50,.26,.98),plum=vec3(.13,.012,.17);
 vec3 c=mix(mix(wine,umber,g3.r),mix(lilac,ivory,smoothstep(.25,.85,s.fib)),smoothstep(-.5,1.5,y+g3.r*1.1-bl*.35));
 c=mix(plum,c,.06+.94*cav);c=mix(vec3(lum(c)),c,1.22);c=mix(c,vec3(.98,.80,.62),smoothstep(.45,.95,s.scale)*.50*(.4+.6*g3.g));
 c=mix(c,vec3(1.,.70,.42),smoothstep(.55,.8,g3.r)*.18);
 // velvet lichen where dew settles
 float mo=smoothstep(.35,.85,N0.y*.75+g3.r*.55)*smoothstep(2.1,.25,y)*smoothstep(.25,.6,ao);vec3 li=mix(vec3(.02,.30,.34),vec3(.10,.50,.36),g3.g)*(.5+1.1*texture2D(uNoise,vO.xz*3.1).a);c=mix(c,li,mo*.30);
 float ro=mix(.50,.24,cav*(1.-mo));ro=mix(ro,.9,mo);
 float thin=1.-vA.y;float sss=.30+.8*thin;float dk=ao*mix(.42,1.,cav);
 // light rises through the veins, from the root tips up to the cap
 float path=mix(-y*1.1,vC.z*.95-1.4,smoothstep(.3,.7,bl));vec4 PU=pulse(path+(g3.r-.5)*1.2);float pu=PU.w;
 vec3 vc=mix(vec3(1.,.42,.10),vec3(1.,.16,.52),smoothstep(-3.5,1.,-path+g3.g-2.));vec3 e=(vc*.80+mix(PU.rgb,vec3(1.),.18*pu)*pu*4.4)*s.vein*mix(1.,.55,mo)*smoothstep(4.6,3.2,y)*(.35+.65*ao);
 // climbing mycelium
 c=mix(c,vec3(.55,.85,.90),vine);e+=PU.rgb*pu*uTrip*(.06+.40*cav*(1.-cav))*(1.-mo*.6);e=mix(e,vec3(.10,.85,.95)*(.25+1.5*pow(.5+.5*sin(y*2.4-uTime*3.1+atan(vO.z,vO.x)),3.)),vine);ro=mix(ro,.22,vine);
 e+=c*vec3(1.,.35,.5)*thin*.22;float nvv=max(dot(N,V),0.);vec3 pearl=.5+.5*cos(6.283*(vec3(1.,1.15,1.35)*(1.-nvv)*.9+vec3(.02,.36,.66)+s.fib*.35+y*.09));e+=pearl*pow(1.-nvv,1.6)*(.05+.17*cav)*(1.-mo)*(.35+.65*ao);
 float gl=step(.985,texture2D(uNoise,vO.xz*2.3+vO.y*1.7).a)*smoothstep(26.,7.,dist);e+=vec3(1.,.85,.6)*gl*pow(max(dot(N,V),0.),2.)*.5*(.5+.5*sin(uTime*3.+vO.x*90.));
 gl_FragColor=vec4(min(heartLight(vP,N,V,c,ro,.045,sss,dk,y)+e,vec3(6.)),1.);}`;
// ---------- cap ----------
const DOME=[[0,.62],[.35,.58],[.68,.40],[.92,.12],[1,-.06],[.97,-.12]],UNDER=[[.97,-.12],[.8,.02],[.5,.12],[.22,.12],[.1,.02]];
const cat=(P,v)=>{const n=P.length-1,t=Math.min(v*n,n-1e-6),i=Math.floor(t),k=t-i,g=q=>P[Math.max(0,Math.min(n,q))];const[A,B,C,D]=[g(i-1),g(i),g(i+1),g(i+2)];const h=j=>.5*((2*B[j])+(-A[j]+C[j])*k+(2*A[j]-5*B[j]+4*C[j]-D[j])*k*k+(-A[j]+3*B[j]-3*C[j]+D[j])*k*k*k);return[Math.max(0,h(0)),h(1)];};
const wob=t=>1+.020*(Math.sin(t*3+1.3)+.6*Math.sin(t*5+3)+.4*Math.sin(t*2-1.3))+.006*Math.sin(t*17);
const capP=(u,v,P=DOME,lift=0)=>{const[r,y]=cat(P,v),t=u*6.28318,k=wob(t);const d=lift?0:(vnoise(Math.cos(t)*r*2.2+9,Math.sin(t)*r*2.2+9)-.5)*.10*Math.min(1,r*2);const rim=Math.pow(Math.min(1,r),8)*.035*Math.sin(t*11+2);return[Math.cos(t)*r*k*R,CAPY+(y+rim)*R+d,Math.sin(t)*r*k*R];};
const STDV=`attribute vec2 uv2h;varying vec3 vP,vN,vO;varying vec2 vU;void main(){vO=position;vN=normal;vU=uv2h;vec3 p=place(position);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
function geo(b){const g=new THREE.BufferGeometry();const A=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));A('position',b.p,3);A('normal',b.n,3);A('uv2h',b.u,2);A('aCol',b.c,3);g.setIndex(b.i);return g;}
export function buildHeart(gfx,w,q){
 const S=gfx.scene,r=rng(777),V3=(x,y,z)=>new THREE.Vector3(x,y,z);w.heartU=HU;
 const add=(g,m,vs)=>{const o=new THREE.Mesh(g,m);g.boundingSphere=new THREE.Sphere(V3(HU.uBase.value.x,HU.uBase.value.y+3,HU.uBase.value.z),9);o.userData.reach=10;if(vs)o.userData.dm=dm(vs);S.add(o);return o;};
 const body=unpack();add(body.g,m2(BODYV,BODYF),BODYV);
 // cap skin
 {const b=new Build();b.surf((u,v)=>capP(u,v),220,72,{flip:true});add(geo(b),m2(STDV,/*glsl*/`varying vec3 vP,vN,vO;varying vec2 vU;
 vec4 G4(vec2 u,vec2 a,vec2 b){return textureGrad(uNoise,u,a,b);}
 float capH(float a,vec2 da,float r,vec2 dr,vec2 p,vec2 px,vec2 py,float rim,float sm){float f1=G4(vec2(a*14.,r*.12),vec2(da.x*14.,dr.x*.12),vec2(da.y*14.,dr.y*.12)).g,f2=G4(vec2(a*34.,r*.30),vec2(da.x*34.,dr.x*.30),vec2(da.y*34.,dr.y*.30)).r;return f1*.55+f2*.20+G4(p*1.1,px*1.1,py*1.1).r*.18+rim*sm*.275*sin(a*829.38);}
 void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<-.25)discard;if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.05);float t=uTime;float v=vU.y,u=vU.x;float dist=length(cameraPosition-vP);
  vec4 n1=texture2D(uNoise,vO.xz*.085+t*.0012),n2=texture2D(uNoise,vO.xz*.31),n3=texture2D(uNoise,vO.xz*1.1);
  float a;vec2 da;ang(vO.xz,a,da);float rr=length(vO.xz);vec2 dr=vec2(dFdx(rr),dFdy(rr));
  float f1=textureGrad(uNoise,vec2(a*14.,rr*.12),vec2(da.x*14.,dr.x*.12),vec2(da.y*14.,dr.y*.12)).g,f2=textureGrad(uNoise,vec2(a*34.,rr*.30),vec2(da.x*34.,dr.x*.30),vec2(da.y*34.,dr.y*.30)).r;
  float rim=smoothstep(.62,.98,v);float str=.5+.5*sin(a*6.28318*132.);str=mix(.5,str,smoothstep(1.3,.4,length(da)*6.28*132.));
  vec2 px=dFdx(vO.xz),py=dFdy(vO.xz);float sm=smoothstep(1.3,.4,length(da)*829.38);float hd=capH(a,da,rr,dr,vO.xz,px,py,rim,sm);N=bump(vP,N,capH(a+da.x,da,rr+dr.x,dr,vO.xz+px,px,py,rim,sm)-hd,capH(a+da.y,da,rr+dr.y,dr,vO.xz+py,px,py,rim,sm)-hd,.050*smoothstep(90.,18.,dist));
  // the colours keep the old character: sunset crown, magenta slopes, violet rim
  vec3 col=mix(vec3(1.,.44,.08),vec3(.98,.10,.30),smoothstep(.08,.58,v+(n1.r-.5)*.34));col=mix(col,vec3(.30,.05,.86),smoothstep(.52,.98,v+(n2.r-.5)*.30));col*=.62+.62*f1;
  float k=n1.r*5.2+n2.r*1.1+rr*.42-t*.16;float ln=abs(fract(k)-.5);float aw=fwidth(k);float bnd=smoothstep(.40,.47,ln)*smoothstep(1.,.2,aw);float hair=smoothstep(.475-aw,.495,ln)*smoothstep(1.,.2,aw);
  vec3 tq=pal(hueField(vP.xz)*.5+.62+n1.g*.25);col=mix(col,col*.35+tq*.28,bnd*.55*uTrip);vec3 e=tq*hair*(.55+.6*uBeat)*uTrip;
  vec4 PU=pulse(-5.2-rr*1.5+(n1.r-.5)*2.);float pu=PU.w;e+=mix(vec3(1.,.40,.18),vec3(1.,.12,.62),v)*.06*(.4+f1)+PU.rgb*pu*uTrip*(.05+.16*f1+1.3*hair+.10*bnd);
  e+=vec3(1.,.26,.50)*rim*(.16+.22*pu)*(.45+.55*str); // gill light shining through the thin rim
  float ro=.24+.16*n3.r;vec3 c=heartLight(vP,N,V,col,ro,.05,.30,1.,5.)*.86;
  vec3 H=normalize(normalize(vec3(-.62,.52,.60))+V);c+=vec3(1.,.92,.85)*pow(max(dot(normalize(mix(N,normalize(vN),.55)),H),0.),260.)*1.7;
  gl_FragColor=vec4(min(c+e,vec3(6.)),1.);}`),STDV);}
 // true gills: three generations of blades under a glowing ceiling
 {const b=new Build();b.surf((u,v)=>capP(u,v,UNDER,1),180,18,{col:[0,0,0]});const inner=(rad)=>{let lo=0,hi=1;for(let i=0;i<22;i++){const m=(lo+hi)/2;if(cat(UNDER,m)[0]>rad)lo=m;else hi=m;}return cat(UNDER,lo)[1];};const yc=[];for(let i=0;i<=60;i++)yc.push(inner(i/60));const Y=x=>{const t=Math.max(0,Math.min(59.99,x*60)),i=t|0;return yc[i]+(yc[i+1]-yc[i])*(t-i);};
  const N=144;for(let gen=0;gen<3;gen++){const n=gen===2?N*2:N,r0=[.272,.53,.76][gen],off=[0,.5,.25][gen]/N;for(let i=0;i<n;i++){const an=(i/n+off)*6.28318+(r()-.5)*.006,wv=r()*6,dp=[.115,.075,.045][gen]*(.85+r()*.3);b.surf((s,v)=>{const x=r0+(.985-r0)*v,A=an+.010*Math.sin(v*11+wv)*v+.012*s*Math.sin(v*7+wv);const env=Math.pow(Math.max(0,Math.sin(Math.min(1,v*.93+.07)*3.14159)),.55);const k=wob(A);const y=Y(x)+.008-dp*env*s*(1+.10*Math.sin(v*23+wv));return[Math.cos(A)*x*k*R,CAPY+y*R,Math.sin(A)*x*k*R];},2,12,{col:[1,gen/2,0]});}}
  const vs=`attribute vec3 aCol;`+STDV.replace('varying vec2 vU;','varying vec2 vU;varying vec3 vK;').replace('vU=uv2h;','vU=uv2h;vK=aCol;');
  add(geo(b),m2(vs,/*glsl*/`varying vec3 vP,vN,vO;varying vec2 vU;varying vec3 vK;void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);float t=uTime;float rr=length(vO.xz);vec4 PU=pulse(-5.-rr*1.5);float pu=PU.w;
   if(vK.x<.5){if(dot(vec3(0,1,0),V)>.12&&rr>3.2)discard;vec3 c=mix(mix(vec3(.40,.03,.18),vec3(1.,.30,.34),.25+.5*pu),vec3(.55,.10,.75),smoothstep(3.1,3.45,rr));gl_FragColor=vec4((c*.28+PU.rgb*pu*.35)*smoothstep(.3,1.2,rr),1.);return;}
   if(dot(N,V)<0.)N=-N;float d=vU.x;float f=texture2D(uNoise,vec2(rr*.55,d*.10+atan(vO.z,vO.x)*3.)).r;float nv=max(dot(N,V),0.);
   vec3 col=mix(vec3(.98,.34,.42),vec3(1.,.80,.70),smoothstep(.55,1.,d));col=mix(col,vec3(.72,.22,.80),smoothstep(2.2,3.5,rr)*.55);col*=.72+.5*f;
   float dep=mix(.16,1.,smoothstep(.0,.85,d)); // dark and saturated between the blades
   vec3 c=heartLight(vP,N,V,col,.42,.04,1.2,dep,4.1);vec3 e=mix(vec3(1.,.13,.28),vec3(1.,.62,.44),d)*(.20)*mix(.35,1.,d)*(.65+.6*(1.-nv));e+=mix(PU.rgb,vec3(1.,.7,.6),.25*d)*pu*(.25+.75*d)*(.55+.5*(1.-nv));gl_FragColor=vec4(min(c+e,vec3(6.)),1.);}`));}
 // pearl warts, scattered in spirals and shrinking towards the rim
 const drops=[];
 {const b=new Build();const seen=[];let n=0,g=0;while(n<620&&g++<24000){const u=r(),v=Math.pow(r(),.62)*.80+.005;const p=V3(...capP(u,v));const sz=(.135*(1-v*.70)+.022)*(.40+Math.pow(r(),2.4)*1.5);if(seen.some(s=>s[0].distanceTo(p)<(s[1]+sz)*1.12))continue;seen.push([p,sz]);n++;const e=.004,a=V3(...capP(u+e,v)).sub(V3(...capP(u-e,v))),c=V3(...capP(u,Math.min(1,v+e))).sub(V3(...capP(u,Math.max(0,v-e))));const nn=a.lengthSq()<1e-8?V3(0,1,0):V3().crossVectors(c,a).normalize();if(nn.y<0)nn.negate();
   const Q=new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),nn);const s1=r()*6,s2=r()*6,h=sz*(.42+r()*.38),el=1+r()*.5,ro=r()*6.28;b.M.compose(p.clone().addScaledVector(nn,-.012),Q.multiply(new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),ro)),V3(1,1,1));
   b.surf((U2,v2)=>{const t=U2*6.28318;const k=1+.16*Math.sin(t*3+s1)+.11*Math.sin(t*5+s2)+.06*Math.sin(t*9+s1*3);const st=.5+.5*Math.sin(v2*15+s2);const rad=sz*k*(1-Math.pow(v2,1.25)*.97)*(1+.05*st);return[Math.cos(t)*rad*el,h*(1-Math.pow(1-v2,1.35))*(1+.10*Math.sin(t*4+s2)*(1-v2))+.02*st*sz,Math.sin(t)*rad/el];},sz>.07?18:11,sz>.07?9:5,{});}
  b.M.identity();add(geo(b),m2(STDV,/*glsl*/`varying vec3 vP,vN,vO;varying vec2 vU;float wH(vec2 p){vec4 n=texture2D(uNoise,p);return n.r*.7+n.g*.5;}void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec2 wp=vO.xz*1.7+vO.y*.9;vec4 n=texture2D(uNoise,wp),n2=texture2D(uNoise,vO.xz*.6);float hd=wH(wp);N=bump(vP,N,wH(wp+dFdx(wp))-hd,wH(wp+dFdy(wp))-hd,.035);float v=vU.y;vec3 c=mix(vec3(.80,.16,.36),mix(vec3(1.,.93,.86),vec3(1.,.76,.74),n2.r),smoothstep(.0,.55,v));c*=.68+.5*n.r;float ao=smoothstep(-.05,.35,v)*.75+.25;
   float nv=max(dot(N,V),0.);vec3 ir=.5+.5*cos(6.283*(vec3(1.,1.12,1.3)*(1.-nv)*1.1+vec3(0.,.33,.62)+vO.y*.2));vec3 e=ir*pow(1.-nv,2.)*.16+vec3(1.,.42,.38)*(.10+.12*uBeat)*(1.-v)+c*.10;gl_FragColor=vec4(min(heartLight(vP,N,V,c,.36,.05,.7,ao,5.)+e,vec3(6.)),1.);}`),STDV);
  // dew on the cap
  for(let i=0;i<70;i++){const u=r(),v=.35+r()*.6;const p=V3(...capP(u,v)),e=.004,a=V3(...capP(u+e,v)).sub(V3(...capP(u-e,v))),c=V3(...capP(u,Math.min(1,v+e))).sub(V3(...capP(u,v-e)));const nn=V3().crossVectors(c,a).normalize();if(nn.y<-.2)nn.negate();drops.push([p,nn,.022+r()*r()*.06,r()*.25]);}}
 // lace veil: a pleated collar that dissolves into a net
 const veil=(u,v,L=0)=>{const t=u*6.28318;const lob=.5+.5*Math.sin(t*9+Math.sin(t*4)*1.2);const pl=Math.sin(t*36+Math.sin(t*5)*1.5);const y=3.86-1.42*Math.pow(v,1.25)*(1+.13*lob*v+.05*Math.sin(t*3+1));const rad=.66+1.06*Math.pow(v,.62)+.30*v*v+pl*(.018+.045*v)+lob*.10*v*v;return[Math.cos(t)*rad,y+.05*pl*v,Math.sin(t)*rad];};
 {const b=new Build();b.surf((u,v)=>veil(u,v),320,44,{});const vs=STDV.replace('vec3 p=place(position);','vec3 p=position;float hm=uv2h.y*uv2h.y;float an=uv2h.x*6.28318;p.xz*=1.+hm*.035*sin(uTime*1.6+an*2.);p.y+=hm*.07*sin(uTime*1.3+an*3.);p=place(p);');
  const HOLE=/*glsl*/`float lace(vec2 U,out float ed){float w=texture2D(uNoise,vec2(U.x*2.,U.y*.4)).r;vec2 q=vec2(U.x*3.,U.y*.30+w*.02);float b=texture2D(uNoise,q).b;float th=mix(.0,.46,smoothstep(.30,.95,U.y));ed=b;return b-(1.02-th*1.75);}`;
  const o=add(geo(b),m2(vs,HOLE+/*glsl*/`varying vec3 vP,vN,vO;varying vec2 vU;float vH(vec2 U){float e;return texture2D(uNoise,vec2(U.x*30.,U.y*.35)).g*.6+texture2D(uNoise,vec2(U.x*70.,U.y*.8)).r*.12-.8*smoothstep(-.35,0.,lace(U,e));}void main(){float ed;float v=vU.y;float h=lace(vU,ed);if(h>0.&&v>.24&&v<.975)discard;vec3 V=normalize(cameraPosition-vP),N=normalize(vN);bool bk=dot(N,V)<0.;if(bk)N=-N;float a=vU.x;float f=texture2D(uNoise,vec2(a*30.,v*.35)).g,f2=texture2D(uNoise,vec2(a*70.,v*.8)).r;float hd=vH(vU);N=bump(vP,N,vH(vU+dFdx(vU))-hd,vH(vU+dFdy(vU))-hd,.030);
   vec3 c=mix(vec3(.93,.80,.84),vec3(1.,.66,.58),smoothstep(.2,1.,v));c*=.6+.6*f;float nv=max(dot(N,V),0.);vec4 PU=pulse(-4.2+v*1.6);float pu=PU.w;
   vec3 e=vec3(1.,.36,.46)*(.05+.14*pu)*(bk?1.5:1.)+vec3(1.,.70,.42)*smoothstep(-.22,-.02,h)*v*(.10+.55*pu)+vec3(1.,.75,.5)*smoothstep(.955,.985,v)*(.25+.5*pu);e+=vec3(.75,.45,1.)*pow(1.-nv,3.)*.18+PU.rgb*pu*(.10+.22*smoothstep(-.3,0.,h));
   gl_FragColor=vec4(min(heartLight(vP,N,V,c,.40,.045,1.1,bk?.55:.95,3.3)+e,vec3(6.)),1.);}`));
  o.userData.dm=mat(VH+vs,HOLE+`varying vec2 vU;void main(){float e;if(lace(vU,e)>0.&&vU.y>.24)discard;gl_FragColor=vec4(1.);}`,{uniforms:HU});
  for(let i=0;i<54;i++){const u=(i+r()*.6)/54,p=V3(...veil(u,.995));drops.push([p.add(V3(0,-.035,0)),V3(0,-1,0),.028+r()*.032,.06+r()*.12]);}}
 // dew on stem and foot, amber and ruby
 {let g=0,n=0;const {pos,nor,A,nv}=body;while(n<250&&g++<60000){const i=(r()*nv)|0,y=pos[i*3+1],d=Math.hypot(pos[i*3],pos[i*3+2]);if(A[i*4]<.42||y<.10||y>3.3||(d>3.2&&r()<.7))continue;const N=V3(nor[i*3],nor[i*3+1],nor[i*3+2]);if(y>1&&N.y>.4)continue;drops.push([V3(pos[i*3],y,pos[i*3+2]),N,  .012+Math.pow(r(),3)*.046,r()<.80?.04+r()*.16:.9+r()*.12]);n++;}}
 {const ball=new THREE.SphereGeometry(1,16,12),g=new THREE.InstancedBufferGeometry();g.setAttribute('position',ball.attributes.position);g.setIndex(ball.index);const a=[],b=[];for(const[p,n,s,h]of drops){a.push(p.x+n.x*s*.55,p.y+n.y*s*.55,p.z+n.z*s*.55,s);b.push(n.x,n.y,n.z,h);}g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(b),4));g.instanceCount=drops.length;
  add(g,m2(`attribute vec4 iA,iB;varying vec3 vP,vN;varying vec4 vK;void main(){vec3 n=normalize(position);float s=iA.w*(1.+.10*sin(uTime*1.4+iA.x*30.));vec3 q=n*s;q.y-=max(0.,-n.y)*s*.35*(1.-abs(iB.y));vN=n;vK=vec4(iB.xyz,iB.w);vec3 p=place(iA.xyz)+q;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,/*glsl*/`varying vec3 vP,vN;varying vec4 vK;void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);float nv=max(dot(N,V),0.);vec3 tint=vK.w>.5?vec3(1.,.05,.16):mix(vec3(1.,.46,.08),vec3(1.,.70,.22),smoothstep(.10,.22,vK.w));
   vec3 L=normalize(vec3(-.62,.52,.60));vec3 rf=reflect(-V,N),rr=refract(-V,N,.72);float in1=texture2D(uNoise,rr.xy*.35+vP.xz*.2).r;float ca=pow(max(dot(rr,-L)*.5+.5,0.),5.);vec3 c=tint*tint*(.10+.22*in1)+tint*(2.6*ca*ca)+tint*pow(1.-nv,1.5)*.16;c+=vec3(.55,.75,1.)*pow(1.-nv,3.5)*(.25+.6*texture2D(uNoise,rf.xz*.3+rf.y*.2).r);c+=vec3(1.,.95,.9)*(pow(max(dot(rf,L),0.),180.)*7.+pow(max(dot(rf,normalize(vec3(.88,.30,-.32))),0.),90.)*2.);gl_FragColor=vec4(min(c,vec3(7.)),1.);}`));}
 // climbing mycelium: braided luminous strands with fine side threads
 {const b=new Build();for(const L of body.vines){const P=v=>{const t=Math.max(0,Math.min(68.999,v*69)),i=t|0,k=t-i,a=L[i],c=L[i+1];return V3(a[0]+(c[0]-a[0])*k,a[1]+(c[1]-a[1])*k,a[2]+(c[2]-a[2])*k);};const out=p=>V3(p.x,0,p.z).normalize();const side=v=>{const d=P(Math.min(1,v+.01)).sub(P(Math.max(0,v-.01))).normalize();return d.cross(out(P(v))).normalize();};const s0=r()*6;
   for(let k=0;k<3;k++)b.tube(v=>{const p=P(v),o=out(p),s=side(v),a=v*34+k*2.094+s0,w=.026*(1.15-v*.75);p.addScaledVector(s,Math.cos(a)*w).addScaledVector(o,.012+Math.sin(a)*w*.7);return[p.x,p.y,p.z];},v=>.0135*(1.25-v*.85),6,130,{col:[v=>v,k/3,0].map(x=>typeof x==='function'?0:x)});
   for(let j=0;j<20;j++){const v0=.06+r()*.88,sg=r()<.5?1:-1,l=.10+r()*.26,cu=(r()-.5)*2,up=.3+r()*.6;b.tube(v=>{const p=P(Math.min(1,v0+v*l*.16*up)),s=side(v0),o=out(p);p.addScaledVector(s,sg*l*v*(1-.3*v)).addScaledVector(o,.012+.022*Math.sin(v*3.1)).add(V3(0,cu*.06*v*v,0));return[p.x,p.y,p.z];},v=>.0075*(1.15-v),5,10,{col:[1,0,0]});}}
  add(geo(b),m2(STDV.replace('attribute vec2 uv2h;','attribute vec2 uv2h;attribute vec3 aCol;varying float vH;').replace('vU=uv2h;','vU=uv2h;vH=aCol.x;'),`varying vec3 vP,vN,vO;varying vec2 vU;varying float vH;void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float y=vO.y;vec4 PU=pulse(-y*1.1);float pu=PU.w;vec3 g=mix(vec3(.08,.75,.90),vec3(.55,1.,.78),smoothstep(.3,3.2,y));vec3 c=vec3(.10,.34,.42);float f=pow(max(dot(N,V),0.),1.5);vec3 e=(g*.42+mix(PU.rgb,vec3(1.),.25)*pu*2.6)*(.30+.70*f)*(vH>.5?.6*(1.-vU.y*.6):1.);gl_FragColor=vec4(min(heartLight(vP,N,V,c,.3,.05,.9,.85,y)+e,vec3(6.)),1.);}`),STDV);}
 // velvet moss on the foot and roots
 {const N=(3000*q.veg)|0,g=new THREE.InstancedBufferGeometry(),p=[],ix=[];for(let i=0;i<=4;i++){p.push(-1,i/4,0,1,i/4,0);if(i<4){const o=i*2;ix.push(o,o+1,o+2,o+1,o+3,o+2);}}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);const a=[],b=[];const{pos,nor,A,nv}=body;let n=0,gd=0;while(n<N&&gd++<N*40){const i=(r()*nv)|0,x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];if(nor[i*3+1]<.15||A[i*4]<.25||y<-.05||A[i*4+3]>.3)continue;const m=vnoise(x*1.7+30,z*1.7+30)*.7+vnoise(x*5+9,z*5+y*4)*.3;if(m<.46+Math.max(0,y-.5)*.22)continue;a.push(x,y-.006,z,.05+r()*r()*.17*(m*1.3));b.push(nor[i*3],nor[i*3+1],nor[i*3+2],r());n++;}g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(b),4));g.instanceCount=n;
  add(g,m2(`attribute vec4 iA,iB;varying vec3 vP,vN;varying vec3 vK;void main(){float y=position.y;vec3 n=normalize(iB.xyz+vec3(sin(iB.w*90.),.6,cos(iB.w*70.))*.55);vec3 p=place(iA.xyz)+n*iA.w*y+vec3(sin(iB.w*40.),-.3,cos(iB.w*40.))*iA.w*y*y*.5*(1.+.25*sin(uTime*1.5+iB.w*9.));vec3 sd=normalize(cross(n,cameraPosition-p));p+=sd*position.x*.0095*(1.-y*.9);vP=p;vN=normalize(iB.xyz*.6+vec3(0,.8,0));vK=vec3(y,iB.w,iA.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`varying vec3 vP,vN;varying vec3 vK;void main(){vec3 V=normalize(cameraPosition-vP);vec3 c=mix(vec3(.015,.10,.10),mix(vec3(.06,.62,.55),vec3(.30,.80,.45),vK.y),vK.x);vec3 e=mix(vec3(.1,.9,.6),vec3(1.,.8,.3),step(.8,vK.y))*pow(vK.x,6.)*step(.72,vK.y)*(.3+.8*uBeat);gl_FragColor=vec4(heartLight(vP,normalize(vN),V,c,.7,.03,.9,.35+.65*vK.x,vK.z)+e,1.);}`));}
 // colonies of tiny mushrooms that live on the roots
 w.heartKids=[];{const{pos,nor,A,nv}=body;const L=[[],[],[],[]];let n=0,gd=0;const used=[];while(n<74&&gd++<30000){const i=(r()*nv)|0,x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],d=Math.hypot(x,z);if(nor[i*3+1]<.55||A[i*4]<.5||y<.02||d>5.2||y>1.7)continue;const cl=vnoise(x*1.1+50,z*1.1+50);if(cl<.55)continue;if(used.some(q=>Math.hypot(q[0]-x,q[1]-z)<.13))continue;used.push([x,z]);const k=[1,3,0,3][(cl*23|0)%4];const g=d>1.3?(height(HEART.x+x,HEART.z+z)-.06-HU.uBase.value.y)*Math.min(1,Math.max(0,(d-1.3)/1.7)):0;L[k].push([[HEART.x+x,HU.uBase.value.y+y+g-.02,HEART.z+z,(k===3?.20:.13)*(.6+r()*1.1)],[r()*6.28,nor[i*3+2]*.5+(r()-.5)*.3,-nor[i*3]*.5+(r()-.5)*.3,1],[r(),[.62,.70,.78,.12][k]+r()*.08,1,1],[0,0,1,0]]);n++;}w.heartKids=L;}
 return body;}
