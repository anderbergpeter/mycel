// Shared shader code: living displacement, coloured light field, psychedelic palette
export const W=140;
import {LITE,PHONE} from './lite.js';
export const COMMON=(LITE?'#define LITE\n':'')+`#define SMAP ${PHONE?'1024.':'2048.'}
`+/*glsl*/`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;
#define W 140.0
uniform float uPhase,uSway,uTime,uBeat,uTrip,uKick,uHueShift;
uniform sampler2D uLife,uHeight,uLight,uNoise;
uniform vec4 uWaves[4];
uniform vec3 uHeart;
vec2 fuv(vec2 p){return p/W+.5;}
float groundH(vec2 p){return texture2D(uHeight,fuv(p)).r;}
vec4 lifeAt(vec2 p){return texture2D(uLife,fuv(p));}
float hash1(float n){return fract(sin(n*127.1)*43758.5453);}
// curated loop of bioluminescent colours, never a flat rainbow
vec3 pal(float h){h=fract(h)*6.;float f=fract(h);f=f*f*(3.-2.*f);int i=int(h);
 vec3 c0=vec3(.26,.10,.95),c1=vec3(.92,.08,.72),c2=vec3(1.,.22,.20),c3=vec3(1.,.62,.14),c4=vec3(.12,.95,.55),c5=vec3(.03,.62,1.);
 vec3 a=i==0?c0:i==1?c1:i==2?c2:i==3?c3:i==4?c4:c5;vec3 b=i==0?c1:i==1?c2:i==2?c3:i==3?c4:i==4?c5:c0;return mix(a,b,f);}
// one wave of light pumped out by the Heart. d is the distance travelled through the network.
// a soft front, a long afterglow, and a new colour for every wave
vec4 pulse(float d){float x=uPhase-d,n=floor(x/27.),f=x-n*27.;float a=smoothstep(0.,3.4,f)*exp(-max(0.,f-3.4)*.25)*smoothstep(27.,22.,f);return vec4(pal(n*.171+f*.014+.12),a);}
float netDist(vec2 p){return texture2D(uLife,fuv(p)).b*128.;}
float hueField(vec2 p){float n=texture2D(uNoise,p*.0065+vec2(uTime*.0012,.3)).r;return n*1.35+uTime*.008+length(p-uHeart.xz)*.006+uHueShift;}
float waveBump(vec2 p,out float band){float s=0.;band=0.;for(int i=0;i<4;i++){vec4 w=uWaves[i];if(w.w<=0.)continue;float d=length(p-w.xy)-w.z;float b=exp(-d*d*.055);s+=exp(-d*d*.040)*w.w;band+=b*w.w;}return s;}
vec3 living(vec3 p){float g=groundH(p.xz);float h=max(0.,p.y-g);float a=uTrip;
 float b=sin(p.x*.15+p.z*.11-uTime*1.5)+.6*sin(p.z*.17-p.x*.08-uTime*1.15+1.7)+.3*sin(p.x*.24+p.z*.19-uTime*1.8+.6);
 p.y+=a*.26*uSway*b;float bd;p.y+=waveBump(p.xz,bd)*.42;
 float k=min(h,14.)*.028*a*(.18+.82*uSway);p.x+=k*1.25*sin(uTime*1.25-p.z*.13-p.x*.09-h*.16);p.z+=k*1.1*cos(uTime*1.05-p.x*.12-h*.14);return p;}
`;
export const LIGHTING=/*glsl*/`
uniform sampler2D uShadow;uniform mat4 uShadowM;uniform vec3 uMoonDir,uMoonCol;uniform float uAmb;
float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
float shadowAt(vec3 P,vec3 N){vec4 q=uShadowM*vec4(P+N*.12,1.);vec3 s=q.xyz*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)return 1.;
 float r=0.;float an=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))))*6.28;float px=1.7/SMAP;
 #ifdef LITE
 {vec2 e=vec2(px*.75);return .25*(step(s.z-.0016,textureLod(uShadow,s.xy+e,0.).r)+step(s.z-.0016,textureLod(uShadow,s.xy-e,0.).r)+step(s.z-.0016,textureLod(uShadow,s.xy+vec2(e.x,-e.y),0.).r)+step(s.z-.0016,textureLod(uShadow,s.xy+vec2(-e.x,e.y),0.).r));}
 #endif
 for(int i=0;i<6;i++){float a=an+float(i)*2.4;float l=sqrt((float(i)+.5)/6.)*px*1.6;r+=step(s.z-.0012,textureLod(uShadow,s.xy+vec2(cos(a),sin(a))*l,0.).r);}return r/6.;}
float moonCookie(vec3 P){vec2 q=P.xz-uMoonDir.xz/uMoonDir.y*P.y;float n=texture2D(uNoise,q*.017+uTime*.0012).r;
 #ifndef LITE
 n+=.35*(texture2D(uNoise,q*.05-uTime*.002).r-.5);
 #endif
 return smoothstep(.40,.60,n);}
vec3 shade(vec3 P,vec3 N,vec3 V,vec3 alb,float gloss,float sss,vec3 emis,float irid){
 float g=groundH(P.xz),h=max(0.,P.y-g);vec2 uv=fuv(P.xz);float e=1.1/W;
 vec3 l0=texture2D(uLight,uv).rgb;
 float gx=lum(texture2D(uLight,uv+vec2(e,0)).rgb)-lum(texture2D(uLight,uv-vec2(e,0)).rgb);
 float gz=lum(texture2D(uLight,uv+vec2(0,e)).rgb)-lum(texture2D(uLight,uv-vec2(0,e)).rgb);
 vec2 gd=vec2(gx,gz)/(lum(l0)+.04);
 vec3 dl=normalize(vec3(gd.x*1.2,.55-min(h,6.)*.28,gd.y*1.2)+1e-4);float att=exp(-h*.17);
 float ndl=dot(N,dl)*.5+.5;vec3 c=alb*l0*att*(pow(ndl,3.)*2.5+sss*.38);
 vec3 H=normalize(dl+V);float sp=pow(max(dot(N,H),0.),mix(9.,90.,gloss))*gloss;c+=l0*att*sp*2.3;
 float ck=moonCookie(P);float sh=shadowAt(P,N)*mix(.25,1.,ck);float nm=max(dot(N,uMoonDir),0.);
 c+=alb*uMoonCol*sh*(nm+sss*.35*pow(max(dot(V,-uMoonDir)*.5+.5,0.),2.));
 vec3 H2=normalize(uMoonDir+V);c+=uMoonCol*sh*pow(max(dot(N,H2),0.),mix(12.,140.,gloss))*gloss*1.5;
 vec3 amb=mix(vec3(.045,.02,.09),vec3(.035,.06,.14),N.y*.5+.5)*uAmb;c+=alb*amb*(1.+sss);
 float fr=pow(1.-max(dot(N,V),0.),3.2);vec3 rc=pal(hueField(P.xz)+N.y*.12+.45);
 c+=rc*fr*(.10+.35*lum(l0)*att)*(.5+.5*uTrip)*(.35+.65*sh);
 if(irid>0.){float nv=max(dot(N,V),0.);vec3 th=.5+.5*cos(6.283*(vec3(.95,1.15,1.4)*(1.-nv)*1.25+vec3(.0,.33,.62)+P.y*.05+uTime*.03));
  float env=texture2D(uNoise,reflect(-V,N).xz*.22+.3+P.xz*.004).r;c+=th*irid*(.10+fr*.95+env*env*.32)*(vec3(.16,.20,.34)*uAmb+l0*att*.55+uMoonCol*sh*.22);}
 c=min(max(c,0.),vec3(5.));return c+emis;}
`;
