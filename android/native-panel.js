/* Android-specific activity console. The native foreground service owns measurement. */
window.mountRitmoAndroid=function(ctx){
 'use strict';
 const bridge=window.RitmoAndroid,Run=window.RitmoRun;if(!bridge||!Run||!ctx.owner)return;
 const root=document.getElementById('runDayTotals');if(!root)return;
 const panel=document.createElement('section');panel.className='run-shell section';panel.setAttribute('aria-label','Corrida e caminhada ao vivo');
 panel.innerHTML=`<div class="run-heading"><h2>Seu percurso</h2><span class="run-chip" id="androidPhase">PRONTO</span></div>
 <div class="run-map"><canvas id="androidRoute" width="640" height="360" role="img" aria-label="Traçado GPS em tempo real"></canvas><small class="run-map-caption">TRAÇADO GPS · OFFLINE</small></div>
 <div class="run-hero-metric"><small>Distância</small><div><strong id="androidKm">0,00</strong><span>km</span></div></div>
 <div class="run-live-grid"><div><small>Tempo ativo</small><strong id="androidTime">00:00</strong></div><div><small>Ritmo médio · min/km</small><strong id="androidPace">—</strong></div><div><small>Passos</small><strong id="androidSteps">—</strong></div><div><small>Cadência média · p/min</small><strong id="androidCadence">—</strong></div><div><small>Velocidade atual · km/h</small><strong id="androidSpeed">—</strong></div><div><small>Velocidade média · km/h</small><strong id="androidMeanSpeed">—</strong></div></div>
 <p class="run-status" id="androidStatus" role="status"></p>
 <div id="androidSettings" class="stack"><label>Modalidade<select id="androidKind"><option>Corrida leve</option><option>Caminhada</option><option>Corrida + caminhada</option><option>Corrida contínua</option></select></label>
 <label class="run-pref"><input type="checkbox" id="androidAutoPause"> Pausa automática por GPS</label><label class="run-pref"><input type="checkbox" id="androidVoice"> Aviso por voz a cada km</label></div>
 <div class="run-controls"><button class="run-primary" id="androidStart">Iniciar atividade</button><button class="run-secondary" id="androidFinish" hidden>Finalizar</button></div>
 <div id="androidSplits" class="run-split-list" hidden></div>
 <div id="androidReview" class="stack" hidden><h3>Resumo da atividade</h3><label>Esforço percebido<select id="androidEffort"><option>Não informado</option><option>Leve</option><option>Moderado</option><option>Intenso</option></select></label>
 <label class="run-pref"><input type="checkbox" id="androidKeepRoute"> <span>Salvar o percurso no histórico <small style="display:block">Inclui coordenadas no backup e, com conta conectada, no seu histórico privado na nuvem.</small></span></label>
 <button class="run-primary btn full" id="androidSave">Registrar atividade</button></div>
 <button class="run-secondary btn full" id="androidDiscard" hidden>Limpar rascunho do monitor</button>
 <small>O monitor usa os sensores Android mesmo com a tela bloqueada. O traçado funciona sem internet e não exibe ruas.</small>`;
 root.before(panel);
 const dashboard=document.createElement('section');dashboard.className='card section stack';
 dashboard.innerHTML='<div class="row"><h2>Meu ritmo</h2><small>Corrida e caminhada</small></div><div id="androidDashboard" class="run-dashboard"></div><details><summary>Editar metas de distância</summary><form id="androidGoals" class="stack" style="margin-top:10px"><div class="inputrow"><label>Semana (km)<input id="androidWeek" type="number" min="1" max="200" step="0.5" required></label><label>Mês (km)<input id="androidMonth" type="number" min="1" max="800" step="0.5" required></label></div><button class="btn ghost full" type="submit">Salvar metas</button></form></details>';
 root.after(dashboard);
 const legacy=[...document.querySelectorAll('#run .track-console,#run .sensor-panel,#run .track-route')];
 if(legacy.length){const details=document.createElement('details');details.className='card section';const summary=document.createElement('summary');summary.textContent='Monitor web e rascunhos antigos · tela aberta';details.append(summary);dashboard.after(details);legacy.forEach(node=>details.append(node));}
 const el=id=>document.getElementById(id);
 const fmt=n=>{n=Math.floor(Math.max(0,n));return n>=3600?Math.floor(n/3600)+':'+String(Math.floor(n%3600/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'):String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};
 const dec=(n,d=1)=>n.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
 let s={phase:'idle'},lastMap='',lastDash='',lastPhase='',savedId='';
 function read(){try{s=JSON.parse(bridge.snapshot(ctx.owner))||{};}catch{s={phase:'unavailable'}}return s}
 function updateDashboard(force=false){
  const records=ctx.records(),goals=Run.cleanGoals(ctx.goals());
  const key=JSON.stringify([records.filter(r=>r?.type==='run').map(r=>[r.id,r.date,r.km,r.seconds,r.name]),goals,new Date().toDateString()]);
  if(!force&&key===lastDash)return;lastDash=key;Run.dashboard(el('androidDashboard'),records,goals);
  el('androidWeek').value=goals.week;el('androidMonth').value=goals.month;
 }
 el('androidGoals').onsubmit=e=>{e.preventDefault();const week=Number(el('androidWeek').value),month=Number(el('androidMonth').value);ctx.saveGoals(Run.cleanGoals({week,month}));updateDashboard(true)};
 function draw(){
  read();
  const phase=s.phase||'idle',running=phase==='running',paused=phase==='paused',finished=phase==='finished',blocked=phase==='another',starting=phase==='starting',idle=phase==='idle';
  const km=Number(s.meters||0)/1000,sec=Number(s.elapsedMs||0)/1000,steps=s.stepSeen?Number(s.steps||0):null;
  el('androidKm').textContent=dec(km,2);el('androidTime').textContent=fmt(sec);
  el('androidPace').textContent=km>0&&sec>0?fmt(sec/km):'—';el('androidSteps').textContent=steps===null?'—':steps.toLocaleString('pt-BR');
  el('androidCadence').textContent=steps!==null&&sec>0?String(Math.round(steps*60/sec)):'—';
  el('androidSpeed').textContent=running&&s.gpsSeen&&!s.autoPaused?dec(Number(s.speedMps||0)*3.6):'—';
  el('androidMeanSpeed').textContent=sec>0&&km>0?dec(km*3600/sec):'—';
  el('androidPhase').textContent=running?(s.autoPaused?'PAUSA AUTO':'EM ATIVIDADE'):({idle:'PRONTO',paused:'PAUSADO',finished:'FINALIZADO',starting:'INICIANDO',another:'OUTRO PERFIL',unavailable:'INDISPONÍVEL'}[phase]||'');
  el('androidStatus').textContent=s.error||s.notice||({idle:'Escolha a atividade e toque em iniciar.',starting:'Iniciando sensores…',running:(s.autoPaused?'Aguardando movimento para retomar':'GPS '+(s.gpsOn?(s.gpsSeen?'ativo':'aguardando sinal'):'indisponível'))+' · '+(s.stepOn?(s.activeStepSource==='estimated'?'passos estimados':s.stepSeen?'pedômetro ativo':'aguardando pedômetro'):'passos indisponíveis')+(s.voiceEnabled&&!s.voiceReady?' · voz aguardando ou indisponível':''),paused:'Retome ou finalize a sessão.',finished:savedId===s.id?'Atividade registrada. Confira a sincronização antes de limpar.':'Revise o esforço e salve a atividade.',another:'Volte ao perfil que iniciou a atividade.',unavailable:'Monitor indisponível.'}[phase]||'');
  if(s.kind)el('androidKind').value=s.kind;
  el('androidSettings').hidden=!idle;el('androidStart').hidden=finished||blocked;
  el('androidStart').disabled=starting||phase==='unavailable';el('androidStart').textContent=running?'Pausar':paused?'Continuar':'Iniciar atividade';
  el('androidFinish').hidden=!(running||paused);el('androidReview').hidden=!finished;
  el('androidSave').disabled=savedId===s.id;el('androidDiscard').hidden=!(finished||paused);
  el('androidDiscard').textContent=savedId===s.id?'Nova atividade · limpar rascunho':'Limpar rascunho do monitor';
  if(phase!==lastPhase&&finished){el('androidKeepRoute').checked=false;el('androidEffort').value='Não informado'}
  el('androidKeepRoute').disabled=!Array.isArray(s.route)||s.route.length<2;
  lastPhase=phase;
  const route=Run.cleanRoute(s.route,900),mapKey=JSON.stringify(route);
  if(mapKey!==lastMap){Run.drawRoute(el('androidRoute'),route);lastMap=mapKey}
  const splits=Array.isArray(s.splits)?s.splits.filter(n=>Number.isFinite(n)&&n>0&&n<86400).slice(0,200):[];
  el('androidSplits').hidden=!splits.length;
  if(splits.length){const max=Math.max(...splits);el('androidSplits').innerHTML='<h3>Parciais por km</h3>'+splits.map((v,i)=>'<div class="run-split-row"><span>km '+(i+1)+'</span><i style="width:'+Math.max(5,v/max*100)+'%"></i><b>'+fmt(v)+'</b></div>').join('')}
  updateDashboard();
 }
 el('androidStart').onclick=()=>{
  read();if(s.phase==='running'){bridge.pause(ctx.owner);return}
  if(ctx.isManualActive()){ctx.say('Pause o cronômetro web antes de iniciar.');return}
  if(ctx.hasSymptoms()){ctx.say('Você informou sintomas. Não retome a atividade que os provocou sem avaliação.');return}
  bridge.start(ctx.owner,el('androidKind').value,el('androidAutoPause').checked,el('androidVoice').checked);
 };
 el('androidFinish').onclick=()=>bridge.finish(ctx.owner);
 el('androidDiscard').onclick=()=>{if(confirm('Limpar o rascunho nativo? Registros já salvos permanecem no histórico.'))bridge.discard(ctx.owner)};
 el('androidSave').onclick=()=>{
  read();if(s.phase!=='finished'||!/^android-[a-f0-9-]{36}$/.test(s.id||'')||!/^\d{4}-\d{2}-\d{2}$/.test(s.date||''))return;
  const km=Math.round(Number(s.meters||0))/1000,seconds=Math.round(Number(s.elapsedMs||0)/1000),steps=s.stepSeen?Number(s.steps):null;
  if(!Number.isFinite(km)||km<0||km>200||!Number.isInteger(seconds)||seconds<1||seconds>86400||(steps!==null&&(!Number.isInteger(steps)||steps<0||steps>200000))||!(km>0||steps>0)){ctx.say('Sem distância ou passos válidos para registrar.');return}
  const record={id:s.id,type:'run',date:s.date,name:['Corrida leve','Caminhada','Corrida + caminhada','Corrida contínua'].includes(s.kind)?s.kind:'Corrida leve',km,seconds,steps,effort:el('androidEffort').value,rpe:null,created:Number(s.created)||Date.now(),distanceSource:s.gpsSeen?'gps':'unavailable',stepsSource:steps===null?'unavailable':s.stepSource==='estimated'?'sensor':'native',splits:Array.isArray(s.splits)?s.splits.filter(x=>Number.isFinite(x)&&x>0&&x<=86400).slice(0,Math.floor(km)):[]};
  if(el('androidKeepRoute').checked){const route=Run.cleanRoute(s.route);if(route.length>=2)record.route=route}
  if(ctx.saveRecord(record))savedId=s.id;draw();
 };
 document.getElementById('startRun')?.addEventListener('click',event=>{read();if(['running','starting','paused'].includes(s.phase)){event.stopImmediatePropagation();event.preventDefault();ctx.say('Finalize o monitor Android antes de usar o cronômetro web.')}},true);
 draw();setInterval(()=>{if(!document.hidden&&!document.getElementById('run').hidden)draw()},1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});
};
