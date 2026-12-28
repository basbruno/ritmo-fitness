/* Ritmo access layer. Static host + Supabase Auth/RLS; no password or admin secret in this file. */
(function () {
  'use strict';
  const config = window.RITMO_CONFIG || {};
  const $ = id => document.getElementById(id);
  const root = $('accessRoot'), app = $('ritmoApp');
  const localKey = 'ritmo-fit-v1';
  const storage = {
    read(key) { try { return sessionStorage.getItem(key); } catch { return null; } },
    write(key,value) { try { if(value==null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,value); } catch {} }
  };
  const esc = x => String(x ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sexes = ['Masculino','Feminino','Outro','Prefiro não informar'];
  const profileValid = p => p && Number.isInteger(p.age) && p.age>=18 && p.age<=110 && Number.isFinite(p.height) && p.height>=100 && p.height<=230 && Number.isFinite(p.weight) && p.weight>=30 && p.weight<=300 && Number.isFinite(p.waterGoal) && p.waterGoal>=500 && p.waterGoal<=4000;
  const emptyState = p=>({records:[],habits:{},draft:null,run:{elapsed:0,start:null},food:[],water:[],profile:p});
  const callbackParams = new URLSearchParams(location.hash.slice(1));
  const callbackKind = callbackParams.has('access_token') && ['invite','recovery'].includes(callbackParams.get('type')) ? callbackParams.get('type') : '';
  let callbackPassword = '', started=false, mode='', client=null, user=null, access=null, sync=null, routing=false, signingOut=false, boot=null;
  function validConfig(c){
    try {
      const url=new URL(c.supabaseUrl),key=String(c.publishableKey||'');
      if(url.protocol!=='https:'||!url.hostname.endsWith('.supabase.co')||url.username||url.password||url.pathname!=='/'||url.search||url.hash)return false;
      if(key.startsWith('sb_publishable_'))return key.length>20;
      if(key.startsWith('sb_secret_'))return false;
      const payload=JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      return payload.role==='anon';
    }catch{return false}
  }
  const configured=validConfig(config);
  const baseUrl=()=>location.origin+location.pathname;
  const redirect=kind=>baseUrl()+(kind?'?auth='+kind:'');
  function localData(){try{const s=JSON.parse(localStorage.getItem(localKey)||'null');return s&&Array.isArray(s.records)?s:null}catch{return null}}
  function note(message,type='info'){const el=$('authMessage');if(el){el.hidden=!message;el.textContent=message||'';el.dataset.type=type}}
  const safeMessage='Não foi possível concluir. Verifique a conexão e tente novamente.';
  function show(title,subtitle,html,{back=null}={}){
    root.hidden=false;root.classList.toggle('access-overlay',started);app.inert=true;if(!started)app.hidden=true;
    root.innerHTML='<div class="access-wrap"><header class="access-header"><div class="brand"><span class="mark">↗</span> ritmo<span style="color:#83a75c">.</span></div>'+(back?'<button class="iconbtn" id="authBack">← Voltar</button>':'')+'</header><div class="access-card"><h1>'+esc(title)+'</h1><p class="access-sub">'+esc(subtitle)+'</p><div id="authMessage" class="access-message" role="status" hidden></div>'+html+'</div></div>';
    if(back)$('authBack').onclick=back;
    root.scrollTop=0;
  }
  function close(){if(!started)return;root.hidden=true;root.innerHTML='';app.hidden=false;app.inert=false}
  function button(id,label,ghost=false){return '<button type="button" class="btn '+(ghost?'ghost ':'')+'full" id="'+id+'">'+esc(label)+'</button>'}
  function field(id,label,type,attrs=''){return '<label>'+esc(label)+'<input required id="'+id+'" type="'+type+'" '+attrs+'></label>'}
  function form(id,body,label){return '<form class="stack access-form" id="'+id+'">'+body+'<button class="btn full" type="submit">'+esc(label)+'</button></form>'}
  function bindForm(id,fn){const f=$(id);f.onsubmit=async e=>{e.preventDefault();if(f.dataset.busy)return;f.dataset.busy='1';const btn=f.querySelector('button[type=submit]');btn.disabled=true;note('Processando…');try{await fn()}catch(err){note(safeMessage,'error')}finally{delete f.dataset.busy;btn.disabled=false}}}
  function bind(id,fn){const el=$(id);if(el)el.onclick=fn}
  function updateHeader(message,type='info'){$('accountStatus').textContent=message;$('accountStatus').dataset.type=type}
  function loading(message='Verificando seu acesso…'){show('Sua conta Ritmo',message,'<div class="access-loader" aria-hidden="true"></div>')}
  function downloadLocal(){
    const state=localData();if(!state){note('Não há registros locais para exportar.');return}
    const blob=new Blob([JSON.stringify({format:'ritmo-v1',...state},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='ritmo-backup-local.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);note('Backup local exportado. Importe apenas na sua própria conta.','success');
  }
  class CloudSync {
    constructor(api,id,revision){this.api=api;this.id=id;this.revision=revision;this.pending=null;this.timer=null;this.inFlight=null;this.conflict=false;this.error=false}
    get outboxKey(){return 'ritmo-cloud-outbox-v1:'+this.id}
    persistPending(){
      try{
        if(this.pending)localStorage.setItem(this.outboxKey,JSON.stringify({revision:this.revision,pending:this.pending,conflict:this.conflict}));
        else localStorage.removeItem(this.outboxKey);
        return true;
      }catch{return false}
    }
    restore(remote){
      try{
        const saved=JSON.parse(localStorage.getItem(this.outboxKey)||'null');
        if(!saved||typeof saved.pending!=='string'||!Number.isSafeInteger(saved.revision))return null;
        const state=JSON.parse(saved.pending);
        if(!Array.isArray(state.records)||!profileValid(state.profile))return null;
        // A successful RPC may have been followed by termination before clearing the outbox.
        const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
        if(remote&&JSON.stringify(canonical(remote))===JSON.stringify(canonical(state))){this.persistPending();return null}
        this.pending=saved.pending;
        this.conflict=Boolean(saved.conflict)||saved.revision!==this.revision;
        if(this.conflict)this.revision=saved.revision;
        return state;
      }catch{return null}
    }
    queue(data){try{this.pending=JSON.stringify(data);const durable=this.persistPending();this.error=false;updateHeader(this.conflict?'Conflito · pendente':'Sincronizando…',this.conflict?'error':'info');clearTimeout(this.timer);if(!this.conflict)this.timer=setTimeout(()=>this.flush(),700);return durable}catch{updateHeader('Dados não sincronizados','error');return false}}
    async flush(){
      clearTimeout(this.timer);
      if(this.conflict)return false;
      if(this.inFlight)return this.inFlight;
      this.inFlight=(async()=>{
        while(this.pending){
          const sent=this.pending;let result;
          try{result=await this.api.rpc('ritmo_save_state',{p_expected:this.revision,p_data:JSON.parse(sent)})}
          catch{this.error=true;updateHeader('Sem conexão · pendente','error');return false}
          if(result.error||!result.data){this.error=true;updateHeader('Falha de sync · pendente','error');return false}
          if(result.data.conflict){this.conflict=true;this.persistPending();updateHeader('Conflito · exporte backup','error');return false}
          if(result.data.ok!==true||!Number.isSafeInteger(Number(result.data.revision))){this.error=true;updateHeader('Falha de sync · pendente','error');return false}
          this.revision=Number(result.data.revision);this.error=false;
          if(this.pending===sent)this.pending=null;
          this.persistPending();
        }
        updateHeader('Sincronizado','success');return true;
      })();
      try{return await this.inFlight}finally{this.inFlight=null}
    }
  }
  function openCore(initial,accountMode){
    if(started){location.reload();return}
    started=true;mode=accountMode?'account':'local';app.hidden=false;app.inert=false;root.hidden=true;root.innerHTML='';
    updateHeader(accountMode?(sync.conflict?'Conflito · pendente':sync.pending?'Sincronizando…':'Sincronizado'):'Local neste aparelho',accountMode?(sync.conflict?'error':sync.pending?'info':'success'):'info');
    boot({
      mode,
      initialState:initial,
      save(data){if(accountMode)return sync.queue(data);try{localStorage.setItem(localKey,JSON.stringify(data));return true}catch{return false}},
      accountEmail:accountMode?user.email:''
    });
    $('accountButton').onclick=showAccount;
    if(accountMode&&sync.pending&&!sync.conflict)sync.flush();
  }
  function profileForm(initial,onDone,isLocal){
    const p=initial?.profile||{};
    show('Seu perfil','Personalize sua experiência. O Ritmo é destinado a adultos e não prescreve dietas.',form('onboard',field('accessName','Nome','text','maxlength="80" autocomplete="given-name" value="'+esc(p.name||access?.display_name||'')+'"')+
    '<div class="inputrow">'+field('accessAge','Idade (anos)','number','min="18" max="110" step="1" value="'+esc(p.age??'')+'"')+field('accessHeight','Altura (cm)','number','min="100" max="230" step="1" value="'+esc(p.height??'')+'"')+'</div>'+
    '<div class="inputrow">'+field('accessWeight','Peso (kg)','number','min="30" max="300" step=".1" value="'+esc(p.weight??'')+'"')+'<label>Sexo (opcional)<select id="accessSex">'+sexes.map(s=>'<option '+(s===(p.sex||'Prefiro não informar')?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label></div>'+
    '<p class="access-small">Você pode editar esses dados depois. Eles não ficam visíveis no painel gestor.</p>','Salvar perfil e começar')+(localData()&&!isLocal?button('exportOld','Exportar registros antigos do aparelho',true):''),{back:isLocal?null:()=>logout()});
    bind('exportOld',downloadLocal);
    bindForm('onboard',async()=>{
      const profile={name:$('accessName').value.trim(),age:Number($('accessAge').value),height:Number($('accessHeight').value),weight:Number($('accessWeight').value),sex:$('accessSex').value,waterGoal:profileValid(p)?p.waterGoal:2500};
      if(!profile.name||!profileValid(profile)||!sexes.includes(profile.sex)){note('Revise os campos do perfil.','error');return}
      await onDone({...initial,...emptyState(profile),...(initial||{}),profile});
    });
  }
  function startLocal(){
    storage.write('ritmo-local-mode','1');
    if(started&&mode==='account'){note('Saia da conta antes de mudar para o modo local.','error');return}
    const saved=localData();
    if(saved&&profileValid(saved.profile)){openCore(saved,false);return}
    profileForm(saved,async initial=>{try{localStorage.setItem(localKey,JSON.stringify(initial))}catch{}openCore(initial,false)},true);
  }
  function login(){
    show('Bem-vindo ao Ritmo','Entre para sincronizar seus treinos e dados pessoais.',form('loginForm',field('authEmail','E-mail','email','autocomplete="email" maxlength="254"')+field('authPassword','Senha','password','autocomplete="current-password" minlength="8" maxlength="128"'),'Entrar')+
      '<div class="access-links"><button type="button" id="forgot">Esqueci a senha</button><button type="button" id="register">Criar conta</button></div><div class="access-divider"></div>'+button('localMode','Usar sem conta, neste aparelho',true)+'<p class="access-small">Seus dados locais não serão importados automaticamente para uma conta.</p>',{back:started?close:null});
    bind('register',register);bind('forgot',()=>forgot());bind('localMode',started?close:startLocal);
    bindForm('loginForm',async()=>{const {error}=await client.auth.signInWithPassword({email:$('authEmail').value.trim(),password:$('authPassword').value});if(error){note('Não foi possível entrar. Confira o e-mail, senha e confirmação do cadastro.','error');return}
      storage.write('ritmo-local-mode',null);if(started){location.reload();return}await routeAccount();
    });
  }
  function passwordFields(current=false){
    return (current?field('currentPassword','Senha atual','password','autocomplete="current-password" maxlength="128"'):'')+
      field('newPassword','Nova senha','password','autocomplete="new-password" minlength="12" maxlength="128"')+
      field('confirmPassword','Confirme a nova senha','password','autocomplete="new-password" minlength="12" maxlength="128"')+
      '<small>Use pelo menos 12 caracteres e uma senha exclusiva.</small>';
  }
  function register(){
    show('Crie sua conta','Use seu e-mail pessoal. Você confirmará o acesso antes de preencher o perfil.',form('registerForm',field('authName','Nome','text','maxlength="80" autocomplete="given-name"')+field('authEmail','E-mail','email','autocomplete="email" maxlength="254"')+passwordFields(),'Criar conta'),{back:login});
    bindForm('registerForm',async()=>{const p=$('newPassword').value;if(p!==$('confirmPassword').value||p.length<12){note('As senhas precisam ser iguais e ter pelo menos 12 caracteres.','error');return}
      const {data,error}=await client.auth.signUp({email:$('authEmail').value.trim(),password:p,options:{emailRedirectTo:redirect(''),data:{display_name:$('authName').value.trim()}}});
      if(error){note('Não foi possível iniciar o cadastro. Tente novamente ou use uma senha mais forte.','error');return}
      storage.write('ritmo-local-mode',null);
      if(data.session){if(started)location.reload();else await routeAccount();return}
      show('Confira seu e-mail','Caso o endereço permita um cadastro, você receberá a mensagem de confirmação. Verifique também o spam.',button('goLogin','Voltar para entrar'));bind('goLogin',login);
    });
  }
  function forgot(prefill=''){
    show('Recuperar senha','Enviaremos um link seguro para definir outra senha.',form('forgotForm',field('authEmail','E-mail','email','autocomplete="email" maxlength="254" value="'+esc(prefill)+'"'),'Enviar link de recuperação'),{back:started?showAccount:login});
    bindForm('forgotForm',async()=>{await client.auth.resetPasswordForEmail($('authEmail').value.trim(),{redirectTo:redirect('recovery')});show('Confira seu e-mail','Se existir uma conta para esse endereço, o serviço enviará um link de recuperação. Verifique também o spam.',button('forgotBack','Voltar'));bind('forgotBack',started?showAccount:login)});
  }
  function changePassword(recovery=false){
    show(recovery?'Defina sua senha':'Alterar senha','Utilize uma senha nova, exclusiva e com pelo menos 12 caracteres.',form('passwordForm',passwordFields(!recovery),'Salvar nova senha')+(!recovery?button('resetLink','Receber link por e-mail',true):''),{back:recovery?()=>logout():showAccount});
    bind('resetLink',()=>forgot(user?.email||''));
    bindForm('passwordForm',async()=>{const p=$('newPassword').value;if(p!==$('confirmPassword').value||p.length<12){note('As senhas não coincidem ou são curtas.','error');return}
      const body={password:p};if(!recovery)body.current_password=$('currentPassword').value;
      const {error}=await client.auth.updateUser(body);
      if(error){note('Não foi possível alterar. Confira a senha atual ou solicite um novo link de recuperação.','error');return}
      callbackPassword='';storage.write('ritmo-password-callback',null);
      show('Senha atualizada','Entre novamente com a nova senha para continuar.',button('passwordDone','Entrar novamente'));bind('passwordDone',()=>logout());
    });
  }
  async function listFactors(){
    const {data,error}=await client.auth.mfa.listFactors();if(error)throw error;
    return (data.all||data.totp||[]).filter(f=>f.factor_type==='totp'&&f.status==='verified');
  }
  function mfaChallenge(factors,next){
    show('Verificação em duas etapas','Abra o aplicativo autenticador e digite o código de seis dígitos.',form('challengeForm','<label>Autenticador<select id="factorId">'+factors.map((f,i)=>'<option value="'+esc(f.id)+'">'+esc(f.friendly_name||'Autenticador '+(i+1))+'</option>').join('')+'</select></label>'+field('mfaCode','Código de verificação','text','inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6"'),'Verificar'),{back:()=>logout()});
    bindForm('challengeForm',async()=>{const {error}=await client.auth.mfa.challengeAndVerify({factorId:$('factorId').value,code:$('mfaCode').value.trim()});if(error){note('Código inválido ou expirado. Tente o código atual.','error');return}await next()});
  }
  async function enrollMfa(forced=false){
    loading('Preparando o autenticador…');
    try{
      const existing=await client.auth.mfa.listFactors();
      if(existing.error)throw existing.error;
      for(const f of existing.data.all||[]){if(f.factor_type==='totp'&&f.status==='unverified')await client.auth.mfa.unenroll({factorId:f.id})}
      const {data,error}=await client.auth.mfa.enroll({factorType:'totp',friendlyName:'Ritmo',issuer:'Ritmo Fitness'});
      if(error)throw error;
      const cancel=async()=>{await client.auth.mfa.unenroll({factorId:data.id});if(forced)await logout();else showAccount()};
      show('Ativar autenticador',forced?'O acesso gestor exige MFA. Escaneie o QR Code em um aplicativo autenticador.':'Escaneie o QR Code em um aplicativo autenticador e confirme o código.', '<div class="access-qr"><img id="mfaQR" alt="QR Code para configurar autenticador"></div><details class="nutri-accordion"><summary>Configuração manual</summary><p class="access-small">Chave secreta — guarde apenas no autenticador.</p><code class="access-secret" id="mfaSecret"></code></details>'+form('mfaEnroll',field('mfaCode','Código atual','text','inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}"'),'Confirmar MFA')+button('cancelEnroll','Cancelar',true));
      let qr=data.totp.qr_code;
      if(typeof qr==='string'&&qr.trim().startsWith('<svg'))qr='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(qr);
      if(typeof qr==='string'&&qr.startsWith('data:image/'))$('mfaQR').src=qr;else $('mfaQR').hidden=true;
      $('mfaSecret').textContent=data.totp.secret;
      bind('cancelEnroll',cancel);
      bindForm('mfaEnroll',async()=>{const {error}=await client.auth.mfa.challengeAndVerify({factorId:data.id,code:$('mfaCode').value.trim()});if(error){note('Código inválido ou expirado. Confira o aplicativo autenticador.','error');return}
        if(started){await refreshAccess();showAccount();note('MFA ativado.','success')}else await routeAccount();
      });
    }catch{show('Não foi possível ativar MFA','Confira a conexão e a configuração de autenticação TOTP no projeto.',button('retryEnroll','Tentar novamente')+button('abortEnroll','Voltar',true));bind('retryEnroll',()=>enrollMfa(forced));bind('abortEnroll',forced?logout:showAccount)}
  }
  async function refreshAccess(){
    const {data,error}=await client.rpc('ritmo_access_status');
    if(error||!data||!data.role)throw new Error('access status unavailable');
    access=data;return data;
  }
  async function routeAccount(){
    if(routing)return;routing=true;
    try{
      loading();
      const result=await client.auth.getUser();
      if(result.error||!result.data.user){login();return}
      user=result.data.user;
      await refreshAccess();
      if(!access.enabled){show('Acesso suspenso','Entre em contato com o gestor do Ritmo.',button('blockedLogout','Sair'));bind('blockedLogout',logout);return}
      if(!access.confirmed){show('Confirme seu e-mail','Abra a mensagem de confirmação antes de acessar o aplicativo.',button('unconfirmedOut','Voltar'));bind('unconfirmedOut',logout);return}
      const factors=await listFactors();
      if(access.aal!=='aal2'&&factors.length){mfaChallenge(factors,routeAccount);return}
      if(access.mfa_required&&access.aal!=='aal2'){
        if(access.role==='manager'&&!factors.length){routing=false;await enrollMfa(true);return}
        show('Verificação adicional necessária','Não há um autenticador TOTP disponível neste acesso. Procure o administrador do serviço.',button('mfaOut','Sair'));bind('mfaOut',logout);return;
      }
      if(callbackPassword){changePassword(true);return}
      const {data:allowed,error:checkError}=await client.rpc('ritmo_can_access');
      if(checkError||allowed!==true)throw new Error('access denied');
      const {data,error}=await client.from('ritmo_user_state').select('data,revision').eq('user_id',user.id).maybeSingle();
      if(error)throw error;
      sync=new CloudSync(client,user.id,Number(data?.revision||0));
      const initial=sync.restore(data?.data)||data?.data||null;
      if(!initial||!profileValid(initial.profile)){
        profileForm(initial,async state=>{sync.queue(state);if(!await sync.flush()){note('Não foi possível salvar o perfil na nuvem. Tente novamente.','error');return}openCore(state,true)},false);
      }else openCore(initial,true);
    }catch{show('Acesso indisponível','Não foi possível validar sua conta ou o banco. Nenhum dado local foi alterado.',button('retryAccess','Tentar novamente')+button('accessLogout','Sair',true));bind('retryAccess',routeAccount);bind('accessLogout',logout)}
    finally{routing=false}
  }
  async function logout(){
    if(signingOut)return;signingOut=true;
    try{
      if(sync?.pending&&!await sync.flush()&&!confirm('Existem alterações que não foram sincronizadas. Elas serão mantidas neste aparelho para a mesma conta se o armazenamento estiver disponível. Exporte um backup antes de sair. Deseja sair?'))return;
      if(client){const {error}=await client.auth.signOut({scope:'local'});if(error){note('Não foi possível sair com segurança. Tente novamente.','error');return}}
      storage.write('ritmo-local-mode',null);storage.write('ritmo-password-callback',null);
      location.replace(baseUrl());
    }finally{signingOut=false}
  }
  async function showAccount(){
    if(mode==='local'){
      show('Sua conta','Modo local: os registros ficam neste navegador, sem senha nem sincronização.', '<div class="access-state"><b>'+(configured?'Conta online disponível':'Login online ainda não ativado')+'</b><p>'+ (configured?'Cadastre uma conta para sincronizar seus próprios dados.':'Configure o projeto Supabase para habilitar e-mail, senha e MFA. O modo local permanece funcional.')+'</p></div>'+ (configured?button('onlineLogin','Entrar ou criar conta'):'<a class="btn ghost full" href="https://github.com/basbruno/ritmo-fitness/blob/main/ACESSO.md" target="_blank" rel="noopener noreferrer">Guia de ativação</a>')+button('exportLocal','Exportar meus dados locais',true),{back:close});
      bind('onlineLogin',client?login:()=>location.reload());bind('exportLocal',downloadLocal);return;
    }
    show('Minha conta','Gerencie sua identidade, segurança e sincronização.', '<div class="access-state"><small>E-mail</small><b>'+esc(user?.email)+'</b><p>'+ (access?.role==='manager'?'Gestor':'Usuário')+' · '+(access?.aal==='aal2'?'MFA verificado':'Senha verificada')+'</p></div><div class="access-state"><b>Sincronização</b><p id="syncDetails">'+(sync?.conflict?'Conflito entre dispositivos. Exporte seus dados antes de recarregar.':sync?.pending?'Alterações pendentes na nuvem.':'Seus dados estão sincronizados.')+'</p></div>'+button('syncRetry','Sincronizar agora',true)+(sync?.conflict?button('syncReload','Recarregar versão da nuvem',true):'')+button('editMyProfile','Editar perfil pessoal',true)+button('editPassword','Alterar senha',true)+button('mfaSettings','Segurança em duas etapas',true)+(access?.role==='manager'?button('managerOpen','Painel gestor'):'')+(localData()?button('exportLocal','Exportar registros do modo local',true):'')+button('accountLogout','Sair da conta',true)+'<p class="access-small">Os dados de treino, alimentação e perfil não são mostrados aos gestores. Para importar registros antigos, use o backup no menu Progresso.</p>',{back:close});
    bind('syncRetry',async()=>{const ok=await sync.flush();note(ok?'Dados sincronizados.':'Não foi possível sincronizar. Exporte um backup antes de sair.',ok?'success':'error')});
    bind('syncReload',()=>{if(confirm('Exporte um backup primeiro. Recarregar descartará as alterações pendentes deste aparelho. Continuar?')){sync.pending=null;if(sync.persistPending())location.reload();else note('Não foi possível limpar os dados pendentes.','error')}});
    bind('editMyProfile',()=>{close();$('editProfile').click()});bind('editPassword',()=>changePassword());bind('mfaSettings',mfaSettings);bind('managerOpen',manager);bind('exportLocal',downloadLocal);bind('accountLogout',logout);
  }
  async function mfaSettings(){
    try{const factors=await listFactors();show('Segurança em duas etapas',factors.length?'Você tem um autenticador TOTP verificado. O acesso aos dados exige seu segundo fator.':'Proteja sua conta com um aplicativo autenticador.',factors.length?'<div class="access-state"><b>MFA ativo ✓</b><p>'+factors.length+' autenticador(es) verificado(s). Guarde acesso ao aplicativo. Em caso de perda, solicite recuperação ao administrador do projeto.</p></div>':button('mfaEnable','Configurar autenticador'),{back:showAccount});bind('mfaEnable',()=>enrollMfa(false))}
    catch{note(safeMessage,'error')}
  }
  async function manager(search='',offset=0){
    show('Painel gestor','Administração de acessos. Informações de saúde e senhas permanecem privadas.','<div class="access-state"><b id="managerStatus">Verificando autorização…</b></div>',{back:showAccount});
    try{
      const {data:allowed,error:permissionError}=await client.rpc('ritmo_is_manager');if(permissionError||allowed!==true)throw new Error('denied');
      const {data,error}=await client.rpc('ritmo_manager_list',{p_search:search,p_offset:offset});if(error)throw error;
      const rows=Array.isArray(data)?data:[];
      show('Painel gestor','Contas cadastradas · acesso protegido por MFA.', '<form id="managerSearch" class="access-search"><input id="managerQuery" aria-label="Buscar usuário" placeholder="Nome ou e-mail" maxlength="100" value="'+esc(search)+'"><button class="btn" type="submit">Buscar</button></form><div class="access-admin-grid"><div><strong>'+rows.length+'</strong><small>Contas nesta página</small></div><div><strong>'+rows.filter(x=>x.enabled).length+'</strong><small>Ativas</small></div><div><strong>'+rows.filter(x=>x.mfa_verified).length+'</strong><small>Com MFA</small></div></div>'+(config.inviteEnabled?button('inviteOpen','Convidar usuário'):'<p class="access-small">Cadastros podem ser criados na tela de acesso. Convites pelo gestor dependem da ativação da função de e-mail.</p>')+
        '<div class="access-users">'+(rows.length?rows.map((r,i)=>'<article><div class="access-user-title"><b>'+esc(r.display_name||r.email||'Usuário')+'</b><span class="tag">'+esc(r.role==='manager'?'Gestor':r.enabled?'Ativo':'Suspenso')+'</span></div><small>'+esc(r.email||'Sem e-mail')+'</small><div class="access-user-meta"><span>MFA: '+(r.mfa_verified?'ativo':'não configurado')+'</span><span>Cadastro: '+esc(new Date(r.created_at).toLocaleDateString('pt-BR'))+'</span></div>'+(r.role==='member'?'<button type="button" class="btn ghost full" data-admin-row="'+i+'">'+(r.enabled?'Suspender acesso':'Reativar acesso')+'</button>':'')+'</article>').join(''):'<p class="access-small">Nenhuma conta encontrada.</p>')+'</div><div class="buttonrow">'+(offset?button('adminPrev','Anterior',true):'')+(rows.length===50?button('adminNext','Próxima',true):'')+'</div>',{back:showAccount});
      $('managerSearch').onsubmit=e=>{e.preventDefault();manager($('managerQuery').value.trim(),0)};
      bind('adminPrev',()=>manager(search,Math.max(0,offset-50)));bind('adminNext',()=>manager(search,offset+50));bind('inviteOpen',inviteUser);
      root.querySelectorAll('[data-admin-row]').forEach(b=>b.onclick=async()=>{const r=rows[Number(b.dataset.adminRow)];if(!r||!confirm((r.enabled?'Suspender':'Reativar')+' o acesso desta conta?'))return;b.disabled=true;const {error}=await client.rpc('ritmo_manager_set_enabled',{p_target:r.user_id,p_enabled:!r.enabled});if(error){note('Não foi possível atualizar o acesso.','error');b.disabled=false;return}await manager(search,offset);note('Acesso atualizado.','success')});
    }catch{show('Painel indisponível','Somente gestores ativos com MFA verificado podem acessar este painel.',button('managerBack','Voltar à conta'));bind('managerBack',showAccount)}
  }
  function inviteUser(){
    show('Convidar usuário','O convidado recebe um link por e-mail e define a própria senha.',form('inviteForm',field('inviteName','Nome','text','maxlength="80"')+field('inviteEmail','E-mail','email','maxlength="254"'),'Enviar convite'),{back:()=>manager()});
    bindForm('inviteForm',async()=>{const {data,error}=await client.functions.invoke('ritmo-invite',{body:{name:$('inviteName').value.trim(),email:$('inviteEmail').value.trim()}});if(error||data?.ok!==true){note('Convite não enviado. Confira a função e a configuração de e-mail.','error');return}await manager();note('Convite enviado.','success')});
  }
  async function loadSdk(){
    if(window.supabase?.createClient)return;
    await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0';script.onload=resolve;script.onerror=reject;document.head.append(script)});
  }
  async function init(){
    boot=window.bootRitmo;
    if(typeof boot!=='function'){show('Erro ao iniciar','Atualize a página para carregar a versão completa.',button('reloadApp','Recarregar'));bind('reloadApp',()=>location.reload());return}
    if(!configured){startLocal();return}
    loading();
    try{
      await loadSdk();
      client=window.supabase.createClient(config.supabaseUrl,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:sessionStorage,flowType:'implicit',storageKey:'ritmo-auth-v1'}});
      client.auth.onAuthStateChange((event,session)=>{
        if(event==='PASSWORD_RECOVERY'){callbackPassword='recovery';storage.write('ritmo-password-callback','recovery')}
        if(event==='SIGNED_OUT'&&started&&mode==='account'&&!signingOut)setTimeout(()=>location.replace(baseUrl()),0);
        if(event==='SIGNED_IN'&&started&&mode==='account'&&user&&session?.user?.id!==user.id)setTimeout(()=>location.replace(baseUrl()),0);
      });
      const {data,error}=await client.auth.getSession();
      if(error)throw error;
      if(data.session){if(callbackKind&&callbackParams.get('access_token')===data.session.access_token){callbackPassword=callbackKind;storage.write('ritmo-password-callback',callbackKind)}callbackPassword=callbackPassword||storage.read('ritmo-password-callback')||'';storage.write('ritmo-local-mode',null);await routeAccount()}
      else if(storage.read('ritmo-local-mode')==='1'){startLocal()}
      else{storage.write('ritmo-password-callback',null);login()}
    }catch{show('Login temporariamente indisponível','Verifique a conexão ou continue apenas com registros locais.',button('tryAgain','Tentar novamente')+button('localFallback','Usar modo local',true));bind('tryAgain',()=>location.reload());bind('localFallback',startLocal)}
  }
  window.addEventListener('online',()=>{if(sync?.pending&&!sync.conflict)sync.flush()});
  document.addEventListener('visibilitychange',()=>{if(sync?.pending&&!sync.conflict)sync.flush()});
  window.addEventListener('pagehide',()=>{if(sync?.pending&&!sync.conflict)sync.flush()});
  window.addEventListener('beforeunload',e=>{if(sync?.pending){e.preventDefault();e.returnValue=''}});
  window.RitmoAccess = {init,validConfig,profileValid,CloudSync};
  init();
})();
