// Os rascunhos e as fichas compartilham uma única gravação atômica.
// Cada edição preserva as outras seções já gravadas no navegador.
const modes=['street','draft',...Object.keys(advancedNames)]
const stamps=Object.fromEntries(modes.map(k=>[k,0]))
const pending=new Set()
let quickReview=false
let storageError=''
const editingMode=()=>isAdvanced(route)?route:route==='streetrat'?'street':['nova','revisao'].includes(route)?'draft':null
const working=mode=>isAdvanced(mode)?advancedDrafts[mode]:mode==='street'?street:draft
const target=mode=>isAdvanced(mode)?mode:mode==='street'?'streetrat':quickReview?'revisao':'nova'
const formatted=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})

function loadDrafts(data,skip=null){
 for(const mode of modes){
  if(mode===skip||pending.has(mode))continue
  stamps[mode]=data.updated?.[mode]||0
  if(isAdvanced(mode))advancedDrafts[mode]=data[mode]||null
  else if(mode==='street')street=data.street||null
  else{
   draft=data.draft?RED.restore(data.draft):null
   quickReview=!!(draft?.name&&data.quickReview)
  }
 }
}
function draftMessage(mode){
 if(pending.has(mode)||locked)return storageError||'O navegador não permite salvar. Mantenha esta aba aberta.'
 if(!stamps[mode])return 'Salvamento automático neste navegador'
 return 'Salvo neste navegador · '+formatted(stamps[mode])
}
function draftIndicator(mode){
 return `${Cloud.statusLine()}<div class="saveNotice" data-save="${mode}"><span role="status"></span><button type="button" data-do="retry" hidden>Tentar salvar</button></div>`
}
function updateNotice(){
 const box=$('[data-save]')
 if(!box)return
 const mode=box.dataset.save
 box.querySelector('span').textContent=draftMessage(mode)
 box.classList.toggle('problem',locked||pending.has(mode))
 box.querySelector('button').hidden=locked||!pending.has(mode)
}
function persist(section,action='update',character=null){
 const isDraft=modes.includes(section)
 try{
  if(locked)throw Error()
  const stored=localStorage.getItem(key)
  const data=JSON.parse(stored||'null')||{team}
  if(!Array.isArray(data.team))throw Error()
  if((!isDraft&&stored!==null&&JSON.stringify(data.team)!==savedTeam)||
     (!isDraft||action==='confirm')&&(data.rosterStamp||0)!==rosterStamp){
   storageError='Outra aba alterou as fichas. A ação foi cancelada. Recarregue antes de tentar novamente.'
   return false
  }
  if(!isDraft)data.team=team
  else{
   const previous=data.updated?.[section]||0
   if(previous!==stamps[section]){
    storageError='Outra aba alterou este rascunho. A versão desta aba não foi salva. Recarregue para usar a versão gravada.'
    pending.add(section);updateNotice();return false
   }
   data.updated??={}
   data.updated[section]=Math.max(Date.now(),previous+1)
   data[section]=action==='update'?working(section):null
   if(section==='draft')data.quickReview=action==='update'&&quickReview
   if(action==='confirm')data.team=[...data.team,character]
  }
  Cloud.mark(data,section,action,character)
  localStorage.setItem(key,JSON.stringify(data))
  if(!isDraft||action==='confirm'||stored===null)savedTeam=JSON.stringify(data.team)
  if(isDraft){
   pending.delete(section)
   stamps[section]=data.updated[section]
   if(action!=='update'){
    if(isAdvanced(section))advancedDrafts[section]=null
    else if(section==='street')street=null
    else{draft=null;quickReview=false}
   }
   if(action==='confirm')team=data.team.map(RED.restore)
  }
  local=true
  updateNotice()
  return true
 }catch{
  local=false
  if(isDraft)pending.add(section)
  storageError=isDraft?'Não foi possível salvar. Mantenha a aba aberta e verifique o espaço e as permissões do navegador.':'A ficha não foi alterada. Confira o espaço livre e as permissões do navegador.'
  updateNotice()
  return false
 }
}
function saveDraft(mode){
 return persist(mode)
}
function confirmSheet(mode,p){
 if(!p||!working(mode))return
 p=structuredClone(p)
 p.example=null
 Roles.finish(working(mode),p)
 if(Cloud.uid())p.cloudId='pc:'+crypto.randomUUID()
 if(!persist(mode,'confirm',p)){
  modal('Ficha não confirmada','<p>'+esc(storageError)+'</p>'+btn('Voltar ao rascunho','close'))
  return
 }
 location.replace('#ficha/'+(team.length-1))
}
function resumedCards(){
 const cards=modes.filter(mode=>working(mode)).map(mode=>{
  const item=working(mode)
  const stage=isAdvanced(mode)?advancedNames[mode]+' · '+(item.step+1)+'/10 · '+advancedSteps(item)[item.step]:mode==='street'?'Streetrat · '+(item.step+1)+'/10 · '+steps[item.step]:'Criação rápida · '+(quickReview?'Revisão':'Identidade')
  return `<article class="resume"><div class="person">${portrait(item)}<div><h2>${esc(item.name.trim()||'Sem apelido')}</h2>${roles[item.role]} · ${stage}<small>${esc(draftMessage(mode))}</small></div></div>
  <div class="methods"><a href="#${target(mode)}" class="open">Continuar ${icon('arrow')}</a>${btn('Descartar','discard:'+mode)}</div></article>`
 }).join('')
 return cards?'<h3>Rascunhos</h3>'+cards:''
}
function discardDraft(mode){
 modal('Descartar rascunho?',`<p>Você vai perder as escolhas de ${esc(working(mode).name||'seu personagem')} na criação ${isAdvanced(mode)?advancedNames[mode]:mode==='street'?'Streetrat':'rápida'}. As fichas prontas serão mantidas.</p>${btn('Cancelar','close')} ${btn('Descartar','erase:'+mode,'red')}`)
}
function retryDrafts(){
 for(const mode of pending)persist(mode)
}
window.addEventListener('pagehide',retryDrafts)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)retryDrafts()
})
window.addEventListener('beforeunload',event=>{
 if(!pending.size)return
 retryDrafts()
 if(pending.size){event.preventDefault();event.returnValue=true}
})
window.addEventListener('storage',event=>{
 if(event.key!==key||!event.newValue||locked)return
 try{
  const data=JSON.parse(localStorage.getItem(key))
  const moved=(data.rosterStamp||0)!==rosterStamp
  const changed=moved||JSON.stringify(data.team)!==savedTeam
  loadDrafts(data,editingMode())
  if(moved){
   installRoster(data)
   if(['mestre','personagens','ficha'].includes(route))dialog.close()
  }else if(changed){
   const editing=dialog.open&&!!dialog.querySelector('#health,#check,#editStats,#level,#roleEdit,#strike,#applyBattle,.locker,.library,#roleUse')
   installRoster(data)
   if(dialog.open&&$('#netError')&&route==='ficha')$('#netError').textContent='Outra aba alterou as fichas. Reabra o painel para conferir os valores.'
   if(editing)modal('Ficha atualizada','<p role="alert">Outra aba alterou as fichas. Confira os dados antes de repetir a ação.</p>'+btn('Voltar','close'))
  }
  // A ordem pode ter mudado sem gasto de munição ou dano à ficha.
  if(route==='personagens'||(changed||!Cloud.uid()&&!dialog.open)&&['mestre','ficha'].includes(route))render()
 }catch{ /* Não substituir o estado em memória por dados ilegíveis. */ }
})

if(location.protocol!=='file:'&&window.isSecureContext&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./offline.js').catch(()=>{
  console.warn('Cache offline indisponível. O salvamento local continua independente do cache.')
 })
}
