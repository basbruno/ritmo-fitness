const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const R=require('../running.js');
let snapshot={phase:'idle'},started,records=[],goal={},draw,saveCalls=0;
class Node{
 constructor(){this.hidden=false;this.value='';this.checked=false;this.style={}}
 set innerHTML(s){this.html=s;for(const [,id] of s.matchAll(/id="([^"]+)"/g))node(id)}
 get innerHTML(){return this.html}
 setAttribute(){}
 append(){}
 after(){}
 before(){}
 addEventListener(){}
}
const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id)};
const bridge={snapshot:()=>JSON.stringify(snapshot),start(...v){started=v},pause(){snapshot.phase='paused'},finish(){snapshot.phase='finished'},discard(){snapshot={phase:'idle'}}};
const ctx={RitmoAndroid:bridge,RitmoRun:{...R,drawRoute(){},dashboard(){}},mountRitmoAndroid:null};
const document={getElementById:node,createElement:()=>new Node(),querySelectorAll:()=>[],addEventListener(){},hidden:false};
vm.runInNewContext(fs.readFileSync(require.resolve('../android/native-panel.js'),'utf8'),{window:ctx,document,setInterval:f=>{draw=f},confirm:()=>true,Date,Number,JSON,Array,Math,String});
ctx.mountRitmoAndroid({owner:'account:test',records:()=>records,goals:()=>goal,saveGoals:g=>{goal=g},isManualActive:()=>false,hasSymptoms:()=>false,saveRecord:r=>{saveCalls++;records.push(r);return true},say(){}});
node('androidKind').value='Corrida leve';node('androidAutoPause').checked=true;node('androidVoice').checked=true;node('androidStart').onclick();
assert.deepEqual(started,['account:test','Corrida leve',true,true]);
snapshot={phase:'running',id:'android-aabbccdd-0000-0000-0000-000000000000',date:'2026-12-28',meters:1500,elapsedMs:600000,steps:1400,stepSeen:true,gpsSeen:true,route:[[0,0,1],[0,0.01,0]],splits:[400],kind:'Corrida leve'};
draw();assert.equal(node('androidCadence').textContent,'140');assert.equal(node('androidPhase').textContent,'EM ATIVIDADE');
snapshot.autoPaused=true;draw();assert.equal(node('androidPhase').textContent,'PAUSA AUTO');
snapshot.phase='finished';draw();assert.equal(node('androidKeepRoute').checked,false);node('androidKeepRoute').checked=true;node('androidSave').onclick();
assert.equal(saveCalls,1);assert.equal(records[0].km,1.5);assert.equal(records[0].route.length,2);assert.equal(node('androidSave').disabled,true);
console.log('PASS: native panel controls, measurement, automatic pause and opt-in route save');
