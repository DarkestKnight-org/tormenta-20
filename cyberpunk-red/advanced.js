// Criação · pp. 41–42, 74–90. Os 20 índices por função coincidem com os modelos das pp. 86–87.
const advancedNames={edgerunner:'Edgerunner',complete:'Complete Package'}
const isAdvanced=k=>Object.hasOwn(advancedNames,k)
const advancedDrafts={}
const basics=[0,1,2,5,19,21,23,27,30,31,45,50,51]
const specialties={21:'Idioma',23:'Conhecimento local',24:'Ciência',32:'Artes marciais',52:'Instrumento'}
const skillCost=i=>RED.skills[i][0].includes('×2')?2:1
const complete=s=>s.method==='complete'
const allowedSkill=(s,i)=>!!RED.skills[i]?.[1]&&(complete(s)||!!templates[s.role].levels[i])
const minimum=(s,i)=>allowedSkill(s,i)&&(!complete(s)||basics.includes(i))?2:0
function newAdvanced(method){
 const s={...freshStreet(),method,rolls:Array(10).fill(0),points:Array(10).fill(6),extras:[],cart:[],culture:4}
 s.levels=RED.skills.map((_,i)=>minimum(s,i))
 return s
}
function advancedStats(s){
 return Object.fromEntries(statKeys.map((k,i)=>[k,complete(s)?s.points[i]:templates[s.role].rows[s.rolls[i]-1]?.[i]]))
}
function attributeError(s){
 if(!complete(s))return statKeys.some((_,i)=>!Number.isInteger(s.rolls[i])||s.rolls[i]<1||s.rolls[i]>10)?'Informe um d10 para cada atributo.':''
 if(s.points.length!==10||s.points.some(v=>!Number.isInteger(v)||v<2||v>8))return 'Cada atributo deve ficar entre 2 e 8.'
 return balanceError(62-s.points.reduce((a,b)=>a+b,0))
}
const balanceError=n=>n?(n>0?'Distribua mais ':'Retire ')+Math.abs(n)+(Math.abs(n)===1?' ponto.':' pontos.'):''
function skillBalance(s){
 return 86-s.levels.reduce((t,v,i)=>t+v*skillCost(i),0)-s.extras.reduce((t,x)=>t+x.level*skillCost(x.i),0)-(s.culture-4)
}
function skillError(s){
 if(s.levels.length!==RED.skills.length||s.levels.some((v,i)=>!Number.isInteger(v)||v<minimum(s,i)||v>(allowedSkill(s,i)?6:0)))return 'Confira a lista da função e os limites dos níveis.'
 if(!Number.isInteger(s.culture)||s.culture<4||s.culture>(complete(s)?6:4))return 'Confira o nível do idioma cultural.'
 const names=new Set(['21:streetslang','21:'+norm(s.language),'23:lar'])
 for(const x of s.extras){
  if(!complete(s)||!Object.hasOwn(specialties,x.i)||!Number.isInteger(x.level)||x.level<1||x.level>6)return 'Confira os níveis das especialidades.'
  const key=x.i+':'+norm(x.name)
  if(!norm(x.name)||names.has(key))return 'Nomeie cada especialidade sem repetir idioma ou área.'
  names.add(key)
 }
 for(const i of [24,32,52])if(s.levels[i]){
  const name=norm(s.specs?.[i]||'')
  if(!name||names.has(i+':'+name))return 'Informe uma especialidade única em '+specialties[i]+'.'
 }
 return balanceError(skillBalance(s))
}
function changeAdvancedRole(s,role){
 const old=outfit(s)
 s.role=role;delete s.special;s.career={}
 if(complete(s))return
 s.levels=s.levels.map((v,i)=>allowedSkill(s,i)?Math.max(2,v):0)
 s.choices={}
 for(const line of outfit(s).lines){
  const match=old.lines.find(o=>o.key===line.key)
  const idx=line.options.findIndex(o=>o.label===match?.label)
  if(idx>0)s.choices[line.key]=idx
 }
}

// Compras · pp. 96–105, 344–346. Cada linha retém a origem do pagamento.
const cyberId=slug=>'red.cyberware.'+slug
const cyberGroup=x=>x.category==='Cyberware'?x.detail.split(' · ')[0]:''
const fashionable=x=>x.category==='Roupas'||cyberGroup(x)==='Moda'
const merchandise=coreData.filter(x=>canCarry(x)&&x.price>0&&!['Fármacos','Modificações de veículo','Veículos'].includes(x.category))
const bullets=['Pistola média','Pistola pesada','Pistola muito pesada','Fuzil']
const calibers={
 basic:[...bullets,'Balote','Cartucho','Flecha'],
 'armor-piercing':[...bullets,'Balote','Flecha','Granada','Foguete'],
 incendiary:[...bullets,'Flecha','Granada','Cartucho'],
 smart:[...bullets,'Flecha','Foguete'],
 expansive:[...bullets,'Flecha','Balote'],rubber:[...bullets,'Flecha','Balote']
}
function variants(x){
 if(x.sp)return ['Corpo','Cabeça']
 if(x.category==='Munições'){
  const code=x.id.split('.')[2].replace('-ammunition','')
  return calibers[code]||(['biotoxin','sleep','poison'].includes(code)?['Flecha','Granada']:['Granada'])
 }
 if(x.id===cyberId('skill-chip'))return RED.skills.filter(([,key])=>key).map(([name])=>name)
 return ['']
}
function purchase(x,variant){
 const qty=x.category==='Munições'?!['Granada','Foguete'].includes(variant)?10:1:x.detail.includes('Instalar em par')?2:1
 const cost=x.price*(x.category==='Munições'?1:qty)*(variant.includes('×2')?2:1)
 return {id:x.id,variant,cost,qty,label:x.name+(variant?' · '+variant:'')+(qty>1?' × '+qty:'')}
}
function wallet(s){
 const kit=complete(s)?null:outfit(s),bag=kit?.bag||{}
 let general=kit?500:2550,fashion=kit?0:800
 for(const line of s.cart){
  const x=byId.get(line.id)
  if(!merchandise.includes(x)||!variants(x).includes(line.variant))return {error:'Item ou opção de compra inválida.'}
  const {qty,cost}=purchase(x,line.variant)
  if(!Number.isInteger(line.fashion)||line.fashion<0||line.fashion>cost||line.fashion&&!fashionable(x))return {error:'A verba de moda só paga roupas e Fashionware.'}
  general-=cost-line.fashion;fashion-=line.fashion
  ;(bag[line.id]??={qty:0}).qty+=qty
 }
 const error=general<0?'Faltam '+(-general)+' eb na verba geral.':fashion<0?'Verba de moda insuficiente.':''
 return {bag,general,fashion,error}
}
function transact(s,index,line){
 const cart=s.cart.slice()
 if(line)cart.push(line)
 else cart.splice(index,1)
 const next={...s,cart},funds=wallet(next)
 const error=funds.error||implants(next,funds.bag).error||''
 // Uma edição de função ou EMP pode invalidar várias compras de uma vez.
 if(!line&&error&&buildCheck(s).error){
  s.cart=cart
  return ''
 }
 if(!error)s.cart=cart
 return error
}

// Distribui as opções em peças distintas. Pares consomem custo e HUM duas vezes.
// Tenta outra distribuição quando uma peça longa não cabe nos espaços restantes.
function fits(capacities,items){
 const ordered=items.sort((a,b)=>b.size-a.size||b.pair-a.pair)
 function place(i){
  if(i===ordered.length)return true
  const {size,pair,kind}=ordered[i]
  for(let j=0;j<capacities.length;j++){
   const slot=capacities[j]
   if(ordered[i].bases&&!ordered[i].bases.includes(slot))continue
   if(slot.left<size||kind&&slot[kind])continue
   slot.left-=size
   if(kind)slot[kind]=true
   if(pair){
    for(let k=j+1;k<capacities.length;k++){
     const other=capacities[k]
     if(ordered[i].bases&&!ordered[i].bases.includes(other))continue
     if(other.left<size||kind&&other[kind])continue
     other.left-=size
     if(kind)other[kind]=true
     if(place(i+1))return true
     other.left+=size
     if(kind)other[kind]=false
    }
   }else if(place(i+1))return true
   slot.left+=size
   if(kind)slot[kind]=false
  }
  return false
 }
 return place(0)
}
function implants(s,bag){
 const count=k=>bag[cyberId(k)]?.qty||0,stats=advancedStats(s)
 let loss=0,capLoss=0,chips=0,neural=count('subdermal-grip'),audio=0
 const groups={},eyes=[],arms=[],legs=[],limbs=[]
 const arm=count('cyberarm'),leg=count('cyberleg'),eye=count('cybereye')
 const slot=left=>({left})
 const slots=(n,size)=>Array.from({length:n},()=>slot(size))
 const armSlots=slots(arm,4),legSlots=slots(leg,3)
 const fail=error=>({error})
 for(const [id,{qty}] of Object.entries(bag)){
  const x=byId.get(id),group=cyberGroup(x)
  if(!group)continue
  const k=id.slice('red.cyberware.'.length)
  loss+=x.hl*qty
  if(x.hl)capLoss+=(group==='Borg'?4:2)*qty
  groups[group]=(groups[group]||0)+qty
  if(group==='Neural'&&k!=='neural-link'){
   if(x.detail.includes('Soquete de chips'))chips+=qty
   else neural+=qty
  }
  if(group==='Auditivo'&&k!=='cyberaudio-suite')audio+=qty
  if(['cybereye','cyberarm','cyberleg'].includes(k))continue
  const pair=x.detail.includes('Instalar em par')
  const size=Number(x.detail.match(/(\d) espaços/)?.[1]||1)
  for(let j=0;j<qty;j+=pair?2:1){
   if(group==='Óptico')eyes.push({size,pair})
   if(group==='Braço')arms.push({size:k==='standard-hand'?0:size,organic:x.detail.includes('orgânico'),kind:k.endsWith('-hand')?'hand':''})
   if(group==='Perna')legs.push({size:k==='standard-foot'?0:size,pair,organic:['standard-foot','talon-foot'].includes(k),kind:k.endsWith('-foot')?'foot':''})
   if(group==='Membro')limbs.push({size:k.endsWith('covering')?0:1,kind:k.endsWith('covering')?'cover':'shield'})
  }
 }
 for(const group of ['Moda','Interno','Externo'])if(groups[group]>7)return fail(group+' · limite de 7 espaços.')
 for(const k of ['neural-link','cyberaudio-suite','sensor-array','artificial-shoulder-mount','multioptic-mount','implanted-linear-frame-sigma'])if(count(k)>1)return fail('Só uma instalação de '+byId.get(cyberId(k)).name+'.')
 if(count('kerenzikov')+count('sandevistan')>1)return fail('Escolha apenas um acelerador neural.')
 if(neural&&!count('neural-link'))return fail('Instale a conexão neural primeiro.')
 if(neural>5)return fail('Conexão neural sem espaços livres (5).')
 if(chips>count('chipware-socket'))return fail('Cada chip exige um soquete livre.')
 if((audio||count('sensor-array'))&&!count('cyberaudio-suite'))return fail('Instale o sistema auditivo primeiro.')
 if(audio>3+5*count('sensor-array'))return fail('Sistema auditivo sem espaços livres.')
 if(eye>2+5*count('multioptic-mount')||!fits(slots(eye,3),eyes))return fail('Confira os olhos cibernéticos. São 3 espaços por olho e um olho distinto por peça do par.')
 if(arm>2+2*count('artificial-shoulder-mount')||leg>2)return fail('Limite de membros excedido.')
 if(count('cyberdeck')>Object.keys(bag).reduce((t,id)=>t+(id.startsWith('red.equipamentos.cyberdeck-')?bag[id].qty:0),0))return fail('Compre um cyberdeck para integrar ao braço.')
 const organicArms=slots(Math.max(0,2-arm),1),organicLegs=slots(2-leg,1)
 const bodySlots=[...armSlots,...legSlots,...organicArms,...organicLegs]
 const options=[...arms,...legs,...limbs].map(item=>{
  const bases=arms.includes(item)?armSlots:legs.includes(item)?legSlots:[...armSlots,...legSlots]
  return {...item,bases:item.organic?bases.concat(arms.includes(item)?organicArms:organicLegs):bases}
 })
 if(!fits(bodySlots,options))return fail('Confira os membros e espaços livres. Braço cibernético comporta 4, perna 3. Pares exigem dois membros compatíveis.')
 const graft=count('grafted-muscle-and-bone-lace'),sigma=count('implanted-linear-frame-sigma')
 stats.BODY=Math.min(10,stats.BODY+2*graft)
 if(sigma&&(!graft||stats.BODY<6))return fail('Sigma exige um enxerto e BODY 6 após o enxerto.')
 if(sigma)stats.BODY=12
 const humanity=stats.EMP*10-loss
 if(humanity<0)return fail('Humanidade ficaria negativa. Remova um implante ou reveja EMP.')
 const bonuses={}
 if(count('techhair')&&count('chemskin'))bonuses[46]=2
 if(count('light-tattoo')>=3||count('superchrome-covering'))bonuses[49]=(count('light-tattoo')>=3?2:0)+(count('superchrome-covering')?2:0)
 if(count('voice-stress-analyzer'))bonuses[51]=bonuses[44]=2
 if(count('toxin-binders'))bonuses[6]=2
 if(count('audiovox')){
  bonuses[42]=2
  if(['voz','canto','vocal'].includes(norm(s.specs?.[52]||'')))bonuses[52]=2
 }
 if(count('techscanner'))for(const i of [53,54,55,57,59,65,66])bonuses[i]=2
 if(count('medscanner'))bonuses[2]=bonuses[61]=2
 const skin=count('subdermal-armor')?11:count('skin-weave')?7:0
 const chipSkills=s.cart.filter(l=>l.id===cyberId('skill-chip')).map(l=>RED.skills.findIndex(([name])=>name===l.variant))
 return {stats,loss,humanity,maxHumanity:stats.EMP*10-capLoss,bonuses,skin,chipSkills,pain:!!count('pain-editor'),groups,neural,audio}
}

function buildCheck(s){
 const funds=wallet(s)
 if(funds.error)return funds
 const effects=implants(s,funds.bag)
 if(effects.error)return {...funds,error:effects.error}
 const armor=part=>s.cart.find(l=>l.variant===part)?.id
 const suit=complete(s)?armor('Corpo')||null:standardArmor
 const head=complete(s)?armor('Cabeça')||null:standardArmor
 const gun=Object.keys(funds.bag).find(id=>byId.get(id).category==='Armas')||null
 const protection=id=>Math.max(byId.get(id)?.sp||0,effects.skin)
 return {...funds,...effects,gun,suit,head,armor:protection(suit),headSP:protection(head)}
}
function advancedErrors(s){
 const errors=[]
 if(!s.name.trim())errors[0]='Informe o apelido.'
 if(!s.language.trim()||norm(s.language)==='streetslang'||Object.keys(roots).some(k=>!s.life[k]))errors[1]='Complete a história e indique um idioma cultural diferente de Streetslang.'
 if(Object.keys(careerFields(s)).some(k=>!s.career[k]))errors[2]='Complete a trajetória da função.'
 errors[3]=attributeError(s)
 errors[5]=skillError(s)
 if(!errors[3])errors[8]=buildCheck(s).error
 return errors
}
function finishAdvanced(s){
 if(advancedErrors(s).some(Boolean))throw Error('Criação incompleta')
 const {stats,bag,gun,suit,head,armor,headSP,humanity,maxHumanity,bonuses,pain,skin,chipSkills,general}=buildCheck(s)
 const effects={maxHumanity,capLoss:stats.EMP*10-maxHumanity,bonuses,pain,skin,chipSkills}
 const story=structuredClone(s)
 for(const i of Object.keys(story.specs||{}))if(!s.levels[i])delete story.specs[i]
 return RED.restore({name:s.name.trim(),role:s.role,rank:4,stats,levels:s.levels,bag,gun,suit,head,armor,headSP,humanity,effects,
  ammo:complete(s)?0:undefined,worm:!!bag['red.programas.worm'],cash:general,story,
  log:[advancedNames[s.method]+' · '+roleData[s.role].name+' · '+general+' eb disponíveis']})
}
