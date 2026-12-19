// Supabase JS v2. Nenhuma consulta usa as tabelas de Tormenta.
const Cloud=(()=>{
 const config=window.RED_SUPABASE
 const configured=!!(config?.url && config.publishableKey?.startsWith('sb_publishable_'))
 let client,user,channel,timer,waiting=false,running=false,again=false,generation=0,status='',selected='',mesas=[],active=[],conflicts=new Map()
 let visibleScenes={},shownConflicts=[]
 const label=()=>user?'Conta':'Entrar'
 const uid=()=>user?.id
 const msg=e=>{
  const t=e?.message||''
  if(!navigator.onLine||/fetch|network/i.test(t))return 'Sem conexão. Alterações locais pendentes.'
  if(t.includes('red_conflict'))return 'Os dados mudaram. Atualize e confira antes de repetir.'
  if(t.includes('red_convite'))return 'Código de convite inválido.'
  if(/invalid login/i.test(t))return 'E-mail ou senha incorretos.'
  if(/not confirmed/i.test(t))return 'Confirme o e-mail antes de entrar.'
  if(/password/i.test(t))return 'Confira a senha e os requisitos da conta.'
  if(/rate limit/i.test(t))return 'Muitas tentativas. Aguarde antes de tentar de novo.'
  if(/red_|schema cache/i.test(t))return 'Banco indisponível. Confira a migração e as permissões do Cyberpunk.'
  return 'Não foi possível concluir. Confira a conexão e tente novamente.'
 }
 async function result(request){
  const {data,error}=await request
  if(error)throw error
  return data
 }
 function notify(message){
  status=message
  document.querySelectorAll('[data-cloud-status]').forEach(el=>el.textContent=message)
 }
 function schedule(ms=650){
  if(!user)return
  clearTimeout(timer)
  timer=setTimeout(sync,ms)
 }
 function read(){
  return JSON.parse(localStorage.getItem(key)||'null')||{team}
 }
 function state(data,k){
  data.cloud??={}
  return data.cloud[k]??={version:0,seq:0}
 }
 function mark(data,section,action,character){
  if(!user)return
  const dirty=k=>{
   const slot=state(data,k)
   slot.dirty=true;slot.seq++
  }
  if(isAdvanced(section)&&!config.advancedDrafts){
   if(!character)return
  }else if(section!=='team')dirty(section)
  if(character&&character.cloudId)dirty(character.cloudId)
  notify('Alterações pendentes')
  schedule()
 }
 function payload(data,k){
  if(modes.includes(k))return {value:data[k]??null,review:k==='draft'&&!!data.quickReview}
  const pc=data.team.find(p=>p.cloudId===k)
  if(!pc)throw Error('missing character')
  return pc
 }
 function deletionVersion(data,k){
  const meta=data.cloud?.[k]
  if(!user||!navigator.onLine)throw Error('Conecte-se à internet para apagar uma ficha da conta.')
  if(!meta?.version||meta.dirty||meta.deleted||conflicts.has(k))throw Error('Sincronize a ficha e resolva conflitos em Conta antes de apagar.')
  if(meta.mesa)throw Error('Saia da mesa antes de apagar a ficha.')
  return meta.version
 }
 async function erase(k,version){
  const gen=generation
  if(deletionVersion(read(),k)!==version)throw Error('A ficha mudou. Confira a versão atual.')
  const marker={deleted:true,name:'Ficha apagada',role:0}
  try{
   const next=await result(client.rpc('red_salvar',{_id:k,_versao:version,_ficha:marker}))
   if(gen!==generation)return
   const data=read(),meta=state(data,k)
   if(meta.version>=next)return
   const row={ficha_local_id:k,versao:next,ficha_json:marker}
   if(meta.dirty){
    conflicts.set(k,row)
    throw Error('Conflito')
   }
   apply(data,k,row)
   install(data)
   conflicts.delete(k)
  }catch(e){
   if(conflicts.has(k))throw Error('Há edições locais. Abra Conta para escolher o que manter.')
   throw Error('Não foi possível confirmar a exclusão. Sincronize antes de tentar novamente.')
  }finally{schedule(0)}
 }
 function apply(data,k,row){
  const incoming=row.ficha_json
  if(modes.includes(k)){
   data[k]=incoming.value??null
   if(k==='draft')data.quickReview=!!incoming.review
   data.updated??={}
   data.updated[k]=Math.max(Date.now(),(data.updated[k]||0)+1)
  }else if(incoming.deleted===true){
   const index=data.team.findIndex(x=>x.cloudId===k)
   if(index!==-1){
    data.team=data.team.map(RED.restore)
    data.team.splice(index,1)
    data.rosterStamp=(data.rosterStamp||0)+1
   }
  }else{
   const pc=RED.restore({...incoming,cloudId:k})
   const index=data.team.findIndex(x=>x.cloudId===k)
   if(index===-1)data.team.push(pc)
   else data.team[index]=pc
  }
  const slot=state(data,k)
  Object.assign(slot,{version:row.versao,deleted:incoming.deleted===true,dirty:false,mesa:row.mesa_id||null,roomName:row.mesa_nome||null})
 }
 function install(data){
  localStorage.setItem(key,JSON.stringify(data))
  if(savedTeam!==JSON.stringify(data.team))installRoster(data)
  loadDrafts(data)
 }
 function redraw(){
  waiting=dialog.open||document.activeElement?.matches('input,select,textarea')
  if(waiting)return
  if(isAdvanced(route)||['personagens','mestre','ficha','streetrat','nova','revisao'].includes(route))render()
 }
 async function sync(){
  if(!user||locked)return
  if(running){again=true;return}
  if(!navigator.onLine){notify('Offline · dados neste dispositivo');return}
  const gen=generation,who=user.id
  running=true
  try{
   const entries=Object.entries(read().cloud||{}).filter(([,m])=>m.dirty)
   entries.sort(([a],[b])=>Number(b.startsWith('pc:'))-Number(a.startsWith('pc:')))
   for(const [k] of entries){
    if(gen!==generation)return
    if(conflicts.has(k)||isAdvanced(k)&&!config.advancedDrafts)continue
    const data=read(),meta=state(data,k)
    if(!meta.dirty)continue
    const sent=payload(data,k)
    const {data:version,error}=await client.rpc('red_salvar',{_id:k,_ficha:sent,_versao:meta.version})
    if(gen!==generation)return
    if(error){
     if(error.message.includes('red_conflict'))continue
     throw error
    }
    const latest=read(),now=state(latest,k)
    now.version=version
    if(now.seq===meta.seq)now.dirty=false
    else again=true
    localStorage.setItem(key,JSON.stringify(latest))
   }
   const [own,tables,views]=await Promise.all([
    result(client.from('red_characters').select('ficha_local_id,ficha_json,versao,mesa_id,mesa_nome').eq('owner_user_id',who)),
    result(client.from('red_mesas').select(config.encounters?'id,nome,codigo_convite,cena':'id,nome,codigo_convite').eq('master_user_id',who).order('created_at')),
    config.encounters?result(client.rpc('red_rodadas',{})):{}
   ])
   if(gen!==generation)return
   let changed=JSON.stringify(tables)!==JSON.stringify(mesas)||JSON.stringify(views)!==JSON.stringify(visibleScenes)
   visibleScenes=views
   mesas=tables
   if(!mesas.some(m=>m.id===selected))selected=mesas[0]?.id||''
   const room=selected
   const players=room?await result(client.from('red_characters').select('id,versao,ficha_json').eq('mesa_id',room).eq('is_active',true).order('nome')):[]
   if(gen!==generation||room!==selected)return
   changed||=JSON.stringify(players)!==JSON.stringify(active)
   active=players
   const data=read()
   let merged=false
   for(const row of own){
    const k=row.ficha_local_id,m=state(data,k)
    if(isAdvanced(k)&&!config.advancedDrafts)continue
    if(row.versao<=m.version){conflicts.delete(k);continue}
    if(m.dirty||pending.has(k)||((editingMode()===k||route==='ficha'&&c?.cloudId===k)&&
       (dialog.open||document.activeElement?.matches('input,select,textarea')))){
     conflicts.set(k,row);continue
    }
    apply(data,k,row);merged=true;conflicts.delete(k)
   }
   if(merged)install(data)
   notify(conflicts.size?'Conflito · abra Conta':Object.values(data.cloud||{}).some(m=>m.dirty)?'Alterações pendentes':'Sincronizado')
   if(merged||changed)redraw()
  }catch(e){if(gen===generation)notify(msg(e))}
  finally{running=false;if(again){again=false;schedule(150)}}
 }
 function activate(next,initial=false){
  if((next?.id||null)===(user?.id||null))return
  generation++;clearTimeout(timer)
  if(channel)client.removeChannel(channel)
  channel=null;visibleScenes={};shownConflicts=[];focusRow=null;importList=[];conflicts.clear();mesas=[];active=[];selected=''
  user=next
  dialog.close()
  dialog.replaceChildren()
  loadAccount(user?.id)
  if(!initial&&route!=='personagens'&&route!=='mestre')location.hash='personagens'
  status=user?'Sincronizando…':''
  render()
  if(!user)return
  channel=client.channel('red:'+user.id)
  for(const table of ['red_characters','red_mesas']){
   channel.on('postgres_changes',{event:'*',schema:'public',table},()=>schedule(200))
  }
  channel.subscribe(s=>{if(s==='SUBSCRIBED')schedule(0)})
  schedule(0)
 }
 function init(){
  if(!configured||!window.supabase)return
  dialog.addEventListener('close',()=>{if(waiting)redraw()})
  document.addEventListener('focusout',()=>{if(waiting)setTimeout(redraw,50)})
  try{
   // A confirmação de e-mail volta à entrada deste site. Cada jogo mantém sua própria sessão.
   if(/^#(?:access_token|error|error_code)=/.test(location.hash)){
    history.replaceState(null,'',location.pathname+'#personagens')
    render()
   }
   client=window.supabase.createClient(config.url,config.publishableKey,{
    auth:{storageKey:'red.auth.'+new URL(config.url).hostname,detectSessionInUrl:false}
   })
   client.auth.onAuthStateChange((event,session)=>setTimeout(()=>activate(session?.user||null,event==='INITIAL_SESSION'),0))
   window.addEventListener('online',()=>schedule(0))
   window.addEventListener('offline',()=>{if(user)notify('Offline · dados neste dispositivo')})
   window.addEventListener('focus',()=>schedule(200))
   setInterval(()=>{if(user&&!document.hidden&&!running)schedule(0)},20000)
  }catch{client=null}
 }
 function statusLine(){
  return user?'<small data-cloud-status role="status">'+esc(status)+'</small>':''
 }
 function roomButton(p,i){
  if(!user||!p.cloudId)return ''
  const meta=read().cloud?.[p.cloudId]
  return (meta?.roomName?'<small class="roomName">'+esc(meta.roomName)+'</small>':'')+btn(meta?.mesa?'Sair da mesa':'Entrar na mesa','net-join:'+i)
 }
 function master(){
  const room=mesas.find(x=>x.id===selected)
  return back()+'<div class="row title"><h1>Área do mestre</h1>'+btn('Criar mesa','net-create','red')+'</div>'+statusLine()+
  (room?`<div class="room"><label>Minhas mesas<select id="roomSelect">${mesas.map(m=>`<option value="${esc(m.id)}" ${m.id===selected?'selected':''}>${esc(m.nome)}</option>`).join('')}</select></label>
  <div><small>Código de convite</small><strong>${esc(room.codigo_convite)}</strong></div>${btn('Atualizar','net-refresh')}</div>
  ${btn("Arquitetura NET","architecture","wide")}${Encounter.panel()}<h3>Fichas ativas · ${active.length}</h3>${active.map((row,i)=>{
   try{
    const p=RED.restore(row.ficha_json)
    return `<article><div class="person">${identity(p)}</div>${hp(p)}<span>Corpo · ${p.armor} SP</span><div class="methods">${btn('Detalhes','net-view:'+i)}${btn('Ajustar','net-health:'+i)}</div></article>`
   }catch{return '<p>Ficha incompatível.</p>'}
  }).join('')||'<p>Compartilhe o código com o grupo. Cada jogador entra pela sua ficha em Personagens.</p>'}`:'<p>Crie uma mesa para receber seus jogadores.</p>')
 }
 function account(signup=false){
  if(!user&&pending.size)return modal('Rascunho pendente','<p>Salve o rascunho neste dispositivo antes de entrar na conta.</p>'+btn('Voltar','close'))
  if(!client)return modal('Conta online','<p>O Supabase ainda não está configurado neste site. As fichas locais continuam disponíveis.</p>'+btn('Voltar','close'))
  if(!user)return modal(signup?'Criar conta':'Entrar',`<form id="authForm">${signup?'<label>Nome<input name="nickname" maxlength="60" required autocomplete="nickname"></label>':''}
   <label>E-mail<input name="email" autocomplete="email" required type="email"></label>
   <label>Senha<input name="password" type="password" autocomplete="${signup?'new-password':'current-password'}" minlength="6" required></label>
   <p>As fichas locais ficam separadas desta conta.</p>
   <button class="red">${signup?'Cadastrar':'Entrar'}</button> ${btn(signup?'Já tenho conta':'Criar conta',signup?'net-account':'net-signup')}</form>`)
  const localCopy=read()
  shownConflicts=[...conflicts].map(([k,row])=>[k,row,localCopy.cloud?.[k]?.seq])
  const choices=shownConflicts.map(([k,row],i)=>{
   if(row.ficha_json.deleted===true)return '<h3>'+esc(read().team.find(p=>p.cloudId===k)?.name||'Ficha')+'</h3><p>A ficha foi apagada na conta. Deseja guardar suas alterações em uma nova ficha?</p>'+btn('Salvar como nova ficha','net-mine:'+i)+' '+btn('Apagar também aqui','net-theirs:'+i)
   const name=isAdvanced(k)?advancedNames[k]:k==='street'?'Streetrat':k==='draft'?'Criação rápida':row.ficha_json.name
   return '<h3>'+esc(name)+'</h3><p>Há duas versões. Escolha qual manter. A outra será substituída.</p>'+btn('Manter local','net-mine:'+i)+' '+btn('Usar da nuvem','net-theirs:'+i)
  }).join('')
  modal('Minha conta','<p>'+esc(user.email)+'</p>'+statusLine()+choices+
   btn('Sincronizar agora','net-refresh','wide')+btn('Copiar ficha local','net-import','wide')+btn('Sair da conta','net-logout','wide'))
 }

 const personalSheets=()=> (JSON.parse(localStorage.getItem('red.sheets.2')||'null')?.team||[]).map(RED.restore).filter(p=>p.example==null)
 let focusRow,importList
 function action(a,i){
  if(a==='net-account')return account()
  if(a==='net-signup')return account(true)
  if(!user)return
  if(a==='net-refresh'){dialog.close();notify('Sincronizando…');return schedule(0)}
  if(a==='net-logout'){
   if(pending.size)return modal('Salvamento pendente','<p>Salve o rascunho antes de sair.</p>')
   return modal('Sair da conta?', '<p>Os dados salvos ficam neste navegador, separados por conta. Mudanças pendentes voltarão a sincronizar ao entrar aqui novamente.</p><form id="logoutForm"><button class="red">Sair</button></form>')
  }
  if(a==='net-import'){
   const list=importList=personalSheets()
   return modal('Copiar ficha local',list.length?
    '<form id="importForm"><label>Ficha<select name="copy">'+list.map((p,j)=>'<option value="'+j+'">'+esc(p.name)+'</option>').join('')+'</select></label><p>Uma cópia será enviada à sua conta. A original ficará no modo local.</p><button class="red">Copiar</button></form>':'<p>Nenhuma ficha local criada neste navegador.</p>')
  }
  if(a==='net-mine'||a==='net-theirs'){
   const [k,row,seq]=shownConflicts[i]||[]
   const data=read()
   if(!row||conflicts.get(k)?.versao!==row.versao||data.cloud?.[k]?.seq!==seq){
    notify('As versões mudaram. Confira os conflitos novamente.')
    return account()
   }
   if(state(data,k).version>=row.versao){conflicts.delete(k);return account()}
   if(a==='net-theirs')apply(data,k,row)
   else if(row.ficha_json.deleted===true){
    const pc=data.team.find(p=>p.cloudId===k)
    if(pc){
     pc.cloudId='pc:'+crypto.randomUUID()
     state(data,pc.cloudId).dirty=true
    }
    apply(data,k,row)
   }
   else{
    const meta=state(data,k)
    meta.version=row.versao;meta.mesa=row.mesa_id;meta.roomName=row.mesa_nome;meta.dirty=true;meta.seq++
   }
   try{install(data)}catch{
    notify('Não foi possível salvar a escolha. Confira o espaço livre e tente novamente.')
    return
   }
   conflicts.delete(k);dialog.close();render();schedule(0);return
  }
  if(a==='net-create')return modal('Nova mesa','<form id="tableForm"><label>Nome da mesa<input name="room" maxlength="64" required pattern=".*\\S.*"></label><button class="red">Criar mesa</button></form>')
  if(a==='net-join'){
   const pc=team[i],meta=read().cloud?.[pc.cloudId]
   if(!meta?.version||meta.dirty||conflicts.has(pc.cloudId)){
    schedule(0);return modal('Ficha pendente','<p>Conclua a sincronização da ficha antes de trocar de mesa.</p>'+btn('Minha conta','net-account'))
   }
   return modal(esc(pc.name),`<form id="joinForm" data-id="${pc.cloudId}" data-version="${meta.version}">
    ${meta.mesa?'<p>O mestre deixará de ver esta ficha.</p>':'<label>Código de convite<input name="code" maxlength="16" minlength="16" required></label><p>O mestre verá a ficha e poderá ajustar vida e proteção. Entrar substitui sua ficha ativa nessa mesa.</p>'}
    <button class="red">${meta.mesa?'Sair da mesa':'Entrar na mesa'}</button></form>`)
  }
  if(a==='net-health'||a==='net-view'){
   focusRow=active[i]
   const pc=RED.restore(focusRow.ficha_json)
   if(a==='net-view')return modal(esc(pc.name),hp(pc)+stat('Proteção corporal',pc.armor)+stat('Humanidade',pc.humanity)+stat('Sorte',pc.luck)+statGrid(RED.derive(pc).stats)+'<h3>Últimas ações</h3>'+pc.log.slice(0,5).map(l=>'<p>'+esc(l)+'</p>').join(''))
   adjust(-1)
  }
 }
 function remote(){return RED.restore(focusRow.ficha_json)}
 async function submit(f){
  if(f.dataset.busy)return
  const gen=generation
  f.dataset.busy='1'
  const b=f.querySelector('button:not([type=button])')
  if(b)b.disabled=true
  const values=new FormData(f)
  try{
   if(f.id==='authForm'){
    const credentials={email:values.get('email').trim(),password:values.get('password')}
    const signupOptions={data:{display_name:values.get('nickname')?.trim()}}
    // O HTML local não é um destino de confirmação de e-mail.
    if(location.protocol==='https:'||location.origin==='http://127.0.0.1:8080'){
     signupOptions.emailRedirectTo=new URL('./',location.href).href
    }
    const data=await result(values.has('nickname')?
     client.auth.signUp({...credentials,options:signupOptions}):
     client.auth.signInWithPassword(credentials))
    if(!data.session)modal('Confira seu e-mail','<p>Confirme o cadastro antes de entrar.</p>'+btn('Entrar','net-account'))
    else activate(data.user)
    return
   }
   if(!user)return
   if(f.id==='logoutForm'){await result(client.auth.signOut({scope:'local'}));activate(null);return}
   if(f.id==='importForm'){
    const original=importList[Number(values.get('copy'))]
    if(!personalSheets().some(p=>JSON.stringify(p)===JSON.stringify(original)))return action('net-import')
    const pc=RED.restore({...original,cloudId:'pc:'+crypto.randomUUID()})
    team.push(pc)
    if(!persist('team','update',pc)){team.pop();throw Error('storage')}
    dialog.close();location.hash='personagens';render();return
   }
   if(f.id==='tableForm'){
    const created=await result(client.rpc('red_criar_mesa',{_nome:values.get('room').trim()}))
    if(gen!==generation)return
    selected=created;active=[]
   }
   if(f.id==='joinForm')await result(client.rpc('red_ativar',{_id:f.dataset.id,_codigo:values.get('code')?.trim()??null,_versao:Number(f.dataset.version)}))
   if(f.id==='health')await result(client.rpc('red_ajustar',{_id:focusRow.id,_versao:focusRow.versao,_modo:f.elements.mode.selectedIndex,_valor:Number(values.get('amount'))}))
   if(gen!==generation)return
   if(f.isConnected)dialog.close()
   notify('Sincronizando…');schedule(0)
  }catch(e){
   let warning=f.querySelector('[role=alert]')
   if(!warning){warning=document.createElement('p');warning.role='alert';f.append(warning)}
   warning.textContent=msg(e)
   if(e.message?.includes('red_conflict'))schedule(0)
  }finally{delete f.dataset.busy;if(b)b.disabled=false}
 }
 document.addEventListener('change',e=>{
  if(e.target.id==='roomSelect'){selected=e.target.value;active=[];render();schedule(0)}
 })
 function battle(){
  const room=mesas.find(m=>m.id===selected)
  if(!config.encounters||!room)return null
  return {id:selected,scene:room.cena||Encounter.defaults(),rows:active}
 }
 function playerScene(p){
  if(!p.cloudId||!config.encounters)return null
  return visibleScenes[read().cloud?.[p.cloudId]?.mesa]
 }
 async function saveBattle(remote,scene,changes,text){
  if(!user||!config.encounters||remote.id!==selected||!navigator.onLine)throw Error('red_conflict')
  const gen=generation
  const fields=['hp','armor','headSP','ammo','shield','injuries','deathPenalty','dead','stable','unconscious','skinWear']
  const updates=changes.map(({id,version,pc})=>{
   const old=RED.restore(remote.rows.find(r=>r.id===id).ficha_json)
   if(JSON.stringify(old.bag)!==JSON.stringify(pc.bag))throw Error('Inventário pessoal')
   const patch=Object.fromEntries(fields.filter(k=>JSON.stringify(pc[k])!==JSON.stringify(old[k])).map(k=>[k,pc[k]]))
   return {id,version,patch}
  })
  try{
   await result(client.rpc('red_combate',{_mesa:selected,_versao:scene.version-1,_cena:scene,_mudancas:updates,_texto:text}))
   if(gen!==generation||selected!==remote.id)throw Error('red_conflict')
   const room=mesas.find(m=>m.id===selected)
   if(room&&(room.cena?.version||0)<scene.version)room.cena=scene
   for(const change of updates){
    const row=active.find(r=>r.id===change.id)
    if(row&&row.versao===change.version){
     row.versao++
     Object.assign(row.ficha_json,change.patch)
    }
   }
  }finally{schedule(0)}
 }
 return {erase,deletionVersion,battle,playerScene,saveBattle,init,uid,label,statusLine,mark,master,roomButton,action,submit,remote}
})()
