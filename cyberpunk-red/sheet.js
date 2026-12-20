// Controles da ficha e prévias de alteração.
const numberField=(name,label,value,min,max)=>`<label>${label}<input required type="number" name="${name}" value="${value}" min="${min}" max="${max}"></label>`
function editStats(){
 const fields=Object.entries(c.stats).map(([key,value])=>numberField(key,key,value,2,key==='BODY'&&c.effects?12:8)).join('')
 modal('Editar atributos',`<form id="editStats"><p>Edição livre após a criação. BODY inclui os implantes instalados.</p>
 <div class="attributes">${fields}</div>
 ${numberField('humanity','Humanidade atual',c.humanity,0,80)}
 <p id="derived" aria-live="polite"></p><button class="red">Salvar alterações</button></form>`)
 const f=$('#editStats')
 function previewStats(){
  const stats=Object.fromEntries(Object.keys(c.stats).map(k=>[k,f.elements[k].valueAsNumber]))
  const max=RED.maxHP(stats),humanity=f.elements.humanity
  humanity.max=Math.max(0,stats.EMP*10-(c.effects?.capLoss||0))
  const hp=c.hp?Math.max(1,max-(RED.maxHP(c.stats)-c.hp)):0
  $('#derived').textContent=f.matches(':valid')?
   'PV '+hp+' / '+max+' · Limite grave '+Math.ceil(max/2)+' · EMP atual '+Math.floor(humanity.value/10):
   'Confira os limites. A Humanidade pode chegar a '+humanity.max+'.'
  return {stats,hp,humanity:humanity.valueAsNumber,luck:Math.min(c.luck,stats.LUCK)}
 }
 f.oninput=previewStats
 previewStats()
 f.onsubmit=e=>{
  e.preventDefault()
  Object.assign(c,previewStats())
  if(c.effects)c.effects.maxHumanity=Number(f.elements.humanity.max)
  dialog.close();log(c,'Atributos atualizados · '+$('#derived').textContent)
 }
}
function skillList(){
 const learned=RED.training(c)
 const extra=learned?[...(learned.language?[null]:[]),...(learned.extras||[])].map((x,j)=>{
  const i=RED.skills.length+j+Number(!learned.language),{name,value}=RED.base(c,i)
  return '<div class="skill" data-name="'+esc(name)+' '+(x?RED.skills[x.i][1]:'INT')+'"><button data-do="test:'+i+'">'+icon('die')+esc(name)+'</button><span>'+(x?.level??learned.culture??4)+'</span><strong>'+value+'</strong></div>'
 }).join(''):''
 const spec=i=>learned?.specs?.[i]?' · '+esc(learned.specs[i]):c.story?.specialty&&((i===52&&c.role===3)||(i===24&&[2,4].includes(c.role)))?' · '+esc(c.story.specialty):''

 const stats=Object.entries(RED.derive(c).stats).map(([k,v])=>`<b>${k} <strong>${v}</strong></b>`).join('')
 return `<div class="stats">${stats}</div>${btn('Editar atributos','stats','wide')}
 <input id="filterSkills" type="search" placeholder="Buscar perícia ou atributo" aria-label="Buscar perícia ou atributo">
 <div class="row legend"><span>Perícia · Atributo</span><span>Nível　 Base</span></div>
 <div class="skillList">${extra}${RED.skills.map(([name,key],i)=>key?`<div class="skill" data-name="${name} ${key}${spec(i)}">
 <button data-do="test:${i}">${icon('die')}<span>${name}${spec(i)} <small>${key}</small></span></button>
 <button data-do="level:${i}" aria-label="Editar nível de ${name}, atual ${c.levels[i]}">${c.levels[i]}</button>
 <strong>${RED.base(c,i).value}</strong></div>`:'').join('')}</div>
 <p id="noSkill" hidden>Nenhuma perícia encontrada.</p>`
}
function level(i){
 const [name,key]=RED.skills[i]
 modal(esc(name),`<form id="level"><p>Correção manual sem custo. Para gastar pontos de melhoria, use Estado → Campanha.</p>${numberField('points','Nível de perícia',c.levels[i],0,10)}
 <p>${key} ${RED.derive(c).stats[key]} · Base <b id="baseVal">${RED.base(c,i).value}</b></p>
 <button class="red">Salvar nível</button></form>`)
 const f=$('#level')
 f.oninput=()=>$('#baseVal').textContent=RED.derive(c).stats[key]+Number(f.elements.points.value)
 f.onsubmit=e=>{
  e.preventDefault()
  c.levels[i]=Number(f.elements.points.value)
  dialog.close();log(c,name+' · Nível '+c.levels[i])
 }
}
function test(i,attack=false){
 if(i===3)return !RED.career(c,0)?modal('Interface necessária','<p>Disponível para Netrunner.</p>'):InterfaceUI.open()
 if(attack&&c.net&&(c.net.spent||c.net.meat||c.net.online&&!Net.inventory(c).vision))return modal('Ação física indisponível','<p>Confira o turno em Netrunning.</p>')
 const weapon=attack?byId.get(c.gun):null
 if(attack&&Encounter.playerView(c,id))return modal('Combate em curso','<p>O mestre resolve ataques e desconta munição na iniciativa. Para um teste sem custo, use a aba Perícias.</p>'+(Cloud.uid()?'':back('mestre','Abrir iniciativa')))
 const profile=weapon?Fight.profile(c,'weapon'):null
 if(c.unconscious)return modal('Inconsciente','<p>Aguarde um minuto na mesa e registre o despertar em Saúde.</p>')
 if(c.dead)return modal('Personagem morto','<p>Testes indisponíveis.</p>')
 if(weapon?.capacity)try{Fight.attackAmmo(c)}catch(err){return modal('Confira a munição',notice(err.message))}
 if(weapon?.capacity&&!c.ammo)return modal('Sem munição',btn('Recarregar','reload'))
 const {name:skill,parts,value,penalty}=RED.base(c,i)
 const name=weapon?weapon.name+' · '+skill:skill
 modal(esc(name),`<form id="check">${Tutorial.skill(i)}<p>${parts} + 1d10</p>
 ${profile?.range.length?'<label>Faixa de distância<select name="distance">'+profile.range.map((d,j)=>'<option value="'+d+'" '+(d==='N/A'?'disabled':'')+'>'+['0–6','7–12','13–25','26–50','51–100','101–200','201–400','401–800'][j]+' m · DV '+d+'</option>').join('')+'</select></label>':''}
 ${numberField('dv',attack?'DV ou resultado da esquiva':'Dificuldade (DV)',Number(profile?.range[0])||(i===3?10:13),1,99)}
 <div class="attributes pair">${numberField('luck','Sorte · '+c.luck+' disponível',0,0,c.luck)}
 ${numberField('mod','Modificador',0,-99,99)}</div>
 <p id="formula"></p><p id="dvHint" class="dvHint" role="status"></p><button class="red">${icon('die')}Rolar 1d10</button></form>`)
 const f=$('#check')
 function compute(){
  const luck=Number(f.elements.luck.value),mod=Number(f.elements.mod.value)
  const injuries=weapon?(profile.range.length?4*RED.injury(c,'h2')+2*RED.injury(c,'h4'):2*RED.injury(c,'b9')):0
  const precision=weapon?RED.career(c,1)?.special?.points?.[3]||0:0
  const base=value-penalty+luck+mod-injuries+precision
  $('#formula').textContent=(precision?'Precisão +'+precision+' · ':'')+'1d10 + ('+base+') vs. DV '+f.elements.dv.value
  const dv=f.elements.dv.valueAsNumber
  $('#dvHint').textContent=f.elements.dv.validity.valid?'DV é o valor de dificuldade. Para superar '+dv+', faça '+(dv+1)+' ou mais no total. Empate é falha.':'Informe uma DV de 1 a 99.'
  return {luck,mod,base,injuries,dv}
 }
 f.oninput=e=>{if(e.target.name==='distance')f.elements.dv.value=e.target.value;compute()};compute()
 f.onsubmit=e=>{
  e.preventDefault()
  const {luck,mod,base,dv,injuries}=compute()
  if(weapon?.id.endsWith('bows-crossbows'))try{Fight.arrow(c)}catch(err){return modal('Sem flechas',notice(err.message))}
  let {d,extra,total,success}=RED.roll(base,dv)
  if(weapon&&RED.career(c,1)?.special?.points?.[1]&&d===1){extra=0;total=base+1;success=total>dv}
  if(weapon?.capacity)c.ammo--
  if(attack&&c.net){c.net.meat=true;c.net.rev++}
  c.luck-=luck
  const damage=weapon&&success?Array.from({length:profile.dice},()=>die(6)):[]
  const result=name+' · '+parts+(weapon&&RED.career(c,1)?.special?.points?.[3]?' + Precisão '+RED.career(c,1).special.points[3]:'')+(injuries?' − Lesão '+injuries:'')+(luck?' + Sorte '+luck:'')+(mod?' + ('+mod+')':'')+' + d10 ['+d+']'+(extra?' '+(extra>0?'+ ':'− ')+'d10 ['+Math.abs(extra)+']':'')+' = '+total+' vs. DV '+dv+(damage.length?' · Dano ['+damage.join(', ')+'] = '+damage.reduce((a,b)=>a+b,0)+(damage.filter(v=>v===6).length>=2&&!c.ammoTypes[c.gun]?.id.includes('rubber')?' · Crítica':''):'')
  const title=success?'Sucesso':'Falha'
  if(!log(c,title+' · '+result))return
  modal(title,'<p>'+esc(result)+'</p>'+btn('Concluir','close','red'))
 }
}
function deathSave(){
 if(c.hp||c.dead)return
 if(Encounter.playerView(c,id))return modal('Combate em curso','<p>Resolva o teste no início do turno pela iniciativa do mestre.</p>')
 const {d,total,dead,deathPenalty}=RED.death(c)
 const result='Teste de morte · '+d+' + '+(c.deathPenalty+RED.deathBase(c))+' = '+total+' vs. BODY '+c.stats.BODY
 Object.assign(c,{dead,deathPenalty})
 if(!log(c,result+(dead?' · Morte':' · Sobreviveu')))return
 modal(dead?'Morte':'Sobreviveu', '<p>'+result+'</p>'+btn('Fechar','close'))
}
function historyList(){
 return c.log.length?c.log.map(l=>'<p>'+esc(l)+'</p>').join(''):'<p>Nenhuma ação registrada.</p>'
}
