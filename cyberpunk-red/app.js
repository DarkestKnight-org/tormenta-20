const $ = s => document.querySelector(s)
const dialog = $('dialog')
const icons = {
 people:'M3 21v-2a6 6 0 0 1 6-6h1a6 6 0 0 1 6 6v2 M9.5 3a3.5 3.5 0 1 1 0 7 3.5 3.5 0 1 1 0-7 M16 3a3.5 3.5 0 0 1 0 7m1 3q5 1 5 7',
 gm:'M2 6l5 4 5-7 5 7 5-4-2 11H4z M5 21h14',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7 7-7-7 7-7',
 die:'M12 2 22 8v9l-10 5-10-5V8z M12 2 5 16h14z M2 8l3 8-3 1m20-9-3 8 3 1M12 22l-7-6m14 0-7 6',
 gear:'M9 4l1-2h4l1 2 2 1 2-.2 2 3.4-1 2v3.6l1 2-2 3.4-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2-3.4 1-2v-3.6l-1-2 2-3.4L7 5z M12 8.4a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 1 1 0-7.2',
 close:'M5 5l14 14M19 5 5 19',plus:'M12 4v16M4 12h16',
 pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13M12 6a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
 chip:'M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3'
}
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const roles=roleData.map(x=>x.name)
const abilities=roleData.map(x=>x.ability)
function character(name,role,hp){
 const p=RED.restore({name,role,hp})
 if(!role){
  for(const k of ['equipamentos.cyberdeck-standard-quality','equipamentos.virtuality-goggles','cyberware.neural-link','cyberware.interface-plugs','programas.worm','programas.sword'])p.bag['red.'+k]={qty:1}
  p.worm=false
 }
 return p
}
function quickCharacter(name,role){
 const p=character(name,role)
 if(draft?.role===role)p.special=draft.special
 return p
}
const defaults=()=>[character('Vex',0,28),character('Ghost',1,15),character('Raven',2)].map((p,example)=>({...p,example}))
let team=defaults(), street, draft, tab=0, route, id, c, local=true
let key,locked,rosterStamp,savedTeam
function loadAccount(uid){
 Architecture.clear()
 key=uid?'red.sheets.2.'+new URL(RED_SUPABASE.url).hostname+'.'+uid:'red.sheets.2'
 savedTeam=null;locked=false;local=true;rosterStamp=0;team=defaults();for(const mode of Object.keys(advancedNames))advancedDrafts[mode]=null
 street=null;draft=null;pending.clear();quickReview=false
 try {
  const raw=localStorage.getItem(key)
  const data=raw===null?{team:(!uid&&JSON.parse(localStorage.getItem('red.demo.1')))||team}:JSON.parse(raw)
  if(!Array.isArray(data.team))throw Error()
  rosterStamp=data.rosterStamp||0
  team=data.team.map(RED.restore)
  savedTeam=JSON.stringify(data.team)
  loadDrafts(data)
 } catch {local=false;locked=true}
}
loadAccount(null)
function save(pc=null){return persist('team','update',pc)}
const btn=(label,action,cls='')=>`<button type="button" class="${cls}" data-do="${action}">${label}</button>`
const portrait=p=>`<span class="avatar a${p.role}"></span>`
const identity=p=>{
 const latest=Campaign.careers(p).at(-1)
 return `${portrait(p)}<div><h2>${esc(p.name)}</h2>${roles[latest.role]} · ${abilities[latest.role]} ${esc(latest.rank)}${p.example!=null?' <small class="exampleTag">Exemplo</small>':''}</div>`
}
const hp=p=>`<div class="life"><strong>${p.hp} / ${RED.maxHP(p.stats)} PV</strong><meter min="0" max="${RED.maxHP(p.stats)}" value="${p.hp}" aria-label="Vida"></meter>${RED.derive(p).status}</div>`
function modal(title,content){
 dialog.innerHTML=`<div class="row"><h2 id="modalTitle">${title}</h2><button aria-label="Fechar" data-do="close">${icon('close')}</button></div>${content}`
 if(!dialog.open)dialog.showModal()
 else (dialog.querySelector('[autofocus]')||dialog.querySelector('button')).focus()
 dialog.scrollTop=0
}
dialog.addEventListener('close',()=>{
 if(dialog.open)return
 if($('#floorEdit')){dialog.replaceChildren();$('[data-do=architecture]')?.focus()}
 else if($('.campaignFunds'))$('[data-do=campaign]')?.focus()
 else if($('.network'))$('[data-do=roleUse]')?.focus()
})
function home(){
 return `<section class="opening">
 <div class="intro"><i></i> Bem-vindo a Night City</div>
 <h1>Cyberpunk <em>Red</em></h1>
 <nav>${[['people','Personagens','personagens'],['gm','Área do mestre','mestre'],['book','Regras','regras']].map(([i,t,url])=>`<a href="#${url}">${icon(i)}${t}${icon('arrow')}</a>`).join('')}</nav>
 </section>`
}
const back=(dest='',title='Início')=>`<a class="back" href="#${dest}">${icon('back')}${title}</a>`
function roster(master){
 if(master&&Cloud.uid())return Cloud.master()
 return `${back()}<div class="row title"><h1>${master?'Área do mestre':'Personagens'}</h1>${master?'':Cloud.uid()?Cloud.statusLine():btn('Entrar na conta','net-account','connect')}</div>
 ${master?btn('Arquitetura NET','architecture','wide')+Encounter.panel():methodLinks()+resumedCards()}
 <p>${master?'Mesa de exemplo · Night City':Cloud.uid()?'Crie ou copie uma ficha para jogar online. Exemplos ficam neste dispositivo.':'Fichas neste dispositivo'}</p>
 ${!master&&!team.length?'<p>Nenhuma ficha. Crie uma acima ou restaure os exemplos nas configurações.</p>':''}
 ${team.map((p,i)=>`<article><a href="#ficha/${i}${master?'/mesa':''}" class="person">${identity(p)}</a>${hp(p)}
 ${master?`<span>Proteção corporal <b>${p.armor}</b></span>${btn('Ajustar','adjust:'+i)}`:`<div class="methods">${Cloud.roomButton(p,i)}<button type="button" class="deleteSheet" data-do="deleteSheet:${i}" aria-label="Apagar ficha de ${esc(p.name)}">Apagar ficha</button><a class="open" href="#ficha/${i}">Abrir ficha ${icon('arrow')}</a></div>`}</article>`).join('')}`
}
function creation(review){
 const p=draft
 if(review) return `${back('nova','Editar escolhas')}<h1>Revisar ficha</h1>${draftIndicator('draft')}
 <article><div class="person">${identity(p)}</div>${hp(p)}</article>
 <p>Modelo de demonstração · BODY ${p.stats.BODY} · WILL ${p.stats.WILL} · Proteção ${p.armor} · Pistola pesada${!p.role?' · Cyberdeck com Worm':''}</p>
 ${Roles.summary(p,true)}${btn('Editar','edit')} ${btn('Confirmar e abrir','confirm','red')}`
 return `${back('personagens','Personagens')}<h1>Nova ficha</h1>${draftIndicator('draft')}
 <form class="panel" id="create"><h2>Identidade</h2><p>Criação rápida de demonstração com atributos e equipamento predefinidos.</p>
 <label>Apelido<input name="nick" autocomplete="off" required maxlength="24" pattern=".*\\S.*" placeholder="Nome do personagem" value="${esc(p.name)}"></label>
 <label>Função<select name="role">${roles.map((r,i)=>`<option value="${i}" ${i===p.role?'selected':''}>${r}</option>`).join('')}</select></label>
 <p id="roleInfo">${roleData[p.role].detail}</p>
 <button class="red">Revisar ficha ${icon('arrow')}</button></form>`
}
const rules=[
 ['Estado e ferimentos','Abaixo da metade dos PV máximos arredondada para cima, aplique −2 às ações. Com zero PV, faça um teste de morte no início do turno. Role abaixo de BODY, contando penalidades. Um 10 sempre falha.','220–223'],
 ['Combate e proteção','Na Área do mestre, adicione participantes e role iniciativa. Um tiro precisa superar a DV da distância ou a esquiva. A proteção absorve dano antes do multiplicador da cabeça. Dois ou mais resultados 6 no dano causam uma lesão e 5 PV diretos. Use Resolver impacto apenas para ataques ainda não aplicados.','168–188'],
 ['Perícias e testes','Some atributo, nível da perícia e 1d10. Você deve superar a dificuldade. Em um 10 natural, some mais 1d10. Em um 1, subtraia mais 1d10. Faça esse ajuste apenas uma vez.','129–130'],
 ['Ações na NET','Para romper uma senha, use Backdoor. Some Interface e 1d10. O programa Worm ativo acrescenta 2. Com Interface 4 você dispõe de três ações de NET em um turno dedicado à rede.','197–203'],
 ['Criação de personagem','Escolha um método, uma função e uma história de vida. Defina atributos e valores derivados, perícias, equipamentos e implantes. A habilidade da função começa no grau 4.','40–42']]
const rule=(i,open=false)=>`<details ${open?'open':''}><summary>${rules[i][0]}</summary><p>${rules[i][1]}</p><small>Livro básico · pp. ${rules[i][2]}</small></details>`
function guide(){return back()+'<div class="row title"><h1>Regras</h1>'+btn(icon('book')+'Compêndio','catalog','red')+'</div><input type="search" aria-label="Pesquisar regras" placeholder="Pesquisar nas regras…"><p id="empty" hidden>Nenhuma regra encontrada.</p>'+rules.map((_,i)=>rule(i)).join('')}
const stat=(s,v)=>`<div class="row stat">${s}<strong>${v}</strong></div>`
function sheet(){
 const tabs=['Estado','Combate','Perícias','Ações']
 const roll=i=>btn(RED.skills[i][0]+icon('die'),'test:'+i,'wide')
 const derived=RED.derive(c)
 const parts=[
 CampaignUI.button(c)+stat('Limite grave',derived.threshold+' PV')+stat('Penalidade nas ações',derived.penalty?'−'+derived.penalty:'0')+btn('Dano ou cura','adjust:'+id,'wide')+stat('Humanidade',c.humanity+' / '+(c.effects?.maxHumanity??c.stats.EMP*10))+stat('Teste de morte','BODY '+c.stats.BODY)+
 (!c.hp&&!c.dead?btn('Teste de morte · +'+(RED.deathBase(c)+c.deathPenalty),'death','wide red')+btn('Estabilização bem-sucedida','stabilize','wide'):'')+
 (c.story?stat('Saldo disponível',c.cash+' eb')+btn('História e origem','bio','wide'):'')+medicalPanel()+stat('Sorte',c.luck+' / '+c.stats.LUCK)+btn('Repor Sorte','luck','wide'),
 combatPanel(),
 skillList(),
 Campaign.careers(c).map((x,j)=>btn(!x.role?'Netrunning · Interface '+x.rank:abilities[x.role]+' '+x.rank,j?'roleUse:'+x.role:'roleUse','wide red')).join('')+
 (c.role&&c.gun?btn(byId.get(c.gun).name+icon('die'),'attack','wide'):'')+roll(0)+roll(2)+'<h3>Histórico</h3>' + '<div class="history">'+historyList()+'</div>']
 return `${location.hash.endsWith('/mesa')?back('mestre','Área do mestre'):back('personagens','Personagens')}
 ${c.cloudId?Cloud.statusLine():""}${Encounter.playerView(c,id)}<div class="sticky"><div class="fixed"><div class="person">${identity(c)}</div>${hp(c)}</div>
 <div class="tabs" role="group" aria-label="Seções da ficha">${tabs.map((t,i)=>'<button type="button" data-do="tab:'+i+'" aria-pressed="'+(i===tab)+'" class="'+(i===tab?'current':'')+'">'+t+'</button>').join('')}</div>
 <button class="help red" aria-label="Regras da ficha" data-do="help">${icon('book')}</button></div>
 <div class="sheet">${parts.map((x,i)=>`<section class="panel ${tab===i?'active':''}"><h2>${tabs[i]}</h2>${x}</section>`).join('')}</div>
 `
}
function render(){
 const [page,n]=location.hash.slice(1).split('/')
 id=Number(n);c=team[id];route=page
 if(page==='ficha'&&!c){location.replace('#personagens');return}
 if(page==='revisao'&&!draft?.name){location.replace('#nova');return}
 if(page==='nova'){
  if(draft&&quickReview){quickReview=false;saveDraft('draft')}
  draft??=character('',0)
 }
 const html=isAdvanced(page)?streetWizard(page):page==='streetrat'?streetWizard():page==='personagens'?roster(false):page==='mestre'?roster(true):page==='regras'?guide():page==='ficha'&&c?sheet():page==='nova'||page==='revisao'?creation(page==='revisao'):home()
 document.body.className=html.includes('class="opening"')?'home':'inside'
 $('header').innerHTML=`<a class="brand" href="#" aria-label="Night City, início"><svg viewBox="0 0 42 34" aria-hidden="true"><path d="M0 32 11 2h8L8 32zm12 0L23 2h8L20 32zm12 0L35 2h7L31 32z"/></svg>Night City <em>2045</em></a>
 <div class="tools"><button data-do="net-account" aria-label="${Cloud.label()}">${icon('people')}<span>${Cloud.label()}</span></button><button data-do="dice"  aria-label="Rolar dados">${icon('die')}<span>Rolar dados</span></button><button aria-label="Configurações" data-do="settings">${icon('gear')}</button></div>`
 $('main').innerHTML=(local?'':'<p role="alert">Sem salvamento. Confira o armazenamento do navegador. Os dados anteriores foram preservados.</p>')+html
 updateNotice()
 $('footer').innerHTML=`<span>${icon('chip')} ${local?(Cloud.uid()?'Conta conectada':'Modo local'):'Sem salvamento'} <b>//</b> Protótipo</span><span>${icon('pin')} Night City, CA</span>`
}
window.onhashchange=()=>{
 dialog.close();tab=0;render();window.scrollTo(0,0)
 const heading=$('main h1')||$('.fixed h2')
 if(heading&&!$('main :focus')){heading.tabIndex=-1;heading.focus({preventScroll:true})}
}
render()
Cloud.init()
const die=n=>Math.floor(Math.random()*n)+1
function log(p,s){
 const filter=$('#filterSkills')?.value,scroll=$('.skillList')?.scrollTop
 p.log.unshift(new Date().toLocaleString('pt-BR')+' · '+s)
 p.log.length=Math.min(100,p.log.length)
 if(!save(p)){
  if(savedTeam)team=JSON.parse(savedTeam).map(RED.restore)
  else team=defaults()
  render()
  modal('Ação cancelada','<p role="alert">'+esc(storageError)+'</p>'+btn('Voltar','close'))
  return false
 }
 render()
 if(filter){$('#filterSkills').value=filter;$('#filterSkills').dispatchEvent(new Event('input',{bubbles:true}))}
 if(scroll)$('.skillList').scrollTop=scroll
 return true
}
function adjust(n){
 const p=n===-1?Cloud.remote():team[n]
 modal('Ajustar · '+esc(p.name),`${hp(p)}<form id="health" data-id="${n}">
 <label>Operação<select name="mode"><option>Dano no corpo</option><option>Dano direto</option><option>Cura</option></select></label>
 <label>Quantidade<input type="number" name="amount" required min="1" max="999" value="14"></label><p id="preview"></p>
 <button class="red">Aplicar</button></form>`)
 preview()
}
function preview(){
 const f=$('#health'),p=f.dataset.id==='-1'?Cloud.remote():team[f.dataset.id],mode=f.elements.mode.selectedIndex
 const amount=Number(f.elements.amount.value)
 const result=RED.health(p,mode,amount)
 $('#preview').textContent='Vida '+p.hp+' → '+result.hp+' PV · Corpo '+p.armor+' → '+result.armor+' SP'
 return result
}
document.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target
 if(!f.isConnected||f.closest('dialog:not([open])'))return
 if(f.id==='addActor'){Encounter.add(f);return}
 if(['authForm','tableForm','joinForm','logoutForm','importForm'].includes(f.id)||(f.id==='health'&&f.dataset.id==='-1')){Cloud.submit(f);return}
 if(f.id==='street'){if(isAdvanced(route))advancedAction('next');else streetAction('next');return}
 if(f.id==='create'){
 draft=quickCharacter(f.elements.nick.value.trim(),Number(f.elements.role.value))
 quickReview=true;saveDraft('draft');location.hash='revisao'
 }
 if(f.id==='health'){
 if(!dialog.open||f.dataset.applied)return
 f.dataset.applied='1'
 const p=team[f.dataset.id],next=preview()
 const change=$('#preview').textContent
 Object.assign(p,next);dialog.close();log(p,change)
 }
})
document.oninput=e=>{
 if(e.target.closest('#street')&&isAdvanced(route)){advancedInput(e.target);return}
 if(e.target.dataset.field){streetInput(e.target);return}
 if(e.target.closest('#health'))preview()
 if(e.target.closest('#create')){draft=quickCharacter($('#create').elements.nick.value,Number($('#create').elements.role.value));if($('#roleInfo'))$('#roleInfo').textContent=roleData[draft.role].detail;quickReview=false;saveDraft('draft')}
 if(e.target.type==='search'&&e.target.id!=='query'){
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 if(e.target.id==='filterSkills'){
  document.querySelectorAll('.skill').forEach(row=>row.hidden=!clean(row.dataset.name).includes(clean(e.target.value)))
  $('#noSkill').hidden=!!$('.skill:not([hidden])')
  return
 }
 document.querySelectorAll('details').forEach(d=>d.hidden=!clean(d.textContent).includes(clean(e.target.value)))
 $('#empty').hidden=!!$('details:not([hidden])')
 }
}
document.onclick=e=>{
 const el=e.target.closest('[data-do]')
 if(!el)return
 const [a,v]=el.dataset.do.split(':'),n=Number(v)
 if(a==='special')return Roles.edit()
 if(a.startsWith('scene-')){Encounter.action(a,n);return}
 if(['aid','wake','rest','strain','drug','fix','treat','record','shield','load','unload','identify'].includes(a)){
  try{personalAction(a,v)}catch(err){modal('Confira a ação',notice(err.message))}
  return
 }
 if(a.startsWith('net-')){Cloud.action(a,n);return}
 if(a==='bio'&&isAdvanced(c.story?.method)){modal('Registro de criação','<div class="bio">'+advancedReview(c.story,false)+'</div>');return}
 if(isAdvanced(route)&&(el.closest('#street')||a==='switchRole')){advancedAction(a,n);return}
 if((route==='streetrat'&&['role','switchRole','prev','jump','fill','reroll','rollStats'].includes(a))||a==='bio'){streetAction(a,n);return}
 switch(a){
 case 'close':dialog.close();break
 case 'stats':editStats();break
 case 'level':level(n);break
 case 'death':deathSave();break
 case 'stabilize':if(!c.hp&&!c.dead){Fight.stabilize(c);log(c,'Estabilização · 1 PV · inconsciente por um minuto')}break
 case 'luck':c.luck=c.stats.LUCK;log(c,'Sorte reposta · '+c.luck);break
 case 'new':if(draft){modal('Substituir rascunho?',btn('Continuar','continue')+' '+btn('Substituir','replace','red'));break}
 case 'replace':dialog.close();draft=character('',0);quickReview=false;saveDraft('draft');location.hash='nova';break
 case 'continue':dialog.close();location.hash=target('draft');break
 case 'retry':if(saveDraft(editingMode()))render();break
 case 'discard':discardDraft(v);break
 case 'erase':
  if(persist(v,'discard')){dialog.close();render()}
  else modal('Rascunho mantido','<p>'+esc(storageError)+'</p>')
  break
 case 'edit':location.hash='nova';break
 case 'confirm':confirmSheet('draft',draft);break
 case 'tab':tab=n;render();window.scrollTo(0,0);$('.current').focus({preventScroll:true});break
 case 'help':modal('Regras rápidas',btn('Compêndio','catalog','wide')+rule(tab,true)+rules.map((_,i)=>i===tab?'':rule(i)).join(''));break
 case 'adjust':adjust(n);break
 case 'campaign':CampaignUI.home();break
 case 'roleUse':Roles.play(v===undefined?c.role:n);break
 case 'architecture':Architecture.open();break
 case 'test':test(n,n===4&&c.gun===standardGun&&!el.closest('.skill, .entry'));break
 case 'reload':reloadPanel();break
 case 'medical':medical();break
 case 'impact':impactPanel();break
 case 'inventory':inventory();break
 case 'catalog':compendium(route==='ficha'?id:null);break
 case 'equip':changeItem(v,false);break
 case 'remove':changeItem(v,true);break
 case 'attack':test(RED.skills.findIndex(([name])=>name===byId.get(c.gun).skill),true);break
 case 'dice':modal('Rolar dados','<div class="row">'+[6,10,100].map(d=>btn('1d'+d,'die:'+d)).join('')+'</div><output aria-live="polite">—</output>');break
 case 'die':$('output').textContent='1d'+n+' → '+die(n);break
 case 'settings':modal('Configurações',btn(Cloud.label(),'net-account','wide')+(Cloud.uid()?Cloud.statusLine():'<p>Modo local. Entre para usar mesas online.</p>')+btn('Restaurar exemplos','reset'));break
 case 'reset':changeRoster();break
 case 'deleteSheet':changeRoster(n);break
 }
}

// Uma mudança de posição também invalida formulários abertos em outras abas.
function installRoster(data){
 const changed=(data.rosterStamp||0)!==rosterStamp
 rosterStamp=data.rosterStamp||0
 savedTeam=JSON.stringify(data.team)
 team=data.team.map(RED.restore)
 if(changed&&route==='ficha'){
  dialog.close()
  location.replace('#personagens')
  c=undefined
 }else c=team[id]
}
dialog.addEventListener('cancel',event=>{
 if($('#confirmRoster')?.disabled)event.preventDefault()
})
function changeRoster(index){
 const reset=index===undefined,pc=team[index],owner=key
 if(!reset&&!pc)return
 const cloud=pc?.cloudId
 const stamp=JSON.stringify(team.map(RED.restore))
 const read=()=>{
  if(owner!==key||locked||!local)throw Error('Confira o perfil e o salvamento antes de continuar.')
  const data=JSON.parse(localStorage.getItem(key)||'null')||{team}
  if((data.rosterStamp||0)!==rosterStamp||JSON.stringify(data.team.map(RED.restore))!==stamp)throw Error('A lista mudou. Recarregue e confira a ficha.')
  data.team=data.team.map(RED.restore)
  if(data.scene?.order.some(row=>reset?/^pc\d+$/.test(row.key)&&data.team[+row.key.slice(2)]?.example!=null:row.key==='pc'+index))
   throw Error('Retire a ficha da iniciativa em Área do mestre → Ver antes de continuar.')
  return data
 }
 let version
 try{
  const data=read()
  if(cloud)version=Cloud.deletionVersion(data,cloud)
 }catch(err){return modal('Confira a ficha',notice(err.message)+btn('Voltar','close'))}
 const scope=cloud?'A exclusão se aplica à conta e aos dispositivos sincronizados.':pc?.example!=null?'Este exemplo pode ser restaurado nas configurações. As alterações feitas nele serão perdidas.':'A exclusão vale só para este perfil local. Cópias em outras contas serão mantidas.'
 const body=reset?'Vex, Ghost e Raven voltarão aos valores iniciais. Os exemplos apagados serão recriados. Suas fichas e rascunhos serão mantidos.':
  '<strong>'+esc(pc.name)+'</strong> · '+roles[pc.role]+' · '+pc.hp+' PV<br>'+scope+' A ficha e seu histórico serão apagados sem opção de desfazer. Registros de mesa ficam separados.'
 modal(reset?'Restaurar exemplos?':'Apagar ficha?', '<p>'+body+'</p><div class="storyTools">'+btn('Cancelar','close')+'<button type="button" class="red" id="confirmRoster">'+(reset?'Restaurar':'Apagar ficha')+'</button></div>')
 const button=$('#confirmRoster')
 button.previousElementSibling.focus()
 button.onclick=async()=>{
  if(button.disabled||!button.isConnected||!dialog.open)return
  button.disabled=true
  try{
   const data=read()
   if(cloud){
    dialog.querySelectorAll('button').forEach(b=>b.disabled=true)
    button.textContent='Apagando…'
    await Cloud.erase(cloud,version)
   }else{
    if(reset){
     const examples=defaults()
     const existing=new Set(data.team.map(p=>p.example))
     data.team=data.team.map(p=>p.example==null?p:examples[p.example])
     data.team.push(...examples.filter(x=>!existing.has(x.example)))
    }else{
     data.team.splice(index,1)
     for(const row of data.scene?.order||[]){
      if(/^pc\d+$/.test(row.key)&&+row.key.slice(2)>index)row.key='pc'+(+row.key.slice(2)-1)
     }
    }
    if(data.scene)data.scene.version++
    data.rosterStamp=rosterStamp+1
    localStorage.setItem(key,JSON.stringify(data))
    installRoster(data)
   }
   if(key!==owner)return
   if(button.isConnected)dialog.close()
   render()
   const next=reset?$('[data-do="settings"]'):$('article .open[href="#ficha/'+Math.min(index,team.length-1)+'"]')||$('main h1')
   if(next){if(next.tagName==='H1')next.tabIndex=-1;next.focus()}
  }catch(err){
   if(owner===key&&button.isConnected)modal('Confira a lista',notice(err.name==='QuotaExceededError'?'Sem espaço local. Recarregue e confira as fichas.':err.message)+btn('Voltar','close'))
  }
 }
}
