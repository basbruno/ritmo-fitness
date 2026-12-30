const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html=source('index.html');
const core=source('ritmo-core.js'),auth=source('access.js'),activity=source('activity.js');
const delay=()=>new Promise(r=>setImmediate(r));
function harness({legacy=null,config={},fake=null,realCore=false}={}){
 const nodes=new Map(),events={},local={},session={},saves=[],booted=[],intervals=new Map();let tickId=0,clock=Date.now(),gpsCallback=null,gpsFailure=null;const windowEvents={};class TestDate extends Date{static now(){return clock}}
 if(legacy)local['ritmo-fit-v1']=JSON.stringify(legacy);
 class Node{
  constructor(id){this.id=id;this.value='';this.hidden=false;this.style={};this.dataset={};this.children=[];this.isConnected=true;this._text='';this._html='';this.handlers={};this.classList={toggle(){},add(){},remove(){}}}
  set innerHTML(s){this._html=s;parse(s);if(this.id==='mealList')this.children=Array.from({length:6},()=>new Node('mealCard'))}
  get innerHTML(){return this._html}
  set textContent(s){this._text=s}get textContent(){return this._text}
  insertAdjacentHTML(p,s){this._html+=s;parse(s)}
  querySelectorAll(q){if(q==='[data-rpe]')return Array.from({length:10},(_,i)=>({dataset:{rpe:String(i+1)},setAttribute(){}}));if(q==='[data-rest-seconds]')return [60,90,120].map(n=>({dataset:{restSeconds:String(n)},setAttribute(){}}));return []}
  querySelector(q){if(q==='button[type=submit]')return new Node('submit');return null}
  addEventListener(name,fn){this.handlers[name]=fn}setAttribute(){}focus(){}scrollIntoView(){}closest(){return null}click(){return this.onclick?.()}
 }
 function parse(s){for(const m of String(s).matchAll(/<([a-zA-Z0-9]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const [,tag,attrs,id]=m;let n=nodes.get(id)||new Node(id);let v=attrs.match(/\bvalue="([^"]*)"/);if(v)n.value=v[1];if(/\bhidden\b/.test(attrs))n.hidden=true;nodes.set(id,n)}}
 parse(html);
 const hero=new Node('hero'),canvas=new Node('heroCanvas');canvas.dataset.anim='run';canvas.closest=()=>hero;
 const document={getElementById:id=>nodes.get(id)||null,querySelector:q=>q==='.hero canvas'?canvas:null,querySelectorAll:q=>q==='.page'?['home','train','run','history','nutrition'].map(id=>nodes.get(id)):[],body:new Node('body'),head:new Node('head'),hidden:false,documentElement:{clientWidth:390,clientHeight:844},addEventListener:(k,fn)=>(events[k]??=[]).push(fn),activeElement:null};
 const store=o=>({getItem:k=>o[k]??null,setItem:(k,v)=>o[k]=String(v),removeItem:k=>delete o[k]});
 const context={document,location:{origin:'https://basbruno.github.io',pathname:'/ritmo-fitness/',hash:'',reload(){},replace(){}},localStorage:store(local),sessionStorage:store(session),URL,URLSearchParams,Blob,Date:TestDate,atob,console,matchMedia:()=>({matches:false}),requestAnimationFrame:()=>1,cancelAnimationFrame(){},setInterval:fn=>{intervals.set(++tickId,fn);return tickId},clearInterval:id=>intervals.delete(id),setTimeout:()=>1,clearTimeout(){},confirm:()=>true,devicePixelRatio:1,navigator:{geolocation:{watchPosition:(ok,fail)=>{gpsCallback=ok;gpsFailure=fail;return 0},clearWatch:()=>{gpsCallback=null;gpsFailure=null}}},DeviceMotionEvent:function(){},scrollTo(){},addEventListener:(name,fn)=>(windowEvents[name]??=[]).push(fn),removeEventListener:(name,fn)=>{windowEvents[name]=(windowEvents[name]||[]).filter(f=>f!==fn)},RITMO_CONFIG:config,supabase:fake?{createClient:()=>fake}:null};
 context.window=context;vm.createContext(context);vm.runInContext(activity,context);
 if(realCore){const instrumented=core.replace(/\n};\s*$/, "\nwindow.__ritmoTest={recipes,sportPlan,allowed,exercises,plans,modality,strengthRecord,draw,profileModel,showExercise,startPlan,openSessionExercise,finishSession,nav,showRecord,createFreeWorkout,loadRun,runActive,coach:RitmoCoach,read:()=>state,setFilter:value=>{filter=value;renderLibrary()},setHistory:value=>{histFilter=value;renderHistory()}};\n};");vm.runInContext(instrumented,context);const original=context.bootRitmo;context.bootRitmo=c=>{booted.push(c);const old=c.save;c.save=state=>{saves.push(JSON.parse(JSON.stringify(state)));return old(state)};original(c)}}
 else context.bootRitmo=c=>{booted.push(c)};
 vm.runInContext(auth,context);
 return {context,nodes,local,session,saves,booted,get:id=>nodes.get(id),exec:s=>vm.runInContext(s,context),advance:ms=>{clock+=ms;[...intervals.values()].forEach(fn=>fn())},gps:(lat,lon,accuracy=4)=>gpsCallback?.({coords:{latitude:lat,longitude:lon,accuracy},timestamp:clock}),gpsError:code=>gpsFailure?.({code}),gpsOn:()=>!!gpsCallback,motion:(z)=>{for(const fn of windowEvents.devicemotion||[])fn({accelerationIncludingGravity:{x:0,y:0,z}})},motionOn:()=>!!windowEvents.devicemotion?.length,documentEvent:name=>(events[name]||[]).forEach(fn=>fn({target:{closest:()=>null}}))};
}
const p={name:'Teste Local',age:31,height:175,weight:80,sex:'Masculino',waterGoal:2500};
const legacy={records:[],profile:p,habits:{},food:[],water:[]};
(async()=>{
 // Real core initializes from the old guest state and never needs an online project.
 const local=harness({legacy,realCore:true});await delay();
 assert.equal(local.booted.length,1);assert.equal(local.booted[0].mode,'local');
 assert.equal(local.get('accountStatus').textContent,'Local neste aparelho');
 assert.match(local.get('coachHome').innerHTML,/Coach Ritmo/);assert.match(local.get('profileLine').innerHTML,/Teste Local/);
 // New workout categories have stable IDs, matching poses and compatible record formats.
 const app=local.context.__ritmoTest;
 assert.ok(app,'test instrumentation');
 assert.equal(new Set(app.recipes.map(r=>r.id)).size,110);
 for(let mode=0;mode<4;mode++)for(let day=0;day<4;day++){
  app.read().profile.sportDiet={mode,noMilk:true,noEgg:true,noPeanut:true};
  const meals=app.sportPlan(day);assert.equal(new Set(meals).size,6);
  for(const id of meals){const r=app.recipes.find(x=>x.id===id);assert.ok(app.allowed(r));if(mode===2)assert.doesNotMatch(JSON.stringify(r.ingredients),/frango|sardinha|patinho|ovo|leite|queijo|iogurte|amendoim/i)}
 }
 delete app.read().profile.sportDiet;
 assert.equal(app.profileModel(),'man');
 app.read().profile.sex='Feminino';app.showExercise('runkick');assert.match(local.get('modalContent').innerHTML,/data-default-view="video".*runfemale.mp4/);assert.match(local.get('modalContent').innerHTML,/Demonstração Shinobi feminina/);
 for(const id of ['march','highmarch']){app.showExercise(id);assert.ok(local.get('modalContent').innerHTML.includes('demos/highmarchfemale.mp4'))}
 app.read().profile.sex='Masculino';app.showExercise('runkick');assert.match(local.get('modalContent').innerHTML,/data-default-view="video".*runmale.mp4/);
 local.context.RitmoAndroid={};
 for(const sex of ['Feminino','Masculino']){
  app.read().profile.sex=sex;
  for(const ex of app.exercises.filter(x=>x.cardio)){
   app.showExercise(ex.id);const markup=local.get('modalContent').innerHTML;
   assert.ok(markup.includes('data-default-view="video"'));
   if(!['highmarch','runkick'].includes(ex.id))assert.ok(markup.includes('demos/'+ex.id+(sex==='Feminino'?'f':'m')+'.mp4'));
  }
 }
 delete local.context.RitmoAndroid;
 const ids=app.exercises.map(e=>e.id);
 assert.equal(app.exercises.length,72);
 assert.equal(new Set(ids).size,72);
 for(const file of ['shinobifemale.webp','shinobimale.webp']){const asset=fs.readFileSync(path.join(__dirname,'..','demos',file));assert.ok(asset.length>10000);assert.equal(asset.toString('ascii',0,4),'RIFF');assert.equal(asset.toString('ascii',8,12),'WEBP')}
 assert.equal(new Set(app.exercises.map(e=>e.anim)).size,72);
 assert.equal(local.get('libraryCount').textContent,'72 de 72 exercícios');
 local.get('exerciseSearch').handlers.input({target:{value:'rotacao toracica'}});
 assert.equal((local.get('library').innerHTML.match(/data-ex=/g)||[]).length,1);
 local.get('exerciseSearch').handlers.input({target:{value:''}});
 for(const [id,category,count] of [['D','Workout',5],['E','Mobilidade',4],['F','Saúde pélvica',4],['G','Força',5],['H','Hipertrofia',6],['I','Cardio',6],['J','Cardio',6],['K','Cardio',7],['L','Cardio',7],['M','Cardio',5]]){
  assert.equal(app.plans[id].category,category);assert.equal(app.plans[id].ids.length,count);
  assert.ok(app.plans[id].ids.every(id=>app.exercises.some(e=>e.id===id)));
  assert.match(local.get('trainCards').innerHTML,new RegExp('data-plan="'+id+'"'));
 }
 assert.ok(!app.plans.F.ids.includes('pelvicfloor'));
 for(const [category,count] of [['Cardio',22],['Workout',6],['Mobilidade',6],['Saúde pélvica',3]]){
  app.setFilter(category);assert.equal((local.get('library').innerHTML.match(/data-ex=/g)||[]).length,count);
  assert.equal(local.get('libraryNote').hidden,false);
 }
 function testCanvas(id,t){
  const commands=[];const gradient={addColorStop(){}};
  const numeric=(...values)=>{assert.ok(values.every(Number.isFinite),id+' invalid canvas coordinate')};
  const g=new Proxy({},{
   get(target,key){
    if(key==='createLinearGradient')return (...args)=>{numeric(...args);return gradient};
    if(key==='fillText')return (label,...args)=>{assert.equal(typeof label,'string');numeric(...args);commands.push([key,label,...args])};
    if(typeof key==='string')return (...args)=>{numeric(...args);commands.push([key,...args])};
   },set(){return true}
  });
  const canvas={width:0,height:0,dataset:{anim:id},classList:{contains:q=>q==='demo'},hasAttribute:()=>false,getContext:()=>g,getBoundingClientRect:()=>({width:350,height:250})};
  app.draw(canvas,t);assert.ok(commands.length>100,id+' empty frame');
  return JSON.stringify(commands);
 }
 for(const id of ids){
  const ex=app.exercises.find(e=>e.id===id);assert.ok(ex&&ex.steps.length===3);
  const frames=[0,350,850,1400,2500,4200,7200].map(t=>testCanvas(id,t));
  if(!['fullplank','butterfly','plank','wallsit','sideplank'].includes(id))assert.ok(new Set(frames).size>1,id+' should animate');
  app.showExercise(id);assert.match(local.get('modalContent').innerHTML,new RegExp('data-exercise-media="'+id+'"'));
  const clip={push:'incline',floorpush:'push',slowpush:'push'}[id]||id;
  const media=local.get('modalContent').innerHTML;
  assert.match(media,/<canvas [^>]*aria-label="Demonstração Shinobi masculina/);
  assert.ok(media.includes('data-default-view="'+(ex.cardio&&!['highmarch','runkick'].includes(id)?'man':'video')+'"'));
  assert.match(media,/data-view="man"/);
  for(const control of ['data-view="woman"','data-toggle-demo','data-speed=".5"','data-speed="1"'])assert.ok(media.includes(control),id+' '+control);
  if(id==='highmarch'){assert.ok(media.includes('demos/march.mp4'))}else if(id==='runkick'){assert.match(media,/runmale.mp4/)}else if(ex.cardio){assert.doesNotMatch(media,/<video|data-view="video"/);assert.equal(ex.unit,'seg');assert.ok(['baixo','moderado'].includes(ex.impact));}
  else {assert.match(media,/data-view="video"/);assert.ok(media.includes('src="demos/'+clip+'.mp4"')&&media.includes('poster="demos/'+clip+'.jpg"'),id);
  for(const ext of ['mp4','jpg']){
   const bytes=fs.readFileSync(path.join(__dirname,'..','demos',clip+'.'+ext));
   assert.ok(bytes.length>1000,clip);
   if(ext==='mp4')assert.equal(bytes.toString('ascii',4,8),'ftyp');
   else assert.equal(bytes.readUInt16BE(0),0xffd8);
  }
  }
  assert.doesNotMatch(local.get('library').innerHTML,/<canvas/);
  app.startPlan('single:'+id);app.openSessionExercise(0);
  assert.match(local.get('modalContent').innerHTML,new RegExp('data-exercise-media="'+id+'"'));
  assert.match(local.get('modalContent').innerHTML,/data-view="woman"/);
  if(!ex.cardio)assert.ok(local.get('modalContent').innerHTML.includes('src="demos/'+clip+'.mp4"'));
  assert.match(local.get('nextExercise').innerHTML,/Como foi o esforço/);
  if(ex.unit.startsWith('seg'))assert.match(local.get('modalContent').innerHTML,/seriesClock/);
  if(id==='pelvicfloor'){assert.match(local.get('modalContent').innerHTML,/max="4"/);assert.match(local.get('modalContent').innerHTML,/max="1"/)}
  local.get('backSession').click();local.get('discardSession').click();
 }
 app.nav('train');app.startPlan('E');app.openSessionExercise(2);
 assert.equal(local.get('seriesClock').textContent,'00:20');assert.match(local.get('modalContent').innerHTML,/Segundos por lado/);
 local.get('seriesStart').click();assert.equal(local.get('seriesStart').textContent,'Pausar');
 local.advance(2000);local.get('seriesStart').click();assert.equal(local.get('seriesStart').textContent,'Continuar');assert.match(local.get('seriesStatus').textContent,/Pausado/);assert.equal(local.get('seriesClock').textContent,'00:18');
 local.get('seriesReset').click();assert.equal(local.get('seriesClock').textContent,'00:20');local.get('seriesStart').click();local.advance(20000);assert.equal(local.get('seriesClock').textContent,'00:00');assert.match(local.get('seriesStatus').textContent,/Tempo concluído/);assert.equal(local.get('setSummary').textContent,'0 de 1 feitas');
 const target=attributes=>({target:{closest:()=>({dataset:attributes})}});
 local.get('setButtons').onclick(target({set:'0'}));
 local.get('rpeButtons').onclick(target({rpe:'3'}));
 local.get('backSession').click();app.finishSession();
 const mobility=app.read().records.at(-1);
 assert.equal(mobility.plan,'E');assert.equal(mobility.exercises[0].rpe,3);assert.equal(app.strengthRecord(mobility),false);
 app.setHistory('Mobilidade');assert.match(local.get('records').innerHTML,/Mobilidade e recuperação/);
 app.setHistory('Calistenia');assert.doesNotMatch(local.get('records').innerHTML,/Mobilidade e recuperação/);
 app.nav('train');app.startPlan('F');app.openSessionExercise(0);
 assert.equal(local.get('seriesClock').textContent,'01:00');
 local.get('setButtons').onclick(target({set:'0'}));local.get('backSession').click();app.finishSession();
 app.setHistory('Saúde pélvica');assert.match(local.get('records').innerHTML,/Bem-estar pélvico/);
 assert.equal(JSON.parse(local.local['ritmo-fit-v1']).records.length,2);
 app.nav('train');app.startPlan('D');assert.equal(app.read().draft.items.length,5);local.get('discardSession').click();
 const past=[1,2,3].map(i=>({...mobility,date:'2026-12-'+(25-i)}));
 const baseCheck={symptoms:'none',sleep:'good',minutes:20,variation:0,goal:'fatloss',impact:'low'};
 const low=app.coach.build({records:[],date:'2026-12-25',check:baseCheck,energy:'Bem',exercises:app.exercises});
 assert.equal(low.category,'Cardio');assert.equal(low.kind,'train');assert.equal(low.items[0].id,'recoverstep');assert.ok(low.items.every(x=>app.exercises.find(e=>e.id===x.id).impact==='baixo'));
 assert.equal(low.items.length,new Set(low.items.map(x=>x.id)).size);
 const dyn=app.coach.build({records:[],date:'2026-12-25',check:{...baseCheck,impact:'dynamic',goal:'conditioning'},energy:'Bem',exercises:app.exercises});assert.ok(dyn.items.some(x=>app.exercises.find(e=>e.id===x.id).impact==='moderado'));
 const regular=app.coach.build({records:[],date:'2026-12-25',check:{...baseCheck,impact:'dynamic'},energy:'Regular',exercises:app.exercises});assert.ok(regular.items.every(x=>app.exercises.find(e=>e.id===x.id).impact==='baixo'&&x.sets===1));
 assert.equal(app.coach.build({records:[],date:'2026-12-25',check:{...baseCheck,symptoms:'yes'},energy:'Bem',exercises:app.exercises}).kind,'blocked');
 assert.equal(app.strengthRecord({type:'strength',plan:'I'}),false);assert.equal(app.modality({type:'strength',plan:'coach',category:'Cardio'}),'Cardio');
 const result=app.coach.build({records:past,date:'2026-12-25',check:{symptoms:'none',sleep:'good',minutes:20,variation:0},energy:'Bem',exercises:app.exercises});
 assert.equal(result.kind,'train','mobility must not use up strength session allowance');
 console.log('PASS: 72 exercises, workout/health/mobility/strength/hypertrophy categories, 72 animation paths at multiple frames, details and sessions, timed series controls, history, and recovery logic.');
 // Strength and free workout dose, optional load and history.
 app.nav('train');app.startPlan('G');assert.equal(app.read().draft.items[0].reps,6);assert.equal(app.read().draft.items[0].restSeconds,120);
 app.openSessionExercise(2);assert.match(local.get('modalContent').innerHTML,/Carga total da mochila/);
 local.get('loadKg').onchange({target:{value:'4.5'}});assert.equal(app.read().draft.items[2].loadKg,4.5);
 local.get('setButtons').onclick(target({set:'0'}));local.get('backSession').click();app.finishSession();
 app.setHistory('Força');assert.match(local.get('records').innerHTML,/Força bruta/);
 const strength=app.read().records.at(-1);assert.equal(strength.exercises[0].loadKg,4.5);app.showRecord(strength.id);assert.match(local.get('modalContent').innerHTML,/4.5 kg/);
 app.nav('train');app.startPlan('H');assert.equal(app.read().draft.items[0].reps,10);assert.equal(app.read().draft.items[0].restSeconds,90);local.get('discardSession').click();
 app.nav('train');assert.equal(app.createFreeWorkout('free:hypertrophy',['squat','row'],local.get('trainDate').value),true);assert.equal(app.read().draft.items.length,2);assert.equal(app.modality({type:'strength',plan:'free:hypertrophy'}),'Hipertrofia');local.get('discardSession').click();
 assert.equal(app.createFreeWorkout('free:strength',['pelvicfloor'],local.get('trainDate').value),false);
 // Permission-gated live GPS and motion, no route coordinates in the persisted record.
 app.nav('run');assert.equal(local.gpsOn(),false);assert.equal(local.motionOn(),false);
 local.get('gpsEnabled').onchange({target:{checked:true}});local.get('motionEnabled').onchange({target:{checked:true}});
 assert.equal(local.gpsOn(),false);assert.equal(local.motionOn(),false);
 local.get('startRun').click();assert.ok(app.runActive());assert.ok(local.gpsOn());assert.ok(local.motionOn());
 local.gps(0,0);local.advance(4000);local.gps(0,.00012);
 for(let i=0;i<80;i++){local.advance(50);local.motion(9.81+3*Math.sin(i*50*2*Math.PI/500))}
 assert.ok(app.read().run.gpsMeters>12&&app.read().run.gpsMeters<15);assert.ok(app.read().run.steps>3);
 local.get('startRun').click();assert.equal(app.runActive(),false);assert.equal(local.gpsOn(),false);assert.equal(local.motionOn(),false);
 const savedMeters=app.read().run.gpsMeters;local.get('startRun').click();local.gps(0,.05);assert.equal(app.read().run.gpsMeters,savedMeters);
 local.context.document.hidden=true;local.documentEvent('visibilitychange');local.context.document.hidden=false;
 assert.equal(app.runActive(),false);assert.equal(local.gpsOn(),false);
 local.get('runForm').onsubmit({preventDefault(){}});const activityRecord=app.read().records.at(-1);
 assert.equal(activityRecord.type,'run');assert.equal(activityRecord.distanceSource,'gps');assert.equal(activityRecord.stepsSource,'sensor');assert.ok(activityRecord.km>0&&activityRecord.steps>3);assert.equal(activityRecord.route,undefined);
 assert.equal(activityRecord.coords,undefined);assert.equal(local.gpsOn(),false);assert.equal(local.motionOn(),false);
 app.nav('run');local.get('extraSteps').value='1200';local.get('extraStepsForm').onsubmit({preventDefault(){}});assert.equal(app.read().daySteps[local.get('runDate').value],1200);
 assert.match(local.get('homeActivity').innerHTML,/Passos registrados/);
 // Manual fallback, including a time + steps record with no distance and no false pace.
 app.nav('run');local.get('runMins').value='5';local.get('runMins').handlers.input();local.get('runSteps').value='500';local.get('runSteps').handlers.input();local.get('runForm').onsubmit({preventDefault(){}});
 const manual=app.read().records.at(-1);assert.equal(manual.km,0);assert.equal(manual.steps,500);assert.equal(manual.stepsSource,'manual');app.showRecord(manual.id);assert.match(local.get('modalContent').innerHTML,/Não informados|500 · manuais/);assert.doesNotMatch(local.get('modalContent').innerHTML,/Infinity|NaN/);
 console.log('PASS: distinct strength/hypertrophy doses, free session, optional weight, sensor permission gate, GPS and step counting, pause on visibility loss, privacy, additional steps, and manual fallback.');
 local.get('accountButton').click();assert.match(local.get('accessRoot').innerHTML,/Login online ainda não ativado/);
 const fresh=harness();await delay();assert.match(fresh.get('accessRoot').innerHTML,/Seu perfil/);
 for(const [id,v] of Object.entries({accessName:'Ana',accessAge:'30',accessHeight:'172',accessWeight:'70',accessSex:'Feminino'}))fresh.get(id).value=v;
 await fresh.get('onboard').onsubmit({preventDefault(){}});assert.equal(fresh.booted[0].initialState.profile.name,'Ana');assert.equal(JSON.parse(fresh.local['ritmo-fit-v1']).profile.sex,'Feminino');
 const {validConfig,CloudSync}=local.context.RitmoAccess;
 assert.equal(validConfig({supabaseUrl:'https://foo.supabase.co',publishableKey:'sb_secret_1234567890123456789'}),false);
 assert.equal(validConfig({supabaseUrl:'https://evil.example',publishableKey:'sb_publishable_1234567890123456789'}),false);
 assert.equal(validConfig({supabaseUrl:'https://foo.supabase.co',publishableKey:'sb_publishable_1234567890123456789'}),true);
 let calls=[];const s=new CloudSync({rpc:async(_,args)=>{calls.push(args);return {data:{ok:true,revision:args.p_expected+1}}}},'a',0);
 s.queue({records:[],profile:p});assert.equal(await s.flush(),true);assert.equal(s.revision,1);assert.equal(s.pending,null);assert.equal(calls[0].p_expected,0);
 const conflict=new CloudSync({rpc:async()=>({data:{ok:false,conflict:true,revision:12}})},'a',1);conflict.queue({records:[1],profile:p});assert.equal(await conflict.flush(),false);assert.equal(conflict.conflict,true);assert.ok(conflict.pending);
 let fail=true;const retry=new CloudSync({rpc:async()=>fail?{error:{message:'offline'}}:{data:{ok:true,revision:2}}},'a',1);retry.queue({records:[],profile:p});assert.equal(await retry.flush(),false);assert.ok(retry.pending);fail=false;assert.equal(await retry.flush(),true);
 const conf={supabaseUrl:'https://foo.supabase.co',publishableKey:'sb_publishable_1234567890123456789',inviteEnabled:false};
 function api({role='member',aal='aal1',enabled=true,factors=[],remote=null,session=true}={}){
  const u={id:'bbbb',email:'test@example.com'};let callState={role,aal,enabled,confirmed:true,mfa_required:role==='manager'||factors.length>0,display_name:'Other'};
  const rpcCalls=[];
  const fake={rpcCalls,auth:{getSession:async()=>({data:{session:session?{user:u,access_token:'abc'}:null}}),getUser:async()=>({data:{user:u}}),onAuthStateChange(){},mfa:{listFactors:async()=>({data:{all:factors}}),challengeAndVerify:async()=>{callState.aal='aal2';return{}},enroll:async()=>({data:{id:'factor',totp:{qr_code:'data:image/svg+xml,x',secret:'fake-test-secret'}}})}},rpc:async(name,args)=>{rpcCalls.push([name,args]);if(name==='ritmo_access_status')return{data:callState};if(name==='ritmo_can_access')return{data:true};if(name==='ritmo_save_state')return{data:{ok:true,revision:1}};if(name==='ritmo_is_manager')return{data:role==='manager'&&callState.aal==='aal2'};if(name==='ritmo_manager_list')return{data:[{user_id:'x',email:'member@example.com',display_name:'Outro',role:'member',enabled:true,mfa_verified:false,created_at:'2026-12-25'}]};return{data:true}},from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:remote})})})})};
  return fake;
 }
 const newAccount=harness({legacy,config:conf,fake:api()});await delay();await delay();assert.match(newAccount.get('accessRoot').innerHTML,/Seu perfil/);assert.equal(newAccount.get('accessWeight').value,'');assert.equal(newAccount.booted.length,0);
 for(const [k,v] of Object.entries({accessName:'Outro',accessAge:'26',accessHeight:'175',accessWeight:'73',accessSex:'Prefiro não informar'}))newAccount.get(k).value=v;
 await newAccount.get('onboard').onsubmit({preventDefault(){}});assert.equal(newAccount.booted[0].mode,'account');assert.equal(newAccount.booted[0].initialState.profile.weight,73);assert.equal(JSON.parse(newAccount.local['ritmo-fit-v1']).profile.weight,80);
 const blocked=harness({config:conf,fake:api({enabled:false})});await delay();assert.match(blocked.get('accessRoot').innerHTML,/Acesso suspenso/);assert.equal(blocked.booted.length,0);
 const manager=harness({config:conf,fake:api({role:'manager',aal:'aal1',factors:[{id:'mfa',factor_type:'totp',status:'verified'}],remote:{data:legacy,revision:9}})});await delay();assert.match(manager.get('accessRoot').innerHTML,/Verificação em duas etapas/);assert.equal(manager.booted.length,0);
 manager.get('factorId').value='mfa';manager.get('mfaCode').value='123456';await manager.get('challengeForm').onsubmit({preventDefault(){}});assert.equal(manager.booted[0].mode,'account');await manager.get('accountButton').click();await manager.get('managerOpen').click();assert.match(manager.get('accessRoot').innerHTML,/Painel gestor/);assert.match(manager.get('accessRoot').innerHTML,/member@example.com/);
 const noMfa=harness({config:conf,fake:api({role:'manager'})});await delay();await delay();assert.match(noMfa.get('accessRoot').innerHTML,/Ativar autenticador/);assert.equal(noMfa.booted.length,0);
 console.log('PASS: legacy core startup, guest onboarding, config validation, cloud sync/revision conflict/retry, separate new account, suspended access, mandatory manager MFA challenge and panel, mandatory enrollment.');
})().catch(e=>{console.error(e);process.exit(1)});
