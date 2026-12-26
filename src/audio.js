// Generative music and effects, everything synthesised
import {rng} from './terrain.js';
export class Sound{
 constructor(){this.on=false;this.beatT=0;this.int=0;this.trip=1;this.r=rng(9);this.vol={m:.7,s:.8};this.last={};}
 start(){if(this.on){this.c.resume();return;}const c=this.c=new (window.AudioContext||window.webkitAudioContext)();this.on=true;const comp=c.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=5;comp.connect(c.destination);this.master=comp;
  this.mus=c.createGain();this.sfx=c.createGain();this.setVol();const len=c.sampleRate*4.5,ir=c.createBuffer(2,len,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let lp=0;for(let i=0;i<len;i++){const t=i/len;lp+=((Math.random()*2-1)-lp)*(.55-.45*t);d[i]=lp*Math.pow(1-t,2.6)*(i<500?i/500:1);}}
  this.rev=c.createConvolver();this.rev.buffer=ir;const rg=c.createGain();rg.gain.value=1.15;this.rev.connect(rg).connect(comp);this.mus.connect(comp);this.sfx.connect(comp);const ms=c.createGain();ms.gain.value=.75;this.mus.connect(ms).connect(this.rev);const ss=c.createGain();ss.gain.value=.35;this.sfx.connect(ss).connect(this.rev);
  this.dl=c.createDelay(2);this.dl.delayTime.value=60/54*.75;const fb=c.createGain();fb.gain.value=.46;const df=c.createBiquadFilter();df.type='lowpass';df.frequency.value=2200;this.dl.connect(df).connect(fb).connect(this.dl);df.connect(this.mus);
  const nb=this.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  this.padF=c.createBiquadFilter();this.padF.type='lowpass';this.padF.frequency.value=700;this.padF.Q.value=2;this.padF.connect(this.mus);const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=.045;lg.gain.value=380;lfo.connect(lg).connect(this.padF.frequency);lfo.start();
  this.next=c.currentTime+.2;this.step=0;this.t0=this.next;this.tick();this.iv=setInterval(()=>this.tick(),60);}
 setVol(){if(this.mus){this.mus.gain.value=this.vol.m*.55;this.sfx.gain.value=this.vol.s*.6;}}
 beat(){if(!this.on)return null;const t=(this.c.currentTime-this.t0)/(60/54);return t<0?0:t;}
 osc(type,f,t,a,d,g,out,det=0){const c=this.c,o=c.createOscillator(),e=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=det;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+a+d);o.connect(e).connect(out);o.start(t);o.stop(t+a+d+.05);return o;}
 noise(t,d,g,f,q,out,type='bandpass',f2){const c=this.c,s=c.createBufferSource(),b=c.createBiquadFilter(),e=c.createGain();s.buffer=this.nb;b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(e).connect(out);s.start(t,Math.random());s.stop(t+d+.05);}
 pluck(f,t,g){const c=this.c,o=c.createOscillator(),m=c.createOscillator(),mg=c.createGain(),e=c.createGain();o.frequency.value=f;m.frequency.value=f*3.01;mg.gain.setValueAtTime(f*1.6,t);mg.gain.exponentialRampToValueAtTime(1,t+.25);m.connect(mg).connect(o.frequency);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.006);e.gain.exponentialRampToValueAtTime(.0001,t+1.5);const p=c.createStereoPanner();p.pan.value=this.r()*1.4-.7;o.connect(e).connect(p);p.connect(this.mus);p.connect(this.dl);o.start(t);m.start(t);o.stop(t+1.6);m.stop(t+1.6);}
 tick(){const c=this.c,S=60/54/4;const CH=[[38,45,53,57,64],[36,43,52,55,62],[34,41,50,57,60],[41,48,53,60,67]];const mf=m=>440*Math.pow(2,(m-69)/12);while(this.next<c.currentTime+.25){const t=this.next,s=this.step,bar=(s/16)|0,ch=CH[(bar>>1)%4],I=this.int;
   if(s%32===0)for(const n of ch){const d=60/54*8;for(const dt of[-9,8]){const o=c.createOscillator(),e=c.createGain();o.type='sawtooth';o.frequency.value=mf(n);o.detune.value=dt+this.r()*4;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(.038,t+2);e.gain.setValueAtTime(.038,t+d-1);e.gain.linearRampToValueAtTime(0,t+d+1.8);o.connect(e).connect(this.padF);o.start(t);o.stop(t+d+2);}}
   if(s%8===0){const o=this.osc('sine',s%16===0?54:49,t,.05,.9,.34,this.mus);o.frequency.exponentialRampToValueAtTime(34,t+.7);}
   if(I>0&&s%16===3){const o=this.osc('sine',56,t,.008,.25,.3*I,this.mus);o.frequency.exponentialRampToValueAtTime(36,t+.2);}
   const sc=[ch[2]+12,ch[3]+12,ch[4]+12,ch[2]+24,ch[3]+24,ch[4]+19];if(this.r()<(s%4===0?.5:s%2===0?.24:.08)*(.7+I*.6))this.pluck(mf(sc[(this.r()*sc.length)|0]),t,.085+.05*this.r());
   if(I>.25){if(s%2===0)this.noise(t,.045,.02*I*(s%4===2?1.6:.8),7200,1.2,this.mus);if([3,6,11,14].includes(s%16)&&this.r()<.8){const o=this.osc('sine',[210,280,170][(this.r()*3)|0],t,.01,.2,.07*I,this.mus);o.frequency.exponentialRampToValueAtTime(120,t+.1);}if(s%4===0)this.osc('triangle',mf(ch[0]),t,.01,.3,.16*I,this.padF);}
   if(I>.9&&s%16===8)this.noise(t,.3,.16,1400,.7,this.mus);this.next+=S;this.step++;}}
 play(k,o={}){if(!this.on)return;const c=this.c,t=c.currentTime,L=this.last;const gap={spor:.045,hit:.05,kill:.04,chew:.2,blixt:.06,bite:.25}[k]||.02;if(L[k]&&t-L[k]<gap)return;L[k]=t;const pan=c.createStereoPanner();pan.pan.value=Math.max(-1,Math.min(1,(o.x||0)/38));const g=c.createGain();g.gain.value=o.g||1;g.connect(pan).connect(this.sfx);const R=Math.random;
  if(k==='spor'){const q=this.osc('sine',520+R()*160,t,.003,.12,.12,g);q.frequency.exponentialRampToValueAtTime(190,t+.1);}
  if(k==='puff'){const q=this.osc('sine',150,t,.004,.3,.4,g);q.frequency.exponentialRampToValueAtTime(48,t+.25);this.noise(t,.18,.16,500,.8,g);}
  if(k==='boom'){const q=this.osc('sine',110,t,.004,.6,.7,g);q.frequency.exponentialRampToValueAtTime(28,t+.5);this.noise(t,.55,.45,900,.5,g,'lowpass',90);}
  if(k==='blixt'){this.noise(t,.16,.30,4200,.8,g,'bandpass',900);const q=this.osc('sawtooth',1300+R()*500,t,.002,.10,.07,g);q.frequency.exponentialRampToValueAtTime(130,t+.1);}
  if(k==='kill'){const q=this.osc('triangle',260+R()*140,t,.003,.13,.14,g);q.frequency.exponentialRampToValueAtTime(80,t+.11);this.noise(t,.07,.13,2300,1.5,g);}
  if(k==='bigkill'){this.noise(t,.4,.35,1100,.8,g,'bandpass',200);const q=this.osc('sawtooth',160,t,.005,.4,.16,g);q.frequency.exponentialRampToValueAtTime(40,t+.4);}
  if(k==='place'){[0,4,7,12].forEach((n,i)=>this.osc('sine',220*Math.pow(2,n/12),t+i*.055,.01,.5,.11,g));this.noise(t,.35,.07,700,1,g,'bandpass',2400);}
  if(k==='upgrade')[0,7,12,16,19].forEach((n,i)=>this.osc('triangle',262*Math.pow(2,n/12),t+i*.06,.01,.7,.09,g));
  if(k==='cut'){const q=this.osc('sawtooth',420,t,.003,.35,.16,g);q.frequency.exponentialRampToValueAtTime(70,t+.3);this.noise(t,.12,.2,3000,1,g);}
  if(k==='bite'){const q=this.osc('sine',80,t,.004,.45,.7,g);q.frequency.exponentialRampToValueAtTime(38,t+.4);this.noise(t,.15,.15,600,1,g);}
  if(k==='wave'){[0,3,7].forEach((n,i)=>{const q=this.osc('sawtooth',73.4*Math.pow(2,n/12),t,.5,2.2,.10,g,i*7);q.frequency.linearRampToValueAtTime(73.4*Math.pow(2,n/12)*1.02,t+2);});}
  if(k==='pulse'){const q=this.osc('sine',42,t,.02,2.4,.9,g);q.frequency.exponentialRampToValueAtTime(130,t+.35);q.frequency.exponentialRampToValueAtTime(30,t+2.2);this.noise(t,2.2,.30,240,.7,g,'bandpass',5200);[0,7,12,19,24].forEach((n,i)=>this.osc('sine',294*Math.pow(2,n/12),t+.08*i,.02,2,.09,g));}
  if(k==='roar'){for(const d of[0,11,-14]){const q=this.osc('sawtooth',62,t,.1,1.7,.24,g,d);q.frequency.linearRampToValueAtTime(88,t+.4);q.frequency.exponentialRampToValueAtTime(36,t+1.7);}this.noise(t,1.5,.35,420,1.2,g);}
  if(k==='no')this.osc('square',110,t,.004,.12,.07,g);if(k==='ui')this.osc('sine',660,t,.003,.07,.07,g);
  if(k==='win')[0,4,7,11,14,19,24].forEach((n,i)=>this.osc('triangle',220*Math.pow(2,n/12),t+i*.13,.02,2.6,.12,g));
  if(k==='lose')[12,8,5,2,0].forEach((n,i)=>this.osc('sawtooth',110*Math.pow(2,n/12),t+i*.3,.05,1.6,.10,g));}
}
