/* Ritmo Activity: local sensor calculations only. No location upload or external API. */
(function(root){
'use strict';
const R=6371008.8,rad=d=>d*Math.PI/180,finite=Number.isFinite;
const count=n=>Number.isInteger(n)&&n>=0&&n<=200000;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const splitList=v=>Array.isArray(v)?v.filter(s=>finite(s)&&s>0&&s<=86400).slice(0,200):[];
const cleanDaySteps=v=>{
 const out={};if(v&&typeof v==='object'&&!Array.isArray(v))for(const [d,n] of Object.entries(v)){
  if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&count(n))out[d]=n;
 }return out;
};
function distance(a,b){
 const dl=rad(b.lat-a.lat),dn=rad(b.lon-a.lon);
 const h=Math.sin(dl/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dn/2)**2;
 return 2*R*Math.asin(Math.sqrt(clamp(h,0,1)));
}
function cleanPoint(position){
 const c=position?.coords,t=position?.timestamp;
 if(!c||![c.latitude,c.longitude,c.accuracy,t].every(finite)||Math.abs(c.latitude)>90||Math.abs(c.longitude)>180||c.accuracy<0)return null;
 return {lat:c.latitude,lon:c.longitude,accuracy:c.accuracy,t};
}
class GpsTracker{
 constructor({meters=0,splits=[]}={}){
  this.meters=finite(meters)?clamp(meters,0,200000):0;this.splits=splitList(splits).slice(0,Math.floor(this.meters/1000));this.last=null;this.lastElapsed=0;
 }
 breakSegment(){this.last=null;this.lastElapsed=0}
 add(position,elapsedSeconds,now=Date.now()){
  const p=cleanPoint(position);
  if(!p||!finite(elapsedSeconds)||elapsedSeconds<0||now-p.t>12000||p.t-now>5000)return {status:'invalid'};
  if(p.accuracy>35)return {status:'weak',accuracy:Math.round(p.accuracy)};
  if(!this.last){this.last=p;this.lastElapsed=elapsedSeconds;return {status:'anchor',point:p,accuracy:Math.round(p.accuracy),break:true}}
  const dt=(p.t-this.last.t)/1000;
  if(dt<=0)return {status:'invalid'};
  // Do not bridge signal gaps, pauses or impossible travel.
  if(dt>45){this.last=p;this.lastElapsed=elapsedSeconds;return {status:'anchor',point:p,accuracy:Math.round(p.accuracy),break:true}}
  const d=distance(this.last,p);
  const noise=Math.max(4,Math.min(15,(this.last.accuracy+p.accuracy)*.45));
  if(!finite(d)||d/dt>12){return {status:'jump',accuracy:Math.round(p.accuracy)}}
  if(d<noise)return {status:'still',accuracy:Math.round(p.accuracy)};
  const previous=this.meters;this.meters=clamp(previous+d,0,200000);
  // Interpolate crossing times using active elapsed time. Never count paused time.
  for(let mark=Math.floor(previous/1000)+1;mark<=Math.floor(this.meters/1000);mark++){
   const crossing=this.lastElapsed+(elapsedSeconds-this.lastElapsed)*clamp((mark*1000-previous)/d,0,1);
   const cumulative=this.splits.reduce((s,v)=>s+v,0);
   if(this.splits.length===mark-1&&crossing>cumulative)this.splits.push(Math.round((crossing-cumulative)*10)/10);
  }
  this.last=p;this.lastElapsed=elapsedSeconds;return {status:'moved',point:p,accuracy:Math.round(p.accuracy),meters:this.meters,splitCount:this.splits.length};
 }
}
class StepDetector{
 constructor(){this.reset()}
 reset(){this.base=null;this.previous=null;this.high=false;this.lastStep=-Infinity;this.warmup=0}
 add(event,t){
  const a=event?.accelerationIncludingGravity;const b=event?.acceleration;
  const valid=v=>v&&[v.x,v.y,v.z].every(finite);
  const v=valid(a)?a:valid(b)?b:null;
  if(!v||!finite(t))return {valid:false,step:false};
  const magnitude=Math.hypot(v.x,v.y,v.z);
  if(!finite(magnitude)||magnitude>60)return {valid:false,step:false};
  if(this.previous===null||t-this.previous>1200){this.reset();this.previous=t;this.base=magnitude;return {valid:true,step:false}}
  const dt=t-this.previous;if(dt<=0)return {valid:true,step:false};this.previous=t;
  // Remove slow gravity/drift and count separated peaks with hysteresis.
  const alpha=1-Math.exp(-Math.min(dt,250)/450);
  this.base+=(magnitude-this.base)*alpha;
  const signal=magnitude-this.base;this.warmup+=dt;
  if(signal<.3)this.high=false;
  if(this.warmup>=300&&!this.high&&signal>1.2&&signal<18){
   this.high=true;if(t-this.lastStep>=280){this.lastStep=t;return {valid:true,step:true}}
  }
  return {valid:true,step:false};
 }
}
function totals(records,daySteps,dates){
 const wanted=new Set(dates),rs=records.filter(r=>r?.type==='run'&&wanted.has(r.date));
 const manual=Object.entries(daySteps||{}).filter(([d,n])=>wanted.has(d)&&count(n));
 const measured=rs.filter(r=>count(r.steps));
 return {km:rs.reduce((s,r)=>s+(finite(r.km)&&r.km>=0?r.km:0),0),steps:measured.reduce((s,r)=>s+r.steps,0)+manual.reduce((s,[,n])=>s+n,0),known:measured.length+manual.length,seconds:rs.reduce((s,r)=>s+(finite(r.seconds)&&r.seconds>0?r.seconds:0),0),activities:rs.length};
}
function cleanRun(v={}){
 const numeric=(n,max)=>finite(n)&&n>=0?Math.min(n,max):0;
 const str=(x,max)=>typeof x==='string'&&x.length<=max?x:'';
 const elapsed=numeric(v.elapsed,86400000);
 const mode=v.gpsEnabled===true, motion=v.motionEnabled===true;
 return {elapsed,start:null,mins:str(v.mins,15),km:str(v.km,15),kind:['Corrida leve','Caminhada','Corrida + caminhada','Corrida contínua'].includes(v.kind)?v.kind:'Corrida leve',
  effort:['Leve','Moderado','Intenso'].includes(v.effort)?v.effort:'Leve',rpe:Number.isInteger(v.rpe)&&v.rpe>=1&&v.rpe<=10?v.rpe:null,
  gpsEnabled:mode,motionEnabled:motion,gpsMeters:mode?numeric(v.gpsMeters,200000):0,gpsSeen:mode&&v.gpsSeen===true,
  motionSeen:motion&&v.motionSeen===true,steps:count(v.steps)?v.steps:null,splits:mode?splitList(v.splits).slice(0,Math.floor(numeric(v.gpsMeters,200000)/1000)):[]};
}
const api={distance,cleanPoint,GpsTracker,StepDetector,totals,cleanDaySteps,cleanRun,count,splitList};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.RitmoActivity=Object.freeze(api);
})(typeof window!=='undefined'?window:this);
