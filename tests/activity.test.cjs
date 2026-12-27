const assert=require('node:assert/strict');
const A=require('../activity.js');
const position=(lat,lon,accuracy,timestamp)=>({coords:{latitude:lat,longitude:lon,accuracy},timestamp});
assert.ok(Math.abs(A.distance({lat:0,lon:0},{lat:0,lon:.01})-1111.95)<.5);
const gps=new A.GpsTracker();
const start=1000000;
assert.equal(gps.add(position(0,0,70,start),0,start).status,'weak');
assert.equal(gps.add(position(0,0,5,start-30000),0,start).status,'invalid');
assert.equal(gps.add(position(0,0,4,start),0,start).status,'anchor');
assert.equal(gps.add(position(0,.000005,5,start+1000),1,start+1000).status,'still');
assert.equal(gps.meters,0);
assert.equal(gps.add(position(0,1,4,start+2000),2,start+2000).status,'jump');
assert.equal(gps.meters,0);
for(let i=1;i<=46;i++){
 const t=start+i*5000;const r=gps.add(position(0,i*.0002,4,t),i*5,t);assert.equal(r.status,'moved');
}
assert.ok(gps.meters>1000&&gps.meters<1030);
assert.equal(gps.splits.length,1);assert.ok(gps.splits[0]>220&&gps.splits[0]<230);
const prev=gps.meters;const t=start+46*5000+100000;
assert.equal(gps.add(position(0,.03,4,t),350,t).status,'anchor');assert.equal(gps.meters,prev);
gps.breakSegment();assert.equal(gps.add(position(.1,.2,4,t+5000),400,t+5000).status,'anchor');assert.equal(gps.meters,prev);
const resume=new A.GpsTracker({meters:gps.meters,splits:gps.splits});assert.equal(resume.meters,prev);assert.equal(resume.splits.length,1);
const step=new A.StepDetector();let n=0;
for(let i=0;i<100;i++)if(step.add({accelerationIncludingGravity:{x:0,y:0,z:9.81}},start+i*20).step)n++;
assert.equal(n,0);assert.equal(step.add({accelerationIncludingGravity:{x:null,y:null,z:null}},start+2100).valid,false);
step.reset();
for(let i=0;i<250;i++){const t=i*20;if(step.add({accelerationIncludingGravity:{x:0,y:0,z:9.81+3*Math.sin(t*2*Math.PI/500)}},start+t).step)n++}
assert.ok(n>=8&&n<=10,'estimated steps: '+n);
const day='2026-12-27';
const ts=A.totals([{type:'run',date:day,steps:2000,km:1.5,seconds:600},{type:'run',date:day,steps:null,km:2,seconds:1000},{type:'strength',date:day,steps:999,km:500},{type:'run',date:'2026-12-26',steps:500,km:1,seconds:600}],{[day]:500},[day]);
assert.deepEqual(ts,{km:3.5,steps:2500,known:2,seconds:1600,activities:2});
assert.deepEqual(A.cleanDaySteps({[day]:500,'bad-date':20,'2026-12-28':-1,'2026-12-29':1.2}),{[day]:500});
const cleaned=A.cleanRun({elapsed:60000,start:1000,mins:'1',gpsEnabled:true,gpsMeters:1001,gpsSeen:true,splits:[60],motionEnabled:true,motionSeen:true,steps:200,coords:[0,0],route:[{lat:0,lon:0}]});
assert.equal(cleaned.start,null);assert.equal(cleaned.gpsMeters,1001);assert.equal(cleaned.steps,200);assert.equal(cleaned.coords,undefined);assert.equal(cleaned.route,undefined);
console.log('PASS: geodesic distance, accuracy/noise/jump/stale/gap filtering, splits, pause/resume, motion threshold, step aggregation, and privacy-safe draft normalization.');
