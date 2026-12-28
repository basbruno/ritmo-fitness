/* Linked only into the Android assets, never the public browser version. */
window.mountRitmoAndroid=function(ctx){
  'use strict';
  const bridge=window.RitmoAndroid;if(!bridge||!ctx.owner)return;
  const root=document.getElementById('runDayTotals');
  if(!root)return;
  const panel=document.createElement('section');
  panel.className='card section stack';
  panel.setAttribute('aria-label','Monitor Android');
  panel.innerHTML='<div class="row"><h2>Monitor Android</h2><span class="tag">Nativo</span></div><p class="muted">GPS e passos durante a atividade, inclusive com a tela bloqueada. Este é o monitor principal do APK.</p><div class="track-total-grid"><div><small>Distância</small><strong id="androidKm">0,00 km</strong></div><div><small>Passos</small><strong id="androidSteps">—</strong></div><div><small>Tempo ativo</small><strong id="androidTime">00:00</strong></div><div><small>Ritmo</small><strong id="androidPace">—</strong></div></div><p id="androidStatus" role="status"></p><label>Modalidade<select id="androidKind"><option>Corrida leve</option><option>Caminhada</option><option>Corrida + caminhada</option><option>Corrida contínua</option></select></label><div class="buttonrow"><button class="btn" id="androidStart">Iniciar</button><button class="btn ghost" id="androidFinish" hidden>Finalizar</button></div><button class="btn full" id="androidSave" hidden>Registrar no histórico</button><button class="btn ghost full" id="androidDiscard" hidden>Limpar atividade do monitor</button><small>Permita localização precisa, atividade física e notificações. Se o pedômetro não estiver disponível, o Ritmo estima passos pelo acelerômetro. A contagem nativa pode levar até 10 segundos para atualizar. O percurso não é gravado; somente totais e parciais.</small>';
  root.after(panel);
  // Keep old drafts accessible but avoid presenting two competing live trackers.
  const legacy=[...document.querySelectorAll('#run .track-console,#run .sensor-panel,#run .track-route')];
  if(legacy.length){
    const details=document.createElement('details');details.className='card section';
    const summary=document.createElement('summary');summary.textContent='Monitor web e rascunhos antigos (somente com a tela aberta)';
    details.append(summary);panel.after(details);legacy.forEach(node=>details.append(node));
  }
  const el=id=>document.getElementById(id);
  const fmt=sec=>{sec=Math.floor(Math.max(0,sec));return Math.floor(sec/60).toString().padStart(2,'0')+':'+(sec%60).toString().padStart(2,'0')};
  let s={phase:'idle'};
  function read(){try{s=JSON.parse(bridge.snapshot(ctx.owner))||{};}catch{ s={phase:'unavailable'}; }return s;}
  function draw(){
    read();
    const phase=s.phase||'idle',running=phase==='running',paused=phase==='paused',finished=phase==='finished',blocked=phase==='another',starting=phase==='starting';
    const km=Number(s.meters||0)/1000,sec=Number(s.elapsedMs||0)/1000;
    el('androidKm').textContent=km.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' km';
    el('androidSteps').textContent=s.stepSeen?Number(s.steps||0).toLocaleString('pt-BR'):'—';
    el('androidTime').textContent=fmt(sec);
    el('androidPace').textContent=km>0&&sec>0?fmt(sec/km)+'/km':'—';
    el('androidStatus').textContent=s.error||s.notice||({idle:'Pronto para iniciar',starting:'Iniciando sensores…',running:'Em atividade · '+(s.gpsOn?(s.gpsSeen?'GPS ativo':'aguardando GPS'):'GPS indisponível')+' · '+(s.stepOn?(s.activeStepSource==='estimated'?'passos estimados pelo acelerômetro':s.stepSeen?'pedômetro ativo':'aguardando início do pedômetro'):'passos indisponíveis'),paused:'Pausado · retome ou finalize.',finished:'Finalizado. Registre e confira a sincronização antes de limpar.',another:'Há um monitor de outro perfil neste aparelho. Volte ao perfil original para revisar.',unavailable:'Monitor indisponível.'}[phase]||'');
    if(s.kind)el('androidKind').value=s.kind;
    el('androidKind').disabled=phase!=='idle';
    el('androidStart').hidden=finished||blocked;el('androidStart').disabled=starting||phase==='unavailable';
    el('androidStart').textContent=running?'Pausar':paused?'Continuar':'Iniciar';
    el('androidFinish').hidden=!(running||paused);
    el('androidSave').hidden=!finished;el('androidDiscard').hidden=!(finished||paused);
  }
  el('androidStart').onclick=()=>{
    read();
    if(s.phase==='running'){bridge.pause(ctx.owner);return;}
    if(ctx.isManualActive()){ctx.say('Pause o cronômetro web antes de iniciar o monitor Android.');return;}
    if(ctx.hasSymptoms()){ctx.say('Você informou sintomas. Não retome a atividade que os provocou sem avaliação.');return;}
    bridge.start(ctx.owner,el('androidKind').value);
  };
  el('androidFinish').onclick=()=>bridge.finish(ctx.owner);
  el('androidDiscard').onclick=()=>{if(confirm('Limpar o rascunho nativo? Os registros já salvos não serão excluídos.'))bridge.discard(ctx.owner);};
  el('androidSave').onclick=()=>{
    read();
    if(s.phase!=='finished'||!/^android-[a-f0-9-]{36}$/.test(s.id||'')||!/^\d{4}-\d{2}-\d{2}$/.test(s.date||''))return;
    const km=Math.round(Number(s.meters||0))/1000,seconds=Math.round(Number(s.elapsedMs||0)/1000),steps=s.stepSeen?Number(s.steps):null;
    if(!Number.isFinite(km)||km<0||km>200||!Number.isInteger(seconds)||seconds<1||seconds>86400||(steps!==null&&(!Number.isInteger(steps)||steps<0||steps>200000))||!(km>0||steps>0)){ctx.say('Sem distância ou passos válidos para registrar.');return;}
    ctx.saveRecord({id:s.id,type:'run',date:s.date,name:['Corrida leve','Caminhada','Corrida + caminhada','Corrida contínua'].includes(s.kind)?s.kind:'Corrida leve',km,seconds,steps,effort:'Não informado',rpe:null,created:Number(s.created)||Date.now(),distanceSource:s.gpsSeen?'gps':'unavailable',stepsSource:steps===null?'unavailable':s.stepSource==='estimated'?'sensor':'native',splits:Array.isArray(s.splits)?s.splits.filter(x=>Number.isFinite(x)&&x>0&&x<=86400).slice(0,Math.floor(km)):[]});
    el('androidStatus').textContent='Confira o histórico e a sincronização. A atividade fica aqui até você limpar.';
  };
  // Manual timer and Android monitor must not track at once.
  document.getElementById('startRun')?.addEventListener('click',event=>{
    read();if(['running','starting'].includes(s.phase)){event.stopImmediatePropagation();event.preventDefault();ctx.say('Pause ou finalize o monitor Android antes de usar o cronômetro web.');}
  },true);
  draw();setInterval(draw,1500);document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});
};
