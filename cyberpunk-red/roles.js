// Escolhas de criação no grau 4. O registro de origem não muda durante a partida.
const Roles=(()=>{
 const names={1:['Deflexão (2)','Recuperar falha (4)','Iniciativa','Precisão (3)','Ponto fraco','Percepção'],2:['Cirurgia','Fármacos','Criogenia'],4:['Campo','Aprimorar','Fabricar','Inventar']}
 const costs={1:[2,4,1,3,1,1],2:[1,1,1],4:[1,1,1,1]}
 const hints=[
 'Use um deck com conexão neural e plugues. Confira o inventário antes do Jack In. pp. 147, 196–208.',
 'Redistribua antes da iniciativa, fora do combate ou gastando a ação. Deflexão reduz o primeiro dano da rodada. Ponto fraco aumenta o primeiro acerto antes da armadura. p. 146.',
 'Cirurgia dá dois níveis por ponto. Some Fármacos e Criogenia para Tecnologia médica. Cada fórmula usa 200 eb em materiais por lote e uma hora. Só Medtech administra doses. pp. 149–150.',
 'O mestre confirma os fãs e se o pedido é possível. Fora de combate, conquiste quem não é hostil com a mesma DV. Um fã pode fazer um grande favor, até seis podem acompanhar você, multidões locais compram sua obra. pp. 144–145.',
 'Distribua oito níveis, até quatro por especialidade. Campo se aplica fora dos projetos. Uma melhoria por item. O mestre aprova invenções a partir da categoria cara. pp. 147–149.',
 'Público local. Evidência clara dá +1 e mais de quatro provas sólidas dão +2 cumulativos, sem Sorte. Para repetir a pauta, traga fatos novos. Rumores passivos ficam com o mestre. pp. 151–152.',
 'Traje social, apartamento sem aluguel e um funcionário. O mestre decide como ele reage à falha. Lealdade inicial 1d6 + 1, limite 10 entre sessões. pp. 153–157.',
 'Em perigo, gaste uma ação. Até 4 no d10 chama apoio. O d6 marca a demora e em 6 sobe o escalão. Falhou? Tente no próximo turno. O mestre controla a equipe. pp. 158–159.',
 'Consiga itens até a categoria cara. Ao vencer a negociação, escolha um acordo por transação. Ajuste 10% ou ganhe uma unidade ao comprar cinco iguais. pp. 159–160.',
 'Moto soma 4 aos seis testes de direção, pilotagem e mecânica veicular. Use um veículo por vez. A família pode trocar no dia seguinte. pp. 161–165.'
 ]
 const jobs=['Segurança','Operações secretas','Motorista','Netrunner','Técnico']
 const staff=[
 '377476484 586278482 485378663 478477472 385287467 577276574',
 '485468573 386286665 675576374 565368764 384487484 583778363',
 '586465655 577557473 688474562 874547564 783576464 686685353',
 '678754553 784683464 568866443 785644655 588553646 876647444',
 '885734456 876835544 865843376 885744455 773753663 785863355'
 ]
 const drugs=coreData.filter(x=>x.category==='Fármacos')
 const vehicles='compact-groundcar gyrocopter jetski roadbike helicopter high-performance-groundcar speedboat av-4-multipurpose-aerodyne cabin-cruiser superbike aerozep av-9-super-aerodyne super-groundcar yacht'.split(' ').map(k=>byId.get('red.veiculos.'+k))
 const cars=vehicles.map(x=>x.name)
 const upgrades=['Vidro blindado','Comunicações','NOS','Lança-chamas','Metralhadora','Assentos','Contrabando','Chassi pesado','Arma branca','Aríete','Espinhos','Moradia','Blindagem','Segurança','Foguetes','Suporte pesado','Suspensão flutuante','Motor AV-4','Interface de moto']
 function options(fleet){
  const rank=fleet.length+1
  const out=cars.flatMap((v,i)=>rank>=[1,1,1,1,5,5,5,7,7,7,9,9,9,9][i]?[['v'+i,v]]:[])
  fleet.forEach((v,j)=>{
   if(!v.startsWith('v'))return
   const car=+v.slice(1),bike=[3,9].includes(car),small=bike||[1,2].includes(car)
   const auto=[0,5,12].includes(car),sea=[2,6,8,13].includes(car),land=auto||bike
   const heavy=fleet.includes(j+'-7'),house=fleet.includes(j+'-11')
   upgrades.forEach((u,i)=>{
    const id=j+'-'+i,count=fleet.filter(x=>x===id).length
    if(i>=12&&rank<5||i===17&&rank<7)return
    if(i===7&&small||i===8&&!land&&!sea||i===9&&!auto&&(!sea||small)||i===10&&!auto)return
    if(i===11&&(!(auto||[7,8,10,13].includes(car))||[0,5].includes(car)&&!heavy))return
    if([14,15].includes(i)&&!heavy||[16,17].includes(i)&&!land||i===18&&!bike)return
    if(count&&!(i===0&&count<2||[2,3,4,8,10,14].includes(i)||!small&&[5,6].includes(i)||i===15&&house&&(auto||[8,10,13].includes(car))))return
    out.push([id,'#'+(j+1)+' · '+u])
   })
  })
  return out
 }
 function defaults(s){
  const role=s.role,known=[s.language,...(s.extras||[]).filter(x=>x.i===21).map(x=>x.name)].map(x=>norm(x||''))
  return {role,points:({1:[0,0,0,0,0,4],2:[2,1,1],4:[2,2,2,2]})[role]||[],formulas:[2],job:0,
   language:['Japonês','Espanhol','Árabe','Russo','Mandarim','Francês','Italiano'].find(x=>!known.includes(norm(x)))||'Suaíli',
   fleet:['v0','0-7','0-11','v3']}
 }
 function valid(s,v){
  const r=s.role,rank=s.rank||4
  if(v?.role!==r)return false
  if(names[r]&&(!Array.isArray(v.points)||v.points.length!==names[r].length||!v.points.every(x=>Number.isInteger(x)&&x>=0&&x<=(r===2?5:rank))||v.points.reduce((t,x,i)=>t+x*costs[r][i],0)!==rank*(r===4?2:1)))return false
  if(r===2)return Array.isArray(v.formulas)&&v.formulas.length===v.points[1]&&new Set(v.formulas).size===v.points[1]&&v.formulas.every(i=>Number.isInteger(i)&&drugs[i])
  if(r===6)return rank<3||Number.isInteger(v.job)&&!!jobs[v.job]
  if(r===8)return rank<3||typeof v.language==='string'&&!!norm(v.language)&&!['streetslang',s.language,...(s.extras||[]).filter(x=>x.i===21).map(x=>x.name)].some(x=>norm(x||'')===norm(v.language))
  if(r===9)return Array.isArray(v.fleet)&&(rank===10?v.fleet.length>=rank:v.fleet.length===rank)&&v.fleet.every((x,j)=>options(v.fleet.slice(0,j)).some(([id])=>id===x))
  return true
 }
 const get=s=>valid(s,s.special)?s.special:defaults(s)
 function describe(s,v=get(s)){
  const r=s.role,p=v.points
  let out=names[r]?.map((t,i)=>t+' '+p[i]).join(' · ')||''
  if(r===2)out+=' · Cirurgia '+p[0]*2+' / Tecnologia médica '+(p[1]+p[2])+' · '+v.formulas.map(i=>drugs[i].name).join(', ')+['',' · Bomba criogênica',' · Bomba e acesso a tanque',' · Bomba e tanque próprio',' · Bomba dupla e três tanques',' · Bomba tripla e seis tanques'][p[2]]
  if(r===6)out=jobs[v.job]||''
  if(r===8)out=[v.language,...(v.languages||[])].filter(Boolean).map(t=>t+' '+(v.languageLevels?.find(x=>x.name===t)?.level||4)).join(' · ')
  if(r===9)out=v.fleet.map((x,i)=>(i+1)+'. '+options(v.fleet.slice(0,i)).find(([id])=>id===x)[1]).join(' · ')
  return out
 }
 const editable=r=>[1,2,4,6,8,9].includes(r)
 function summary(s,edit){
  if(!s.role&&edit){
   const equipment=s.bag?s:s.method?buildCheck(s):outfit(s)
   if(equipment.bag){
    const g=Net.inventory(equipment),slots=Net.state(equipment).slots
    return '<p>'+hints[0]+'</p><p>'+(g.ready?'Pronto para conectar':'Faltam deck, conexão neural ou plugues. Confira o kit.')+' · '+slots.reduce((t,x)=>t+Net.cost(x.k),0)+' / '+g.size+' espaços'+(g.extra?' + 1 hardware':'')+'</p><p>'+slots.map(x=>Net.item(x.k).en).join(' · ')+'</p>'
   }
  }
  return '<p>'+hints[s.role]+'</p><p>'+esc(describe(s))+'</p>'+(edit&&editable(s.role)?btn('Especialização','special'):'')
 }
 function finish(s,p){
  p.special=structuredClone(get(s))
  if(p.story)p.story.special=structuredClone(p.special)
  if(!p.role){p.net=Net.state(p);p.worm=false}
  const grant=(id,qty=1)=>{(p.bag['red.'+id]??={qty:0}).qty+=qty}
  if(p.role===2){
   const cryo=p.special.points[2]
   if(cryo)grant('equipamentos.cryopump')
   if(cryo>=3)grant('equipamentos.cryotank',cryo===4?3:1)
  }
  if(p.role===6){
   if(!s.life||s.method==='complete')for(const part of ['footwear','jacket','bottoms','top'])grant('roupas.businesswear-'+part)
   p.staff={row:die(6)-1,loyalty:die(6)+1}}
 }
 const {select,flag,show}=InterfaceUI
 function edit(play=false,role=c?.role){
  const mode=editingMode(),source=c,s=play?RED.career(c,role):working(mode),r=s.role,v=structuredClone(get(s)),rank=s.rank||4
  let html=''
  if(names[r])html='<div class="attributes pair">'+names[r].map((t,i)=>numberField('p'+i,t,v.points[i],0,Math.floor(rank/costs[r][i]))).join('')+'</div>'
  if(r===2)html+=drugs.map((x,i)=>flag('d'+i,x.name,v.formulas.includes(i))).join('')
  if(r===6)html=select('job','Especialista',jobs.map((t,i)=>[i,t]))
  if(r===8)html='<label>Novo idioma da cultura local<input required maxlength="50" name="language" value="'+esc(v.language)+'"></label>'
  if(r===9)html=v.fleet.map((x,i)=>select('v'+i,'Escolha '+(i+1),options(v.fleet.slice(0,i)))).join('')
  show(abilities[r]+' '+rank,Tutorial.role(r)+'<form id="roleEdit"><p>'+hints[r]+'</p>'+html+'<p role="status" id="roleCost"></p><button class="red">Salvar escolhas</button></form>')
  const f=$('#roleEdit'),fields=f.elements
  if(r===6)fields.job.value=v.job
  if(r===9)v.fleet.forEach((x,i)=>fields['v'+i].value=x)
  f.oninput=()=>{
   if(names[r]){
    v.points=v.points.map((_,i)=>fields['p'+i].valueAsNumber)
    $('#roleCost').textContent='Gasto '+v.points.reduce((t,x,i)=>t+x*costs[r][i],0)+' / '+(r===4?2*rank:rank)
   }
   if(r===2)v.formulas=drugs.flatMap((_,i)=>fields['d'+i].checked?[i]:[])
   if(r===6)v.job=+fields.job.value
   if(r===8)v.language=fields.language.value.trim()
   if(r===9)v.fleet.forEach((_,i)=>{
    const el=fields['v'+i],value=el.value,choices=options(v.fleet.slice(0,i))
    if(i){el.replaceChildren(...choices.map(([id,label])=>new Option(label,id)));if(choices.some(([id])=>id===value))el.value=value}
    v.fleet[i]=el.value
   })
   $('#netError').textContent=valid(s,v)?'':r===8?'Escolha um idioma novo.':'Confira o total de pontos.'+(r===2?' Selecione uma fórmula por ponto de Fármacos.':'')
   f.querySelector('button').disabled=!valid(s,v)
  }
  f.oninput()
  f.onsubmit=e=>{
   e.preventDefault()
   if(!f.isConnected||!valid(s,v))return
   if(play){
    if(source!==c)return
    if(c.dead||c.unconscious)return $('#netError').textContent='Sem condições de agir.'
    if(Encounter.playerView(c,id)){
     if(Cloud.uid())return $('#netError').textContent='Ajuste fora do combate compartilhado.'
     const next=structuredClone(c);RED.career(next,r).special=v
     return spend(next,describe(s,v))
    }
    s.special=v;dialog.close();log(c,describe(s,v))
   }else{s.special=v;saveDraft(mode);dialog.close();render()}
  }
 }
 function spend(p,text){
  const model=Encounter.source(),s=model.scene,k='pc'+id
  if(s.order[s.turn]?.key!==k||s.spent||!p.hp&&!s.saved)return $('#netError').textContent='Aguarde sua ação na iniciativa.'
  model.all[k]=p;s.spent=2;Encounter.commit(model,text,[k])
 }
 function play(r=c.role,memberIndex=0){
  const p=c,career=RED.career(p,r)
  if(!career)return
  const rank=career.rank,v=get(career),levels=v.points,tech=RED.derive(p).stats.TECH
  const chance=[0,2,2,3,3,4,4,5,5,6,7][rank]
  if(!r)return InterfaceUI.open()
  const choices=[],add=(label,base,dv)=>choices.push({label,base,dv})
  let fields='',info='',button='Rolar'
  if(editable(r)&&!career.special&&r!==1)return edit(true,r)
  if(r===1)return edit(true,r)
  if(r===2){
   if(levels[0])add('Cirurgia',tech+2*levels[0],15)
   if(levels[1]+levels[2])add('Tecnologia médica',tech+levels[1]+levels[2],13)
   for(const i of v.formulas)add('Sintetizar '+drugs[i].name+' · '+(levels[1]+levels[2])+' doses',tech+levels[1]+levels[2],13)
  }
  if(r===3)['Um fã','Até seis fãs','Multidão'].slice(0,rank<3?2:3).forEach((t,i)=>add(t,rank,8+2*i))
  if(r===4){
   names[4].forEach((name,i)=>{if(levels[i])add(name,levels[i],9)})
   fields=select('skill','Perícia do projeto',[53,54,55,57,59,65,66].map(i=>[i,RED.skills[i][0]]))+select('price','Categoria e prazo',['Barato ou cotidiano · 1 h','Custoso · 6 h','Premium · 1 dia','Caro · 1 semana','Muito caro · 2 semanas','Luxo · 1 mês','Superluxo · 1 mês por 10.000 eb'].map((t,i)=>[i,t]))
  }
  if(r===5)fields=flag('clear','Prova clara')+flag('many','Mais de quatro provas sólidas')
  if(r===6){
   if(rank<3)return show(abilities[r]+' '+rank,Tutorial.role(r)+'<p>'+Campaign.benefit(r,rank)+'</p>')
   const member=memberIndex?v.members[memberIndex-1]:p.staff
   if(v.members?.length)fields=select('staffIndex','Funcionário',[v,...v.members].map((m,i)=>[i,(i+1)+' · '+jobs[m.job]]))
   if(!member)button='Gerar funcionário'
   else{
    const stats=staff[member.job??v.job].split(' ')[member.row].split('').map(Number)
    info='INT REF DEX TECH COOL WILL MOVE BODY EMP · '+stats.join(' / ')+' · '+RED.maxHP({WILL:stats[5],BODY:stats[7]})+' PV · Morte '+stats[7]
    fields+=numberField('loyalty','Lealdade atual',member.loyalty,-99,999)
   }
  }
  if(r===7)fields=select('unit','Apoio solicitado',['Segurança corporativa','Patrulha local','Xerife','Agente de recuperação','C-SWAT','Federal'].flatMap((name,i)=>rank>=[1,3,5,8,9,10][i]?[[i,name]]:[]).reverse())
  if(r===8){const b=RED.base(p,48);add('Negociação + Operador',b.value+rank,13);for(const lang of [v.language,...(v.languages||[])].filter(Boolean))add('Idioma · '+lang,RED.derive(p).stats.INT+(v.languageLevels?.find(x=>x.name===lang)?.level||4),13)}
  if(r===9){
   fields=select('vehicle',rank===10?'Veículo em destaque':'Em uso',v.fleet.flatMap((x,i)=>x.startsWith('v')?[[i,cars[x.slice(1)]+' #'+(i+1)]]:[]))
   button=rank===10?'Destacar veículo':'Registrar veículo'
  }
  if(r===2)fields='<p>Saldo '+p.cash+' eb. Sintetizar consome 200 eb mesmo em caso de falha.</p>'
  if(choices.length)fields=select('choice','Teste',choices.map((x,i)=>[i,x.label]))+fields+numberField('dv',r===8?'Oposição ou DV':'DV',choices[0].dv,1,99)
  show(abilities[r]+' '+rank,Tutorial.role(r)+'<form id="roleUse">'+'<p>'+esc(Campaign.benefit(r,rank))+'</p><p>'+esc(describe(career,v))+'</p>'+'<p>'+esc(info)+'</p>'+fields+'<p id="abilityFormula" role="status"></p><button class="red">'+button+'</button></form>')
  const form=$('#roleUse'),f=form.elements
  if(f.staffIndex)f.staffIndex.value=memberIndex
  if(r===9&&p.vehicle!=null)f.vehicle.value=p.vehicle
  function preview(){
   const x=choices[f.choice?.value],pen=RED.derive(p).penalty
   let base=x?.base,formula=''
   if(x){
    if(r===4){
     const i=+f.skill.value,j=+f.price.value
     base+=RED.base(p,i).value-levels[0]
     f.dv.value=[9,13,17,21,24,29,29][j]
     if(x.label==='Campo')formula=' · Reparo por '+levels[0]*10+' min'
    }
    f.dv.readOnly=r===3||r===4||r===2&&+f.choice.value>=Number(!!levels[0])+1
    formula='Base '+base+' − Ferimento '+pen+' + 1d10 vs. '+f.dv.value+formula
   }else if(r===5)formula='Aceitação até '+(chance+Number(f.clear.checked)+2*f.many.checked)+' em 1d10'
   else if(r===6&&p.staff)formula='1d6 abaixo de '+f.loyalty.value
   $('#abilityFormula').textContent=formula
   return {x,base:base-pen,formula}
  }
  form.oninput=e=>{if(e.target===f.staffIndex)return play(r,+f.staffIndex.value);if(e.target===f.choice)f.dv.value=choices[f.choice.value].dv;preview()}
  preview()
  form.onsubmit=e=>{
   e.preventDefault()
   if(c!==p||!form.isConnected||p.dead||p.unconscious)return $('#netError').textContent='Ação indisponível.'
   const {x,base,formula}=preview()
   let result=formula
   if(x){
    if(r===2&&x.label.startsWith('Sintetizar')&&p.cash<200)return $('#netError').textContent='São necessários 200 eb para o lote.'
    if(r===4&&x.label==='Inventar'&&+f.price.value<3)return $('#netError').textContent='Escolha categoria cara ou superior.'
    const t=RED.roll(base,+f.dv.value)
    result=x.label+' · '+formula+' ['+t.d+(t.extra?' + ('+t.extra+')':'')+'] = '+t.total+(t.success?' · Sucesso':' · Falha')
    if(r===2&&x.label.startsWith('Sintetizar')){
     const next=structuredClone(p)
     next.campaign=Campaign.state(next)
     next.cash-=200
     const drug=drugs[v.formulas[+f.choice.value-Number(!!levels[0])-1]]
     if(t.success)(next.bag[drug.id]??={qty:0}).qty+=levels[1]+levels[2]
     result+=' · Materiais −200 eb · Saldo '+next.cash+' eb'
     const s=next.campaign
     s.journal.unshift({version:++s.version,text:result,when:new Date().toLocaleString('pt-BR'),ip:s.ip,pm:0,cash:next.cash,eb:-200})
     applyPersonal(p,next,result)
     if(dialog.open)return
     return show(abilities[r],'<p>'+esc(result)+'</p>'+btn('Concluir','close'))
    }
   }else if(r===5){const d=die(10);result+=' · '+d+(d<=chance+Number(f.clear.checked)+2*f.many.checked?' · Aceita':' · Rejeitada')}
   else if(r===6){
    if(!p.staff){p.staff={row:die(6)-1,loyalty:die(6)+1};result=jobs[v.job]+' · Lealdade '+p.staff.loyalty}
    else{const d=die(6),m=memberIndex?v.members[memberIndex-1]:p.staff;m.loyalty=+f.loyalty.value;result+=' · '+d+(m.loyalty<=0?' · Traição':d<m.loyalty?' · Cumpre':' · Mestre decide')}
   }else if(r===7){
    const d=die(10),delay=d<=rank?die(6):0
    result='Reforços · d10 '+d+(delay?' · '+delay+' rodada(s) · '+['4 seguranças · NC 8, SP 7, PV 20','4 policiais · NC 10, SP 7, PV 25','2 agentes · NC 14, SP 13, PV 35','1 agente · NC 16, SP 15, PV 50','2 C-SWAT · NC 15, SP 18, PV 35','2 federais · NC 14, SP 11, PV 35'][+f.unit.value+Number(delay===6&&rank<10)]+(delay===6&&rank===10?' · Duas equipes':''):' · Sem resposta')
    if(!Cloud.uid()&&Encounter.playerView(p,id))return spend(p,result)
   }else if(r===9){p.vehicle=+f.vehicle.value;result='Em uso · '+f.vehicle.selectedOptions[0].text}
   if(!log(p,result))return
   show(abilities[r],'<p>'+esc(result)+'</p>'+btn('Concluir','close'))
  }
 }
 return {summary,edit,finish,play,valid,get,options,names,jobs,drugs,hints,vehicles}
})()
