import * as THREE from 'three';
import {U,mat} from './gfx.js';
import {W} from './glsl.js';
import * as G from './geo.js';
import {buildHeart} from './heart.js';
import {height,ROCKS,RICH,BURROWS,HEART,rng,fbm,vnoise} from './terrain.js';
// ---------- uber material for all solid organic things ----------
const VS=(env)=>/*glsl*/`
attribute vec3 aCol;attribute vec4 aMat,aAnim;attribute vec4 iP,iR,iA,iB;
varying vec3 vP,vN,vCol,vO;varying vec4 vMat,vI,vJ;varying vec2 vU;
mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 rotZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
void main(){vec3 p=position,n=normal;vO=p;vU=uv;vMat=aMat;float ty=aAnim.x,ph=aAnim.y,w=aAnim.z;float gr=iA.z;float hue=iA.y;
 ${env?`float lf=lifeAt(iP.xz).r;float th=iA.x*.45+.12;float g2=smoothstep(th,th+.3,lf);gr=max(iA.z,g2);`:''}
 float keep=step(aAnim.w,iB.z+.01);
 if(ty>.5&&ty<1.5){float a=iB.y+ph;p.y+=max(0.,sin(a))*.42*w*(1.-iB.w*.0);p.z+=cos(a)*.34*w;}
 else if(ty>1.5&&ty<2.5){float a=sin(iB.y*1.0)*.95+.25;p.y+=sin(a)*abs(p.x)*.9;p.x*=mix(1.,cos(a),.8);}
 else if(ty>2.5&&ty<3.5){p.x+=ph*(.07+.10*iB.w)*w*sin(uTime*7.+iA.x*20.);}
 else if(ty>3.5&&ty<4.5){float q=sin(uTime*1.7+ph*1.7+iA.x*17.)*.6+uBeat*.9;p+=n*w*q*iA.w;p.y*=1.+.02*q*w*10.*iA.w;}
 else if(ty>4.5&&ty<5.5){p.x+=sin(uTime*3.1+ph+iA.x*9.)*.10*w;p.y+=cos(uTime*2.3+ph)*.05*w;}
 else if(ty>5.5&&ty<6.5){float q=sin(ph-uTime*4.);p.xz*=1.+.045*q;p.y+=.07*q*w;}
 else if(ty>6.5){float g=smoothstep(ph*.6,ph*.6+.35,iB.w);p=mix(vec3(p.x,0.,p.z)*.8,p,g);keep*=step(.01,g);}
 // growth: shoot up first, open afterwards
 float gx=gr*gr*(3.-2.*gr),gy=1.-pow(1.-gr,2.5);float ov=1.+.16*sin(gr*3.1416)*step(gr,.999);p.xz*=gx*ov;p.y*=gy*ov;p*=keep;
 float rec=iB.w*iB.x*0.;p.y*=iR.w;
 mat3 R=rotY(iR.x)*rotX(iR.y)*rotZ(iR.z);p=R*(p*iP.w);n=R*n;vec3 q=iP.xyz+p;
 q=living(q);vP=q;vN=n;vCol=aCol;vI=vec4(iA.x,hue,gr,iA.w);vJ=iB;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);if(gr<.004||keep<.5)gl_Position=vec4(2.,2.,2.,1.);}`;
const FS=/*glsl*/`
varying vec3 vP,vN,vCol,vO;varying vec4 vMat,vI,vJ;varying vec2 vU;
vec3 tri(vec3 p,vec3 n,float s){vec3 b=abs(n);b/=b.x+b.y+b.z;return texture2D(uNoise,p.yz*s).rgb*b.x+texture2D(uNoise,p.xz*s).rgb*b.y+texture2D(uNoise,p.xy*s).rgb*b.z;}
void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;
 int pt=int(vMat.w+.5);vec3 col=vCol;float pw=vI.w;float hf=hueField(vP.xz);
 if(vI.y>=0.){vec3 pc=pal(vI.y+hf*.55+(pt==1?(1.-vU.y)*.20:0.));col=mix(col,pc,.86);}else if(vI.y>-1.5){col=mix(col,pal(hf+.1),.10*uTrip);}
 float em=vMat.x,sss=vMat.y,gl=vMat.z,ir=0.;vec3 e=vec3(0);float t=uTime;
 float d=length(vP.xz-uHeart.xz);vec4 PU=pulse(netDist(vP.xz)+vI.x*1.2+(vP.y-groundH(vP.xz))*.5);float pulse_=PU.w;float bd;waveBump(vP.xz,bd);
 if(pt==1){ // cap skin: spots and slowly crawling bands
  vec3 q=vO+vI.x*7.;vec3 n1=tri(q+vec3(0,t*.012,0),N,.23);float a=n1.r*5.+length(vO.xz)*1.6-t*.16;float bnd=smoothstep(.36,.5,abs(fract(a)-.5))*smoothstep(1.1,.25,fwidth(a));
  vec3 c2=pal((vI.y>=0.?vI.y+hf*.55:hf*.4+dot(vCol,vec3(.1,.5,.3)))+.13+.10*sin(a*.7));col=mix(col,c2,bnd*.42*uTrip);
  float sp=smoothstep(.62,.70,texture2D(uNoise,vec2(vU.x*1.4,vU.y*.8)+vI.x).b*.6+n1.g*.4);sp*=smoothstep(1.,.75,vU.y);col=mix(col,vec3(1.,.93,.86),sp*.55);float vol=.22+1.05*pow(max(dot(N,V),0.),2.2);e+=col*em*(.55+.9*bnd*uTrip+1.2*sp)*.85*vol;
  vec3 g=tri(q,N,.9);N=normalize(N+(g-.5)*.35);}
 else if(pt==2||pt==11){if(pt==2&&dot(vN,V)>0.)discard;float k=vU.x*92.;float r=abs(fract(k)-.5)*2.;float gg=mix(.55,smoothstep(.2,1.,r),smoothstep(1.2,.3,fwidth(k)));gg=mix(.5,gg,.55);float rim=smoothstep(.0,.30,vU.y);col=mix(col,col*col*1.1,.55)*(.55+.6*gg);e+=col*em*(.30+.55*gg)*(.15+.85*rim)*(.75+.6*pulse_+.35*uBeat);}
 else if(pt==3){vec3 g=tri(vO*1.3+vI.x,N,.8);N=normalize(N+(g-.5)*.16);ir=1.55;gl=max(gl,.7);e+=vec3(1.,.28,.06)*em*(1.2+.5*sin(t*5.+vO.z*3.));}
 else if(pt==4){float v=vU.y,u=vU.x;float ey=length((vec2(u,v)-vec2(.5,.68))*vec2(1.,1.15));float rg=ey*26.-t*2.2;vec3 wc=mix(pal(hf+v*.45+.2),pal(hf+.55),smoothstep(.12,.24,ey));wc*=.35+.65*smoothstep(-.3,.6,sin(rg)+1.2*exp(-ey*9.));float vein=pow(abs(sin(u*19.+v*2.)),14.);col=mix(wc,vec3(1.,.85,.95),vein*.5)*(.45+.55*smoothstep(1.,.86,v));e+=col*em*1.2;ir=.5;}
 else if(pt==5){vec3 g=tri(vO*.7+vec3(0,0,t*.10),N,.55);vec3 g2=tri(vO*2.6,N,.9);N=normalize(N+(g2-.5)*.55);float a=g.r*7.-t*.35;float b=smoothstep(.3,.5,abs(fract(a)-.5));col=mix(col,pal(hf+g.r*.8+.35),.5*b*uTrip+.1);e+=col*(em*.8+.30*b)*1.0;ir=.7;}
 else if(pt==6){float f=pow(.5+.5*sin(vU.x*75.+vO.y*3.),2.);col*=.78+.28*f;e+=col*em*(.4+1.5*pulse_)*(.8+.3*f);}
 else if(pt==7){float f=pow(max(dot(N,V),0.),1.6);vec3 g=tri(vO*1.4+vec3(t*.05,-t*.09,0),N,.6);vec3 hot=mix(col,vec3(1.,.95,.85),f*.45);float sw=abs(fract(g.r*3.2+vO.y*.6-t*.12)-.5)*2.;e+=mix(col*col,hot,sw*f)*em*(.10+.95*f*f)*(.25+1.1*sw*sw)*(.8+.6*pulse_+.5*uBeat);col*=.55;ir=.5;}
 else if(pt==8){vec3 g=tri(vP,N,.16),g2=tri(vP,N,.63);N=normalize(N+(g2-.5)*1.1+(g-.5)*.7);col*=.45+g2.r*1.2;float ms=smoothstep(.10,.75,N.y+g.r*.7-.35);float lf=lifeAt(vP.xz).r;float gh=groundH(vP.xz);float far=smoothstep(39.,46.,length(vP.xz));float lv=max(lf,far*.55)*exp(-max(0.,vP.y-gh)*.10);vec3 mc=pal(hf+g.g*.25)*.22+vec3(.0,.03,.02);col=mix(col,mc,ms*(.25+.75*lv));
   float vn=smoothstep(.10,.0,texture2D(uNoise,vec2(atan(vO.x,vO.z)*.32,vO.y*.035)+g.rg*.05).b);float run=pow(.5+.5*sin(vP.y*.7-t*1.6+g.r*8.),4.);e+=pal(hf+.2+vP.y*.02)*vn*lv*(.20+1.4*run)*step(.001,1.-em);e+=vCol*em;sss=0.;}
 else if(pt==10){float mid=smoothstep(.05,.0,abs(vU.x-.5));float vn=smoothstep(.80,.97,abs(sin((vU.y*11.+abs(vU.x-.5)*7.)*3.1416)));vec3 g=tri(vO*1.6+vI.x*9.,N,.7);col=mix(col,vec3(.20,.05,.02),vI.x)*(.35+1.3*g.r);float lf=lifeAt(vP.xz).r;e+=pal(hf+.3)*(mid+vn*.6)*lf*(.10+.8*pulse_);col=mix(col,pal(hf+.1)*.35,lf*.5);gl=.45;}
 else if(pt==9){float f=vU.y;e+=mix(vec3(.05,.16,1.),vec3(.30,.78,1.),clamp(em*.45,0.,1.))*em*(.45+.8*pulse_+.5*uBeat);col*=.45;ir=.6;}
 else {e+=col*em;}
 float act=mix(.10,1.,pw);e*=act;col=mix(vec3(dot(col,vec3(.33)))*vec3(.32,.30,.42),col,.15+.85*pw);
 e+=pal(hf+.3)*bd*.16*pw*(.3+sss);e+=PU.rgb*PU.w*pw*uTrip*(pt==2?.55:pt==1?.26:pt==6?.30:pt==8||pt==3?.0:.12)*(.35+col);
 e+=vec3(1.,.62,.38)*vJ.x*(.05+.95*pow(1.-max(dot(N,V),0.),2.)); // hit or fire flash
 #ifdef GHOST
 float sc=.5+.5*sin(vP.y*14.-t*7.);vec3 gc=vJ.x>.5?vec3(1.,.12,.10):vec3(.35,1.,.75);float fr=pow(1.-max(dot(N,V),0.),1.6);gl_FragColor=vec4(gc*(.18+fr*1.5+sc*.12),1.);return;
 #endif
 gl_FragColor=vec4(shade(vP,N,V,col,gl,sss,e,ir),1.);}`;
const DEPTHFS=`varying vec3 vP;void main(){gl_FragColor=vec4(1.);}`;
export const uber=mat(VS(false),FS),uberEnv=mat(VS(true),FS),uberD=mat(VS(false),DEPTHFS),uberEnvD=mat(VS(true),DEPTHFS);
export const ghostM=mat(VS(false),FS,{defines:{GHOST:1},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
export class Batch{ // instanced batch with a tiny per-instance record
 constructor(geo,max,material,dm,scene,attrs=['iP','iR','iA','iB']){this.max=max;this.n=0;this.geo=geo;this.at={};for(const k of attrs){const a=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);a.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(k,a);this.at[k]=a;}geo.instanceCount=0;const m=this.mesh=new THREE.Mesh(geo,material);m.frustumCulled=false;if(dm)m.userData.dm=dm;scene.add(m);this.arr=attrs.map(k=>this.at[k].array);}
 begin(){this.n=0;}
 add(a,b,c,d){if(this.n>=this.max)return;const o=this.n*4,A=this.arr;A[0].set(a,o);if(b)A[1].set(b,o);if(c)A[2].set(c,o);if(d)A[3].set(d,o);this.n++;}
 end(){this.geo.instanceCount=this.n;this.mesh.visible=this.n>0;for(const k in this.at){const a=this.at[k];a.clearUpdateRanges();a.addUpdateRange(0,this.n*4);a.needsUpdate=true;}}}

export function buildWorld(gfx,q){
 const S=gfx.scene,LS=gfx.lightScene,FX=gfx.fx,r=rng(4242),w={};
 // ---- ground ----
 {const n=250,g=new THREE.PlaneGeometry(W,W,n,n);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,height(p.getX(i),p.getZ(i)));
 const vs=`varying vec3 vP;void main(){vec3 p=living(position);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
 const fs=`varying vec3 vP;uniform vec4 uRings[6];uniform vec4 uRingC[6];uniform vec4 uRich[7];
 float H(vec2 p){float h=texture2D(uNoise,p*.17).r*.42;
 #ifdef LITE
 return h*1.35;
 #else
 return h+texture2D(uNoise,p*.045).r+texture2D(uNoise,p*.61).g*.13;
 #endif
 }
 void main(){vec2 p=vP.xz;vec3 V=normalize(cameraPosition-vP);float t=uTime;
  vec2 wq=(texture2D(uNoise,p*.021+vec2(t*.0022,0.)).rg-.5)*7.*(.35+.65*uTrip);vec2 pw=p+wq*.45;
  vec4 L=lifeAt(p);vec4 n1=texture2D(uNoise,p*.045),n2=texture2D(uNoise,p*.17),n3=texture2D(uNoise,p*.61);
  float far=smoothstep(40.,50.,length(p));float raw=max(L.r,far*.62);float l=smoothstep(.10,.62,raw+(n1.r-.5)*.34+(n2.g-.4)*.16);float front=smoothstep(.02,.35,l)*smoothstep(.95,.35,l);
  float e=.35;float h0=H(p);vec3 gn=vec3(h0-H(p+vec2(e,0)),0.,h0-H(p+vec2(0,e)))/e;vec3 dx=dFdx(vP),dz=dFdy(vP);vec3 N=normalize(cross(dz,dx));if(N.y<0.)N=-N;N=normalize(N+gn*(.45+l*.75));
  vec3 soil=mix(vec3(.030,.022,.045),vec3(.085,.060,.085),n2.r)*(.55+n3.r*.9);soil=mix(soil,vec3(.05,.03,.02),smoothstep(.55,.8,n1.g)*.5);
  float hf=hueField(p);vec3 A=pal(hf),B=pal(hf+.22),C=pal(hf+.5);
  vec3 moss=mix(A*.20,B*.26,n2.r)*(.45+n3.g*1.1);vec3 alb=mix(soil,moss,l*.92);
  // drifting contour bands, the ground seems to flow
  float f=texture2D(uNoise,pw*.019+vec2(0.,t*.0016)).r*1.0+texture2D(uNoise,pw*.052-t*.0021).r*.36;float k=f*13.-t*.22;float tri=abs(fract(k)-.5);float aa=fwidth(k)*1.2;float line=smoothstep(.035+aa,.0,.5-tri)*smoothstep(1.2,.2,aa);float band=smoothstep(.18,.5,tri);
  alb=mix(alb,mix(C,B,band)*.24,band*l*.55*uTrip);
  // mycelium veins
  float d=length(p-uHeart.xz);vec4 PU=pulse(netDist(p)+(n1.r-.5)*5.+(n2.r-.5)*1.4);float run=PU.w;
  float v1=smoothstep(.085,.0,texture2D(uNoise,p*.020+wq*.004).b),v2=smoothstep(.11,.0,texture2D(uNoise,p*.063+wq*.008).b),v3=smoothstep(.13,.0,texture2D(uNoise,p*.17+wq*.012).b);
  float vv=(v1*1.0+v2*.55*smoothstep(.3,.8,l)+v3*.26*smoothstep(.55,1.,l));vec3 vc=mix(vec3(.75,.85,1.),B,.55);vec3 em=(vc*.085+PU.rgb*run*1.75+vec3(.9,.95,1.)*pow(run,4.)*.35)*vv*l;
  em+=(C*.17+PU.rgb*run*1.05)*line*l*uTrip;em+=(B*.022+PU.rgb*run*.10)*band*l*uTrip;em+=PU.rgb*run*l*l*(.035+.05*n3.g)*uTrip;em+=mix(A,vec3(1.),.35)*front*(.10+.95*v2+.55*v1+.5*v3)*(1.-far)*.9;
  float bd;waveBump(p,bd);em+=pal(hf+.35)*bd*(.12+.9*vv+.5*line)*(.25+l)*.55;
  em+=l*l*A*.018*(1.+uBeat*.6);
  // slime and decay from the insects
  alb=mix(alb,vec3(.03,.07,.02),L.g*.7);float gl=.05+.42*l*n3.r+L.g*.7;em+=vec3(.35,.8,.12)*L.g*.10*n2.g;
  // fertile golden soil
  for(int i=0;i<7;i++){vec4 R=uRich[i];float q=length(p-R.xy+wq*.10);float m=smoothstep(2.9,.6,q+n2.r*.9);if(m>0.){float vg=smoothstep(.16,.0,texture2D(uNoise,p*.12+wq*.02).b);alb=mix(alb,vec3(.45,.24,.05),m*.6);em+=vec3(1.,.55,.10)*m*(vg*(1.1+.7*sin(t*1.4+q*2.))+.09)*R.z;}}
  float w=mix(.0,.30,l)+.05;
  vec3 c=shade(vP,N,V,alb,gl,.12*l,em,.0);
  for(int i=0;i<6;i++){vec4 R=uRings[i];if(R.w<=0.)continue;float q=length(p-R.xy);float ln=smoothstep(.11,.0,abs(q-R.z+.12*sin(atan(p.y-R.y,p.x-R.x)*9.+t*1.6)*step(1.5,R.z)));float dash=.6+.4*sin(atan(p.y-R.y,p.x-R.x)*floor(R.z*5.)-t*2.);c+=uRingC[i].rgb*R.w*(ln*dash*1.5+smoothstep(R.z,R.z*.2,q)*step(q,R.z)*.035+uRingC[i].a*smoothstep(R.z,0.,q)*.6);}
  gl_FragColor=vec4(c,1.);}`;
 const m=mat(vs,fs,{uniforms:{uRich:{value:RICH.map(a=>new THREE.Vector4(a.x,a.z,1,0))}}});w.groundM=m;const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.userData.dm=mat(vs,DEPTHFS);S.add(me);}
 // ---- sky glow behind the trunks ----
 {const m=mat(`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cameraPosition.x,0.,cameraPosition.z),1.);}`,`varying vec3 vP;void main(){vec3 d=normalize(vP);float y=d.y;vec2 q=vec2(atan(d.x,d.z)*.32,y*.7);float n=texture2D(uNoise,q*.6+uTime*.0015).r,n2=texture2D(uNoise,q*vec2(2.6,.5)+vec2(n*.3-uTime*.003,0.)).r;vec3 c=mix(vec3(.030,.014,.075),vec3(.004,.006,.022),smoothstep(-.05,.6,y));c+=pal(uTime*.008+n*.9+.5)*pow(n2,3.)*.42*smoothstep(.75,.0,abs(y-.16));c+=uMoonCol*.55*pow(max(dot(d,uMoonDir),0.),24.);gl_FragColor=vec4(c,1.);}`,{side:THREE.BackSide,depthWrite:false});const s=new THREE.Mesh(new THREE.SphereGeometry(190,32,20),m);s.frustumCulled=false;s.renderOrder=-5;S.add(s);}
 // ---- rocks, trunks, roots ----
 const BASE=['position','normal','aCol','aMat','aAnim','uv'];
 const cells=(items,at)=>{const m=new Map();for(const i of items){const[x,z]=at(i),k=((x+84)/28|0)*99+((z+84)/28|0);let a=m.get(k);if(!a)m.set(k,a=[]);a.push(i);}return[...m.values()];};
 const sphere=(pts,pad)=>{const c=new THREE.Vector3();for(const p of pts)c.add(new THREE.Vector3(p[0],p[1],p[2]));c.divideScalar(pts.length);let r=0;for(const p of pts)r=Math.max(r,Math.hypot(p[0]-c.x,p[1]-c.y,p[2]-c.z)+p[3]);return new THREE.Sphere(c,r+pad);};
 const stat=(geo,list,M=uber,D=uberD)=>{if(!list.length)return;geo.computeBoundingSphere();const rad=geo.boundingSphere.center.length()+geo.boundingSphere.radius;for(const c of cells(list,i=>[i[0][0],i[0][2]])){const g=new THREE.InstancedBufferGeometry();for(const k of BASE)g.setAttribute(k,geo.attributes[k]);g.setIndex(geo.index);const b=new Batch(g,c.length,M,D,S);for(const i of c)b.add(...i);b.end();g.boundingSphere=sphere(c.map(i=>[i[0][0],i[0][1],i[0][2],rad*i[0][3]*1.2]),1.5);b.mesh.frustumCulled=true;b.mesh.userData.reach=9;}};
 [0,1,2].forEach(k=>stat(G.rock(k),ROCKS.filter((_,i)=>i%3===k).flatMap((R,i)=>{const o=[[[R.x,height(R.x,R.z)-R.r*.25,R.z,R.r*1.05],[r()*6,0,0,1.15],[r(),-2,1,1],[0,0,1,0]]];for(let j=0;j<3;j++){const a=r()*6.28,s=R.r*(.2+.22*r()),x=R.x+Math.cos(a)*(R.r+s*.2),z=R.z+Math.sin(a)*(R.r+s*.2);o.push([[x,height(x,z)-s*.2,z,s],[r()*6,r(),0,1],[r(),-2,1,1],[0,0,1,0]]);}return o;})));
 const tr=[];for(let i=0;i<34;i++){const a=i/34*6.283+r()*.12;const front=Math.sin(a)>.45;const d=(i%2?50:61)+r()*7+(front?9:0);const x=Math.cos(a)*d,z=Math.sin(a)*d;if(z>34&&Math.abs(x)<44)continue;if(BURROWS.some(b=>Math.hypot(b.x-x,b.z-z)<9))continue;tr.push([[x,height(x,z)-.6,z,.75+r()*.75],[r()*6,(r()-.5)*.09,(r()-.5)*.09,1],[r(),-2,1,1],[0,0,1,0]]);}
 [0,1].forEach(k=>stat(G.trunk(k),tr.filter((_,i)=>i%2===k)));
 stat(G.rootGeo(1),[[-34,-26,.7],[33,-26,2.3],[-39,14,1.7],[40,13,1.35],[12,-44,.1],[-20,-41,.5]].map(([x,z,a])=>[[x,height(x,z)-.2,z,.95+r()*.4],[a,0,0,1],[r(),-2,1,1],[0,0,1,0]]));
 const sh=[];for(const t of tr){for(let j=0;j<7;j++){const a=Math.atan2(-t[0][0],-t[0][2])+(r()-.5)*2.4,y=2.2+j*1.5+r()*1.4,R=2.65*t[0][3]*(1+2.1*Math.exp(-(y/t[0][3]+1.5)*.3)*.62)+.1;sh.push([[t[0][0]+Math.sin(a)*R*.93+Math.sin(y*.05)*.8,t[0][1]+y,t[0][2]+Math.cos(a)*R*.93,.7+r()*1.5],[a,0,(r()-.5)*.3,1],[r(),r()*.3+.05,1,.75],[0,0,1,0]]);}}stat(G.shelf(),sh);
 w.burrow=new Batch(G.burrowGeo(),3,uber,uberD,S);
 // ---- wild and growing mushrooms ----
 w.lights=[];
 const free=(x,z,m)=>!ROCKS.some(R=>Math.hypot(R.x-x,R.z-z)<R.r+m)&&!BURROWS.some(b=>Math.hypot(b.x-x,b.z-z)<4.6)&&Math.hypot(x-HEART.x,z-HEART.z)>4.4;
 for(let k=0;k<4;k++){const L=[];const N=[150,170,120,190][k]*q.veg|0;let g=0;
  while(L.length<N&&g++<9000){const a=r()*6.283,d=Math.sqrt(r())*39,x=Math.cos(a)*d,z=Math.sin(a)*d;if(fbm(x*.11+k*9,z*.11,2)<.5||!free(x,z,.2))continue;const s=(.24+r()*r()*.52)*(k===3?1.25:1);L.push([[x,height(x,z)-.06,z,s],[r()*6.28,(r()-.5)*.35,(r()-.5)*.35,1],[r(),k*.17+r()*.12,0,1],[0,0,1,0]]);}
  g=0;const M=L.length+([85,75,45,60][k]*(q.ring||1)|0);while(L.length<M&&g++<9000){const a=r()*6.283,d=39.5+r()*20,x=Math.cos(a)*d,z=Math.sin(a)*d;if((z>31&&Math.abs(x)<34)||!free(x,z,.5)||tr.some(t=>Math.hypot(t[0][0]-x,t[0][2]-z)<4.5))continue;const s=(.8+r()*r()*3.4)*(k===3?.7:1);L.push([[x,height(x,z)-.12,z,s],[r()*6.28,(r()-.5)*.2,(r()-.5)*.2,1],[r(),k*.17+r()*.12,1,.85],[0,0,1,0]]);w.lights.push([x,z,s*3.6,k*.17+r()*.12,.55+s*.16]);}
  stat(G.envMushroom(k),L,uberEnv,uberEnvD);}
 // ---- leaf litter, twigs and pebbles ----
 {const mk=(N,rm,f)=>{const L=[];let g=0;while(L.length<N&&g++<N*20){const a=r()*6.283,d=Math.sqrt(r())*rm,x=Math.cos(a)*d,z=Math.sin(a)*d;if(!free(x,z,-.2))continue;L.push(f(x,z));}return L;};
  [0,1].forEach(k=>stat(G.leaf(k),mk((330*q.veg)|0,56,(x,z)=>[[x,height(x,z)+.05,z,.45+r()*r()*1.25],[r()*6.28,(r()-.5)*.7,(r()-.5)*.7,1],[r(),-2,1,1],[0,0,1,0]])));
  stat(G.twig(),mk((150*q.veg)|0,54,(x,z)=>[[x,height(x,z)+.06,z,.5+r()*1.1],[r()*6.28,(r()-.5)*.2,(r()-.5)*.2,1],[r(),-2,1,1],[0,0,1,0]]));
  stat(G.rock(5,14,9),mk((420*q.veg)|0,54,(x,z)=>[[x,height(x,z)-.02,z,.07+r()*r()*.38],[r()*6.28,r(),0,1],[r(),-2,1,1],[0,0,1,0]]));}
 // ---- moss strands ----
 {const N=(26000*q.veg)|0,g=new THREE.InstancedBufferGeometry();const seg=7,p=[],ix=[];for(let i=0;i<=seg;i++){p.push(-1,i/seg,0,1,i/seg,0);if(i<seg){const o=i*2;ix.push(o,o+1,o+2,o+1,o+3,o+2);}}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);const A=new Float32Array(N*4),B=new Float32Array(N*4);let c=0,gd=0;while(c<N&&gd++<N*6){const a=r()*6.283,d=Math.sqrt(r())*52,x=Math.cos(a)*d,z=Math.sin(a)*d;if(fbm(x*.16+40,z*.16,3)<.43+r()*.16)continue;if(ROCKS.some(R=>Math.hypot(R.x-x,R.z-z)<R.r*.85))continue;A.set([x,height(x,z)-.03,z,.35+r()*r()*1.15],c*4);B.set([r(),r()*6.28,r(),r()],c*4);c++;}w.moss=[];const mossCells=cells([...Array(c).keys()],i=>[A[i*4],A[i*4+2]]).map(L=>{const h=new THREE.InstancedBufferGeometry();h.setAttribute('position',g.attributes.position);h.setIndex(g.index);const a=new Float32Array(L.length*4),b=new Float32Array(L.length*4);L.forEach((i,j)=>{a.set(A.subarray(i*4,i*4+4),j*4);b.set(B.subarray(i*4,i*4+4),j*4);});h.setAttribute('iA',new THREE.InstancedBufferAttribute(a,4));h.setAttribute('iB',new THREE.InstancedBufferAttribute(b,4));h.instanceCount=L.length;h.boundingSphere=sphere(L.map(i=>[A[i*4],A[i*4+1],A[i*4+2],2]),1.5);w.moss.push([h,L.length]);return h;});
  const vs=`attribute vec4 iA,iB;varying vec3 vP,vN;varying vec4 vI;void main(){float y=position.y;vec4 L=lifeAt(iA.xz);float far=smoothstep(41.,48.,length(iA.xz));float lf=max(L.r,far*.8)*(1.-L.g*.8);float g=smoothstep(iB.x*.55+.08,iB.x*.55+.36,lf);float h=iA.w*g*(1.+.10*uBeat*iB.z);float wd=.030*(1.-pow(y,2.2)*.94)*(.8+iB.z);vec2 d=vec2(cos(iB.y),sin(iB.y));float bn=y*y*(.35+iB.z*.5);float wv=sin(uTime*1.3+iA.x*.5+iA.z*.4+iB.x*3.)*.22*y*y;vec3 p=vec3(iA.x,iA.y+h*y*(1.-bn*.25),iA.z);p.xz+=d*(bn+wv)*h;vec3 sd=normalize(cross(vec3(0,1,0),cameraPosition-p));p+=sd*position.x*wd;p=living(p);vP=p;vN=normalize(vec3(d.x*.5,1.,d.y*.5));vI=vec4(y,iB.z,iB.w,g);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(g<.02)gl_Position=vec4(2.);}`;
  const mm=mat(vs,`varying vec3 vP,vN;varying vec4 vI;void main(){vec3 V=normalize(cameraPosition-vP);float hf=hueField(vP.xz);vec3 c=mix(pal(hf+.05)*.05,pal(hf+.12+vI.y*.16)*.55,vI.x*vI.x);float d=length(vP.xz-uHeart.xz);vec4 PU=pulse(netDist(vP.xz)+(vI.y-.5)*2.);float run=PU.w;float bd;waveBump(vP.xz,bd);vec3 e=pal(hf+.18+vI.y*.2)*pow(vI.x,5.)*(step(.55,vI.z)*.45+bd*1.4)+PU.rgb*run*uTrip*(pow(vI.x,3.)*.75+.05);gl_FragColor=vec4(shade(vP,normalize(vN),V,c,.25,.9,e,0.),1.);}`);for(const h of mossCells)S.add(new THREE.Mesh(h,mm));}
 // ---- fiddleheads that uncurl as the network reaches them ----
 {const N=(420*q.veg)|0,g=new THREE.InstancedBufferGeometry(),p=[],ix=[],ns=26,nr=5;for(let i=0;i<=ns;i++)for(let j=0;j<=nr;j++){p.push(i/ns,j/nr*6.2832,0);if(i<ns&&j<nr){const o=i*(nr+1)+j;ix.push(o,o+1,o+nr+1,o+1,o+nr+2,o+nr+1);}}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);const A=[],B=[];let gd=0;while(A.length<N*4&&gd++<20000){const wild=A.length>N*2.6;const a=r()*6.283,d=wild?40+r()*14:Math.sqrt(r())*39,x=Math.cos(a)*d,z=Math.sin(a)*d;if(!free(x,z,.1)||(!wild&&fbm(x*.13-20,z*.13,2)<.52)||(wild&&z>30&&Math.abs(x)<34))continue;A.push(x,height(x,z)-.05,z,wild?2.5+r()*6:.9+r()*1.9);B.push(r(),r()*6.28,r(),wild?1:0);}g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(A),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(B),4));g.instanceCount=A.length/4;
  const vs=`attribute vec4 iA,iB;varying vec3 vP,vN;varying vec4 vI;void main(){float s=position.x;float lf=lifeAt(iA.xz).r;float g=max(iB.w,smoothstep(iB.x*.5+.15,iB.x*.5+.6,lf));float op=iB.w>.5?.55+.35*sin(uTime*.21+iB.x*6.):g;float len=iA.w*(.25+.75*g);vec2 q=vec2(0);float an=.10+.12*sin(uTime*.8+iB.x*9.);float ds=s/14.;for(int i=0;i<14;i++){float u=(float(i)+.5)*ds;float cu=mix(17.,5.5,op)*u*u*u+mix(1.6,.55,op);q+=vec2(sin(an),cos(an))*ds;an+=cu*ds;}
   vec2 tg=vec2(sin(an),cos(an));vec2 nm=vec2(tg.y,-tg.x);vec2 d=vec2(cos(iB.y),sin(iB.y));vec3 D=vec3(d.x,0.,d.y),S3=vec3(-d.y,0.,d.x);float r=len*.030*(1.15-s*.8)*(1.+.7*smoothstep(.93,1.,s));vec3 nn=(D*nm.x+vec3(0,1,0)*nm.y)*cos(position.y)+S3*sin(position.y);vec3 p=iA.xyz+(D*q.x+vec3(0,1,0)*q.y)*len+S3*sin(s*5.+iB.x*8.)*.04*len+nn*r;p=living(p);vP=p;vN=nn;vI=vec4(s,position.y,iB.z,g);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(g<.02)gl_Position=vec4(2.);}`;
  const m=new THREE.Mesh(g,mat(vs,`varying vec3 vP,vN;varying vec4 vI;void main(){vec3 V=normalize(cameraPosition-vP);float hf=hueField(vP.xz);vec3 c=mix(pal(hf+.3)*.16,pal(hf+.45+vI.z*.2)*.5,vI.x);float st=.5+.5*sin(vI.x*70.-uTime*2.);vec3 e=pal(hf+.5+vI.x*.25)*(pow(vI.x,3.)*.55+.30*pow(st,6.)*vI.x);gl_FragColor=vec4(shade(vP,normalize(vN),V,c,.5,.8,e,.15),1.);}`));m.frustumCulled=false;m.userData.dm=mat(vs,DEPTHFS);S.add(m);}
 // ---- living threads ----
 {const g=new THREE.InstancedBufferGeometry(),p=[],ix=[],ns=30,nr=5,st=6;for(let k=0;k<st;k++){const o0=p.length/3;for(let i=0;i<=ns;i++)for(let j=0;j<=nr;j++){p.push(i/ns,k,j/nr*6.2832);if(i<ns&&j<nr){const o=o0+i*(nr+1)+j;ix.push(o,o+1,o+nr+1,o+1,o+nr+2,o+nr+1);}}}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
  const vs=`attribute vec4 iP,iR,iA;varying vec3 vP,vN;varying vec4 vI,vJ;
  vec3 cv(float t,float k,float sd,float L){vec2 a=iP.xy,b=iP.zw;vec2 d=b-a;vec2 n=vec2(-d.y,d.x)/max(L,.01);float env=sin(3.1416*t);float o=env*(sin(t*L*.55+sd*30.+k*2.1)*(.16+.12*k)+sin(t*L*1.3+k*4.+uTime*.35)*.09+(hash1(sd*7.)-.5)*L*.12);vec2 q=a+d*t+n*o;float y=groundH(q)+(k<.5?.10:.07+.12*abs(sin(t*L*.9+k*1.7)));return vec3(q.x,y,q.y);}
  void main(){float gr=iR.x,k=position.y,sd=iR.z;float L=length(iP.zw-iP.xy);float t=position.x*gr*mix(1.,.55+.45*hash1(k+sd*3.),step(.5,k)*step(gr,.999));vec3 c=cv(t,k,sd,L),c2=cv(t+.01,k,sd,L);vec3 T=normalize(c2-c);vec3 X=normalize(cross(vec3(0,1,0),T)),Y=cross(T,X);float tip=smoothstep(0.,.12,gr*1.001-t+step(.999,gr));float r=(k<.5?.12:.055*(1.2-k*.08))*(.35+.65*tip);float d=mix(iA.x,iA.y,t);float pu=pulse(d).w;r*=1.+1.25*pu*iR.y+iR.w*.35*sin(uTime*6.+t*9.);vec3 n=X*cos(position.z)+Y*sin(position.z);vec3 p=living(c+n*r);vP=p;vN=n;vI=vec4(t,k,d,iR.y);vJ=vec4(iR.w,gr,iA.z,iA.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(gr<.005)gl_Position=vec4(2.);}`;
  const fs=`varying vec3 vP,vN;varying vec4 vI,vJ;void main(){vec3 V=normalize(cameraPosition-vP);vec3 N=normalize(vN);float hf=hueField(vP.xz);vec4 PU=pulse(vI.z);float pu=PU.w;float bd;waveBump(vP.xz,bd);vec3 cc=pal(hf+.3+vI.y*.06);float core=pow(max(dot(N,V),0.),1.5);vec3 e=mix(cc,vec3(.9,.95,1.),.30*core*pu)*(.15+bd*2.)*(vI.y<.5?1.:.6)*vI.w;e+=mix(PU.rgb,vec3(1.),.10*core*pu)*pu*(.75+1.75*core)*(vI.y<.5?1.:.7)*vI.w;float tip=smoothstep(.12,.0,vJ.y-vI.x)*step(vJ.y,.999);e+=vec3(.8,1.,.95)*tip*2.2;e+=vec3(1.,.25,.1)*vJ.x*1.2;vec3 c=mix(vec3(.10,.08,.13),mix(vec3(.34,.28,.42),cc*.5,.5),vI.w);
   #ifdef GHOST
   vec3 gc=vJ.z>.5?vec3(1.,.15,.1):vec3(.35,1.,.75);gl_FragColor=vec4(gc*(.25+.75*step(.5,fract(vI.x*14.-uTime*1.5)))*.8,1.);return;
   #endif
   gl_FragColor=vec4(shade(vP,N,V,c,.55,.5,e,0.),1.);}`;
  w.threads=new Batch(g,420,mat(vs,fs),mat(vs,DEPTHFS),S,['iP','iR','iA']);const gi=new THREE.InstancedBufferGeometry();gi.setAttribute('position',g.attributes.position);gi.setIndex(g.index);w.ghostThreads=new Batch(gi,4,mat(vs,fs,{defines:{GHOST:1},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),null,S,['iP','iR','iA']);}
 // ---- light field blobs ----
 {const mk=(max)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);return g;};
  const vs=`attribute vec4 iP,iR;varying vec2 q;varying vec3 c;void main(){q=position.xy;c=iR.rgb;gl_Position=vec4((iP.xy+position.xy*iP.z)/W*2.,0.,1.);}`,fs=`varying vec2 q;varying vec3 c;void main(){float r=dot(q,q);if(r>1.)discard;float k=(1.-r);gl_FragColor=vec4(c*k*k*(.35+.65*k*k),1.);}`;
  w.light=new Batch(mk(),1400,mat(vs,fs,{blending:THREE.AdditiveBlending,transparent:true,depthTest:false,depthWrite:false}),null,LS,['iP','iR']);
  // life itself glows
  const gm=mat(`varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,`varying vec2 q;void main(){vec2 p=q*W*.5;vec4 L=lifeAt(p);float hf=hueField(p);float n=texture2D(uNoise,p*.05+uTime*.003).r;float far=smoothstep(41.,50.,length(p));vec4 PU=pulse(netDist(p));vec3 c=pal(hf+.06)*max(L.r*.9,far*.5)*(.09+.26*n*n);c+=PU.rgb*PU.w*L.r*(.10+.34*n)*uTrip;float bd;waveBump(p,bd);c+=pal(hf+.35)*bd*.42*(.2+L.r);gl_FragColor=vec4(c*uTrip+c*.4*(1.-uTrip),1.);}`,{blending:THREE.AdditiveBlending,transparent:true,depthTest:false,depthWrite:false});const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),gm);m.frustumCulled=false;m.renderOrder=-1;LS.add(m);}
 // ---- particles (soft, in the fogged buffer) ----
 {const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const vs=`attribute vec4 iP,iR,iA;varying vec2 q;varying vec4 c;varying vec2 k;varying float vZ;void main(){q=position.xy;c=iR;k=iA.xy;vec3 p=iP.xyz;vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U2=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
   if(iA.x>3.5){vec3 a=iP.xyz,b=iA.yzw;vec3 d=b-a;vec3 sd=normalize(cross(d,cameraPosition-a));p=mix(a,b,position.y*.5+.5)+sd*position.x*iP.w;}
   else{float an=iA.y;vec2 o=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an))*iP.w;p=living(p);p+=R*o.x+U2*o.y;}
   vec4 v=viewMatrix*vec4(p,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}`;
  const fs=gfx.DEP+`varying vec2 q;varying vec4 c;varying vec2 k;varying float vZ;void main(){float r=dot(q,q);float a;float ty=k.x;if(ty<.5){a=exp(-r*5.5)-.004;a+=.9*exp(-r*42.);}else if(ty<1.5){float n=texture2D(uNoise,q*.16+k.y*.37+uTime*.01).r;a=smoothstep(1.,.1,r+ (n-.5)*.9)*smoothstep(.2,.75,n)*.5;}else if(ty<2.5){a=exp(-abs(q.x)*14.)*exp(-abs(q.y)*2.6)+exp(-abs(q.y)*14.)*exp(-abs(q.x)*2.6)+exp(-r*20.);}else if(ty<3.5){float d=sqrt(r);a=smoothstep(.12,.0,abs(d-.85))*.8;}else{a=exp(-q.x*q.x*9.)*.55+exp(-q.x*q.x*140.)*1.4;}
   if(a<=0.)discard;float z=lin(texture2D(uDepth,gl_FragCoord.xy/uRes).r);float s=clamp((z-vZ)*(ty>.5&&ty<1.5?.6:2.2)+(ty>3.5?1.:0.),0.,1.);a*=s*smoothstep(1.,4.,vZ);gl_FragColor=vec4(c.rgb*a,a*c.a);}`;
  const m=mat(vs,fs,{uniforms:gfx.P,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});w.parts=new Batch(g,4200,m,null,FX,['iP','iR','iA']);
  // drifting spores, fully on the GPU
  const N=(2600*q.veg)|0,g3=new THREE.InstancedBufferGeometry();g3.setAttribute('position',g.attributes.position);g3.setIndex(g.index);const A=new Float32Array(N*4);for(let i=0;i<N;i++)A.set([r()*110-55,r()*17,r()*110-55,r()],i*4);g3.setAttribute('iA',new THREE.InstancedBufferAttribute(A,4));g3.instanceCount=N;w.spores=[g3,N];
  const sm=new THREE.Mesh(g3,mat(`attribute vec4 iA;varying vec2 q;varying vec3 c;varying float vZ;void main(){q=position.xy;float s=iA.w;vec3 p=iA.xyz;p.y=mod(p.y+uTime*(.12+s*.35),17.);p.x+=sin(uTime*.23+s*40.+p.y*.4)*2.2;p.z+=cos(uTime*.19+s*70.+p.y*.3)*2.2;float g=groundH(p.xz);float lf=max(lifeAt(p.xz).r,smoothstep(40.,46.,length(p.xz))*.8);float vis=smoothstep(s*.7,s*.7+.3,lf+.18)*smoothstep(0.,1.5,p.y)*smoothstep(17.,11.,p.y);p.y+=g;float tw=.55+.45*sin(uTime*(1.6+s*1.2)+s*90.);c=mix(pal(hueField(p.xz)+.25+s*.2),vec3(1.),.25)*vis*tw*(.5+uBeat*.3);vec4 v=viewMatrix*vec4(p,1.);vZ=-v.z;v.xy+=q*(.07+.13*s*s);gl_Position=projectionMatrix*v;if(vis<.01)gl_Position=vec4(2.);}`,gfx.DEP+`varying vec2 q;varying vec3 c;varying float vZ;void main(){float r=dot(q,q);if(r>1.)discard;float z=lin(texture2D(uDepth,gl_FragCoord.xy/uRes).r);if(z<vZ)discard;gl_FragColor=vec4(c*(exp(-r*5.)*.9+exp(-r*40.)*2.4)*(1.-r),0.);}`,{uniforms:gfx.P,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}));sm.frustumCulled=false;FX.add(sm);}
 // ---- game models ----
 w.tower={};w.ghost={};for(const t of['heart','knut','naring','spor','dim','blixt','puff']){const g=G.towerGeo(t);w.tower[t]=new Batch(g,t==='heart'?1:90,uber,uberD,S);const gg=new THREE.InstancedBufferGeometry();for(const k of['position','normal','aCol','aMat','aAnim','uv'])gg.setAttribute(k,g.attributes[k]);gg.setIndex(g.index);w.ghost[t]=new Batch(gg,1,ghostM,null,S);}
 w.foe={};for(const[t,m]of[['myra',160],['bagge',70],['fot_head',40],['fot_seg',500],['snigel',40],['mal',70],['oxe',4]])w.foe[t]=new Batch(G.foeGeo(t),m,uber,uberD,S);w.husk=new Batch(G.huskGeo(),16,uber,uberD,S);
 buildHeart(gfx,w,q);w.heartKids.forEach((L,k)=>{L.forEach(i=>i[2][3]=.55);if(L.length)stat(G.envMushroom(k),L);});
 return w;}

// ---------- life field ----------
const LN=176;
export class Life{
 constructor(){const n=LN*LN;this.v=new Float32Array(n);this.t=new Float32Array(n);this.s=new Float32Array(n);this.D=new Float32Array(n);this.Dv=new Float32Array(n);this.D0=new Float32Array(n);for(let j=0;j<LN;j++)for(let i=0;i<LN;i++)this.D0[j*LN+i]=this.Dv[j*LN+i]=Math.hypot((i+.5-LN/2)*W/LN-HEART.x,(j+.5-LN/2)*W/LN-HEART.z);this.D.set(this.D0);this.d=new Uint16Array(n*4);this.lut=new Uint16Array(4097);for(let i=0;i<=4096;i++)this.lut[i]=THREE.DataUtils.toHalfFloat(i/4096);this.tex=new THREE.DataTexture(this.d,LN,LN,THREE.RGBAFormat,THREE.HalfFloatType);this.tex.magFilter=this.tex.minFilter=THREE.LinearFilter;U.uLife.value=this.tex;this.acc=0;this.seed=new Float32Array(n);for(let j=0;j<LN;j++)for(let i=0;i<LN;i++)this.seed[j*LN+i]=.75+.5*fbm(i*.09,j*.09,3);}
 at(x,z){const i=((x/W+.5)*LN)|0,j=((z/W+.5)*LN)|0;return i<0||j<0||i>=LN||j>=LN?0:this.v[j*LN+i];}
 stamp(x,z,r,k=1,ds=-1){const c=W/LN,ci=(x/W+.5)*LN,cj=(z/W+.5)*LN,m=Math.ceil(r/c);for(let j=Math.max(0,(cj-m)|0);j<=Math.min(LN-1,cj+m);j++)for(let i=Math.max(0,(ci-m)|0);i<=Math.min(LN-1,ci+m);i++){const d=Math.hypot(i+.5-ci,j+.5-cj)*c;if(d>=r)continue;const f=1-d/r;const q=j*LN+i;const val=k*Math.min(1,f*1.7)*this.seed[q];if(val>this.t[q])this.t[q]=val;if(ds>=0&&ds+d<this.D[q])this.D[q]=ds+d;}}
 target(sim){this.t.fill(0);this.D.fill(1e4);for(const n of sim.nodes){if(!n.powered||n.grow<.5)continue;this.stamp(n.x,n.z,n.type==='heart'?13:n.type==='knut'?6.5:6+n.level,1,n.dist);}for(const t of sim.threads)if(t.state==='ok'&&t.a.powered)for(let k=0;k<=1.001;k+=.0625)this.stamp(t.a.x+(t.b.x-t.a.x)*k,t.a.z+(t.b.z-t.a.z)*k,4.2,1,Math.min(t.a.dist+k*t.len,t.b.dist+(1-k)*t.len));for(let q=0;q<this.D.length;q++)if(this.D[q]>9e3)this.D[q]=this.D0[q];}
 menu(){this.t.fill(0);this.D.set(this.D0);this.stamp(HEART.x,HEART.z,60,1.25);}
 slime(x,z,r,k){const c=W/LN,ci=(x/W+.5)*LN,cj=(z/W+.5)*LN,m=Math.ceil(r/c);for(let j=(cj-m)|0;j<=cj+m;j++)for(let i=(ci-m)|0;i<=ci+m;i++){if(i<0||j<0||i>=LN||j>=LN)continue;const d=Math.hypot(i+.5-ci,j+.5-cj)*c;if(d<r){const q=j*LN+i;this.s[q]=Math.min(1,this.s[q]+k*(1-d/r));}}}
 step(dt,fast=1){this.acc+=dt;if(this.acc<.024)return;const h=Math.min(.15,this.acc);this.acc=0;const v=this.v,t=this.t,d=this.d,s=this.s;const g=h*.75*fast,dec=h*.22*fast;for(let j=1;j<LN-1;j++)for(let i=1;i<LN-1;i++){const q=j*LN+i;let x=v[q];const T=t[q];if(x<T){const m=Math.max(x,v[q-1],v[q+1],v[q-LN],v[q+LN]);x=Math.min(T,x+g*(.02+m*this.seed[q])*(fast>1?1.5:1));}else if(x>T)x=Math.max(T,x-dec);v[q]=x;if(s[q]>0)s[q]=Math.max(0,s[q]-h*.035);d[q*4]=this.lut[(Math.min(1,x)*4096)|0];d[q*4+1]=this.lut[(s[q]*4096)|0];const e=this.D[q]-this.Dv[q];this.Dv[q]+=e*Math.min(1,h*1.1);d[q*4+2]=this.lut[(Math.min(127.9,this.Dv[q])*32)|0];}this.tex.needsUpdate=true;}
}
