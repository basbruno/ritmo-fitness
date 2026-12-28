const assert=require('node:assert/strict'),R=require('../running.js');
assert.deepEqual(R.cleanRoute([[0,1,1],[100,1],[1,2,0],[2,181],[NaN,1]]),[[0,1,1],[1,2,0]]);
let points=Array.from({length:900},(_,i)=>[-23+i/100000,-46+i/100000,i===451?1:0]);let compact=R.cleanRoute(points);
assert.equal(compact.length,240);assert.deepEqual(compact[0],points[0]);assert.deepEqual(compact.at(-1),points.at(-1));assert.ok(compact.some(p=>p[2]===1));
assert.ok(R.project([[0,179.99,1],[0,-179.99,0]],640,400).every(p=>p[0]>=0&&p[0]<=640&&p[1]>=0&&p[1]<=400));
let now=new Date(2026,11,28),r=R.stats([{type:'run',name:'Corrida leve',km:5,seconds:1800,date:'2026-12-28'},{type:'run',name:'Caminhada',km:3,seconds:1000,date:'2026-12-27'},{type:'run',name:'Corrida leve',km:100,seconds:1000,date:'2026-12-29'}],now);
assert.equal(r.week,5);assert.equal(r.month,8);assert.equal(r.longest,5);assert.equal(r.best,360);assert.equal(r.days.at(-1).km,5);
assert.deepEqual(R.cleanGoals({week:0,month:1000}),{week:1,month:800});
console.log('PASS: route validation, sampling, segments, projection, goals and personal records');
