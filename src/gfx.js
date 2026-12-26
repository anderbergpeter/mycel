// Rendering pipeline: shadow, coloured light field, HDR scene, AO + volumetric fog, particles, bokeh, tracers, bloom, grade
import * as THREE from 'three';
import {COMMON,LIGHTING,W} from './glsl.js';
import {PHONE} from './lite.js';
import {HEART,fbm,vnoise,rng,height} from './terrain.js';
const v2=(x,y)=>new THREE.Vector2(x,y);
export const U={uPhase:{value:0},uSway:{value:.12},uTime:{value:0},uBeat:{value:0},uTrip:{value:1},uKick:{value:0},uHueShift:{value:0},uLife:{value:null},uHeight:{value:null},uLight:{value:null},uNoise:{value:null},uNoise3:{value:null},
 uWaves:{value:[0,1,2,3].map(()=>new THREE.Vector4())},uHeart:{value:new THREE.Vector3(HEART.x,0,HEART.z)},uShadow:{value:null},uShadowM:{value:new THREE.Matrix4()},uMoonDir:{value:new THREE.Vector3(-.42,.70,-.58).normalize()},uMoonCol:{value:new THREE.Color(.62,.86,1.55)},uAmb:{value:1},
 uRings:{value:[0,1,2,3,4,5].map(()=>new THREE.Vector4())},uRingC:{value:[0,1,2,3,4,5].map(()=>new THREE.Vector4())}};
const nor=(r)=>r;
export function mat(vs,fs,o={}){const{uniforms,...r}=o;return new THREE.ShaderMaterial({uniforms:{...U,...(uniforms||{})},vertexShader:COMMON+vs,fragmentShader:COMMON+LIGHTING+fs,side:THREE.DoubleSide,...r});}
const FSV=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const pass=(fs,uniforms={},o={})=>new THREE.ShaderMaterial({uniforms:{...U,...uniforms},vertexShader:FSV,fragmentShader:COMMON+'varying vec2 vUv;\n'+fs,depthTest:false,depthWrite:false,...o});

export function bakeNoise(){const n=512,d=new Uint16Array(n*n*4),hf=x=>THREE.DataUtils.toHalfFloat(Math.max(0,Math.min(1,x)));const R=rng(5);const T=(P,seed)=>{const g=new Float32Array(P*P);const r=rng(seed);for(let i=0;i<g.length;i++)g[i]=r();return(x,y)=>{x*=P;y*=P;const X=Math.floor(x),Y=Math.floor(y);let fx=x-X,fy=y-Y;fx=fx*fx*fx*(fx*(fx*6-15)+10);fy=fy*fy*fy*(fy*(fy*6-15)+10);const q=(a,b)=>g[((Y+b)%P)*P+((X+a)%P)];return(q(0,0)*(1-fx)+q(1,0)*fx)*(1-fy)+(q(0,1)*(1-fx)+q(1,1)*fx)*fy;};};
 const o=[4,8,16,32,64,128].map((p,i)=>T(p,11+i)),o2=[6,12,24,48,96].map((p,i)=>T(p,31+i));const VP=18;const pts=[];const r=rng(99);for(let i=0;i<VP*VP;i++)pts.push([r(),r()]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n;let f=0,a=.5,s=0;for(const k of o){f+=k(u,v)*a;s+=a;a*=.52;}f/=s;let g=0;a=.5;s=0;for(const k of o2){g+=(1-Math.abs(k(u,v)*2-1))*a;s+=a;a*=.5;}g/=s;
  const cx=u*VP,cy=v*VP,X=Math.floor(cx),Y=Math.floor(cy);let d1=9,d2=9;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const p=pts[((Y+j+VP)%VP)*VP+((X+i+VP)%VP)];const q=Math.hypot(X+i+p[0]-cx,Y+j+p[1]-cy);if(q<d1){d2=d1;d1=q;}else if(q<d2)d2=q;}
  const i=(y*n+x)*4;d[i]=hf((f-.5)*1.9+.5);d[i+1]=hf(g*g);d[i+2]=hf((d2-d1)*1.6);d[i+3]=hf(R());}
 const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat,THREE.HalfFloatType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;}
export function bakeNoise3(){const n=32,d=new Uint8Array(n*n*n);const mk=(P,seed)=>{const r=rng(seed),g=new Float32Array(P*P*P);for(let i=0;i<g.length;i++)g[i]=r();const F=t=>t*t*(3-2*t);return(x,y,z)=>{x*=P;y*=P;z*=P;const X=x|0,Y=y|0,Z=z|0,a=F(x-X),b=F(y-Y),c=F(z-Z);let s=0;for(let k=0;k<2;k++)for(let j=0;j<2;j++)for(let i=0;i<2;i++)s+=g[((Z+k)%P*P+(Y+j)%P)*P+(X+i)%P]*(i?a:1-a)*(j?b:1-b)*(k?c:1-c);return s;};};
 const A=mk(4,1),B=mk(8,2),C=mk(16,3);for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=[x/n,y/n,z/n];d[(z*n+y)*n+x]=Math.max(0,Math.min(255,((A(...p)*.55+B(...p)*.3+C(...p)*.15-.5)*2+.5)*255));}
 const t=new THREE.Data3DTexture(d,n,n,n);t.format=THREE.RedFormat;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t;}
export function bakeHeight(){const n=384,d=new Uint16Array(n*n*4);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=((i+.5)/n-.5)*W,z=((j+.5)/n-.5)*W;d[(j*n+i)*4]=THREE.DataUtils.toHalfFloat(height(x,z));}const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat,THREE.HalfFloatType);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}

export class Gfx{
 constructor(canvas){
  const R=this.R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false,depth:true});R.autoClear=false;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true;});R.outputColorSpace=THREE.LinearSRGBColorSpace;R.toneMapping=THREE.NoToneMapping;
  THREE.ColorManagement.enabled=false;R.info.autoReset=false;
  this.scene=new THREE.Scene();this.scene.matrixWorldAutoUpdate=true;this.fx=new THREE.Scene();this.lightScene=new THREE.Scene();
  this.cam=new THREE.PerspectiveCamera(36,1,.5,260);this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.qs=new THREE.Scene();this.qs.add(this.quad);this.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  U.uNoise.value=bakeNoise();U.uNoise3.value=bakeNoise3();U.uHeight.value=bakeHeight();
  const H=THREE.HalfFloatType,L=THREE.LinearFilter,N=THREE.NearestFilter;this.H=H;
  const SM=PHONE?1024:2048;this.shadowRT=new THREE.WebGLRenderTarget(SM,SM,{minFilter:N,magFilter:N,depthTexture:new THREE.DepthTexture(SM,SM,THREE.UnsignedIntType)});this.shadowRT.depthTexture.minFilter=this.shadowRT.depthTexture.magFilter=N;U.uShadow.value=this.shadowRT.depthTexture;
  this.sc=new THREE.OrthographicCamera(-58,58,52,-52,1,190);const md=U.uMoonDir.value;this.sc.position.copy(md).multiplyScalar(95);this.sc.lookAt(0,0,-4);this.sc.updateMatrixWorld();U.uShadowM.value.multiplyMatrices(this.sc.projectionMatrix,this.sc.matrixWorldInverse.copy(this.sc.matrixWorld).invert());
  this.lightRT=new THREE.WebGLRenderTarget(512,512,{type:H,minFilter:L,magFilter:L,depthBuffer:false});U.uLight.value=this.lightRT.texture;
  {const x=R.getContext(),e=x.getExtension('WEBGL_debug_renderer_info');const n=String(x.getParameter(e?e.UNMASKED_RENDERER_WEBGL:x.RENDERER));const m=n.match(/ANGLE \([^,]*,\s*([^,(]*)/);this.gpu=(m?m[1]:n).replace(/ Direct3D.*| vs_.*/,'').trim();this.soft=/swiftshader|basic render|llvmpipe|software/i.test(n);}
  this.q={scale:1,msaa:4,fog:26,ao:1,dof:1,shadowEvery:1};
  this.P={uScene:{value:null},uDepth:{value:null},uFog:{value:null},uAO:{value:null},uRes:{value:v2(1,1)},uHalf:{value:v2(1,1)},uIVP:{value:new THREE.Matrix4()},uVP:{value:new THREE.Matrix4()},uCam:{value:new THREE.Vector3()},uNF:{value:v2(.5,260)},uFrame:{value:0},uFocus:{value:40},uDof:{value:1},uT:{value:null},uT2:{value:null},uTx:{value:v2(1,1)},uBloomT:{value:null},uGrain:{value:1},uExp:{value:1.0},uFade:{value:1},uHurt:{value:0}};
  const P=this.P,DEP=`uniform sampler2D uDepth;uniform mat4 uIVP;uniform vec3 uCam;uniform vec2 uNF;uniform vec2 uRes,uHalf;uniform float uFrame;
   float lin(float z){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));}vec3 wpos(vec2 uv,float z){vec4 q=uIVP*vec4(uv*2.-1.,z*2.-1.,1.);return q.xyz/q.w;}
   float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
  this.DEP=DEP;
  this.mFog=pass(LIGHTING+DEP+`uniform sampler3D uNoise3;uniform int uSteps;
  void main(){float z=texture2D(uDepth,vUv).r;vec3 P=wpos(vUv,z);vec3 d=P-uCam;float L=min(length(d),150.);d=normalize(d);float n=float(uSteps);float j=ign(gl_FragCoord.xy);
   // march where the fog lives: skip empty air above it
   float t0=0.;if(d.y<0.&&uCam.y>13.)t0=(uCam.y-13.)/-d.y;t0=min(t0,L);float ds=(L-t0)/n;vec3 acc=vec3(0);float T=1.;float mu=dot(d,uMoonDir);float ph=.16+.95*pow(max(mu*.5+.5,0.),5.);
   for(int i=0;i<40;i++){if(i>=uSteps)break;float t=t0+(float(i)+j)*ds;vec3 p=uCam+d*t;float g=groundH(p.xz);float h=max(0.,p.y-g);
    vec3 q=p*vec3(.045,.075,.045);
#ifdef LITE
 float n3=texture(uNoise3,q*1.5+vec3(uTime*.008,-uTime*.006,uTime*.005)).r;
#else
 float n3=texture(uNoise3,q+vec3(uTime*.008,-uTime*.006,uTime*.005)).r*.65+texture(uNoise3,q*2.7-uTime*.011).r*.35;
#endif

    float R=length(p.xz);float den=(.019*exp(-h*.36)*smoothstep(.28,.75,n3)*2.1+.0035*exp(-h*.045)+.013*smoothstep(38.,66.,R)*exp(-h*.05));
    vec4 q4=uShadowM*vec4(p,1.);vec3 s=q4.xyz*.5+.5;float sh=(s.x<0.||s.y<0.||s.x>1.||s.y>1.)?1.:step(s.z-.0015,texture2D(uShadow,s.xy).r);sh*=moonCookie(p);
    vec3 lf=texture2D(uLight,fuv(p.xz)).rgb;vec3 amb=mix(vec3(.014,.007,.040),pal(hueField(p.xz)+.5)*.022,.55*uTrip)*uAmb;
    vec3 S=uMoonCol*sh*ph*1.25+lf*exp(-h*.42)*.20+amb*(1.+.9*smoothstep(36.,60.,R));
    float a=1.-exp(-den*ds);acc+=T*a*S;T*=1.-a;}
   gl_FragColor=vec4(acc,T);}`,{...P,uSteps:{value:26}});
  this.mAO=pass(DEP+`uniform mat4 uVP;void main(){float z=texture2D(uDepth,vUv).r;if(z>=1.){gl_FragColor=vec4(1);return;}vec3 P=wpos(vUv,z);vec2 e=1./uHalf;vec3 Px=wpos(vUv+vec2(e.x,0),texture2D(uDepth,vUv+vec2(e.x,0)).r)-P,Py=wpos(vUv+vec2(0,e.y),texture2D(uDepth,vUv+vec2(0,e.y)).r)-P;
   vec3 Mx=P-wpos(vUv-vec2(e.x,0),texture2D(uDepth,vUv-vec2(e.x,0)).r),My=P-wpos(vUv-vec2(0,e.y),texture2D(uDepth,vUv-vec2(0,e.y)).r);if(dot(Mx,Mx)<dot(Px,Px))Px=Mx;if(dot(My,My)<dot(Py,Py))Py=My;vec3 N=normalize(cross(Px,Py));
   float lz=lin(z);float R=1.5;float rs=R/lz*1.5;float a0=ign(gl_FragCoord.xy)*6.283;float o=0.;for(int i=0;i<12;i++){float f=(float(i)+.5)/12.;float a=a0+float(i)*2.399;vec2 uv=vUv+vec2(cos(a),sin(a)*uHalf.x/uHalf.y)*rs*f*f*.55;vec3 Q=wpos(uv,texture2D(uDepth,uv).r)-P;float l=length(Q);o+=max(0.,dot(N,Q/l)-.12)*smoothstep(R*1.3,0.,l);}
   gl_FragColor=vec4(vec3(clamp(1.-o/12.*2.7,0.,1.)),1);}`,P);
  this.mComp=pass(DEP+`uniform sampler2D uScene,uFog,uAO;uniform float uFocus,uDof;void main(){vec4 s=texture2D(uScene,vUv);float z=texture2D(uDepth,vUv).r;float lz=lin(z);vec2 e=1./uHalf;vec4 f=vec4(0);float ao=0.,w=0.;
   for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){vec2 uv=vUv+(vec2(i,j)-.5)*e;float q=lin(texture2D(uDepth,uv).r);float k=1./(.02+abs(q-lz)/lz*6.);f+=texture2D(uFog,uv)*k;ao+=texture2D(uAO,uv).r*k;w+=k;}f/=w;ao/=w;
   vec3 c=s.rgb;if(!(dot(c,vec3(1))<1e4))c=vec3(0);float l=dot(c,vec3(.3,.6,.1));c*=mix(ao,1.,smoothstep(.35,1.6,l));c=c*f.a+f.rgb;
   float dz=lz-uFocus;float coc=dz>0.?smoothstep(.22,1.5,dz/uFocus):-smoothstep(.16,.62,-dz/uFocus);gl_FragColor=vec4(min(c,vec3(40.)),coc*uDof*.5+.5);}`,P);
  this.mDof=pass(`uniform sampler2D uT;uniform vec2 uTx;void main(){vec4 c0=texture2D(uT,vUv);float cc=c0.a*2.-1.;vec3 s=c0.rgb;float w=1.;float mr=7.5;for(int i=1;i<44;i++){float f=sqrt(float(i)/44.);float a=float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*f*mr*uTx;vec4 q=texture2D(uT,vUv+o);float qc=q.a*2.-1.;float r=abs(qc);if(qc>cc+.02)r=min(r,max(abs(cc),0.));float k=smoothstep(f-.12,f+.02,r);float b=1.+min(2.,dot(q.rgb,vec3(.33))*.8);s+=q.rgb*k*b;w+=k*b;}gl_FragColor=vec4(s/w,abs(cc));}`,P);
  this.mDofMix=pass(`uniform sampler2D uT,uT2;void main(){vec4 a=texture2D(uT,vUv);vec4 b=texture2D(uT2,vUv);float c=max(abs(a.a*2.-1.),b.a*.0);gl_FragColor=vec4(mix(a.rgb,b.rgb,smoothstep(.04,.30,c)),1.);}`,P);
  this.mDown=pass(`uniform sampler2D uT;uniform vec2 uTx;uniform float uFirst;vec3 S(vec2 o){vec3 c=texture2D(uT,vUv+o*uTx).rgb;if(uFirst>.5)c=c/(1.+dot(c,vec3(.25)));return c;}void main(){vec3 a=S(vec2(-2,2)),b=S(vec2(0,2)),c=S(vec2(2,2)),d=S(vec2(-2,0)),e=S(vec2(0)),f=S(vec2(2,0)),g=S(vec2(-2,-2)),h=S(vec2(0,-2)),i=S(vec2(2,-2)),j=S(vec2(-1,1)),k=S(vec2(1,1)),l=S(vec2(-1,-1)),m=S(vec2(1,-1));vec3 r=e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125;gl_FragColor=vec4(r,1);}`,{...P,uFirst:{value:0}});
  this.mUp=pass(`uniform sampler2D uT;uniform vec2 uTx;void main(){vec3 s=vec3(0);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){float w=(2.-abs(float(i)))*(2.-abs(float(j)));s+=texture2D(uT,vUv+vec2(i,j)*uTx*1.2).rgb*w;}gl_FragColor=vec4(s/16.*1.0,1.);}`,P,{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
  this.mFinal=pass(`uniform sampler2D uT,uBloomT;uniform float uGrain,uExp,uFade,uFrame,uHurt;uniform vec2 uTx;
   vec3 agx(vec3 v){v=max(v,0.);mat3 m=mat3(.842479,.0423282,.0423756,.0784336,.878468,.0784336,.0792237,.0791661,.879142);v=m*v;v=clamp((log2(max(v,1e-8))+12.47393)/16.5,0.,1.);vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;return v;}
   vec3 agxi(vec3 v){mat3 m=mat3(1.19687,-.0528968,-.0529716,-.0980208,1.1519,-.0980434,-.0990297,-.0989611,1.15107);return m*v;}
   void main(){vec2 q=vUv-.5;float r2=dot(q,q);vec2 w=(texture2D(uNoise,vUv*.55+vec2(uTime*.013,-uTime*.009)).rg-.5);vec2 w2=vec2(sin(vUv.y*9.+uTime*.7),cos(vUv.x*8.-uTime*.6));
    float a=uTrip;vec2 uv=vUv+(w*(.0028+.022*r2)+w2*(.0006+.0035*r2))*a*(.15+.85*uSway);uv=.5+(uv-.5)*(1.-.012*a*sin(uTime*.45)*r2*2.-uKick*.012*(1.-r2));
    vec3 c=texture2D(uT,uv).rgb;vec3 n1=texture2D(uT,uv+vec2(uTx.x,0.)).rgb,n2=texture2D(uT,uv-vec2(uTx.x,0.)).rgb,n3=texture2D(uT,uv+vec2(0.,uTx.y)).rgb,n4=texture2D(uT,uv-vec2(0.,uTx.y)).rgb;
    vec3 lo=min(c,min(min(n1,n2),min(n3,n4))),hi=max(c,max(max(n1,n2),max(n3,n4)));c=clamp(c+(c*4.-n1-n2-n3-n4)*.22,lo*.85,hi*1.12+.004);
    c+=texture2D(uBloomT,uv).rgb*.055;c*=uExp*(1.+.05*uBeat*a);
    float L=dot(c,vec3(.25,.6,.15));c=mix(c,c*mix(vec3(1),normalize(pal(uTime*.02+vUv.x*.35+r2*.8+uHueShift)+.35)*1.6,.32),a*.55*smoothstep(1.2,.0,L));
    c=mix(vec3(L),c,1.12+.16*a);c+=vec3(.002,.0008,.007);
    c=agx(c*1.7);c=pow(max(c,0.),vec3(1.75));float l2=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l2),c,1.40);c=agxi(c);
    c*=1.-r2*1.05;c=mix(c,vec3(.55,.02,.05)*(.3+l2),uHurt*smoothstep(.08,.5,r2));
    float g=fract(sin(dot(gl_FragCoord.xy+mod(uFrame,61.)*1.7,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.009*uGrain;
    gl_FragColor=vec4(clamp(c*uFade,0.,1.),1.);}`,P);
  this.mFx=pass(`uniform sampler2D uT;uniform vec2 uTx;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}void main(){vec3 m=texture2D(uT,vUv).rgb;float a=L(texture2D(uT,vUv+vec2(-.5,-.5)*uTx).rgb),b=L(texture2D(uT,vUv+vec2(.5,-.5)*uTx).rgb),c=L(texture2D(uT,vUv+vec2(-.5,.5)*uTx).rgb),d=L(texture2D(uT,vUv+vec2(.5,.5)*uTx).rgb),l=L(m);float lo=min(l,min(min(a,b),min(c,d))),hi=max(l,max(max(a,b),max(c,d)));if(hi-lo<max(.035,hi*.11)){gl_FragColor=vec4(m,1.);return;}
   vec2 q=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03,.0078);q=clamp(q/(min(abs(q.x),abs(q.y))+r),-8.,8.)*uTx;vec3 A=.5*(texture2D(uT,vUv+q*(1./3.-.5)).rgb+texture2D(uT,vUv+q*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(uT,vUv-q*.5).rgb+texture2D(uT,vUv+q*.5).rgb);float k=L(B);gl_FragColor=vec4(k<lo||k>hi?A:B,1.);}`,P);
  this.mips=[];this.dofOn=true;this.frame=0;this.depthSwap=[];this.size(1280,720);
 }
 rt(w,h,o={}){return new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:this.H,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,...o});}
 size(w,h){this.w=w;this.h=h;const s=this.q.scale;this.R.setPixelRatio(1);this.R.setSize(w,h,false);const W2=Math.round(w*s),H2=Math.round(h*s);this.rw=W2;this.rh=H2;for(const k of['rtS','rtC','rtH','rtA','rtF','rtD','rtD2','rtM','rtL'])this[k]&&this[k].dispose();for(const m of this.mips)m.dispose();if(this.rtS?.depthTexture)this.rtS.depthTexture.dispose();
  const dt=new THREE.DepthTexture(W2,H2,THREE.UnsignedIntType);dt.minFilter=dt.magFilter=THREE.NearestFilter;this.rtS=this.rt(W2,H2,{depthBuffer:true,depthTexture:dt,samples:this.q.msaa});this.rtC=this.rt(W2,H2);this.rtM=this.rt(W2,H2);this.rtL=this.rt(w,h,{type:THREE.UnsignedByteType});const a=W2/2,b=H2/2;this.rtF=this.rt(a,b);this.rtA=this.rt(a,b,{type:THREE.UnsignedByteType});this.rtH=this.rt(a,b);this.rtD=this.rt(a,b);
  this.mips=[];for(let i=1;i<=6;i++)this.mips.push(this.rt(W2>>i,H2>>i));{const a=w/h;this.cam.aspect=a;this.cam.fov=a>=1.25?36:Math.min(62,2*Math.atan(Math.tan(Math.PI/10)*1.25/a)*180/Math.PI);}this.cam.updateProjectionMatrix();}
 blit(m,t){this.quad.material=m;this.R.setRenderTarget(t);this.R.render(this.qs,this.qc);}
 // meshes with a userData.dm are drawn in the shadow map with that material
 render(dt){if(this.lost)return;const R=this.R,P=this.P,c=this.cam;this.frame++;P.uFrame.value=this.frame;R.info.reset();
  R.setRenderTarget(this.lightRT);R.setClearColor(0,1);R.clear();R.render(this.lightScene,this.qc);
  const sw=[];c.updateMatrixWorld();const F=(this.F||(this.F=new THREE.Frustum())).setFromProjectionMatrix((this.FM||(this.FM=new THREE.Matrix4())).multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)),BS=this.BS||(this.BS=new THREE.Sphere());this.scene.traverse(o=>{if(!o.isMesh)return;if(o.userData.dm&&o.visible&&o.userData.reach){BS.copy(o.geometry.boundingSphere);BS.radius+=o.userData.reach;if(!F.intersectsSphere(BS)){sw.push([o,null,true]);o.visible=false;return;}}if(o.userData.dm){sw.push([o,o.material]);o.material=o.userData.dm;}else{sw.push([o,null,o.visible]);o.visible=false;}});
  if(this.frame%this.q.shadowEvery===0||this.frame<4){R.setRenderTarget(this.shadowRT);R.clear();R.render(this.scene,this.sc);}for(const[o,m,v]of sw){if(m)o.material=m;else o.visible=v;}
  c.updateMatrixWorld();const VP=P.uVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);P.uIVP.value.copy(VP).invert();P.uCam.value.setFromMatrixPosition(c.matrixWorld);P.uNF.value.set(c.near,c.far);P.uRes.value.set(this.rw,this.rh);P.uHalf.value.set(this.rtF.width,this.rtF.height);
  R.setRenderTarget(this.rtS);R.setClearColor(0,1);R.clear();R.render(this.scene,c);
  P.uDepth.value=this.rtS.depthTexture;P.uScene.value=this.rtS.texture;this.mFog.uniforms.uSteps.value=this.q.fog;this.blit(this.mFog,this.rtF);if(this.q.ao)this.blit(this.mAO,this.rtA);else{R.setRenderTarget(this.rtA);R.setClearColor(0xffffff,1);R.clear();R.setClearColor(0,1);}
  P.uFog.value=this.rtF.texture;P.uAO.value=this.rtA.texture;P.uDof.value=this.q.dof&&this.dofOn?.7:0;this.blit(this.mComp,this.rtC);R.render(this.fx,c);
  let src=this.rtC;const tx=(m)=>P.uTx.value.set(1/m.width,1/m.height);
  if(this.q.dof&&this.dofOn){P.uT.value=this.rtC.texture;tx(this.rtC);this.blit(this.mCopy||(this.mCopy=pass('uniform sampler2D uT;void main(){gl_FragColor=texture2D(uT,vUv);}',P)),this.rtH);P.uT.value=this.rtH.texture;tx(this.rtH);this.blit(this.mDof,this.rtD);P.uT.value=this.rtC.texture;P.uT2.value=this.rtD.texture;this.blit(this.mDofMix,this.rtM);src=this.rtM;}
  let s=src;this.mips.forEach((m,i)=>{P.uT.value=s.texture;tx(s);this.mDown.uniforms.uFirst.value=i===0?1:0;this.blit(this.mDown,m);s=m;});for(let i=this.mips.length-2;i>=0;i--){P.uT.value=this.mips[i+1].texture;tx(this.mips[i+1]);this.blit(this.mUp,this.mips[i]);}
  P.uT.value=src.texture;tx(src);P.uBloomT.value=this.mips[0].texture;this.blit(this.mFinal,this.rtL);P.uT.value=this.rtL.texture;P.uTx.value.set(1/this.w,1/this.h);this.blit(this.mFx,null);}
}
