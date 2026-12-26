import {Sim,TYPES} from './src/sim.js';import {RICH,HEART,BURROWS} from './src/terrain.js';
function run(seed,skill,log){const s=new Sim(seed);const r=s.r;let think=0;s.startWave();s.phase='build';s.wave=0;s.spawns=[];s.timer=40;const cut=[0];let minH=100,tl=[];
 const plan=['spor','naring','spor','naring','dim','spor','blixt','puff','naring','dim','blixt','puff','spor'];let pi=0;
 while(!s.dead&&!s.won&&s.t<2400){s.step(1/30);if(process.env.D&&((s.t*30|0)%1500)===0)console.log(s.t|0,s.phase,s.wave,s.foes.length,s.nodes.length,s.threads.length,s.shots.length,s.food|0,s.heartHP|0,s.foes.slice(0,4).map(e=>[e.type,e.x.toFixed(1),e.z.toFixed(1),e.hp|0].join()).join(" "),Date.now()%1e6);for(const e of s.events){if(e.t==='cut')cut[0]++;if(e.t==='cleared')tl.push(`v${e.n}:hp${s.heartHP|0},f${s.food|0},n${s.nodes.length}`);}s.events.length=0;
  think-=1/30;if(think<=0){think=skill>.8?1:2.5;if(skill>.6&&s.phase==='wave'&&s.foes.length>5&&s.pulseCD<=0)s.pulse();
   const ty=plan[pi%plan.length];const ups=s.nodes.filter(n=>s.upCost(n)&&n.powered);
   if(pi>6&&r()<.5*skill&&ups.length){const n=ups[(r()*ups.length)|0];if(s.food>=s.upCost(n)){s.upgrade(n);continue;}}
   if(s.food>=s.price(ty)){let best=null,bs=-1e9;for(let i=0;i<60*skill+6;i++){let x,z;if(ty==='naring'){const q=RICH[(r()*RICH.length)|0];x=q.x+(r()-.5)*2;z=q.z+(r()-.5)*2;}else{const n=s.nodes[(r()*s.nodes.length)|0];const a=r()*6.28,d=3+r()*6;x=n.x+Math.cos(a)*d;z=n.z+Math.sin(a)*d;}
      if(!s.canPlace(ty,x,z).ok)continue;const B=BURROWS[Math.min(2,(r()*(s.wave<3?1:3))|0)];let sc=-Math.abs(s.distAt(x,z)-11)*.5-Math.abs(s.distAt(B.x,B.z)-s.distAt(x,z)-Math.hypot(B.x-x,B.z-z))*.5+r()*4;if(ty==='naring')sc=10-Math.hypot(x-HEART.x,z-HEART.z);if(sc>bs){bs=sc;best=[x,z];}}
     if(best){s.place(ty,...best);pi++;}else if(ty==='naring')pi++;}}}
 if(log)console.log(tl.join(' | '));return{won:s.won,wave:s.wave,hp:s.heartHP|0,t:s.t|0,cuts:cut[0],nodes:s.nodes.length,kills:s.kills};}
const a=process.argv;const sk=+a[2],o=[];for(let i=1;i<=+a[3];i++){const t0=Date.now();const x=run(i,sk,true);console.log(sk,`${x.won?"WIN":"lost@"+x.wave} hp${x.hp} t${x.t} cut${x.cuts} n${x.nodes} k${x.kills} ${Date.now()-t0}ms`);}
