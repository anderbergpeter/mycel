// Procedural organic geometry. Everything is built from parametric surfaces.
import * as THREE from 'three';
export const PAT={plain:0,cap:1,gill:2,shell:3,wing:4,slime:5,stem:6,orb:7,bark:8,crystal:9};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export class Build{
 constructor(){this.p=[];this.n=[];this.c=[];this.m=[];this.a=[];this.u=[];this.i=[];this.M=new THREE.Matrix4();this.lv=1;}
 at(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){this.M.compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),typeof s==='number'?V(s,s,s):V(...s));return this;}
 // o: col [r,g,b]|fn, em emissive, sss, gloss, pat, anim fn(u,v,p)->[type,phase,weight]
 surf(fn,nu,nv,o={}){const base=this.p.length/3,M=this.M,NM=new THREE.Matrix3().getNormalMatrix(M);const e=.002;const a=V(),b=V(),c=V(),n=V();
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv;const p=V(...fn(u,v));
   const v0=Math.max(0,Math.min(1,v)),vA=Math.max(0,v0-e),vB=Math.min(1,v0+e);
   a.set(...fn(u+e,v0)).sub(b.set(...fn(u-e,v0)));c.set(...fn(u,vB)).sub(b.set(...fn(u,vA)));n.crossVectors(c,a);
   if(n.lengthSq()<1e-16){const w=v<.5?.02:.98;a.set(...fn(u+e,w)).sub(b.set(...fn(u-e,w)));c.set(...fn(u,w+e)).sub(b.set(...fn(u,w-e)));n.crossVectors(c,a);}
   n.normalize();if(o.flip)n.negate();n.applyMatrix3(NM).normalize();const pl=p.clone();p.applyMatrix4(M);
   this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);const col=typeof o.col==='function'?o.col(u,v,pl):o.col||[.5,.5,.5];this.c.push(...col);
   const em=typeof o.em==='function'?o.em(u,v,pl):o.em||0;this.m.push(em,o.sss??.2,o.gloss??.2,o.pat||0);
   const an=o.anim?o.anim(u,v,p):[0,0,0];this.a.push(an[0],an[1],an[2],this.lv);this.u.push(u,v);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=base+j*(nu+1)+i;const w=q+nu+1;if(o.flip)this.i.push(q,w,q+1,q+1,w,w+1);else this.i.push(q,q+1,w,q+1,w+1,w);}
  return this;}
 lathe(prof,nu,o={}){ // prof: [r,y] points smoothed with catmull
  const n=prof.length-1;const f=v=>{const t=Math.min(v*n,n-1e-6),i=Math.floor(t),k=t-i;const g=q=>prof[Math.max(0,Math.min(n,q))];const [A,B,C,D]=[g(i-1),g(i),g(i+1),g(i+2)];const h=j=>.5*((2*B[j])+(-A[j]+C[j])*k+(2*A[j]-5*B[j]+4*C[j]-D[j])*k*k+(-A[j]+3*B[j]-3*C[j]+D[j])*k*k*k);return[Math.max(0,h(0)),h(1)];};
  const wob=o.wob||0,ws=o.ws||0;return this.surf((u,v)=>{const[r,y]=f(v),t=u*6.28318;const k=1+wob*(Math.sin(t*3+ws)+.6*Math.sin(t*5+ws*2.3)+.4*Math.sin(t*2-ws));return[Math.cos(t)*r*k,y+(o.lip||0)*Math.sin(t*4+ws)*r,Math.sin(t)*r*k];},nu,o.nv||n*2,o);}
 tube(path,rad,nu,nv,o={}){ // path(v)->[x,y,z]
  const fr=v=>{const e=.004,a=V(...path(Math.max(0,v-e))),b=V(...path(Math.min(1,v+e)));const t=b.sub(a).normalize();const up=Math.abs(t.y)<.95?V(0,1,0):V(1,0,0);const x=V().crossVectors(up,t).normalize();return[x,V().crossVectors(t,x)];};
  const cache=new Map();const F=v=>{const k=Math.round(v*1e5);let r=cache.get(k);if(!r)cache.set(k,r=fr(v));return r;};
  return this.surf((u,v)=>{const p=path(v),[x,y]=F(v),r=rad(v,u),t=-u*6.28318,c=Math.cos(t)*r,s=Math.sin(t)*r;return[p[0]+x.x*c+y.x*s,p[1]+x.y*c+y.y*s,p[2]+x.z*c+y.z*s];},nu,nv,o);}
 ball(rx,ry,rz,o={},nu=18,nv=12){return this.surf((u,v)=>{const t=u*6.28318,f=(1-v)*3.14159;const k=o.shape?o.shape(u,v):1;return[Math.cos(t)*Math.sin(f)*rx*k,Math.cos(f)*ry*k,Math.sin(t)*Math.sin(f)*rz*k];},nu,nv,o);}
 geo(){const g=new THREE.InstancedBufferGeometry();const A=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));A('position',this.p,3);A('normal',this.n,3);A('aCol',this.c,3);A('aMat',this.m,4);A('aAnim',this.a,4);A('uv',this.u,2);g.setIndex(this.i);return g;}
}
const br=(w,ph=0)=>()=>[4,ph,w];
export function mushroom(b,o){ // o:{h,r,cap:'dome'|'bell'|'flat'|'cone'|'funnel', lean, col, col2, em}
 const{h,r,lean=0,bend=0,sr=r*.16,seg=28}=o;const top=[lean+bend,h,0];const path=v=>[lean*v+bend*v*v,h*v,Math.sin(v*3)*bend*.3];
 const M0=b.M.clone();
 b.tube(path,v=>sr*(1.35-.75*v+.6*Math.pow(1-v,4)+.05*Math.sin(v*30)),o.sn||10,o.sv||10,{col:o.stem||[.55,.45,.62],pat:PAT.stem,sss:.7,em:(u,v)=>(o.sem??.05)+.3*v*v*(o.sem2??1),gloss:.25});
 const P={dome:[[0,.62],[.35,.58],[.68,.40],[.92,.12],[1,-.06],[.97,-.12]],bell:[[0,1.15],[.28,1.05],[.52,.72],[.70,.28],[.92,-.10],[1.04,-.18]],flat:[[0,.26],[.4,.27],[.75,.20],[.96,.06],[1,-.03],[.97,-.06]],cone:[[0,.95],[.2,.72],[.5,.42],[.8,.14],[1,-.05],[.98,-.10]],funnel:[[0,-.05],[.3,.05],[.62,.28],[.9,.46],[1.05,.47],[1.07,.42]]}[o.cap||'dome'];
 b.M.multiply(new THREE.Matrix4().makeTranslation(top[0],top[1]-r*.05,path(1)[2])).multiply(new THREE.Matrix4().makeRotationZ(-(lean+bend*1.6)/h*.7));
 const bw=(o.breathe??.055)*Math.min(1,r);const IM=new THREE.Matrix4();const ys=P.map(q=>q[1]*r),yb=Math.min(...ys),yt=Math.max(...ys);const wt=p=>{const y=V(p.x,p.y,p.z).applyMatrix4(IM).y;const t=Math.max(0,Math.min(1,(y-yb)/(yt-yb)*1.15));return bw*t*t*(3-2*t);};const anim=(u,v,p)=>[4,h,wt(p)],animU=(u,v,p)=>[4,h,wt(p)*.85];IM.copy(b.M).invert();
 b.lathe(P.map(q=>[q[0]*r,q[1]*r]),seg,{nv:o.nv||10,col:(u,v)=>{const c=o.col||[.8,.2,.5],a=o.apex||[Math.min(1,c[0]*1.25+.12),c[1]*1.1+.10,c[2]*.75];const k=Math.pow(v,1.3);return[0,1,2].map(i=>a[i]*(1-k)+c[i]*k);},pat:PAT.cap,sss:.75,gloss:.55,em:o.em??.12,wob:o.wob??.02,ws:h*7,anim});
 const E=P[P.length-1];const under=o.cap==='bell'?[[E[0],E[1]],[.84,-.10],[.62,.12],[.40,.46],[.20,.74],[.02,.80]]:o.cap==='funnel'?[[E[0],E[1]],[.8,.24],[.5,.02],[.24,-.35],[.12,-.8]]:[[E[0],E[1]],[.8,.02],[.5,.12],[.22,.12],[.1,.02]];
 const n0=b.n.length,p0=b.p.length;b.lathe(under.map(q=>[q[0]*r,q[1]*r]),o.gs||seg*2,{nv:o.gnv||10,col:o.col2||[.9,.5,.7],pat:o.cap==='funnel'?11:PAT.gill,sss:.9,gloss:.1,em:o.gem??.9,anim:animU});
 // make the underside normals point the same way as the cap skin (lighting faces them to the viewer anyway)
 {const up=new THREE.Vector3(0,1,0).transformDirection(b.M),ax=new THREE.Vector3(0,0,0).applyMatrix4(b.M);for(let i=n0;i<b.n.length;i+=3){const n=V(b.n[i],b.n[i+1],b.n[i+2]),p=V(b.p[p0+i-n0],b.p[p0+i-n0+1],b.p[p0+i-n0+2]).sub(ax);const rad=p.clone().addScaledVector(up,-p.dot(up));if(rad.lengthSq()>1e-9)rad.normalize();if(n.dot(up)+n.dot(rad)*.6<0){b.n[i]*=-1;b.n[i+1]*=-1;b.n[i+2]*=-1;}}}
 b.M.copy(M0);return b;}
// ---------------- environment -----------------
export function envMushroom(kind){const b=new Build();
 if(kind===0){mushroom(b,{seg:24,gs:24,gnv:5,nv:7,sn:8,sv:7,h:2.4,r:1.15,cap:'dome',bend:.35,col:[.75,.3,.55],gem:1.1});}
 if(kind===1){mushroom(b,{seg:24,gs:24,gnv:5,nv:7,sn:8,sv:7,h:2.9,r:.62,cap:'bell',bend:-.5,sr:.07,col:[.45,.5,.9],em:.35,gem:1.5});b.at(.5,0,.3,0,1,0,.6);mushroom(b,{seg:24,gs:24,gnv:5,nv:7,sn:8,sv:7,h:2.7,r:.62,cap:'bell',bend:.6,sr:.07,col:[.45,.5,.9],em:.35,gem:1.5});b.at(-.45,0,.35,0,3,0,.42);mushroom(b,{seg:24,gs:24,gnv:5,nv:7,sn:8,sv:7,h:2.9,r:.7,cap:'bell',bend:.4,sr:.09,col:[.45,.5,.9],em:.35,gem:1.5});}
 if(kind===2){mushroom(b,{seg:24,gs:24,gnv:5,nv:7,sn:8,sv:7,h:1.5,r:1.2,cap:'funnel',bend:.2,sr:.17,col:[.9,.5,.2],gem:.7,wob:.05});}
 if(kind===3){for(let i=0;i<7;i++){const a=i*2.4,d=.18+i*.09;b.at(Math.cos(a)*d,0,Math.sin(a)*d,Math.sin(a)*.25,a,-Math.cos(a)*.25,.35+.4*((i*37%10)/10));mushroom(b,{h:1.7,r:.5,cap:i%2?'dome':'cone',sr:.09,bend:.25,seg:13,gs:13,gnv:3,sn:5,sv:4,nv:5,col:[.7,.7,.5],gem:1.2,em:.2});}}
 return b.geo();}
export function leaf(k){const b=new Build();b.surf((u,v)=>{const w=(k?.42:.30)*Math.pow(Math.max(0,Math.sin(Math.min(1,v*.97+.015)*3.1416)),k?.65:.9)*(k?1+.16*Math.abs(Math.sin(v*17)):1);const x=(u-.5)*2;return[x*w,.10*x*x*(1+v)+.22*Math.sin(v*2.6+.2)*(k?.7:1.1)-.03+.03*Math.sin(v*9+x*3),(v-.5)*1.7];},10,16,{col:k?[.16,.07,.04]:[.10,.09,.05],pat:10,sss:.6,gloss:.4});return b.geo();}
export function twig(){const b=new Build();b.tube(v=>[(v-.5)*2.4,.05+.08*Math.sin(v*4),.18*Math.sin(v*5)],v=>.055*(1.15-.7*v),6,12,{col:[.10,.07,.07],pat:PAT.bark,sss:0});b.tube(v=>[.1+v*.6,.09+v*.25,.1+v*.7],v=>.03*(1.1-v*.7),5,6,{col:[.10,.07,.07],pat:PAT.bark,sss:0});return b.geo();}
export function rock(seed,nu=36,nv=24){const b=new Build();const s=seed*9.1;b.ball(1,.75,1,{col:[.13,.12,.17],pat:PAT.bark,gloss:.25,sss:0,shape:(u,v)=>{const t=u*6.283,f=v*3.1416;const x=Math.cos(t)*Math.sin(f),y=Math.cos(f),z=Math.sin(t)*Math.sin(f);return 1+.16*Math.sin(x*3+s)*Math.cos(z*3.3-s)+.1*Math.sin(y*6+x*4+s)+.05*Math.sin(x*11+z*9+s);}},nu,nv);return b.geo();}
export function trunk(seed){const b=new Build();const s=seed*3.7;b.surf((u,v)=>{const t=-u*6.28318,y=v*52-1.5;const flare=1+2.1*Math.exp(-(y+1.5)*.30)*(.62+.38*Math.sin(t*5+s)+.2*Math.sin(t*3-s))+.25*Math.exp(-y*.05);const rid=1+.09*Math.sin(t*9+y*.35+s)+.05*Math.sin(t*17-y*.6);const r=2.6*flare*rid;return[Math.cos(t)*r+Math.sin(y*.05+s)*1.6,y,Math.sin(t)*r+Math.cos(y*.06+s)*1.2];},64,44,{col:[.10,.075,.12],pat:PAT.bark,gloss:.12,sss:0});return b.geo();}
export function rootGeo(seed){const b=new Build();const s=seed*5.3;b.tube(v=>[(v-.5)*22,1.5*Math.sin(v*3.14)+.6*Math.sin(v*9+s)-.9,2.4*Math.sin(v*5+s)],v=>1.15*(1.15-v*.85)*(1+.12*Math.sin(v*40)),14,60,{col:[.11,.08,.12],pat:PAT.bark,gloss:.15,sss:0});return b.geo();}
export function shelf(){const b=new Build();b.surf((u,v)=>{const a=(u-.5)*3.0,r=v*(1+.08*Math.sin(a*6));return[Math.sin(a)*r,.12-.14*v*v,Math.cos(a)*r];},16,5,{col:[.8,.45,.3],pat:PAT.cap,sss:.8,em:.25,gloss:.4,flip:true});b.surf((u,v)=>{const a=(u-.5)*3.0,r=v*(1+.08*Math.sin(a*6));return[Math.sin(a)*r,-.12*(1-v)*2-.02,Math.cos(a)*r];},30,4,{col:[.9,.6,.8],pat:PAT.gill,sss:.9,em:1.3});return b.geo();}
// ---------------- structures -----------------
const O=Math.PI*2;
export function towerGeo(type){const b=new Build();
 const roots=(n,len,r,col,H=.34,fl=0)=>{for(let i=0;i<n;i++){const a=i/n*O+.3,c=Math.cos(a),s=Math.sin(a);b.tube(v=>[c*(.2+v*len)+Math.sin(v*6+i)*.12*v,.34*(1-v)*(1-v)+(H-.34)*Math.pow(1-v,5)+.03-.12*v,s*(.2+v*len)+Math.cos(v*5+i)*.12*v],v=>r*(1.1-v)*(1+fl*Math.pow(1-v,4))*(fl?Math.sqrt(Math.min(1,v/.30+.002)):1),fl?12:7,fl?22:10,{col,pat:PAT.stem,sss:.6,em:.25});}};
 if(type==='heart'){
  for(let i=0;i<9;i++){const a=i*2.4+.4,d=2.15+(i%3)*.62,k=.30+(i*53%10)/24;b.at(Math.cos(a)*d,-.05,Math.sin(a)*d,Math.sin(a)*.3,a,-Math.cos(a)*.3,k);mushroom(b,{h:2.6,r:1.1,cap:['dome','bell','cone'][i%3],seg:22,bend:.3,col:[.62,.14,.50],gem:.8,em:.10});}
 }
 if(type==='knut'){roots(6,1.0,.12,[.6,.6,.8]);
  for(let i=0;i<5;i++){const a=i/5*O;b.tube(v=>[Math.cos(a+v*2.2)*.42*Math.sin(v*2.9+.25),v*1.25,Math.sin(a+v*2.2)*.42*Math.sin(v*2.9+.25)],v=>.075*(1.2-v*.7),6,12,{col:[.6,.6,.85],pat:PAT.stem,sss:.7,em:.3});}
  b.at(0,.68,0);b.ball(.3,.33,.3,{col:[.7,.9,1],pat:PAT.orb,em:1.5,sss:1,anim:br(.09,0)});}
 if(type==='naring'){roots(7,1.1,.14,[.6,.55,.3]);const B=[[0,.62,0,.62],[.6,.42,.25,.42],[-.5,.4,.4,.40],[-.25,.36,-.6,.38],[.42,.34,-.5,.34]];B.forEach(([x,y,z,r],i)=>{b.at(x,y,z);b.ball(r,r*1.08,r,{col:[1,.72,.2],pat:PAT.orb,em:1.05,sss:1,gloss:.8,anim:br(.10,i*1.3)},20,14);});
  [2,2,2,3,3,3,3].forEach((l,i)=>{b.lv=l;const a=i*2.1+.6,d=.85+.12*(i%2),r=.26+.05*(i%3);b.at(Math.cos(a)*d,r*.8+(l===3?.45:0),Math.sin(a)*d);b.ball(r,r*1.1,r,{col:[1,.8,.3],pat:PAT.orb,em:1.2,sss:1,gloss:.8,anim:br(.12,i)},14,10);});}
 if(type==='spor'){roots(6,1.1,.15,[.6,.4,.6]);
  mushroom(b,{h:1.75,r:.82,cap:'cone',sr:.2,bend:.12,col:[1,.25,.32],col2:[1,.6,.4],em:.22,gem:1.3,seg:30});
  b.at(.12,2.42,0);b.lathe([[.10,.1],[.2,.28],[.17,.44],[.10,.42],[.05,.2]],16,{col:[1,.5,.35],pat:PAT.orb,em:1.7,sss:1,anim:[0,0,0]&&br(.15,.5)});
  for(let i=0;i<3;i++){b.lv=1;const a=i/3*O;b.at(Math.cos(a)*.62,0,Math.sin(a)*.62,Math.sin(a)*.4,a,-Math.cos(a)*.4,.42);mushroom(b,{h:1.7,r:.7,cap:'cone',col:[1,.3,.3],gem:1.3,seg:16,sn:7});}
  b.lv=2;for(let i=0;i<4;i++){const a=i/4*O+.5;b.at(Math.cos(a)*.75,0,Math.sin(a)*.75,Math.sin(a)*.3,a,-Math.cos(a)*.3,.68);mushroom(b,{h:1.9,r:.62,cap:'cone',col:[1,.35,.25],gem:1.5,seg:16,sn:7});}
  b.lv=3;for(let i=0;i<9;i++){const a=i/9*O;b.at(Math.cos(a)*.98,0,Math.sin(a)*.98,Math.sin(a)*.45,a,-Math.cos(a)*.45,.5);mushroom(b,{h:2.3,r:.55,cap:'cone',col:[1,.6,.2],gem:1.7,seg:14,sn:6});}}
 if(type==='dim'){roots(7,1.2,.15,[.4,.55,.6]);
  mushroom(b,{h:2.0,r:.78,cap:'bell',sr:.17,bend:.2,col:[.12,.55,.62],col2:[.3,1,.8],em:.3,gem:1.4,seg:32,wob:.03});
  [[.7,.4,.62,1],[-.62,.5,.55,1],[.1,-.75,.5,1],[-.75,-.45,.72,2],[.85,-.5,.68,2],[0,.95,.6,2],[1.05,.1,.55,3],[-1.1,.05,.6,3],[-.35,1.1,.5,3],[.5,-1.1,.55,3]].forEach(([x,z,s,l],i)=>{b.lv=l;b.at(x,0,z,z*.22,i,-x*.22,s);mushroom(b,{h:2.1,r:.75,cap:'bell',sr:.15,bend:.25,col:[.15,.5,.7],gem:1.5,em:.3,seg:18,sn:7,sv:7,nv:7});});}
 if(type==='blixt'){roots(6,1.1,.17,[.35,.45,.8]);const R=(i)=>((Math.sin(i*91.7)*43758.5)%1+1)%1;let q=0;
  const branch=(p,d,len,r,dep)=>{const e=p.clone().addScaledVector(d,len);const m=p.clone().lerp(e,.5).add(V((R(q++)-.5)*len*.3,0,(R(q++)-.5)*len*.3));b.at();const L=dep;b.tube(v=>{const a=(1-v)*(1-v),c=2*v*(1-v),g=v*v;return[p.x*a+m.x*c+e.x*g,p.y*a+m.y*c+e.y*g,p.z*a+m.z*c+e.z*g];},v=>r*(1-v*.38),6,5,{col:(u,v)=>[.25+.3*(L+v)/4,.35+.5*(L+v)/4,1],pat:PAT.crystal,sss:.9,gloss:.5,em:(u,v)=>.12+Math.pow((L+v)/3.6,3)*2.2});
   if(dep>=3){b.at(e.x,e.y,e.z);b.ball(r*.95,r*.95,r*.95,{col:[.45,.85,1],pat:PAT.crystal,em:3,sss:1},7,5);return;}const n=dep===0?3:2;for(let i=0;i<n;i++){const nd=d.clone().add(V((R(q++)-.5)*1.25,.25,(R(q++)-.5)*1.25)).normalize();branch(e,nd,len*.76,r*.66,dep+1);}};
  for(let i=0;i<4;i++){const a=i/4*O+.4;branch(V(Math.cos(a)*.18,.05,Math.sin(a)*.18),V(Math.cos(a)*.42,1,Math.sin(a)*.42).normalize(),.98,.17,0);}
  b.lv=2;for(let i=0;i<3;i++){const a=i/3*O+1;branch(V(Math.cos(a)*.6,0,Math.sin(a)*.6),V(Math.cos(a)*.6,1,Math.sin(a)*.6).normalize(),.62,.12,1);}
  b.lv=3;for(let i=0;i<6;i++){const a=i/6*O;branch(V(Math.cos(a)*.9,0,Math.sin(a)*.9),V(Math.cos(a)*.7,1,Math.sin(a)*.7).normalize(),.7,.12,1);}}
 if(type==='puff'){roots(8,1.3,.2,[.6,.5,.4]);b.at(0,1.0,0);
  b.ball(1.05,.98,1.05,{col:[.95,.62,.34],pat:PAT.cap,em:.18,sss:.8,gloss:.3,anim:br(.10,0),shape:(u,v)=>1+.035*Math.sin(u*O*9)*Math.sin(v*22)+(v>.93?(v-.93)*2.2:0)},64,40);
  b.at(0,1.98,0);b.lathe([[.42,-.06],[.40,.2],[.30,.28],[.20,.1],[.02,-.05]],22,{col:[1,.5,.2],pat:PAT.orb,em:1.7,sss:1,anim:br(.14,0)});
  for(let i=0;i<26;i++){const y=1-2*(i+.5)/26,a=i*2.39996,r=Math.sqrt(1-y*y);if(y>.8)continue;b.at(Math.cos(a)*r*1.0,1+y*.94,Math.sin(a)*r*1.0,0,0,0);const d=V(Math.cos(a)*r,y,Math.sin(a)*r);b.tube(v=>[d.x*.3*v,d.y*.3*v,d.z*.3*v],v=>.085*(1.02-v),10,4,{col:[1,.8,.5],em:(u,v)=>v*1.1,sss:.8});}
  [2,2,2,3,3,3,3].forEach((l,i)=>{b.lv=l;const a=i*2.2+.4,d=1.28,r=.38+(l===3?.08:0);b.at(Math.cos(a)*d,r*.85,Math.sin(a)*d);b.ball(r,r*.95,r,{col:[1,.6,.3],pat:PAT.cap,em:.2,sss:.8,anim:br(.12,i)},18,12);b.at(Math.cos(a)*d,r*1.72,Math.sin(a)*d);b.ball(r*.3,r*.16,r*.3,{col:[1,.5,.2],pat:PAT.orb,em:2,sss:1},10,6);});}
 return b.geo();}
// ---------------- insects (facing +z) -----------------
export function foeGeo(type){const b=new Build();
 const leg=(side,z,reach,h,r,ph,fw=0,col=[.10,.08,.14])=>{const an=(u,v)=>[1,ph,v];b.at();b.tube(v=>{const k=v<.45?v/.45:1;const m=v<.45?0:(v-.45)/.55;return[side*(.12+reach*(.52*k+.48*m)),h+h*.75*Math.sin(k*1.5)*(1-m)-(h+.02)*m*1.0+(m>0?h*.0:0),z+fw*(k*.4+m*.6)];},v=>r*(1.15-.8*v),8,12,{col,pat:PAT.shell,gloss:.7,sss:.05,anim:an});};
 const eye=(x,y,z,r,c=[1,.35,.12],em=3)=>{b.at(x,y,z);b.ball(r,r,r,{col:c,em,sss:1,gloss:.9,pat:PAT.plain},18,12);};
 const ant=(x,y,z,l,s)=>{b.at();b.tube(v=>[x+s*l*.5*v,y+l*.55*Math.sin(v*2.2),z+l*v*.9],v=>.028*(1.3-v)*(l+.3),4,6,{col:[.2,.12,.2],pat:PAT.shell,anim:(u,v)=>[5,s*2,v]});};
 if(type==='myra'){const c=[.12,.06,.10];b.at(0,.36,-.42);b.ball(.26,.25,.38,{col:c,pat:PAT.shell,gloss:.85,sss:.1},16,12);b.at(0,.33,.02);b.ball(.14,.14,.22,{col:c,pat:PAT.shell,gloss:.85},12,8);b.at(0,.37,.36);b.ball(.2,.17,.2,{col:c,pat:PAT.shell,gloss:.85},14,10);eye(.14,.43,.44,.05);eye(-.14,.43,.44,.05);
  for(const s of[1,-1]){[.16,.02,-.14].forEach((z,i)=>leg(s,z,.62,.3,.04,(i+(s>0?0:1))*3.14,(1-i)*.35));ant(s*.07,.48,.5,.45,s);b.at();b.tube(v=>[s*(.10-.07*v*v),.32,.5+.2*v],v=>.035*(1.2-v),4,4,{col:[.5,.15,.1],pat:PAT.shell,anim:(u,v)=>[3,s,v]});}}
 if(type==='bagge'){const c=[.05,.07,.12];
  for(const s of[1,-1]){b.at();b.surf((u,v)=>{const a=u*1.571,f=v*3.1416;const r=Math.sin(f);return[s*Math.sin(a)*r*.86+s*.012,.42+Math.cos(a)*r*.78*(1+.04*Math.cos(a*14)),-.25-Math.cos(f)*1.05];},16,18,{col:c,pat:PAT.shell,gloss:.95,flip:s<0,sss:.05});}
  b.at(0,.42,-.25);b.ball(.84,.22,1.0,{col:[.04,.03,.06],pat:PAT.shell},18,8);b.at(0,.52,.78);b.ball(.62,.46,.42,{col:[.06,.08,.12],pat:PAT.shell,gloss:.95},18,12);b.at(0,.42,1.18);b.ball(.34,.26,.3,{col:[.06,.06,.1],pat:PAT.shell,gloss:.9},14,10);
  b.at();b.tube(v=>[0,.55+.95*Math.sin(v*1.5),1.25+.75*v-.4*v*v],v=>.12*(1.15-v),8,10,{col:[.12,.08,.1],pat:PAT.shell,gloss:.95});eye(.26,.5,1.28,.075);eye(-.26,.5,1.28,.075);
  for(const s of[1,-1])[.6,.05,-.6].forEach((z,i)=>{leg(s,z,1.25,.42,.085,(i+(s>0?0:1))*3.14,(1-i)*.45);});}
 if(type==='fot_head'){const c=[.24,.05,.08];b.at(0,.42,.1);b.ball(.44,.3,.46,{col:c,pat:PAT.shell,gloss:.9},16,12);eye(.28,.56,.36,.08);eye(-.28,.56,.36,.08);for(const s of[1,-1]){ant(s*.15,.55,.45,1.0,s);b.at();b.tube(v=>[s*(.34-.26*v*v),.32,.4+.5*v],v=>.09*(1.2-v),6,7,{col:[.9,.3,.1],em:.5,pat:PAT.shell,anim:(u,v)=>[3,s,v]});}}
 if(type==='fot_seg'){b.at(0,.42,0);b.ball(.44,.28,.34,{col:[.22,.05,.12],pat:PAT.shell,gloss:.9},14,10);b.at(0,.62,0);b.ball(.16,.10,.2,{col:[1,.35,.1],em:1.1,pat:PAT.orb,sss:1},8,6);for(const s of[1,-1])leg(s,0,.85,.36,.055,s>0?0:3.14,-.1,[.6,.22,.08]);}
 if(type==='snigel'){const sh=(u,v)=>{const z=(v-.42)*3.6,w=Math.pow(Math.max(0,Math.sin(Math.min(1,v*.93+.05)*3.1416)),.6);const a=u*O;const c=Math.cos(a),s=Math.sin(a);const y=s>0?s*.82*w*(1+.18*Math.exp(-Math.pow((v-.55)*4,2))):s*.10;return[c*.72*w*(s<0?1.15:1),y+.1,z];};
  b.at();b.surf(sh,28,30,{col:[.42,.16,.55],pat:PAT.slime,gloss:1,sss:.8,em:.12,flip:false,anim:(u,v,p)=>[6,v*9,Math.max(0,p.y)]});
  b.at(0,.62,.35);b.ball(.52,.34,.72,{col:[.55,.2,.6],pat:PAT.slime,gloss:1,sss:.9,em:.2,anim:(u,v,p)=>[6,5,.7]},18,12);
  for(const s of[1,-1]){b.at();b.tube(v=>[s*(.18+.22*v),.6+.85*v,1.55+.35*v],v=>.075*(1.2-.6*v),6,8,{col:[.6,.25,.7],pat:PAT.slime,sss:.9,em:.2,anim:(u,v)=>[5,s,v]});b.at(s*.4,1.47,1.92);b.ball(.12,.12,.12,{col:[1,.9,.3],em:2.6,sss:1,anim:()=>[5,s,1]},9,7);}}
 if(type==='mal'){b.at(0,0,-.05);b.ball(.17,.17,.62,{col:[.5,.35,.6],pat:PAT.stem,sss:.5,em:.12},12,12);b.at(0,.05,.42);b.ball(.22,.21,.26,{col:[.8,.6,.85],pat:PAT.stem,sss:.6,em:.1},12,9);b.at(0,.05,.68);b.ball(.15,.14,.14,{col:[.5,.35,.6],pat:PAT.stem},10,8);eye(.11,.09,.74,.07,[.4,1,.8]);eye(-.11,.09,.74,.07,[.4,1,.8]);
  for(const s of[1,-1]){ant(s*.05,.12,.75,.5,s*1.4);const W=(z0,len,wd,sw,k)=>{b.at();for(const fl of[0,1])b.surf((u,v)=>{const w=wd*Math.pow(Math.max(0,Math.sin(Math.min(1,v*.92+.07)*3.1416)),.62)*(.55+v*.75);return[s*(.1+v*len),.10+.10*Math.sin(v*2)-fl*.012,z0+sw*v+(u-.5)*w*2];},10,14,{col:[.8,.4,.9],pat:PAT.wing,sss:1,em:.35,gloss:.2,flip:(s<0)!==(fl===1),anim:(u,v)=>[2,s*k,v*len+.1]});};W(.28,1.55,.55,.28,1);W(-.25,1.1,.5,-.42,.85);}}
 if(type==='oxe'){const c=[.05,.03,.07];
  for(const s of[1,-1]){b.at();b.surf((u,v)=>{const a=u*1.571,f=v*3.1416,r=Math.pow(Math.max(0,Math.sin(f)),.85);return[s*Math.sin(a)*r*1.75+s*.03,.95+Math.cos(a)*r*1.45*(1+.05*Math.cos(a*16)),-1.0-Math.cos(f)*2.3];},30,34,{col:c,pat:PAT.shell,gloss:1,flip:s<0,sss:.05,em:(u,v)=>u<.05?1.3:(Math.pow(Math.max(0,Math.sin(u*28+Math.sin(v*13)*1.6)),18)*.55)});}
  b.at(0,.95,-1);b.ball(1.7,.55,2.2,{col:[.04,.02,.05],pat:PAT.shell},24,10);b.at(0,1.15,1.35);b.ball(1.45,1.0,.85,{col:c,pat:PAT.shell,gloss:1},28,18);b.at(0,1.0,2.3);b.ball(1.05,.62,.65,{col:c,pat:PAT.shell,gloss:1},24,14);eye(.86,1.15,2.55,.2,[1,.25,.08],4);eye(-.86,1.15,2.55,.2,[1,.25,.08],4);
  for(const s of[1,-1]){const J=v=>[s*(.42+1.15*Math.sin(v*2.55)),1.0+.75*v*v,2.7+3.0*v];b.at();b.tube(J,v=>.30*(1.12-.9*v),12,26,{col:[.22,.05,.05],pat:PAT.shell,gloss:1,em:(u,v)=>v*v*.8,anim:(u,v)=>[3,s*2.4,v]});[.42,.66,.86].forEach((t,i)=>{const p=J(t);b.tube(v=>[p[0]-s*v*(.75-i*.14),p[1]+.1*v,p[2]+.25*v],v=>.16*(1.02-v)*(1-i*.15),7,6,{col:[.35,.08,.05],pat:PAT.shell,gloss:1,em:.5,anim:()=>[3,s*2.4,t]});});ant(s*.55,1.4,2.7,1.6,s);
   [1.3,-.1,-1.7].forEach((z,i)=>leg(s,z,2.9,1.1,.2,(i+(s>0?0:1))*3.14,(1-i)*1.1,[.09,.05,.1]));}}
 return b.geo();}
export function huskGeo(){const b=new Build();for(const s of[1,-1]){b.at(s*.1,.05,0,.1,0,s*.28);b.surf((u,v)=>{const a=u*1.571,f=v*3.1416,r=Math.sin(f);return[s*Math.sin(a)*r*.9,Math.cos(a)*r*.72,-Math.cos(f)*1.1];},14,16,{col:[.07,.08,.12],pat:PAT.shell,gloss:.8,flip:s<0});}
 for(let i=0;i<9;i++){const a=i*2.4,d=.2+.08*i;b.at(Math.cos(a)*d,.35-(d*d*.25),Math.sin(a)*d*1.1,Math.sin(a)*.5,a,-Math.cos(a)*.5,.28+.03*(i%4));const at=b.a.length/4;mushroom(b,{h:2,r:.7,cap:i%2?'bell':'dome',col:[.6,.8,.9],gem:1.6,em:.3,seg:12,sn:5,sv:5,nv:5});for(let k=at;k<b.a.length/4;k++){b.a[k*4]=7;b.a[k*4+1]=i/9;b.a[k*4+2]=0;}}return b.geo();}
export function burrowGeo(){const b=new Build();b.lathe([[4.4,-.4],[3.6,.5],[2.7,1.15],[2.05,1.0],[1.75,.1],[1.5,-1.6],[.02,-2.2]],48,{nv:24,col:(u,v)=>v>.62?[.5,.08,.04]:[.12,.08,.09],em:(u,v)=>v>.55?Math.pow((v-.55)*2.2,2)*2.4:0,pat:PAT.bark,gloss:.1,sss:0,wob:.10,ws:2,lip:.04,flip:true});return b.geo();}
