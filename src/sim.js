// Pure game simulation. No rendering, so it can be play-tested by bots.
import {HEART,PLAY_R,BURROWS,ROCKS,RICH,rng} from './terrain.js';
export const TYPES={
 knut:{name:'Knut',cost:15,hp:70,r:.7,reach:12,key:'1',up:[],desc:'Billig utpost. Förlänger nätverket långt.'},
 naring:{name:'Näringsknöl',cost:60,hp:80,r:1.0,reach:8,key:'2',income:1.0,up:[50,95],desc:'Ger näring hela tiden. Tredubbelt på guldglödande jord.'},
 spor:{name:'Sporkastare',cost:50,hp:110,r:.95,reach:9,key:'3',range:9.5,rate:1.7,dmg:10,up:[45,100],desc:'Snabba målsökande sporer. Träffar även flygare.'},
 dim:{name:'Dimhatt',cost:70,hp:130,r:1.05,reach:9,key:'4',range:5.6,slow:.45,dps:7,up:[60,120],desc:'Giftig dimma som bromsar allt som går igenom.'},
 blixt:{name:'Blixtkorall',cost:115,hp:110,r:1.0,reach:9,key:'5',range:8.5,rate:.75,dmg:24,chain:4,up:[95,190],desc:'Blixt som hoppar mellan fiender och struntar i pansar.'},
 puff:{name:'Puffbomb',cost:135,hp:150,r:1.2,reach:9,key:'6',range:15,min:3.5,rate:.36,dmg:52,splash:3.3,up:[110,220],desc:'Tung mortel med lång räckvidd. Når inte flygare.'},
};
export const FOES={
 myra:{name:'Myra',hp:24,speed:3.5,r:.45,armor:0,reward:4,dps:7,heart:1,chew:.45},
 bagge:{name:'Skalbagge',hp:165,speed:1.75,r:.95,armor:5,reward:14,dps:20,heart:5,chew:.7,husk:true,siege:true},
 foting:{name:'Tusenfoting',hp:270,speed:4.1,r:.8,armor:1,reward:20,dps:16,heart:7,chew:0},
 snigel:{name:'Snigel',hp:520,speed:1.05,r:1.15,armor:0,reward:24,dps:26,heart:9,chew:1,regen:7,siege:true},
 mal:{name:'Nattfjäril',hp:62,speed:3.0,r:.7,armor:0,reward:9,dps:13,heart:3,fly:true},
 oxe:{name:'Ekoxen',hp:14000,speed:.95,r:2.5,armor:7,reward:400,dps:80,heart:45,chew:1,siege:true,boss:true},
};
// [type,count,interval,burrow,delay]
export const WAVES=[
 [['myra',8,1.1,0,0]],
 [['myra',14,.8,0,0]],
 [['bagge',3,3.2,0,0],['myra',10,.8,0,4]],
 [['mal',6,1.4,1,0],['myra',12,.7,0,3]],
 [['myra',18,.5,1,0],['bagge',5,2.2,0,2]],
 [['foting',4,3,0,0],['myra',20,.45,1,3],['mal',6,1.2,2,8]],
 [['snigel',4,4,1,0],['bagge',7,1.9,0,3]],
 [['myra',36,.28,2,0],['foting',4,3,1,4],['mal',12,.7,0,8]],
 [['bagge',14,1.2,2,0],['snigel',4,4,0,2],['myra',26,.4,1,6]],
 [['foting',9,1.9,0,0],['mal',16,.6,1,4],['bagge',9,1.5,2,6]],
 [['snigel',8,2.8,0,0],['myra',44,.22,1,2],['foting',7,2,2,6],['mal',12,.6,2,12]],
 [['oxe',1,1,0,0],['myra',50,.55,1,6],['bagge',12,2.2,2,10],['mal',14,1.2,0,18],['foting',4,5,1,20]],
];
export function endlessWave(n){const k=n-11,o=[];const c=(b)=>Math.round(b*(1+k*.18));const B=n%3;
 o.push(['myra',c(26),.3,B,0],['bagge',c(7),1.6,(B+1)%3,2],['foting',c(5),2.2,(B+2)%3,5],['snigel',c(4),3,B,8],['mal',c(9),.7,(B+1)%3,10]);if(n%4===3)o.push(['oxe',1+((k/6)|0),9,B,4]);return o;}
const N=76,CS=1.1,ORG=-N*CS/2;
const cellOf=(x,z)=>{const i=Math.floor((x-ORG)/CS),j=Math.floor((z-ORG)/CS);return i<0||j<0||i>=N||j>=N?-1:j*N+i;};
function segDist(px,pz,a,b){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;let t=l?((px-a.x)*dx+(pz-a.z)*dz)/l:0;t=Math.max(0,Math.min(1,t));return[Math.hypot(px-a.x-dx*t,pz-a.z-dz*t),t];}

export class Sim{
 constructor(seed=1){
  this.r=rng(seed);this.t=0;this.nid=1;this.nodes=[];this.threads=[];this.foes=[];this.shots=[];this.husks=[];this.events=[];
  this.food=170;this.heartHP=100;this.wave=0;this.phase='build';this.timer=1e9;this.spawns=[];this.kills=0;this.earned=0;
  this.pulseCD=0;this.over=0;this.flowDirty=true;this.netDirty=true;this.flowT=0;this.netVersion=0;this.won=false;this.dead=false;
  this.cost=new Float32Array(N*N);this.dist=new Float64Array(N*N);this.fx=new Float32Array(N*N);this.fz=new Float32Array(N*N);this.rockMask=new Uint8Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=ORG+(i+.5)*CS,z=ORG+(j+.5)*CS;let b=Math.hypot(x,z)>PLAY_R+2.5?1:0;for(const k of ROCKS)if(Math.hypot(x-k.x,z-k.z)<k.r+.35)b=1;this.rockMask[j*N+i]=b;}
  this.heart={id:0,type:'heart',x:HEART.x,z:HEART.z,r:HEART.r,reach:12,powered:true,dist:0,grow:1,level:1,hp:1,maxHp:1,cd:0,hit:0,fire:0,seed:.3};
  this.nodes.push(this.heart);this.updateNet();this.updateFlow();
 }
 ev(t,o){this.events.push(Object.assign({t},o));}
 // ---------- network ----------
 updateNet(){this.netDirty=false;this.netVersion++;for(const n of this.nodes){n.was=n.powered;n.powered=false;n.dist=1e9;}
  this.heart.powered=true;this.heart.dist=0;const q=[this.heart];
  while(q.length){let bi=0;for(let i=1;i<q.length;i++)if(q[i].dist<q[bi].dist)bi=i;const n=q.splice(bi,1)[0];
   for(const t of this.threads){if(t.state!=='ok')continue;const m=t.a===n?t.b:t.b===n?t.a:null;if(!m)continue;const d=n.dist+t.len;if(d<m.dist-.001){m.dist=d;m.powered=true;if(!q.includes(m))q.push(m);}}}
  for(const n of this.nodes)if(n!==this.heart&&n.was!==n.powered)this.ev(n.powered?'wake':'sleep',{n});}
 link(a,b){const t={id:this.nid++,a,b,len:Math.hypot(a.x-b.x,a.z-b.z),hp:55,maxHp:55,state:'grow',grow:0,cool:0,hit:0,seed:this.r()};this.threads.push(t);return t;}
 linked(a,b){return this.threads.some(t=>(t.a===a&&t.b===b)||(t.a===b&&t.b===a));}
 nearestNode(x,z,ok=()=>true){let b=null,bd=1e9;for(const n of this.nodes){if(!ok(n))continue;const d=Math.hypot(n.x-x,n.z-z);if(d<bd){bd=d;b=n;}}return[b,bd];}
 richAt(x,z){return RICH.findIndex(r=>Math.hypot(r.x-x,r.z-z)<2.1);}
 price(type){let c=0;for(const n of this.nodes)if(n.type===type)c++;return Math.round(TYPES[type].cost*(1+(type==='knut'?.06:type==='naring'?.22:.13)*c)/5)*5;}
 canPlace(type,x,z){const T=TYPES[type];
  if(Math.hypot(x,z)>PLAY_R)return{ok:false,why:'Utanför gläntan'};
  for(const k of ROCKS)if(Math.hypot(x-k.x,z-k.z)<k.r+T.r*.6)return{ok:false,why:'Sten i vägen'};
  for(const b of BURROWS)if(Math.hypot(x-b.x,z-b.z)<5)return{ok:false,why:'För nära boet'};
  for(const n of this.nodes)if(Math.hypot(x-n.x,z-n.z)<n.r+T.r+.25)return{ok:false,why:'För trångt'};
  for(const h of this.husks)if(Math.hypot(x-h.x,z-h.z)<h.r+T.r)return{ok:false,why:'Ett skal ligger i vägen'};
  let best=null,bd=1e9;for(const n of this.nodes){if(!n.powered||n.grow<.6)continue;const d=Math.hypot(n.x-x,n.z-z);if(d<=n.reach&&d<bd){bd=d;best=n;}}
  if(!best)return{ok:false,why:'För långt från nätverket'};
  let second=null,sd=1e9;for(const n of this.nodes){if(n===best||!n.powered)continue;const d=Math.hypot(n.x-x,n.z-z);if(d<=8&&d<sd){const c=((n.x-x)*(best.x-x)+(n.z-z)*(best.z-z))/(d*bd);if(c<.55){sd=d;second=n;}}}
  if(this.food<this.price(type))return{ok:false,why:'För lite näring',from:best,second};
  return{ok:true,from:best,second};}
 place(type,x,z){const c=this.canPlace(type,x,z);if(!c.ok)return c;const T=TYPES[type],price=this.price(type);this.food-=price;
  const n={id:this.nid++,type,x,z,r:T.r,reach:T.reach,hp:T.hp,maxHp:T.hp,level:1,powered:false,grow:0,cd:.5,dist:1e9,spent:price,rich:type==='naring'&&this.richAt(x,z)>=0,aim:0,hit:0,fire:0,born:this.t,kills:0,seed:this.r()};
  this.nodes.push(n);this.link(c.from,n);if(c.second)this.link(c.second,n);this.netDirty=this.flowDirty=true;this.ev('place',{n});return{ok:true,node:n};}
 connect(a,b){const d=Math.hypot(a.x-b.x,a.z-b.z);if(a===b)return{ok:false};if(this.linked(a,b))return{ok:false,why:'Redan sammanlänkade'};if(d>13)return{ok:false,why:'För långt isär'};if(this.food<10)return{ok:false,why:'För lite näring'};
  this.food-=10;this.link(a,b);this.ev('link',{n:b});return{ok:true};}
 upCost(n){const T=TYPES[n.type];return T&&T.up[n.level-1]||0;}
 upgrade(n){const c=this.upCost(n);if(!c||this.food<c)return false;this.food-=c;n.level++;n.spent+=c;n.maxHp*=1.5;n.hp=n.maxHp;n.upT=this.t;this.ev('upgrade',{n});return true;}
 sell(n){if(!n||n===this.heart)return;this.food+=Math.round(n.spent*.7);this.removeNode(n,'sell');}
 removeNode(n,why){n.gone=true;this.nodes=this.nodes.filter(m=>m!==n);this.threads=this.threads.filter(t=>{if(t.a===n||t.b===n){this.ev('cut',{th:t});return false;}return true;});this.netDirty=this.flowDirty=true;this.ev(why,{n});}
 stat(n){const T=TYPES[n.type],l=n.level-1;return{range:T.range?T.range*(1+l*.12):0,dmg:(T.dmg||0)*Math.pow(1.75,l),dps:(T.dps||0)*Math.pow(1.9,l),rate:(T.rate||0)*(1+l*.15),slow:(T.slow||0)+l*.1,splash:(T.splash||0)*(1+l*.15),chain:(T.chain||0)+l*2,income:(T.income||0)*Math.pow(1.7,l)*(n.rich?1.5:.5)};}
 // ---------- flow field ----------
 updateFlow(){this.flowDirty=false;this.flowT=.35;const c=this.cost,D=this.dist;for(let i=0;i<N*N;i++)c[i]=this.rockMask[i]?1e6:1;
  const add=(x,z,r,v)=>{const m=Math.ceil(r/CS)+1,ci=Math.floor((x-ORG)/CS),cj=Math.floor((z-ORG)/CS);for(let j=cj-m;j<=cj+m;j++)for(let i=ci-m;i<=ci+m;i++){if(i<0||j<0||i>=N||j>=N)continue;const d=Math.hypot(ORG+(i+.5)*CS-x,ORG+(j+.5)*CS-z);if(d<r)c[j*N+i]+=v;}};
  for(const n of this.nodes)if(n!==this.heart)add(n.x,n.z,n.r+.7,n.type==='knut'?5:9);
  for(const h of this.husks)add(h.x,h.z,h.r+.8,26);
  D.fill(1e9);const heap=[];const push=(d,i)=>{heap.push([d,i]);let k=heap.length-1;while(k){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p;}};
  const pop=()=>{const r=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let k=0;for(;;){let m=k,a=2*k+1;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(a+1<heap.length&&heap[a+1][0]<heap[m][0])m=a+1;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m;}}return r;};
  const s=cellOf(HEART.x,HEART.z);D[s]=0;push(0,s);
  while(heap.length){const[d,i]=pop();if(d>D[i])continue;const x=i%N,y=(i/N)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=N||Y>=N)continue;const j=Y*N+X;if(c[j]>=1e6)continue;if(dx&&dy&&(c[y*N+X]>=1e6||c[Y*N+x]>=1e6))continue;const nd=d+(dx&&dy?1.414:1)*(c[i]+c[j])*.5;if(nd<D[j]){D[j]=nd;push(nd,j);}}}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;let bx=0,by=0,b=D[i];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=N||Y>=N)continue;const v=D[Y*N+X];if(v<b&&!(dx&&dy&&(c[y*N+X]>=1e6||c[Y*N+x]>=1e6))){b=v;bx=dx;by=dy;}}const l=Math.hypot(bx,by)||1;this.fx[i]=bx/l;this.fz[i]=by/l;}}
 flowAt(x,z){const u=(x-ORG)/CS-.5,v=(z-ORG)/CS-.5,i=Math.floor(u),j=Math.floor(v),fu=u-i,fv=v-j;let X=0,Z=0;for(let b=0;b<2;b++)for(let a=0;a<2;a++){const I=i+a,J=j+b;if(I<0||J<0||I>=N||J>=N)continue;const k=J*N+I,w=(a?fu:1-fu)*(b?fv:1-fv)*(this.rockMask[k]?.02:1);X+=this.fx[k]*w;Z+=this.fz[k]*w;}return[X,Z];}
 distAt(x,z){const c=cellOf(x,z);return c<0?1e6:this.dist[c];}
 // ---------- waves ----------
 waveDef(n){return n<WAVES.length?WAVES[n]:endlessWave(n);}
 startWave(){if(this.phase==='wave'||this.dead)return;const early=this.timer<900?Math.max(0,this.timer):0;if(early>1){const b=Math.round(early*1.2);this.food+=b;this.ev('bonus',{v:b});}
  this.phase='wave';this.spawns=this.waveDef(this.wave).map(g=>({type:g[0],left:g[1],int:g[2],b:g[3],t:g[4]}));this.wave++;this.ev('wave',{n:this.wave});}
 hpScale(){const w=this.wave-1;return (this.diff||1)*(1+w*.15+w*w*.012+Math.max(0,w-11)*.3);}
 spawn(type,b,x,z){const F=FOES[type],B=BURROWS[b];const a=this.r()*6.28,k=x===undefined?1.2:0;const hp=F.hp*(F.boss&&this.wave<=12?(this.diff||1):this.hpScale());
  const e={id:this.nid++,type,F,x:(x??B.x)+Math.cos(a)*k,z:(z??B.z)+Math.sin(a)*k,hp,maxHp:hp,r:F.r,dir:Math.atan2(HEART.x-B.x,HEART.z-B.z),vx:0,vz:0,slow:0,stun:0,hit:0,age:0,walk:this.r()*6,off:(this.r()-.5)*.7,seen:new Set(),chewing:null,chewT:0,atk:null,fly:F.fly?2.6:0,scan:this.r()*.2,poison:0,trail:[],summon:7};
  if(F.fly&&x===undefined){e.x=B.x*1.15;e.z=B.z*1.15;}this.foes.push(e);this.ev('spawn',{e,b});return e;}
 hurt(e,d,pierce,src){if(e.dead)return;if(!pierce)d=Math.max(d*.25,d-e.F.armor);e.hp-=d;if(d>2)e.hit=1;if(e.hp<=0){e.dead=true;this.kills++;if(src)src.kills=(src.kills||0)+1;const near=this.threads.some(t=>t.state==='ok'&&segDist(e.x,e.z,t.a,t.b)[0]<3)||this.nodes.some(n=>n.powered&&Math.hypot(n.x-e.x,n.z-e.z)<5);
   const v=Math.round(e.F.reward*(near?1:.65));this.food+=v;this.earned+=v;this.ev('kill',{e,v,near});
   if(e.F.husk&&this.husks.length<14&&Math.hypot(e.x-HEART.x,e.z-HEART.z)>6){this.husks.push({id:this.nid++,x:e.x,z:e.z,r:1.0,dir:e.dir,t:0,life:48,seed:this.r()});this.flowDirty=true;}}}
 pulse(){if(this.pulseCD>0||this.dead)return false;this.pulseCD=38;this.over=6.5;this.ev('pulse',{});this.pw={r:0};this.pwHit=new Set();return true;}
 // ---------- step ----------
 step(dt){if(this.dead)return;this.t+=dt;if(this.netDirty)this.updateNet();this.flowT-=dt;if(this.flowDirty&&this.flowT<=0)this.updateFlow();
  this.pulseCD=Math.max(0,this.pulseCD-dt);this.over=Math.max(0,this.over-dt);
  if(this.pw){this.pw.r+=dt*17;for(const e of this.foes){if(this.pwHit.has(e))continue;const d=Math.hypot(e.x-HEART.x,e.z-HEART.z);if(d>this.pw.r)continue;this.pwHit.add(e);let near=d<11;if(!near)for(const t of this.threads)if(t.state==='ok'&&t.a.powered&&segDist(e.x,e.z,t.a,t.b)[0]<3.6){near=true;break;}if(near){this.hurt(e,38+this.wave*8,true);e.stun=e.F.boss?.5:1.6;this.ev('zap',{e});}}if(this.pw.r>60)this.pw=null;}
  if(this.phase==='build'){this.timer-=dt;if(this.timer<=0)this.startWave();}
  else{let done=true;for(const s of this.spawns){if(!s.left)continue;done=false;s.t-=dt;if(s.t<=0){s.t=s.int;s.left--;this.spawn(s.type,s.b);}}
   if(done&&!this.foes.length){this.phase='build';this.timer=22;const b=25+this.wave*7;this.food+=b;this.ev('cleared',{n:this.wave,v:b});if(this.wave===12&&!this.won){this.won=true;this.ev('won',{});}}}
  // nodes
  this.food+=dt*1.1;
  for(const n of this.nodes){n.hit=Math.max(0,n.hit-dt*4);n.fire=Math.max(0,n.fire-dt*3.2);if(n===this.heart)continue;
   if(n.grow<1&&n.powered)n.grow=Math.min(1,n.grow+dt/1.3);
   if(!n.powered||n.grow<1)continue;if(n.hp<n.maxHp)n.hp=Math.min(n.maxHp,n.hp+dt*3);
   const T=TYPES[n.type],S=this.stat(n);if(T.income){this.food+=S.income*dt;n.acc=(n.acc||0)+S.income*dt;if(n.acc>10){n.acc-=10;this.ev('income',{n,v:10});}}
   n.cd-=dt*(this.over>0?1.7:1);
   if(n.type==='dim'){let any=false;for(const e of this.foes){if(e.dead)continue;if(Math.hypot(e.x-n.x,e.z-n.z)<S.range+e.r){any=true;e.slow=Math.max(e.slow,e.F.boss?S.slow*.5:S.slow);e.poison=.3;this.hurt(e,S.dps*dt*(this.over>0?1.7:1),true,n);}}n.busy=any;}
   else if(T.dmg&&n.cd<=0){let b=null,bs=1e9;for(const e of this.foes){if(e.dead||(n.type==='puff'&&e.F.fly))continue;const d=Math.hypot(e.x-n.x,e.z-n.z);if(d>S.range+e.r*.5||(T.min&&d<T.min))continue;const s=e.F.fly?Math.hypot(e.x-HEART.x,e.z-HEART.z)*.8:this.distAt(e.x,e.z);if(s<bs){bs=s;b=e;}}
    if(b){n.cd=1/S.rate;n.fire=1;n.aim=Math.atan2(b.x-n.x,b.z-n.z);
     if(n.type==='spor')this.shots.push({k:'spor',x:n.x,y:2.4+n.level*.25,z:n.z,e:b,dmg:S.dmg,src:n,v:0,life:3,lvl:n.level,seed:this.r()});
     if(n.type==='puff'){const T2=1.15,[fx,fz]=[b.vx,b.vz];const tx=b.x+fx*T2*.8,tz=b.z+fz*T2*.8;this.shots.push({k:'puff',x0:n.x,z0:n.z,x:n.x,y:2,z:n.z,tx,tz,t:0,T:T2,dmg:S.dmg,splash:S.splash,src:n,lvl:n.level});}
     if(n.type==='blixt'){const pts=[{x:n.x,z:n.z,y:2.9}];let cur=b,d=S.dmg;const hit=new Set();for(let i=0;i<S.chain&&cur;i++){hit.add(cur);pts.push({x:cur.x,z:cur.z,y:.7+cur.fly});this.hurt(cur,d,true,n);d*=.8;let nx=null,nd=5;for(const e of this.foes){if(e.dead||hit.has(e))continue;const q=Math.hypot(e.x-cur.x,e.z-cur.z);if(q<nd){nd=q;nx=e;}}cur=nx;}this.ev('bolt',{pts,n});}
     this.ev('shot',{n});}}}
  // threads
  for(const t of this.threads){t.hit=Math.max(0,t.hit-dt*3);if(t.state==='grow'){const src=t.a.powered||t.b.powered;if(src){t.grow+=dt*Math.max(.35,7/t.len);if(t.grow>=1){t.grow=1;t.state='ok';t.hp=t.maxHp;this.netDirty=true;this.ev('joined',{th:t});}}}
   else if(t.state==='cut'){t.cool-=dt;if(t.cool<=0){if(this.foes.some(e=>!e.F.fly&&segDist(e.x,e.z,t.a,t.b)[0]<2.6))t.cool=1.5;else{t.state='grow';t.grow=0;}}}
   else if(t.hp<t.maxHp)t.hp=Math.min(t.maxHp,t.hp+dt*4);}
  // shots
  for(const s of this.shots){if(s.k==='spor'){s.life-=dt;s.v=Math.min(24,s.v+dt*60);const e=s.e;if(!e.dead){s.tx=e.x;s.tz=e.z;s.ty=.6+e.fly;}const dx=s.tx-s.x,dy=s.ty-s.y,dz=s.tz-s.z,d=Math.hypot(dx,dy,dz);const m=s.v*dt;if(d<m+.35||s.life<=0){s.done=true;if(!e.dead)this.hurt(e,s.dmg,false,s.src);this.ev('hit',{x:s.tx,y:s.ty,z:s.tz,s});}else{s.x+=dx/d*m;s.y+=dy/d*m;s.z+=dz/d*m;}}
   else{s.t+=dt;const u=Math.min(1,s.t/s.T);s.x=s.x0+(s.tx-s.x0)*u;s.z=s.z0+(s.tz-s.z0)*u;s.y=2.2*(1-u)+Math.sin(u*Math.PI)*8;if(u>=1){s.done=true;for(const e of this.foes)if(!e.F.fly){const d=Math.hypot(e.x-s.x,e.z-s.z);if(d<s.splash+e.r)this.hurt(e,s.dmg*(1-.5*Math.min(1,d/s.splash)),false,s.src);}this.ev('boom',{x:s.x,z:s.z,r:s.splash,lvl:s.lvl});}}}
  this.shots=this.shots.filter(s=>!s.done);
  for(const h of this.husks){h.t+=dt;if(h.t>h.life){h.done=true;this.flowDirty=true;const v=10;this.food+=v;this.ev('rot',{x:h.x,z:h.z,v});}}this.husks=this.husks.filter(h=>!h.done);
  // foes
  const cells=new Map();for(const e of this.foes){const k=((e.x/2)|0)*999+((e.z/2)|0);let a=cells.get(k);if(!a)cells.set(k,a=[]);a.push(e);}
  for(const e of this.foes){if(e.dead)continue;const F=e.F;e.age+=dt;e.hit=Math.max(0,e.hit-dt*5);e.poison=Math.max(0,e.poison-dt);if(F.regen&&e.poison<=0)e.hp=Math.min(e.maxHp,e.hp+F.regen*dt);
   if(e.stun>0){e.stun-=dt;e.vx=e.vz=0;continue;}
   const sp=F.speed*(1-e.slow);e.slow=Math.max(0,e.slow-dt*1.5);let mx=0,mz=0,attacking=false;
   const hd=Math.hypot(e.x-HEART.x,e.z-HEART.z);
   if(F.boss){e.summon-=dt;if(e.summon<=0){e.summon=9;for(let i=0;i<5;i++)this.spawn('myra',0,e.x+(this.r()-.5)*4,e.z+(this.r()-.5)*4);this.ev('roar',{e});}}
   if(hd<HEART.r+e.r*.7+.4){attacking=true;e.dir=Math.atan2(HEART.x-e.x,HEART.z-e.z);e.bite=(e.bite||0)+dt;if(e.bite>.8){e.bite=0;this.heartHP-=F.heart*.4;this.ev('heart',{e});if(this.heartHP<=0){this.heartHP=0;this.dead=true;this.ev('lost',{});return;}}}
   else if(F.fly){if(!e.atk||e.atk.gone||!this.nodes.includes(e.atk)){const c=this.nodes.filter(n=>n!==this.heart&&n.type!=='knut');let b=null,bd=1e9;for(const n of c){const d=Math.hypot(n.x-e.x,n.z-e.z)*(.6+this.r()*.8);if(d<bd){bd=d;b=n;}}e.atk=b||this.heart;}
    const n=e.atk,dx=n.x-e.x,dz=n.z-e.z,d=Math.hypot(dx,dz);if(d<n.r+.8&&n!==this.heart){attacking=true;n.hp-=F.dps*dt;n.hit=1;e.fly+=(1.7-e.fly)*dt*3;if(n.hp<=0)this.removeNode(n,'destroyed');}else{const w=Math.sin(e.age*2+e.walk)*.5;mx=dx/d-dz/d*w;mz=dz/d+dx/d*w;e.fly+=(2.6-e.fly)*dt*2;}}
   else{
    if(e.chewing){const t=e.chewing;if(t.state!=='ok'||(e.chewT-=dt)<=0||!this.threads.includes(t))e.chewing=null;else{attacking=true;t.hp-=F.dps*dt;t.hit=1;if(t.hp<=0){t.state='cut';t.cool=8;this.netDirty=true;this.ev('cut',{th:t,e});e.chewing=null;}}}
    if(!attacking){e.scan-=dt;if(e.scan<=0){e.scan=.18;
      if(F.chew)for(const t of this.threads){if(t.state!=='ok'||e.seen.has(t.id))continue;if(segDist(e.x,e.z,t.a,t.b)[0]<e.r*.6+.35){e.seen.add(t.id);if(this.r()<F.chew){e.chewing=t;e.chewT=F.siege?9:4;break;}}}
      e.atk=null;let bd=1e9;for(const n of this.nodes){if(n===this.heart)continue;const d=Math.hypot(n.x-e.x,n.z-e.z)-n.r-e.r;if(d<(F.siege?.75:.12)&&d<bd){bd=d;e.atk=n;}}
      if(e.atk&&!F.siege&&e.type==='foting')e.atk=null;}
     if(e.atk&&!e.atk.gone){const n=e.atk;attacking=true;e.dir=Math.atan2(n.x-e.x,n.z-e.z);n.hp-=F.dps*dt;n.hit=1;if(n.hp<=0){this.removeNode(n,'destroyed');e.atk=null;}
      if(!F.siege&&(e.stuck=(e.stuck||0)+dt)>5){e.atk=null;attacking=false;}}
     if(!attacking){const[fx,fz]=this.flowAt(e.x,e.z);mx=fx-fz*e.off*.6;mz=fz+fx*e.off*.6;
      for(const k of ROCKS){const dx=e.x-k.x,dz=e.z-k.z,d=Math.hypot(dx,dz),m=k.r+e.r*.5+.3;if(d<m){const s=(m-d)*2;mx+=dx/d*s;mz+=dz/d*s;}}}}}
   if(!F.boss){const a=cells.get(((e.x/2)|0)*999+((e.z/2)|0));if(a)for(const o of a){if(o===e||o.dead||!!o.F.fly!==!!F.fly)continue;const dx=e.x-o.x,dz=e.z-o.z,d=Math.hypot(dx,dz)||.01,m=(e.r+o.r)*.85;if(d<m){const s=(m-d)/m*(attacking?.12:.75);mx+=dx/d*s;mz+=dz/d*s;}}}
   const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}
   const k=1-Math.exp(-dt*4);e.vx+=(mx*sp-e.vx)*k;e.vz+=(mz*sp-e.vz)*k;e.x+=e.vx*dt;e.z+=e.vz*dt;const v=Math.hypot(e.vx,e.vz);e.speedNow=v;e.busy=attacking;e.walk+=v*dt*(F.boss?1.1:1.9/Math.max(.5,F.r));
   if(v>.25&&!attacking){let da=Math.atan2(e.vx,e.vz)-e.dir;da=Math.atan2(Math.sin(da),Math.cos(da));e.dir+=da*(1-Math.exp(-dt*(F.boss?1.6:4)));}
   if(e.type==='foting'){const T=e.trail;const lp=T[0];if(!lp||Math.hypot(lp.x-e.x,lp.z-e.z)>.16){T.unshift({x:e.x,z:e.z});if(T.length>48)T.pop();}}}
  this.foes=this.foes.filter(e=>!e.dead);
 }
}
