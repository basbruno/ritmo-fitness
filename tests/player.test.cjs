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
