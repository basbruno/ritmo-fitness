const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html=source('index.html');
const core=source('ritmo-core.js'),auth=source('access.js');
const delay=()=>new Promise(r=>setImmediate(r));
function harness({legacy=null,config={},fake=null,realCore=false}={}){
 const nodes=new Map(),events={},local={},session={},saves=[],booted=[];
 if(legacy)local['ritmo-fit-v1']=JSON.stringify(legacy);
 class Node{
  constructor(id){this.id=id;this.value='';this.hidden=false;this.style={};this.dataset={};this.children=[];this.isConnected=true;this._text='';this._html='';this.classList={toggle(){},add(){},remove(){}}}
  set innerHTML(s){this._html=s;parse(s);if(this.id==='mealList')this.children=Array.from({length:6},()=>new Node('mealCard'))}
  get innerHTML(){return this._html}
  set textContent(s){this._text=s}get textContent(){return this._text}
  insertAdjacentHTML(p,s){this._html+=s;parse(s)}
  querySelectorAll(q){if(q==='[data-rpe]')return Array.from({length:10},(_,i)=>({dataset:{rpe:String(i+1)},setAttribute(){}}));if(q==='[data-rest-seconds]')return [60,90,120].map(n=>({dataset:{restSeconds:String(n)},setAttribute(){}}));return []}
  querySelector(q){if(q==='button[type=submit]')return new Node('submit');return null}
  addEventListener(){}setAttribute(){}focus(){}scrollIntoView(){}closest(){return null}click(){return this.onclick?.()}
 }
 function parse(s){for(const m of String(s).matchAll(/<([a-zA-Z0-9]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const [,tag,attrs,id]=m;let n=nodes.get(id)||new Node(id);let v=attrs.match(/\bvalue="([^"]*)"/);if(v)n.value=v[1];if(/\bhidden\b/.test(attrs))n.hidden=true;nodes.set(id,n)}}
 parse(html);
 const hero=new Node('hero'),canvas=new Node('heroCanvas');canvas.dataset.anim='run';canvas.closest=()=>hero;
 const document={getElementById:id=>nodes.get(id)||null,querySelector:q=>q==='.hero canvas'?canvas:null,querySelectorAll:q=>q==='.page'?['home','train','run','history','nutrition'].map(id=>nodes.get(id)):[],body:new Node('body'),head:new Node('head'),hidden:false,documentElement:{clientWidth:390,clientHeight:844},addEventListener:(k,fn)=>(events[k]??=[]).push(fn),activeElement:null};
 const store=o=>({getItem:k=>o[k]??null,setItem:(k,v)=>o[k]=String(v),removeItem:k=>delete o[k]});
 const context={document,location:{origin:'https://basbruno.github.io',pathname:'/ritmo-fitness/',hash:'',reload(){},replace(){}},localStorage:store(local),sessionStorage:store(session),URL,URLSearchParams,Blob,Date,atob,console,matchMedia:()=>({matches:false}),requestAnimationFrame:()=>1,cancelAnimationFrame(){},setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){},confirm:()=>true,devicePixelRatio:1,navigator:{},scrollTo(){},addEventListener(){},RITMO_CONFIG:config,supabase:fake?{createClient:()=>fake}:null};
 context.window=context;vm.createContext(context);
 if(realCore){vm.runInContext(core,context);const original=context.bootRitmo;context.bootRitmo=c=>{booted.push(c);const old=c.save;c.save=state=>{saves.push(JSON.parse(JSON.stringify(state)));return old(state)};original(c)}}
 else context.bootRitmo=c=>{booted.push(c)};
 vm.runInContext(auth,context);
 return {context,nodes,local,session,saves,booted,get:id=>nodes.get(id),exec:s=>vm.runInContext(s,context)};
}
const p={name:'Teste Local',age:31,height:175,weight:80,sex:'Masculino',waterGoal:2500};
const legacy={records:[],profile:p,habits:{},food:[],water:[]};
(async()=>{
 // Real core initializes from the old guest state and never needs an online project.
 const local=harness({legacy,realCore:true});await delay();
 assert.equal(local.booted.length,1);assert.equal(local.booted[0].mode,'local');
 assert.equal(local.get('accountStatus').textContent,'Local neste aparelho');
 assert.match(local.get('coachHome').innerHTML,/Coach Ritmo/);assert.match(local.get('profileLine').innerHTML,/Teste Local/);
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
