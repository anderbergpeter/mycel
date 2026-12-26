// Deterministic noise, terrain height and the static map
export function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const P=new Uint8Array(512);{const r=rng(77);const a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=(r()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]];}for(let i=0;i<512;i++)P[i]=a[i&255];}
const fade=t=>t*t*(3-2*t);
export function vnoise(x,y){const X=Math.floor(x),Y=Math.floor(y),fx=fade(x-X),fy=fade(y-Y);const h=(i,j)=>P[(P[(X+i)&255]+Y+j)&255]/255;
 return (h(0,0)*(1-fx)+h(1,0)*fx)*(1-fy)+(h(0,1)*(1-fx)+h(1,1)*fx)*fy;}
export function fbm(x,y,o=4){let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*vnoise(x,y);n+=a;x=x*2.03+17.1;y=y*2.03+9.7;a*=.5;}return s/n;}
export const HEART={x:0,z:10,r:2.4};
export const PLAY_R=37;
export const BURROWS=[{x:3,z:-35,name:'norr'},{x:-34,z:-10,name:'väster'},{x:34,z:-6,name:'öster'}];
// Blocked circles (stones and roots) that create lanes
export const ROCKS=[
 {x:-9,z:-20,r:3.4},{x:11,z:-18,r:2.8},{x:-19,z:-20,r:2.2},{x:1,z:-9,r:2.6},{x:-14,z:-5,r:2.6},{x:15,z:-4,r:3.0},
 {x:-24,z:3,r:2.7},{x:25,z:6,r:2.5},{x:-12,z:19,r:2.6},{x:14,z:17,r:2.4},{x:22,z:-19,r:3.0},{x:-28,z:-24,r:2.6},
 {x:6,z:26,r:2.8},{x:-24,z:18,r:2.2},{x:27,z:22,r:2.6}];
export const RICH=[{x:-8,z:2},{x:9,z:0},{x:-5,z:-14},{x:-20,z:9},{x:20,z:12},{x:17,z:-12},{x:0,z:20}];
export function height(x,z){
 const d=Math.hypot(x,z);
 let h=(fbm(x*.045+3,z*.045+8,3)-.5)*3.2+(fbm(x*.16,z*.16,2)-.5)*.7;
 const rim=Math.max(0,(d-38)/22);h+=rim*rim*9+Math.max(0,d-40)*.12*(vnoise(x*.07,z*.07)*2);
 const hd=Math.hypot(x-HEART.x,z-HEART.z);const k=Math.exp(-hd*hd/40);h=h*(1-k)+.9*k;
 for(const b of BURROWS){const q=Math.exp(-((x-b.x)**2+(z-b.z)**2)/22);h=h*(1-q)+(.9)*q-1.6*Math.exp(-((x-b.x)**2+(z-b.z)**2)/5);}
 return h;}
