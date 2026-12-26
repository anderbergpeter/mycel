// Picks the graphics level from measured frame times. Level -1 is the emergency level.
// Everything is slow the first while after loading, so what is measured then is never held against a level.
export class Tune{
 constructor(level,top=2,warm=25){Object.assign(this,{level,top,warm,cap:top,t:0,n:0,s:0,ok:0,try:null,hold:0,capT:1e9,wait:25,rest:60});}
 skip(){this.n=-20;this.s=0;}
 // returns a new level or null
 add(sec){this.t+=sec;if(++this.n<=0)return null;this.s+=sec;if(this.s<1.6||this.n<24)return null;const m=this.s/this.n*1000;this.n=-8;this.s=0;return this.judge(m);}
 set(l){this.level=l;this.ok=0;return l;}
 judge(m){const cold=this.t<this.warm,q=this.try;this.try=null;if(!cold&&!this.warmed){this.warmed=true;this.cap=this.top;this.hold=0;this.ok=0;return null;}
  if(q&&!cold){
   if(q.up){if(m>Math.max(18.6,q.m*1.12)){this.limit(this.level-1);return this.set(this.level-1);}}
   else if(m>q.m*.88&&q.m<45){this.hold=this.t+this.rest;this.rest*=3;this.cap=q.from;this.capT=this.t+this.wait;return this.set(q.from);}} // fewer pixels did not help, so keep the sharp picture
  if(!cold&&m<29&&this.level<this.cap){if(++this.ok>=2){this.try={up:true,m};return this.set(this.level+1);}return null;}
  if(m>21.5&&this.level>-1&&this.t>=this.hold){const to=m>50&&this.level>1?0:this.level-1;this.try={from:this.level,m};if(!cold)this.limit(this.level-1);return this.set(to);}
  if(this.t>this.capT){this.capT=1e9;this.cap=Math.min(this.top,this.cap+1);}
  if(cold&&m<17.8&&this.level<this.cap&&++this.ok>=3){this.try={up:true,m};return this.set(this.level+1);}
  return null;}
 limit(c){this.cap=c;this.capT=this.t+this.wait;this.wait*=2.5;}
}
