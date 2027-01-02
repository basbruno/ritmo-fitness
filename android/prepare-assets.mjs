import {readdirSync,readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'..'),out=resolve(process.argv[2]);
mkdirSync(join(out,'demos'),{recursive:true});
const demos=readdirSync(join(root,'demos')).filter(n=>/^[a-z]+\.(jpg|mp4)$/.test(n)&&!new Set('marchkick jogplace highknees heelmarch heelrun jackjump lateralreach skaterstep skaterhop shadowjab shadowupper squatpunch squatreach kneepunch stepforward floorclimb wallclimb shufflestep squatknee recoverstep'.split(' ')).has(n.split('.')[0]));
for(const file of demos)copyFileSync(join(root,'demos',file),join(out,'demos',file));
const read=name=>readFileSync(join(root,name),'utf8');
const write=(name,content)=>writeFileSync(join(out,name),content);
const replace=(s,from,to)=>{if(!s.includes(from))throw new Error('Ritmo web mudou; revise a integração: '+from.slice(0,80));return s.replace(from,to)};
for(const f of ['activity.js','access.css','auth-config.js','running.js','run-style.css'])copyFileSync(join(root,f),join(out,f));
copyFileSync(join(here,'vendor/supabase.js'),join(out,'supabase.js'));
copyFileSync(join(here,'native-panel.js'),join(out,'native-panel.js'));
let html=read('index.html');
html=replace(html,"script-src 'self' https://cdn.jsdelivr.net","script-src 'self'");
html=replace(html,'<script src="ritmo-core.js" defer></script>','<script src="native-panel.js" defer></script>\n<script src="ritmo-core.js" defer></script>');
html=replace(html,'</style>','#run [hidden]{display:none!important}</style>');
write('index.html',html);
let auth=read('access.js');
// The authorized email callback remains the already configured public HTTPS website.
// Account confirmation/password reset happen there; return to Android and sign in.
auth=replace(auth,"const redirect=kind=>baseUrl()+(kind?'?auth='+kind:'');","const redirect=kind=>'https://basbruno.github.io/ritmo-fitness/'+(kind?'?auth='+kind:'');");
auth=replace(auth,"script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0'","script.src='supabase.js'");
auth=replace(auth,"accountEmail:accountMode?user.email:''","accountEmail:accountMode?user.email:'',accountId:accountMode?user.id:''");
auth=replace(auth,"const blob=new Blob([JSON.stringify({format:'ritmo-v1',...state},null,2)]","if(window.RitmoAndroid){window.RitmoAndroid.exportBackup('ritmo-backup-local.json',JSON.stringify({format:'ritmo-v1',...state},null,2));return;}const blob=new Blob([JSON.stringify({format:'ritmo-v1',...state},null,2)]");
write('access.js',auth);
let core=read('ritmo-core.js');
core=replace(core,"loadRun(runDay);setInterval(runTick,500);","loadRun(runDay);setInterval(runTick,500);\nwindow.mountRitmoAndroid?.({owner:accessContext.mode==='account'?'account:'+accessContext.accountId:'local',isManualActive:runActive,kind:()=>$('runKind').value,hasSymptoms:()=>coachSettings(dateKey()).symptoms==='yes',records:()=>state.records,goals:()=>state.runGoals,saveGoals(goals){state.runGoals=goals;persist('Metas salvas!');},saveRecord(record){if(!state.records.some(r=>r.id===record.id))state.records.push(record);const ok=save();renderHome();renderHistory();say(ok?'Atividade registrada. Confira a sincronização.':'Registro pendente. Exporte o backup e tente novamente.');return ok;},say});");
// Reuse the native document picker for user-initiated exports.
core=replace(core,"$('exportBtn').onclick=()=>{let blob=new Blob([JSON.stringify(","$('exportBtn').onclick=()=>{if(window.RitmoAndroid){window.RitmoAndroid.exportBackup('ritmo-backup.json',JSON.stringify({format:'ritmo-v1',...state},null,2));return;}let blob=new Blob([JSON.stringify(");
// Native measurement provenance, while using the existing history schema.
write('ritmo-core.js',core);
