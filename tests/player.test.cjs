const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const s=fs.readFileSync('ritmo-core.js','utf8');
const list=vm.runInNewContext(s.slice(s.indexOf('const exercises='),s.indexOf('const plans='))+'exercises');
const body=s.slice(s.indexOf('function clipPath'),s.indexOf('function explain'));
const buttons=xs=>xs.map(dataset=>({dataset,setAttribute(k,v){this[k]=v}}));
const mods=buttons([{model:'woman'},{model:'man'}]),speeds=buttons([{speed:'.5'},{speed:'1'}]);
const video={play(){return Promise.resolve()},pause(){}};
const root={dataset:{},querySelector:s=>s==='video'?video:{},querySelectorAll:s=>s==='[data-model]'?mods:speeds};
const ctx={window:{},state:{profile:{sex:'Masculino'}},exercises:list,$:()=>({querySelector:()=>root}),localStorage:{getItem:()=>null,setItem(){}},matchMedia:()=>({matches:false})};
vm.runInNewContext(body,ctx);
const files=new Set();
for(const e of list){
 root.dataset.exerciseMedia=e.id;
 ctx.mountClip();
 for(const b of mods){
  b.onclick();
  for(const speed of speeds){
   speed.onclick();assert.equal(video.playbackRate,+speed.dataset.speed);
   assert.equal(video.src,ctx.studio(e,b.dataset.model)+'.mp4');
   files.add(video.src);assert.notEqual(ctx.studio(e,'man'),ctx.studio(e,'woman'));
  }
 }
 speeds[0].onclick();ctx.stopDemo();ctx.mountClip();assert.equal(video.playbackRate,.5);ctx.stopDemo();
}
console.log('player',list.length*4,files.size);assert.equal(files.size,140);
const bar={value:'500'},toggle={};
root.querySelector=s=>s==='video'?video:s==='[data-position]'?bar:s==='[data-toggle]'?toggle:{};
Object.assign(video,{duration:2.8,readyState:1,currentTime:0,paused:true,play(){this.paused=false;this.onplay?.();return Promise.resolve()},pause(){this.paused=true;this.onpause?.()}});
root.dataset.exerciseMedia='squat';
ctx.mountClip();
bar.oninput();assert.equal(video.currentTime,1.4);assert.ok(video.paused);
mods[0].onclick();video.currentTime=0;video.onloadedmetadata();
assert.equal(video.src,'demos/squatf.mp4');assert.equal(video.currentTime,1.4);assert.ok(video.paused);
speeds[0].onclick();assert.equal(video.playbackRate,.5);assert.ok(video.paused);
toggle.onclick();assert.equal(toggle.textContent,'Pausar');
mods[1].onclick();video.onloadedmetadata();assert.equal(video.src,'demos/squat.mp4');assert.equal(video.currentTime,1.4);assert.ok(!video.paused);
ctx.stopDemo();assert.ok(video.paused);
console.log('PASS Studio');
