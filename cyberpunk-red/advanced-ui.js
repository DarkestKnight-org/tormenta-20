function methodLinks(){
 const methods=[
  ['streetrat','Streetrat','Use atributos, perícias e kit da função.',street],
  ['edgerunner','Edgerunner','Role cada atributo e ajuste as perícias da função.',advancedDrafts.edgerunner],
  ['complete','Complete Package','Distribua pontos e compre seu equipamento.',advancedDrafts.complete],
  ['nova','Criação rápida','Experimente uma ficha de demonstração.',draft]
 ]
 return '<h3>Nova ficha</h3><div class="advancedLinks">'+methods.map(([key,title,detail,resume])=>{
  const body='<span><b>'+title+'</b><small>'+detail+'</small></span>'+icon(resume?'arrow':'plus')
  return key==='nova'?'<button data-do="new">'+body+'</button>':'<a href="#'+key+'">'+body+'</a>'
 }).join('')+'</div>'
}
const advancedSteps=s=>steps.map((label,i)=>complete(s)?({6:'Equipamentos',7:'Moda e moradia',8:'Implantes'}[i]||label):i===8?'Implantes e extras':label)
const advancedPage=s=>({3:complete(s)?'78':'74–77',5:complete(s)?'81–85 e 90':'88–89',6:complete(s)?'91–104':'98',7:complete(s)?'102 e 105':'103 e 105',8:'104–105, 110–117 e 358–367',9:'41–42'}[s.step]||pages[s.step])
const notice=msg=>msg?'<p class="blocked" role="alert">'+esc(msg)+'</p>':''
const budget=(title,n,max)=>`<div class="balance" role="status"><strong>${title} · ${max-n} / ${max}</strong><span>${esc(balanceError(n)||'Distribuição completa')}</span></div>`
function numeric(key,label,value,min,max){
 return `<label class="allocation"><span>${label}</span><select data-field="${key}" required>${min===1&&!value?'<option value="">—</option>':''}${Array.from({length:max-min+1},(_,i)=>'<option '+(value===min+i?'selected':'')+'>'+(min+i)+'</option>').join('')}</select></label>`
}
function statEditor(s){
 if(complete(s))return '<p>Cada atributo começa em 6 como sugestão. Ajuste entre 2 e 8 até somar 62.</p>'+budget('Atributos',62-s.points.reduce((a,b)=>a+b,0),62)+
  '<div class="inputs">'+statKeys.map((key,i)=>numeric('points:'+i,key,s.points[i],2,8)).join('')+'</div>'
 const stats=advancedStats(s)
 return '<p>Role um d10 por atributo ou selecione o resultado do dado físico. Cada coluna usa a tabela de '+roles[s.role]+'.</p>'+
 btn(icon('die')+'Rolar pendentes','rollRest')+'<div class="inputs">'+statKeys.map((key,i)=>`<div class="dieRow">${numeric('rolls:'+i,key+' <small>· d10</small>',s.rolls[i],1,10)}<button type="button" aria-label="Rolar ${key}" data-do="single:${i}">${icon('die')}</button><strong>${stats[key]??'—'}</strong></div>`).join('')+'</div>'+notice(attributeError(s))
}
function derivedReview(s){
 if(attributeError(s))return notice(attributeError(s))
 const result=buildCheck(s)
 if(result.error)return notice(result.error)
 const {stats,loss,humanity,maxHumanity,bonuses,chipSkills,skin,pain,bag,groups,neural,audio,headSP,armor,suit,head}=result,max=RED.maxHP(stats)
 return stat('PV máximos',max)+stat('Limite grave',Math.ceil(max/2))+stat('Teste de morte','BODY '+stats.BODY)+
 stat('Humanidade inicial',stats.EMP*10)+stat('Perda por implantes','−'+loss)+stat('Humanidade atual / máxima',humanity+' / '+maxHumanity)+stat('Empatia atual',Math.floor(humanity/10))+
 (humanity<10?notice('EMP 0. Confira as consequências com o mestre (p. 232).'):'')+
 (bag[cyberId('neural-link')]?stat('Espaços neurais',neural+' / 5'):'')+
 (bag[cyberId('cyberaudio-suite')]?stat('Espaços auditivos',audio+' / '+(bag[cyberId('sensor-array')]?8:3)):'')+
 ['Moda','Interno','Externo'].map(g=>groups[g]?stat('Espaços · '+g,groups[g]+' / 7'):'').join('')+
 stat('SP · cabeça / corpo',headSP+' / '+armor)+
 stat('Penalidade · REF, DEX, MOVE',-Math.max(byId.get(suit)?.penalty||0,byId.get(head)?.penalty||0))+
 (skin?stat('Proteção implantada',skin+' SP'):'')+(pain?stat('Editor de dor','Ignora penalidade grave'):'')+
 Object.entries(bonuses).map(([i,v])=>stat(RED.skills[i][0],'+'+v)).join('')+chipSkills.map(i=>stat(RED.skills[i][0],'Chip · mínimo 3')).join('')
}
function skillEditor(s){
 const rows=RED.skills.map(([name,key],i)=>{
  if(!allowedSkill(s,i))return ''
  const min=minimum(s,i)
  const spec=[24,32,52].includes(i)&&s.levels[i]?field('spec:'+i,specialties[i],s.specs?.[i],'Informe a especialidade',false):''
  return `<div class="skillChoice" data-search="${esc(norm(name+' '+key+' '+skillNames[i]))}">${numeric('levels:'+i,name+'<small>'+key+(min?' · mín. 2':'')+'</small>',s.levels[i],min,6)}${spec}<details class="skillNote"><summary>Quando usar</summary>${Tutorial.skill(i)}</details></div>`
 }).join('')
 const culture=complete(s)?numeric('culture','Idioma · '+esc(s.language)+'<small>INT · 4 grátis</small>',s.culture,4,6):stat('Idioma · '+esc(s.language),'4 grátis')
 return '<p>'+ (complete(s)?'As 13 básicas começam em 2. As demais podem ficar em zero.':'Distribua entre as 20 perícias da função, de 2 a 6.')+' Máximo 6. Cada nível custa 1 ponto ou 2 nas marcadas com ×2.</p>'+
 budget('Perícias',skillBalance(s),86)+btn('Usar distribuição da função','preset')+culture+
 (complete(s)?'<h3>Especialidades adicionais</h3>'+s.extras.map((x,j)=>`<div class="extra">${field('extra:'+j,specialties[x.i],x.name)}${numeric('extraLevel:'+j,skillCost(x.i)===2?'×2':'Nível',x.level,1,6)}${btn('Remover','dropSpec:'+j)}</div>`).join('')+
 '<div class="storyTools">'+Object.entries(specialties).map(([i,label])=>btn('+ '+label,'addSpec:'+i)).join('')+'</div>':'')+
 '<label>Filtrar perícias<input type="search" id="findSkill" placeholder="Nome ou atributo"></label><div class="inputs">'+rows+'</div><p id="skillIssue">'+esc(skillError(s))+'</p>'
}
function skillReview(s){
 return '<div class="skillSummary">'+stat('Idioma · '+esc(s.language),s.culture)+s.levels.map((v,i)=>v?stat(RED.skills[i][0]+(s.specs?.[i]?' · '+esc(s.specs[i]):''),v):'').join('')+
 s.extras.map(x=>stat(specialties[x.i]+' · '+esc(x.name),x.level)).join('')+'</div>'
}
const shopStep=(s,x)=>!complete(s)?8:fashionable(x)?7:x.category==='Cyberware'?8:6
function receipt(s,i,editable){
 return s.cart.map((line,j)=>{
  const x=byId.get(line.id)
  if(shopStep(s,x)!==i)return ''
  const {label,cost}=purchase(x,line.variant)
  return `<div class="receipt"><span>${esc(label)}<small>${cost-line.fashion} eb gerais${line.fashion?' · '+line.fashion+' eb de moda':''}</small></span>${editable?btn('Remover','refund:'+j):''}</div>`
 }).join('')||'<p>Sem compras nesta seção.</p>'
}
function balances(s){
 const {general,fashion}=wallet(s)
 return `<div class="balance" role="status"><strong>Geral · ${general} eb</strong>${complete(s)?'<strong>Moda · '+fashion+' eb</strong>':''}</div>`
}
function shop(s){
 const list=merchandise.filter(x=>shopStep(s,x)===s.step)
 const categories=[...new Set(list.map(x=>x.category))].sort()
 const selected=categories.includes(s.filter)?s.filter:categories.includes('Armas')?'Armas':categories[0]
 return balances(s)+'<p>O saldo geral fica na ficha.'+(complete(s)?' A verba de moda expira ao confirmar.':' Você tem 500 eb além do kit.')+'</p>'+
 (s.step===6?'<p>A primeira arma comum e a primeira proteção de cada local ficam equipadas. Compre munição à parte.</p>':'')+
 '<div class="inputs">'+selectField('filter','Categoria',categories,selected)+'<label>Buscar item<input id="findItem" type="search" placeholder="Nome em português ou inglês"></label></div>'+
 '<div id="goods">'+goods(s,selected,'')+'</div><h3>Compras</h3>'+receipt(s,s.step,true)
}
function goods(s,category,query){
 const list=merchandise.filter(x=>shopStep(s,x)===s.step&&x.category===category&&norm(x.name+' '+x.en+' '+cyberGroup(x)).includes(norm(query)))
 if(!list.length)return '<p>Nenhum item encontrado nesta categoria.</p>'
 const selected=list.find(x=>x.id===s.product)||list[0]
 return `<label>Item<select data-field="product">${list.map(x=>`<option value="${x.id}" ${selected===x?'selected':''}>${esc(x.name)} · ${price(x)}</option>`).join('')}</select></label><div id="offer">${offer(s,selected)}</div>`
}
function offer(s,x){
 const options=variants(x)
 return '<p>'+esc(x.detail)+'</p><small>Livro básico · p. '+x.page+'</small>'+
 (options[0]?selectField('variant',x.sp?'Local da proteção':x.category==='Munições'?'Tipo de munição':'Perícia',options,options[0]):'')+
 (complete(s)&&fashionable(x)?selectField('payment','Pagamento',['Moda primeiro','Somente verba geral'],'Moda primeiro'):'')+
 '<div id="quote">'+quote(s,x,options[0],true)+'</div>'
}
function quote(s,x,variant,useFashion){
 const {qty,cost}=purchase(x,variant),fashion=useFashion&&fashionable(x)?Math.min(cost,wallet(s).fashion):0
 const line={id:x.id,variant,fashion}
 const error=transact({...s},null,line)
 return stat('Quantidade '+qty+(x.hl?' · −'+qty*x.hl+' HUM':''),cost+' eb')+
 (fashion?stat('Moda / geral',fashion+' / '+(cost-fashion)+' eb'):'')+
 notice(error)+`<button class="wide" type="button" data-do="buy" ${error?'disabled':''}>${icon('plus')}Comprar · ${cost} eb</button>`
}
function advancedSection(s,i,edit){
 if(i<3)return edit?streetContent(s):reviewPart(s,i)
 if(i===3)return edit?statEditor(s):attributeError(s)?'':(!complete(s)?'<p>d10 · '+s.rolls.join(' / ')+'</p>':'')+statGrid(advancedStats(s))
 if(i===4)return derivedReview(s)+'<p>PV = 10 + 5 × a média de BODY e WILL arredondada para cima. Inclui o kit e os implantes já escolhidos.</p>'
 if(i===5)return edit?skillEditor(s):skillReview(s)
 let out=''
 if(!complete(s)&&i<8)return kitSection(s,i,edit)
 if(!complete(s))out='<h3>Kit de '+roles[s.role]+'</h3>'+outfit(s).lines.filter(l=>l.group===8).map(l=>edit&&l.options.length>1?selectField('choice:'+l.key,'Escolha um implante',l.options.map(x=>x.label),l.label):stat(l.label,'−'+l.hl+' HUM')).join('')+'<h3>Extras</h3>'
 if(i===7)out+=(edit&&s.role!==6?selectField('zone','Local do contêiner',['Subúrbios','Zona de combate'],s.zone):'')+'<p>'+esc(housing(s))+' · Primeiro mês pago.</p>'
 out+=edit?shop(s):receipt(s,i,false)
 if(i===8)out+=(edit?derivedReview(s):balances(s)+'<p>Apenas o saldo geral passa para a ficha.</p>')
 return out
}
function advancedReview(s,editable){
 const errors=advancedErrors(s)
 return '<h3>'+advancedNames[s.method]+'</h3>'+advancedSteps(s).slice(0,9).map((label,i)=>`<section class="reviewPart"><div class="row"><h3>${label}${editable&&s.lastEdit===i?' <small>· Revisado</small>':''}</h3>${editable?btn('Editar','jump:'+i):''}</div>${notice(errors[i])}${advancedSection(s,i,false)}</section>`).join('')
}
function advancedContent(s){
 return s.step===9?advancedReview(s,true):advancedSection(s,s.step,true)
}

function refreshAdvanced(top=false,selector){
 const active=document.activeElement
 const marker=active.dataset.field?'[data-field="'+CSS.escape(active.dataset.field)+'"]':active.dataset.do?'[data-do="'+CSS.escape(active.dataset.do)+'"]':null
 const offset=active.getBoundingClientRect().top
 const query=$('#findItem')?.value,filter=$('#findSkill')?.value
 const variant=variantValue(),payment=$('[data-field=payment]')?.value
 saveDraft(route)
 render()
 if(!top){
  for(const [id,value] of [['#findItem',query],['#findSkill',filter]])if(value&&$(id)){
   $(id).value=value;advancedInput($(id))
  }
 }
 if(!top)for(const [key,value] of [['variant',variant],['payment',payment]]){
  const el=$('[data-field='+key+']')
  if(el&&value){
   el.value=value
   if(el.selectedIndex<0)el.selectedIndex=0
   advancedInput(el)
  }
 }
 const target=selector?$(selector):top?$('#street h2'):marker?$(marker):null
 if(target?.disabled)$('#quote .blocked')?.scrollIntoView({block:'center'})
 else if(target){
  target.focus({preventScroll:true})
  if(top||selector)target.scrollIntoView({block:top?'start':'center'})
  else{
   const balance=$('#street .balance')
   const gap=balance&&getComputedStyle(balance).position==='sticky'?balance.offsetHeight+12:12
   const safe=Math.max(gap,Math.min(offset,innerHeight-target.offsetHeight-12))
   window.scrollBy(0,target.getBoundingClientRect().top-safe)
  }
 }else if(top)window.scrollTo(0,0)
}
const currentProduct=()=>byId.get($('[data-field=product]').value)
const variantValue=()=>$('[data-field=variant]')?.value||''
document.addEventListener('keydown',event=>{
 if(event.key==='Enter'&&['findItem','findSkill'].includes(event.target.id))event.preventDefault()
 const el=event.target
 if(!isAdvanced(route)||event.altKey||event.metaKey||event.ctrlKey||event.shiftKey)return
 if(!['Home','End'].includes(event.key)||!el.matches('#street select[data-field]'))return
 if(!['levels','points','culture','extraLevel'].includes(el.dataset.field.split(':')[0]))return
 // No WebKit, End pode rolar o documento e ocultar a perícia atrás do saldo fixo.
 event.preventDefault()
 el.selectedIndex=event.key==='Home'?0:el.options.length-1
 advancedInput(el)
})
function advancedInput(el){
 const s=advancedDrafts[route]
 const [k,i]=el.dataset.field?.split(':')||[]
 if(el.id==='findSkill'){
  document.querySelectorAll('.skillChoice').forEach(row=>row.hidden=!row.dataset.search.includes(norm(el.value)))
  return
 }
 if(el.id==='findItem'||k==='filter'){
  s.filter=$('[data-field=filter]').value
  if(k==='filter')$('#findItem').value=''
  $('#goods').innerHTML=goods(s,s.filter,$('#findItem').value)
  if(k)saveDraft(route)
  return
 }
 if(k==='product'){
  s.product=el.value;saveDraft(route)
  $('#offer').innerHTML=offer(s,currentProduct());return
 }
 if(['variant','payment'].includes(k)){
  $('#quote').innerHTML=quote(s,currentProduct(),variantValue(),!$('[data-field=payment]')?.selectedIndex);return
 }
 if(k==='spec'||k==='extra'){
  if(k==='spec')(s.specs??={})[i]=el.value
  else s.extras[i].name=el.value
  $('#skillIssue').textContent=skillError(s)
  saveDraft(route);return
 }
 if(['levels','rolls','points','culture','extraLevel'].includes(k)){
  if(k==='culture')s.culture=Number(el.value)
  else if(k==='extraLevel')s.extras[i].level=Number(el.value)
  else s[k][i]=Number(el.value)
  refreshAdvanced();return
 }
 if(k==='count'&&Number(el.value)<s.counts[i]&&!confirm('Ocultar os últimos vínculos deste grupo na ficha? Você pode recuperar os dados aumentando a quantidade.')){
  el.value=s.counts[i];return
 }
 if(k)streetInput(el,s)
}
function advancedAction(a,n){
 const s=advancedDrafts[route]
 if(!s)return
 const fail=msg=>modal('Confira as escolhas',notice(msg)+btn('Voltar','close'))
 switch(a){
 case 'next':{
  const errors=advancedErrors(s)
  if(s.step===9){
   if(errors.some(Boolean)){
    const part=document.querySelectorAll('#street .reviewPart')[errors.findIndex(Boolean)]
    part.querySelector('button').focus({preventScroll:true});part.scrollIntoView({block:'start'});return
   }
   confirmSheet(route,finishAdvanced(s));return
  }
  if(errors[s.step]){
   if($('#findSkill')){$('#findSkill').value='';advancedInput($('#findSkill'))}
   return fail(errors[s.step])
  }
  s.lastEdit=s.editing?s.step:null
  s.step=s.editing?9:s.step+1;s.editing=false;break
 }
 case 'prev':s.step=Math.max(0,s.step-1);s.editing=false;break
 case 'jump':s.step=n;s.editing=true;break
 case 'role':
  if(n===s.role)return
  if(Object.keys(s.career).length||s.editing||s.rolls.some(Boolean)||s.cart.length){
   modal('Trocar de função?', '<p>A trajetória profissional será reiniciada. '+(complete(s)?'Você mantém atributos, perícias e compras.':'Os dados serão lidos na nova tabela. Apenas perícias e opções de kit compatíveis serão mantidas. Confira os extras.')+' A moradia seguirá a nova função.</p>'+btn('Cancelar','close')+' '+btn('Trocar','switchRole:'+n,'red'));return
  }
 case 'switchRole':
  dialog.close();changeAdvancedRole(s,n)
  return refreshAdvanced(false,'.roleGrid [aria-pressed=true]')
 case 'fill':rollLife(s,false);break
 case 'reroll':
  if(!confirm('Substituir as respostas desta seção por outro sorteio?'))return
  rollLife(s,true);break
 case 'single':s.rolls[n]=die(10);break
 case 'rollRest':s.rolls=s.rolls.map(v=>v||die(10));break
 case 'preset':
  if((s.extras.length||s.culture>4||s.levels.some((v,i)=>v>minimum(s,i)))&&!confirm('Substituir os níveis e especialidades adicionais pelo modelo da função?'))return
  s.levels=templates[s.role].levels.slice();s.extras=[];s.culture=4;break
 case 'addSpec':
  s.extras.push({i:n,level:1,name:''})
  return refreshAdvanced(false,'[data-field="extra:'+(s.extras.length-1)+'"]')
 case 'dropSpec':s.extras.splice(n,1);break
 case 'buy':{
  const x=currentProduct(),variant=variantValue(),{cost}=purchase(x,variant)
  const fashion=fashionable(x)&&!$('[data-field=payment]')?.selectedIndex?Math.min(wallet(s).fashion,cost):0
  const error=transact(s,null,{id:x.id,variant,fashion})
  if(error)return fail(error)
  s.product=x.id;s.filter=x.category
  break
 }
 case 'refund':{
  const error=transact(s,n)
  if(error)return fail(error)
  break
 }
 default:return
 }
 refreshAdvanced(['next','jump','prev'].includes(a))
}
