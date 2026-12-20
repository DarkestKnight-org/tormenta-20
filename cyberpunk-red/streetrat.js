const steps=['Identidade e função','História de vida','Trajetória profissional','Atributos','Valores derivados','Perícias','Armas e proteção','Pertences e moradia','Cyberware','Revisão final']
const pages=['29–42','45–53','54–69','73–77','79–80','86–87','98','103 e 105','117','41']
const bondLabels=['Amizades','Inimigos','Amores perdidos']
function freshStreet(){
 return {step:0,name:'',role:0,life:{},career:{},counts:[0,0,0],contacts:[[],[],[]],language:'',notes:'',specialty:'',choices:{},zone:'Subúrbios',roll:0}
}
function careerFields(s){
 const fields={...careers[s.role]}
 if(s.career['Forma de trabalho']!=='Em parceria')delete fields.Parceiro
 if(s.career['Formação']!=='Solo após sair de um grupo')delete fields['Saída do grupo']
 for(const [i,label] of ['terrestre','aérea','marítima'].entries()){
  if(s.career.Meio!==['Terra','Ar','Mar'][i])delete fields['Atividade '+label]
 }
 return fields
}
function field(key,label,value,placeholder='',required=true){
 return `<label>${label}<input data-field="${key}" maxlength="${key==='name'?24:64}" ${required?'required pattern=".*\\S.*"':''} placeholder="${placeholder}" value="${esc(value||'')}"></label>`
}
function selectField(key,label,options,value,allowBlank=false){
 return `<label>${label}<select data-field="${key}" required>${allowBlank?'<option value="">Escolha…</option>':''}${options.map(v=>`<option ${v===value?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`
}
function lifeFields(fields,data,prefix){
 return Object.entries(fields).map(([k,v])=>selectField(prefix+':'+k,k,[...new Set(v.split('|'))],data[k],true)).join('')
}
function fillTable(fields,data,replace){
 for(const [k,v] of Object.entries(fields)){
  const options=v.split('|')
  if(replace||!data[k])data[k]=options[die(options.length)-1]
 }
}
function languages(s){
 return cultures.find(([key])=>key===s.life['Origem cultural'])?.[1].split(', ')||[]
}
function rollLife(s,replace){
 if(s.step===1){
  fillTable(roots,s.life,replace)
  if(replace||!s.language)s.language=languages(s)[die(languages(s).length)-1]
  bonds.forEach((table,i)=>{
   if(replace||!s.countsRolled)s.counts[i]=Math.max(0,die(10)-7)
   for(let j=0;j<s.counts[i];j++)fillTable(table,s.contacts[i][j]??={},replace)
  })
  s.countsRolled=true
 }else{
  fillTable(careerFields(s),s.career,replace)
  fillTable(careerFields(s),s.career,false)
 }
}
function storyStep(s,career){
 const toolbar=`<div class="storyTools">${btn(icon('die')+'Sortear pendentes','fill')}${btn('Sortear tudo','reroll')}</div>`
 if(career)return toolbar+'<div class="inputs">'+lifeFields(careerFields(s),s.career,'career')+'</div>'
 const options=languages(s)
 const first=lifeFields({'Origem cultural':roots['Origem cultural']},s.life,'life')
 const rest={...roots};delete rest['Origem cultural']
 return toolbar+`<div class="inputs">${first}
 <label>Idioma cultural · nível 4<input data-field="language" maxlength="45" required pattern=".*\\S.*" value="${esc(s.language)}" list="langs" placeholder="Escolha ou digite"><datalist id="langs">${options.map(x=>'<option>'+x+'</option>').join('')}</datalist></label>
 ${lifeFields(rest,s.life,'life')}</div>
 <h3>Relacionamentos</h3><p>Ao sortear, cada grupo recebe 1d10 − 7 vínculos, com mínimo de zero.</p>
 ${bonds.map((table,i)=>selectField('count:'+i,bondLabels[i],['0','1','2','3'],String(s.counts[i]))+
 Array.from({length:s.counts[i]},(_,j)=>{
 const contact=s.contacts[i][j]??={}
 return '<fieldset><legend>'+bondLabels[i]+' · '+(j+1)+'</legend><div class="inputs">'+field('bond:'+i+':'+j+':Nome','Nome opcional',contact.Nome,'',false)+lifeFields(table,contact,'bond:'+i+':'+j)+'</div></fieldset>'
 }).join('')).join('')}
 <label>Notas da história<textarea data-field="notes" maxlength="1600" rows="4">${esc(s.notes)}</textarea></label>`
}
const statGrid=obj=>'<div class="stats">'+Object.entries(obj).map(([k,v])=>'<b>'+k+' <strong>'+v+'</strong></b>').join('')+'</div>'
function skillSummary(s){
 return '<div class="skillSummary">'+templates[s.role].levels.map((v,i)=>v?stat(RED.skills[i][0],v):'').join('')+stat('Idioma · '+esc(s.language),4)+'</div>'
}
function kitSection(s,i,editable){
 const {lines,loss}=outfit(s)
 let out=lines.filter(x=>x.group===i).map(line=>{
  const opt=line.options.length>1&&editable
  return opt?selectField('choice:'+line.key,'Escolha um item',line.options.map(x=>x.label),line.label):
   stat(esc(line.label),i===8?'−'+line.hl+' HUM':esc(byId.get(line.id).category))
 }).join('')
 if(i===7){
  if(editable&&s.role!==6)out+=selectField('zone','Local do contêiner',['Subúrbios','Zona de combate'],s.zone)
  out+='<p>'+esc(housing(s))+'</p><p>Primeiro mês pago. '+(s.method?'Você pode gastar os 500 eb extras na próxima seção.':'Os 500 eb extras ficam no saldo inicial.')+'</p>'
 }
 if(i===8){
  const start=(s.method?advancedStats(s):streetStats(s)).EMP*10
  out+=stat('Perda de Humanidade','−'+loss)+stat('Humanidade final',(start-loss)+' / '+start)+stat('Empatia atual',Math.floor((start-loss)/10))
 }
 return out
}
function reviewPart(s,i){
 const pairs=values=>Object.entries(values).map(([k,v])=>stat(esc(k),esc(v))).join('')
 switch(i){
 case 0:return '<div class="person">'+identity({...s,rank:4})+'</div>'+Roles.summary(s,route!=='ficha')
 case 1:return pairs(s.life)+stat('Idioma cultural',esc(s.language)+' · 4')+bonds.map((fields,k)=>stat(bondLabels[k],s.counts[k])+s.contacts[k].slice(0,s.counts[k]).map(pairs).join('')).join('')+'<p class="notes">'+esc(s.notes)+'</p>'
 case 2:return pairs(Object.fromEntries(Object.keys(careerFields(s)).map(k=>[k,s.career[k]])))
 case 3:return '<p>1d10 · Linha '+s.roll+'</p>'+statGrid(streetStats(s))
 case 4:{
  const stats=streetStats(s),max=RED.maxHP(stats)
  return stat('PV máximos',max)+stat('Limite grave',Math.ceil(max/2))+stat('Teste de morte',stats.BODY)+stat('Humanidade antes dos implantes',stats.EMP*10)
 }
 case 5:return (s.specialty?stat('Especialidade',esc(s.specialty)):'')+skillSummary(s)
 default:return kitSection(s,i,false)
 }
}
function streetReview(s,editable){
 return steps.slice(0,9).map((label,i)=>`<section class="reviewPart"><div class="row"><h3>${label}</h3>${editable?btn('Editar','jump:'+i):''}</div>${reviewPart(s,i)}</section>`).join('')
}
function streetContent(s){
 const step=s.step
 if(step===0)return field('name','Apelido',s.name,'Como chamam você nas ruas?')+
  '<div class="roleGrid">'+roleData.map(x=>`<button type="button" data-do="role:${x.role}" aria-pressed="${s.role===x.role}">${portrait(x)}<span>${x.name}<small>${x.ability}</small></span></button>${s.role===x.role?'<p class="mobileRole" style="grid-row:'+(2+Math.floor(x.role/2))+'">'+esc(x.detail)+'</p>':''}`).join('')+'</div>'
 if(step===1||step===2)return '<p>Escolha as respostas ou sorteie as que faltam. Você pode alterar qualquer resultado.</p>'+storyStep(s,step===2)
 if(step===3)return '<p>Uma rolagem de 1d10 define os dez atributos da sua função. Você também pode informar o resultado de um dado físico.</p>'+
  btn(icon('die')+(s.roll?'Rolar novamente':'Rolar 1d10'),'rollStats')+selectField('roll','Resultado do dado',Array.from({length:10},(_,i)=>String(i+1)),String(s.roll),true)+(s.roll?statGrid(streetStats(s)):'')
 if(step===4)return reviewPart(s,4)+'<p>PV = 10 + 5 × a média de BODY e WILL arredondada para cima. Os implantes serão descontados na etapa de cyberware.</p>'
 if(step===5)return ([2,3,4].includes(s.role)?field('specialty',s.role===3?'Instrumento':'Área da ciência',s.specialty,s.role===3?'Ex. guitarra':'Ex. química'):'')+skillSummary(s)
 if(step<9)return kitSection(s,step,true)
 return streetReview(s,true)
}
function streetWizard(mode='street'){
 const advanced=isAdvanced(mode)
 const s=advanced?(advancedDrafts[mode]??=newAdvanced(mode)):(street??=freshStreet())
 const title=advanced?advancedNames[mode]:'Streetrat'
 const labels=advanced?advancedSteps(s):steps
 const x=roleData[s.role]
 return back('personagens','Personagens')+`<div class="row title"><h1>${title}</h1><small>${s.step+1} / 10</small></div>
 ${draftIndicator(mode)}${advanced&&Cloud.uid()&&!window.RED_SUPABASE.advancedDrafts?'<small>Rascunho apenas neste dispositivo. A ficha confirmada entra na sincronização.</small>':''}<progress value="${s.step+1}" max="10" aria-label="Criação ${title}"></progress>
 <div class="builder"><aside class="profile panel"><div class="person">${portrait(x)}<div><h2>${x.name}</h2>${x.ability} 4</div></div>
 <p>${esc(x.detail.split(' · ')[1])}</p>
 <ol>${labels.map((label,i)=>`<li class="${s.step===i?'here':''}">${label}</li>`).join('')}</ol></aside>
 <form id="street" class="panel"><h2 tabindex="-1">${labels[s.step]}</h2><small>Livro básico · pp. ${advanced?advancedPage(s):pages[s.step]}</small>
 ${advanced?advancedContent(s):streetContent(s)}
 ${s.step===0?Tutorial.role(s.role):''}
 <div class="wizardNav">${s.step?btn('Voltar','prev'):''}<button class="red" type="submit">${s.step===9?'Confirmar e abrir':s.editing?'Voltar à revisão':'Continuar'}${icon('arrow')}</button></div></form></div>`
}
function refreshStreet(top=false){
 saveDraft('street')
 const y=window.scrollY
 render()
 window.scrollTo(0,top?0:y)
}
function streetInput(el,s=street){
 const [key,k,j,sub]=el.dataset.field.split(':'),value=el.value
 if(key==='choice'){
  s.choices[k]=el.selectedIndex
 }else if(key==='count'){
  s.counts[k]=Number(value);s.countsRolled=true
 }else if(key==='bond')s.contacts[k][j][sub]=value
 else if(key==='roll')s.roll=Number(value)
 else if(k){
  s[key][k]=value
  if(k==='Origem cultural'&&(!s.method||!s.language))s.language=languages(s)[0]||''
 }else s[key]=value
 if(['choice','count','roll','zone'].includes(key)||['Origem cultural','Forma de trabalho','Formação','Meio'].includes(k)){
  if(s.method)refreshAdvanced()
  else refreshStreet()
 }else saveDraft(s.method||'street')
}
function streetAction(a,n){
 const s=street
 switch(a){
 case 'bio':modal('Registro de criação','<div class="bio">'+streetReview(c.story,false)+'</div>');return
 case 'role':
  if(n===s.role)return
  if(s.roll||Object.keys(s.career).length){
   modal('Trocar de função?','<p>Você mantém o apelido e a história geral. A trajetória profissional, os atributos, as perícias e o equipamento serão redefinidos.</p>'+btn('Cancelar','close')+' '+btn('Trocar','switchRole:'+n,'red'));return
  }
 case 'switchRole':
  dialog.close();delete s.special;Object.assign(s,{role:n,roll:0,career:{},choices:{},specialty:'',editing:false});break
 case 'prev':s.step=Math.max(0,s.step-1);s.editing=false;break
 case 'jump':s.step=n;s.editing=true;break
 case 'fill':rollLife(s,false);break
 case 'reroll':rollLife(s,true);break
 case 'rollStats':s.roll=die(10);break
 case 'next':
  if(s.step===9){
   confirmSheet('street',finishStreet(s));return
  }
  s.step=s.editing?9:s.step+1;s.editing=false;break
 default:return
 }
 refreshStreet(['prev','jump','next'].includes(a))
 if(a==='role'||a==='switchRole'){
  const selected=$('.roleGrid [aria-pressed=true]')
  selected.focus({preventScroll:true})
  if(matchMedia('(max-width:600px)').matches)selected.scrollIntoView({block:'center'})
 }
}
