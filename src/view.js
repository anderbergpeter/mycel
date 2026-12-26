// Turns simulation state into instances, light and particles every frame
import {U} from './gfx.js';
import {height,BURROWS,HEART,RICH} from './terrain.js';
import {TYPES} from './sim.js';
const COL={spor:[1,.24,.30],dim:[.12,.95,.75],blixt:[.25,.55,1],puff:[1,.50,.14],naring:[1,.62,.12],knut:[.5,.7,1],heart:[1,.22,.62]};
export const palJS=h=>{h=((h%1)+1)%1*6;const C=[[.26,.10,.95],[.92,.08,.72],[1,.22,.20],[1,.62,.14],[.12,.95,.55],[.03,.62,1]];const i=h|0,f=h-i,k=f*f*(3-2*f),a=C[i],b=C[(i+1)%6];return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];};
// same wave as in the shaders
export const pulseJS=d=>{const x=U.uPhase.value-d,n=Math.floor(x/27),f=x-n*27;const s=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};return[s(0,3.4,f)*Math.exp(-Math.max(0,f-3.4)*.25)*s(27,22,f),n*.171+f*.014+.12];};
export class View{
 constructor(world,life){this.w=world;this.life=life;this.P=[];this.beams=[];this.lights=[];this.waves=[];this.shake=0;this.t=0;this.floats=[];this.powerS=new Map();}
 p(x,y,z,s,col,life,o={}){if(this.P.length>3600)return;if(life>.1)life*=1.8;const m=life>.1?.5:1;this.P.push({x,y,z,s,c:col,l:life,L:life,vx:(o.vx||0)*m,vy:(o.vy||0)*m,vz:(o.vz||0)*m,g:(o.g||0)*.28,dr:o.dr??1,k:o.k||0,a:o.a||0,gs:(o.gs||0)*.5,rot:o.rot??Math.random()*6.28,vr:o.vr||0,to:o.to});}
 burst(x,y,z,n,col,sp,s,life,o={}){for(let i=0;i<n;i++){const a=Math.random()*6.283,e=Math.random()*1.5,v=sp*(.3+Math.random()*.7);this.p(x,y,z,s*(.5+Math.random()),col,life*(.5+Math.random()*.6),{vx:Math.cos(a)*Math.cos(e)*v,vz:Math.sin(a)*Math.cos(e)*v,vy:Math.sin(e)*v,g:o.g??-6,dr:o.dr??2,k:o.k||0,a:o.a||0,gs:o.gs||0});}}
 flash(x,z,r,col,i,life){this.lights.push({x,z,r,c:col,i:i*.55,l:life*2.6,L:life*2.6});}
 wave(x,z,s,sp){this.waves.push({x,z,r:0,s,sp});if(this.waves.length>4)this.waves.shift();}
 float(x,z,y,txt,cls){this.floats.push({x,y:height(x,z)+y,z,txt,cls,t:0});}
 events(sim,snd,ui){for(const e of sim.events){const n=e.n;
  if(e.t==='shot'){const y=height(n.x,n.z);snd.play(n.type,{x:n.x});if(n.type==='spor'){this.burst(n.x+.12,y+2.7,n.z,3,COL.spor,2,.22,.4,{g:0});}if(n.type==='puff'){this.burst(n.x,y+2.4,n.z,5,[.4,.2,.08],3.5,.45,.6,{g:1,k:1,a:.2,gs:1});this.flash(n.x,n.z,5,COL.puff,1.8,.25);}}
  if(e.t==='bolt'){this.beams.push({pts:e.pts.map(q=>[q.x,q.y+height(q.x,q.z),q.z]),l:.95,L:.95,sd:Math.random()*99});for(const q of e.pts)this.flash(q.x,q.z,4.5,COL.blixt,2.2,.22);for(const q of e.pts.slice(1))this.burst(q.x,q.y+height(q.x,q.z),q.z,5,[.5,.8,1],5,.16,.35);}
  if(e.t==='hit'){const y=e.y+height(e.x,e.z);this.burst(e.x,y,e.z,4,COL.spor,3,.18,.35);this.p(e.x,y,e.z,.7,[1,.4,.35],.16,{gs:3});}
  if(e.t==='boom'){const y=height(e.x,e.z);snd.play('boom',{x:e.x});this.flash(e.x,e.z,e.r*3.2,[1,.5,.16],5,.5);this.burst(e.x,y+.4,e.z,26,[1,.55,.2],9,.26,.9);this.burst(e.x,y+.6,e.z,9,[.42,.16,.08],3.4,1.1,1.0,{g:.8,k:1,a:.30,gs:1.7});this.wave(e.x,e.z,.35,6);}
  if(e.t==='kill'){const f=e.e,y=height(f.x,f.z)+.5+f.fly,big=f.r>.75;snd.play(big?'bigkill':'kill',{x:f.x});const c=palJS(this.t*.06+f.x*.02);this.burst(f.x,y,f.z,big?26:9,c,big?6:4,big?.3:.2,.9);this.burst(f.x,y,f.z,big?10:4,[c[0]*.5,c[1]*.5,c[2]*.5],1.6,big?1.3:.7,1.3,{g:.4,k:1,a:.35,gs:1});this.flash(f.x,f.z,big?7:3.5,c,big?2.2:1,.4);
   for(let i=0;i<Math.min(8,1+e.v/3);i++)this.p(f.x,y,f.z,.22,[1,.78,.3],1.4+Math.random()*.6,{vx:(Math.random()-.5)*5,vy:3+Math.random()*3,vz:(Math.random()-.5)*5,g:-3,dr:1.2,to:HEART});if(big||e.v>8)this.float(f.x,f.z,2,'+'+e.v,'food');if(f.F.boss){this.wave(f.x,f.z,2.2,9);this.shake=.5;this.burst(f.x,y+1,f.z,140,[1,.5,.2],15,.5,2);this.flash(f.x,f.z,26,[1,.5,.2],8,1.6);}}
  if(e.t==='place'){ui.placed&&ui.placed();snd.play('place',{x:n.x});const y=height(n.x,n.z);this.burst(n.x,y+.3,n.z,18,COL[n.type],3.4,.24,1.1,{g:-1});this.flash(n.x,n.z,6,COL[n.type],1.8,.8);}
  if(e.t==='upgrade'){snd.play('upgrade',{x:n.x});const y=height(n.x,n.z);this.burst(n.x,y+1,n.z,44,COL[n.type],6,.3,1.3,{g:1});this.flash(n.x,n.z,9,COL[n.type],3,.9);this.wave(n.x,n.z,.6,5);}
  if(e.t==='sell'||e.t==='destroyed'){const y=height(n.x,n.z);snd.play(e.t==='sell'?'place':'bigkill',{x:n.x});this.burst(n.x,y+1,n.z,30,COL[n.type],4,.4,1.2);this.burst(n.x,y+1,n.z,12,[.2,.15,.25],2,1.5,1.8,{k:1,a:.7,g:.5,gs:1});if(e.t==='destroyed')ui.toast(TYPES[n.type].name+' uppäten','bad');}
  if(e.t==='cut'){const t=e.th,x=(t.a.x+t.b.x)/2,z=(t.a.z+t.b.z)/2;if(e.e){snd.play('cut',{x});for(let k=0;k<=1;k+=.1){const X=t.a.x+(t.b.x-t.a.x)*k,Z=t.a.z+(t.b.z-t.a.z)*k;this.burst(X,height(X,Z)+.2,Z,3,[1,.3,.3],2.5,.2,.7);}ui.hint('cut');}}
  if(e.t==='joined'){const b=e.th.b;this.flash(b.x,b.z,5,COL.knut,1.2,.5);}
  if(e.t==='heart'){snd.play('bite');ui.hurt=1;this.flash(HEART.x,HEART.z,14,[1,.1,.1],3,.4);}
  if(e.t==='pulse'){snd.play('pulse');this.wave(HEART.x,HEART.z,2.4,12);this.wave(HEART.x,HEART.z,1.3,8);ui.kick=1;this.flash(HEART.x,HEART.z,30,[1,.5,.9],5,.9);for(let i=0;i<90;i++){const a=i/90*6.283;this.p(HEART.x+Math.cos(a)*2,2,HEART.z+Math.sin(a)*2,.35,palJS(i/45),1.6,{vx:Math.cos(a)*19,vz:Math.sin(a)*19,vy:1,g:0,dr:.5});}}
  if(e.t==='zap'){const f=e.e,y=height(f.x,f.z)+.6+f.fly;this.burst(f.x,y,f.z,7,palJS(f.x*.05),5,.28,.6);this.flash(f.x,f.z,4,palJS(f.x*.05),2,.4);}
  if(e.t==='wave'){snd.play('wave');ui.wave(e.n);}if(e.t==='cleared')ui.cleared(e.n,e.v);if(e.t==='roar'){snd.play('roar',{x:e.e.x});this.shake=.35;this.wave(e.e.x,e.e.z,1.2,8);}
  if(e.t==='income')this.float(n.x,n.z,1.6,'+'+e.v,'food');if(e.t==='rot'){this.float(e.x,e.z,1,'+'+e.v,'food');this.burst(e.x,height(e.x,e.z)+.4,e.z,14,[.5,1,.6],2,.25,1.2,{g:1});}
  if(e.t==='bonus')ui.toast('Tidig våg gav '+e.v+' näring','good');if(e.t==='won')ui.end(true);if(e.t==='lost'){snd.play('lose');ui.end(false);}
  if(e.t==='spawn'){const b=BURROWS[e.b];this.burst(e.e.x,height(b.x,b.z)+.4,e.e.z,4,[.4,.12,.06],2,.7,.8,{k:1,a:.5});if(e.e.F.boss){snd.play('roar');this.shake=.4;ui.toast('Ekoxen vaknar','bad');}}
 }sim.events.length=0;}
 frame(sim,dt,ui){const w=this.w,t=this.t+=dt;this.shake=Math.max(0,this.shake-dt*.35);
  this.waves.forEach(q=>q.r+=q.sp*dt);this.waves=this.waves.filter(q=>q.r<75);for(let i=0;i<4;i++){const q=this.waves[i],v=U.uWaves.value[i];if(q)v.set(q.x,q.z,q.r,q.s*Math.min(1,q.r/3)*Math.max(0,1-q.r/(q.sp*4.5)));else v.set(0,0,0,0);}
  const Lb=w.light;Lb.begin();const light=(x,z,r,c,i)=>Lb.add([x,z,r,0],[c[0]*i,c[1]*i,c[2]*i,0]);
  for(const l of w.lights)light(l[0],l[1],l[2],palJS(l[3]+t*.008*.55),l[4]*(.8+.2*Math.sin(t*.22+l[0])));
  // burrows
  const nx=ui.nextBurrows||[];w.burrow.begin();BURROWS.forEach((b,i)=>{const hot=nx.includes(i)?1:.35;w.burrow.add([b.x,height(b.x,b.z)+.45,b.z,1],[i*2.1,0,0,1],[i*.3,-2,1,hot],[0,0,1,0]);light(b.x,b.z,7,[1,.16,.05],hot*(1.1+.35*Math.sin(t*.6+i)));if(hot===1&&Math.random()<dt*7)this.p(b.x+(Math.random()-.5)*2,height(b.x,b.z)+.6,b.z+(Math.random()-.5)*2,.8,[.55,.12,.05],2.4,{vy:1.1,k:1,a:.35,gs:.8});});w.burrow.end();
  for(const R of RICH)light(R.x,R.z,4.2,[1,.55,.12],.42+.10*Math.sin(t*.45+R.x));
  for(const k in w.tower)w.tower[k].begin();
  for(const n of sim.nodes){const pw0=n.powered?1:0;let pw=this.powerS.get(n.id)??0;pw+=(pw0-pw)*Math.min(1,dt*2.5);this.powerS.set(n.id,pw);const y=height(n.x,n.z)-.06,up=n.upT!==undefined?Math.max(0,1-(sim.t-n.upT)*.6):0;const over=sim.over>0?1.25:1;
   const isH=n.type==='heart';const ez=1-Math.exp(-dt*2.6);n.vf=(n.vf||0)+((n.fire||0)-(n.vf||0))*ez;if(n.va===undefined)n.va=n.aim||0;{const q=(n.aim||0)-n.va;n.va+=Math.atan2(Math.sin(q),Math.cos(q))*ez;}n.vh=(n.vh||0)+((n.hit||0)-(n.vh||0))*ez;const sc=isH?1:.92+.09*(n.level-1);const lean=n.type==='spor'?.10+.10*n.vf:0;const sq=1-.16*n.vf*(n.type==='puff'?1.3:.6)+.10*Math.sin(up*3.1416);
   if(isH)w.heartU.uHit.value=Math.min(1,n.vh*.9);w.tower[n.type].add([n.x,y,n.z,sc],[n.type==='spor'?n.va:(n.seed||0)*6.28,lean,0,sq],[n.seed||.3,-1,isH?1:Math.max(.02,n.grow),pw*over],[Math.max(n.vh*.55,n.vf*.12,Math.sin(up*3.1416)*.6),0,n.level,n.vf]);
   const c=COL[n.type],g=isH?1:n.grow;if(!isH&&n.dist<1e8){const[pu,ph]=pulseJS(n.dist);if(pu>.03)light(n.x,n.z,6.5,palJS(ph),pw*pu*.8*g);}else if(isH){const[pu,ph]=pulseJS(1);light(n.x,n.z,9,palJS(ph),pu*1.1);}light(n.x,n.z,isH?15+U.uBeat.value*1.5:5+n.level,c,(isH?1.25+.5*U.uBeat.value:(.46+.12*n.level)*(1+n.vf*.9))*pw*g*over);
   if(n.type==='dim'&&pw>.5&&n.grow>=1){const R=sim.stat(n).range;light(n.x,n.z,R*1.25,[.08,.75,.55],n.busy?.42:.2);if(Math.random()<dt*(n.busy?11:5)){const a=Math.random()*6.28,d=Math.sqrt(Math.random())*R*.9;const X=n.x+Math.cos(a)*d,Z=n.z+Math.sin(a)*d;this.p(X,height(X,Z)+.4+Math.random()*.6,Z,1.4,[.03,.22,.17],3.2,{vy:.25,vx:(Math.random()-.5)*.6,vz:(Math.random()-.5)*.6,k:1,a:.10,gs:.5,vr:.3});}}
   if(sim.over>0&&pw>.5&&Math.random()<dt*9)this.p(n.x+(Math.random()-.5),y+1+Math.random()*2,n.z+(Math.random()-.5),.2,palJS(t*.2+n.x*.03),1,{vy:2});}
  for(const k in w.tower)w.tower[k].end();
  // threads
  w.threads.begin();const TH=(B,q,gr,pw,hit,bad)=>{let a=q.a,b=q.b;if(!a.powered&&b.powered||(b.dist<a.dist)){[a,b]=[b,a];}const da=Math.min(a.dist,400),db=Math.min(b.dist<1e8?b.dist:da+q.len,da+q.len);B.add([a.x,a.z,b.x,b.z],[gr,pw,q.seed||0,hit],[da,db,bad||0,0]);};
  for(const q of sim.threads){const on=q.a.powered||q.b.powered?1:0;let pw=this.powerS.get(q.id)??0;pw+=(on-pw)*Math.min(1,dt*3);this.powerS.set(q.id,pw);if(q.state!=='cut')TH(w.threads,q,q.state==='ok'?1:Math.max(.02,q.grow),pw,q.hit);const kN=Math.max(2,q.len/2.2|0);for(let i=0;i<=kN;i++){const k=(i+.5)/(kN+1);if(q.state==='cut'||k>q.grow&&q.state==='grow')continue;const X=q.a.x+(q.b.x-q.a.x)*k,Z=q.a.z+(q.b.z-q.a.z)*k;const d=q.a.dist<1e8?Math.min(q.a.dist,q.b.dist)+(q.a.dist<q.b.dist?k:1-k)*q.len:0;const[pu,ph]=pulseJS(d);light(X,Z,2.9,palJS(.3+t*.008+X*.008),pw*.10);if(pu>.02)light(X,Z,3.6,palJS(ph),pw*.85*pu);}}
  w.threads.end();
  // foes
  for(const k in w.foe)w.foe[k].begin();ui.bars.length=0;
  for(const e of sim.foes){const y=height(e.x,e.z);const ez=1-Math.exp(-dt*3.2);e.vh=(e.vh||0)+(Math.min(1,e.hit*.8)+(e.stun>0?.5:0)-(e.vh||0))*ez;e.va=(e.va||0)+((e.busy?1:0)-(e.va||0))*ez;const fl=e.vh,pw=1,at=e.va;const gin=Math.min(1,e.age*2.2);
   if(e.type==='foting'){w.foe.fot_head.add([e.x,y+.02,e.z,1.05*gin],[e.dir,0,0,1],[e.id*.13%1,-2,1,pw],[fl,e.walk*1.3,1,at]);const T=e.trail;let k=0,ax=e.x,az=e.z,px=e.x,pz=e.z,need=.52,s=1;while(s<=13&&k<T.length){const q=T[k],dx=q.x-ax,dz=q.z-az,d=Math.hypot(dx,dz);if(d<need){need-=d;ax=q.x;az=q.z;k++;continue;}ax+=dx/d*need;az+=dz/d*need;need=.52;const dr=Math.atan2(px-ax,pz-az);px=ax;pz=az;const sc=(1.02-Math.abs(s-5)*.022)*gin;w.foe.fot_seg.add([ax,height(ax,az)+.05+.06*Math.sin(e.walk*.4-s*.6),az,sc],[dr,0,0,1],[e.id*.13%1,-2,1,pw],[fl,e.walk*1.1-s*.7,1,at]);s++;}light(e.x,e.z,3.4,[1,.25,.08],.75);}
   else{const m=w.foe[e.type];const bob=e.F.fly?e.fly+.35*Math.sin(e.age*.9+e.id):.02+(e.type==='myra'?0:0);const sc=({myra:.95,bagge:.95,snigel:1.05,mal:1.15,oxe:1.35})[e.type]*gin;const tx=(x,z)=>height(e.x+x,e.z+z);let pit=0;if(!e.F.fly){const f=e.r;pit=Math.atan2(tx(-Math.sin(e.dir)*f,-Math.cos(e.dir)*f)-tx(Math.sin(e.dir)*f,Math.cos(e.dir)*f),2*f);}
    m.add([e.x,y+bob,e.z,sc],[e.dir+e.va*Math.sin(t*1.9+e.id)*.10,e.F.fly?.12:pit,e.F.fly?Math.sin(e.age*.8)*.15:0,1],[e.id*.13%1,-2,1,pw],[fl,e.F.fly?e.age*5.5:e.walk*1.0,1,at]);
    const c={myra:[1,.25,.1],bagge:[1,.4,.1],snigel:[.8,.25,1],mal:[.85,.4,1],oxe:[1,.22,.06]}[e.type];light(e.x,e.z,e.type==='myra'?1.7:e.F.boss?10:3.2,c,e.type==='myra'?.38:e.F.boss?1.7:.6);
    if(e.type==='snigel'){this.life.slime(e.x-Math.sin(e.dir)*1.2,e.z-Math.cos(e.dir)*1.2,1.5,dt*1.6);}if(e.F.boss){this.life.slime(e.x,e.z,3,dt*.5);if(Math.random()<dt*14)this.p(e.x+(Math.random()-.5)*3,y+1.5+Math.random()*2,e.z+(Math.random()-.5)*4,.24,[1,.4,.1],1.2,{vy:1.6});}
    if(e.F.fly&&Math.random()<dt*9)this.p(e.x,y+e.fly,e.z,.16,palJS(t*.2+e.id*.1),.9,{vy:-.5});}
   if(e.poison>0&&Math.random()<dt*4)this.p(e.x,y+.8,e.z,.4,[.1,.6,.4],.7,{vy:1,k:0});
   if(e.busy&&Math.random()<dt*7)this.p(e.x+Math.sin(e.dir)*e.r*1.2,y+.4,e.z+Math.cos(e.dir)*e.r*1.2,.2,[1,.5,.3],.4,{vy:2,vx:(Math.random()-.5)*3,vz:(Math.random()-.5)*3,g:-8});
   if(e.hp<e.maxHp-.5||e.F.boss)ui.bars.push(e);}
  for(const k in w.foe)w.foe[k].end();
  w.husk.begin();for(const h of sim.husks){const g=Math.min(1,h.t*2),end=Math.min(1,(h.life-h.t)/3);const m=Math.min(1,Math.max(0,(h.t-4)/(h.life*.55)))*(this.life.at(h.x,h.z)>.12?1:.12);w.husk.add([h.x,height(h.x,h.z)-.05-(1-end)*.8,h.z,1.15],[h.dir,0,.1,g],[h.seed,-2,1,1],[0,0,1,m]);if(m>.2)light(h.x,h.z,3,palJS(h.seed+t*.01),m*.8);}w.husk.end();
  // shots
  for(const s of sim.shots){const y=height(s.x,s.z)+s.y;if(s.k==='spor'){light(s.x,s.z,2.6,COL.spor,.8);this.p(s.x,y,s.z,.34+.07*s.lvl,[1,.42,.30],.05,{});this.p(s.x,y,s.z,.18,[1,.22,.45],.12,{vx:(Math.random()-.5)*.8,vy:(Math.random()-.5)*.8,vz:(Math.random()-.5)*.8});}
   else{light(s.x,s.z,4.5,COL.puff,1);this.p(s.x,y,s.z,.95+.15*s.lvl,[1,.62,.25],.05,{});this.p(s.x,y,s.z,.4,[.40,.17,.07],.5,{k:1,a:.12,gs:.7});}}
  // particles
  const B=w.parts;B.begin();for(const l of this.lights){l.l-=dt;const u=1-Math.max(0,l.l/l.L),a=Math.min(1,u*4);light(l.x,l.z,l.r,l.c,l.i*a*a*(3-2*a)*(1-u)*(1-u)*1.6);}this.lights=this.lights.filter(l=>l.l>0);
  const keep=[];for(const q of this.P){q.l-=dt;if(q.l<=0)continue;keep.push(q);if(q.to&&q.L-q.l>.8){const dx=q.to.x-q.x,dz=q.to.z-q.z,dy=height(q.x,q.z)+.35-q.y,d=Math.hypot(dx,dz)||1;q.vx+=(dx/d*8-q.vx)*dt*2;q.vz+=(dz/d*8-q.vz)*dt*2;q.vy+=(dy*2.5-q.vy)*dt*3;if(d<1.6)q.l=0;}else{q.vy+=q.g*dt;const f=Math.exp(-q.dr*dt);q.vx*=f;q.vz*=f;q.vy*=f;}q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.s+=q.gs*dt;q.rot+=q.vr*dt;const u=q.l/q.L;const a=q.k===1?Math.min(1,(1-u)*5)*Math.min(1,u*1.8):Math.min(1,u*2)*Math.min(1,(1-u)*q.L*9+.15);const i=(q.k===1?1:2.3)*a;B.add([q.x,q.y,q.z,q.s*(q.k===0?(.4+.6*u):1)],[q.c[0]*i,q.c[1]*i,q.c[2]*i,q.a*(q.k===1?1:0)],[q.k,q.rot,0,0]);}
  this.P=keep;
  for(const b of this.beams){b.l-=dt;const u=1-Math.max(0,b.l/b.L),k=Math.min(1,u*7)*(1-u)*(1-u)*1.1;for(let i=0;i<b.pts.length-1;i++){const p=b.pts[i],q=b.pts[i+1];const n=12;let L=p;for(let j=1;j<=n;j++){const f=j/n,e=Math.sin(f*3.14)*.55;const X=j===n?q:[p[0]+(q[0]-p[0])*f+Math.sin(f*8+b.sd+t*1.3)*e*.9,p[1]+(q[1]-p[1])*f+Math.sin(f*6+b.sd*2-t*1.1)*e*.6+e*.5,p[2]+(q[2]-p[2])*f+Math.cos(f*7+b.sd*3+t*1.2)*e*.9];B.add([L[0],L[1],L[2],.34],[1.0*k,2.0*k,4.2*k,0],[4,X[0],X[1],X[2]]);L=X;}}}this.beams=this.beams.filter(b=>b.l>0);B.end();Lb.end();
 }
 ghost(sim,g){const w=this.w;for(const k in w.ghost)w.ghost[k].begin();w.ghostThreads.begin();const R=U.uRings.value,C=U.uRingC.value;for(const v of R)v.set(0,0,0,0);let i=0;const ring=(x,z,r,a,c,f=0)=>{if(i<6){R[i].set(x,z,r,a);C[i].set(c[0],c[1],c[2],f);i++;}};
  if(g){if(g.sel){const n=g.sel,S=n.type==='heart'?{range:0}:sim.stat(n);if(S.range)ring(n.x,n.z,S.range,1,COL[n.type]);else ring(n.x,n.z,n.reach,.7,[.4,.8,1]);ring(n.x,n.z,n.r+.55,1.1,[1,1,1]);}
   if(g.type){const T=TYPES[g.type],ok=g.c.ok;w.ghost[g.type].add([g.x,height(g.x,g.z),g.z,.92],[0,0,0,1],[.3,-1,1,1],[ok?0:1,0,1,0]);const c=ok?COL[g.type]:[1,.15,.1];if(T.range)ring(g.x,g.z,T.range,1,c);if(ok)ring(g.x,g.z,T.reach,.35,[.35,1,.75]);if(T.min)ring(g.x,g.z,T.min,.4,c);ring(g.x,g.z,T.r+.3,1.2,ok?[.35,1,.75]:[1,.15,.1],.5);for(const f of[g.c.from,g.c.second])if(f)w.ghostThreads.add([f.x,f.z,g.x,g.z],[1,1,.4,0],[0,1,ok?0:1,0]);if(!g.c.from){const[b,d]=sim.nearestNode(g.x,g.z,n=>n.powered);if(b)ring(b.x,b.z,b.reach,.8,[.35,1,.75]);}}
   if(g.link){const a=g.link;ring(a.x,a.z,13,.6,[.5,.7,1]);ring(a.x,a.z,a.r+.5,1.2,[.6,.8,1]);w.ghostThreads.add([a.x,a.z,g.x,g.z],[1,1,.4,0],[0,1,g.bad?1:0,0]);}
   if(g.hover)ring(g.hover.x,g.hover.z,g.hover.r+.45,.8,[.8,.9,1]);}
  for(const k in w.ghost)w.ghost[k].end();w.ghostThreads.end();}
}
