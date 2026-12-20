// Campanha · RED 1.22, pp. 143–165, 377–385, 408–411.
// A prévia trabalha numa cópia. Alterações só são persistidas ao confirmar a revisão.
const Campaign=(()=>{
 const gifts=coreData.filter(x=>/militech-cowboy|emg-86-railgun|tsunami-arms-helix/.test(x.id))
 const homes=coreData.filter(x=>x.category==='Moradia')
 const meals=coreData.filter(x=>x.category==='Estilo de vida')
 const market=[...merchandise,...coreData.filter(x=>x.category==='Veículos')]
 const careers=p=>[p,...(p.campaign?.roles||[])]
 const rank=(p,r)=>RED.career(p,r)?.rank||0
 const require=(condition,message)=>{if(!condition)throw Error(message)}
 const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
 const label=(t,length=64)=>{
  require(typeof t==='string'&&t.trim()&&t.trim().length<=length,'Preencha o nome ou a referência.')
  return t.trim()
 }
 const state=p=>p.campaign||{version:0,ip:0,roles:[],journal:[],refs:[],storage:[],initial:p.cash}
 const training=p=>{
  const t=RED.training(p)||{}
  const specs={...t.specs}
  if(p.story?.specialty)specs[p.role===3?52:24]??=p.story.specialty
  return {language:t.language,culture:t.culture??4,extras:structuredClone(t.extras||[]),specs}
 }
 const knows=(p,i,name)=>{
  const t=training(p),fix=RED.career(p,8)?.special
  const list=[t.specs[i],...t.extras.filter(x=>x.i===i).map(x=>x.name)]
  if(i===21)list.push('Streetslang',t.language,fix?.language,...(fix?.languages||[]))
  if(i===23)list.push('lar')
  return list.some(x=>x&&norm(x)===norm(name))
 }
 function spend(s,next,mult){
  require(integer(next,1,10),'O limite é 10. Não pule níveis.')
  const cost=next*mult
  require(s.ip>=cost,'Custo de '+cost+' PM. Faltam '+(cost-s.ip)+' PM.')
  s.ip-=cost
  return ' · '+next+' × '+mult+' = '+cost+' PM'
 }
 function languages(p){
  const v=RED.career(p,8)?.special
  return [v?.language,...(v?.languages||[])].filter(Boolean).map(name=>({name,level:v.languageLevels?.find(x=>x.name===name)?.level||4}))
 }
 function skill(p,q){
  const s=p.campaign,t=s.training??=training(p)
  let i=q.i,level,title,set
  if(q.type==='fixerLanguage'){
   const lang=languages(p)[q.index]
   require(lang&&Number.isInteger(q.index),'Idioma desconhecido.')
   i=21;level=lang.level;title='Idioma · '+lang.name
   set=n=>{
    const v=RED.career(p,8).special
    v.languageLevels=[...(v.languageLevels||[]).filter(x=>x.name!==lang.name),{name:lang.name,level:n}]
   }
  }else if(q.type==='culture'){
   require(t.language,'Sem idioma cultural.')
   i=21;level=t.culture;title='Idioma · '+t.language;set=n=>t.culture=n
  }else if(q.type==='extra'){
   const x=t.extras[q.index]
   require(Number.isInteger(q.index)&&x,'Especialidade não encontrada.')
   i=x.i;level=x.level;title=specialties[i]+' · '+x.name;set=n=>x.level=n
  }else if(q.type==='new'){
   require(Number.isInteger(i)&&Object.hasOwn(specialties,i),'Escolha uma especialidade.')
   const name=label(q.name,48)
   require(!knows(p,i,name),'Especialidade já conhecida. Aumente o nível existente.')
   title=specialties[i]+' · '+name;level=0
   if(!p.levels[i]&&![21,23].includes(i))set=n=>{p.levels[i]=n;t.specs[i]=name}
   else set=n=>t.extras.push({i,name,level:n})
  }else{
   require(Number.isInteger(i)&&RED.skills[i]?.[1],'Perícia inválida.')
   level=p.levels[i]
   require(level||![24,32,52].includes(i),'Escolha Nova especialidade para definir o ramo.')
   title=RED.skills[i][0]+(t.specs[i]?' · '+t.specs[i]:'');set=n=>p.levels[i]=n
  }
  const cost=spend(s,level+1,20*skillCost(i))
  set(level+1)
  return title+' · '+level+' → '+(level+1)+cost
 }
 function benefit(r,n){
  const band=[0,0,0,1,1,2,2,3,3,4,5][n]
  switch(r){
   case 0:return (2+Math.floor((n-1)/3))+' ações NET ou uma física. Equipamento exigido. pp. 147 e 196–198.'
   case 1:return n+' pontos para distribuir. '+Roles.hints[1]
   case 2:return Roles.hints[2]
   case 3:return ['Palcos locais','Clubes conhecidos','Grandes clubes','Salas de concerto e vídeo local','Grandes concertos e rede nacional','Estádios e rede internacional'][band]+'. O mestre avalia o favor e a reação dos fãs. Se falhar, aguarde uma semana para repetir o pedido. pp. 144–145.'
   case 4:return 2*n+' níveis, até '+n+' por ramo. Campo não acumula com projetos. Uma melhoria por item. pp. 147–149.'
   case 5:return 'Alcance '+['de bairro','local','municipal','estadual','nacional','mundial'][band]+'. Aceitação '+(2+band)+'/10 antes de provas. Sem Sorte. pp. 151–153.'
   case 6:return 'Traje social'+(n>=2?' · '+(n>=10?'mansão ou cobertura':n>=7?'casa corporativa':'apartamento corporativo'):'')+' · '+[3,5,9].filter(v=>n>=v).length+' funcionário(s)'+(n>=6?' · Trauma Team '+(n>=8?'Executivo':'Prata'):'')+'. Lealdade exige d6 abaixo do valor atual. pp. 153–157.'
   case 7:return 'Em perigo, uma ação. Até '+n+' no d10 chama apoio. O d6 define a demora. Em 6, '+(n===10?'duas equipes':'sobe o escalão')+'. pp. 158–159.'
   case 8:return 'Operador +'+n+' ao negociar. Um acordo por transação. '+(n>=9?'Até 20%. ':'Até 10%. ')+(n>=3?'Compre cinco iguais e leve um extra. ':'')+(n>=5?'Organize um mercado mensal com outros Fixers. ':'')+(n>=7?'Luxo em duas parcelas, por acordo. ':'')+'pp. 159–161.'
   case 9:return 'Moto +'+n+' nas seis perícias veiculares. '+(n===10?'Liderança permite usar toda a frota.':'Um veículo por vez.')+' pp. 161–165.'
  }
 }
 function fleetChoice(p,v,q){
  const option=Roles.options(v.fleet).find(x=>x[0]===q.vehicle)
  require(option,'Veículo ou melhoria incompatível.')
  let text=option[1]
  if(q.vehicle.endsWith('-15')&&!v.fleet.some(x=>x.endsWith('-15'))){
   const gift=gifts.find(x=>x.id===q.gift)
   require(gift,'Escolha a arma fornecida pela família.')
   grant(p,gift.id);text+=' · '+gift.name
  }
  v.fleet.push(q.vehicle)
  return text
 }
 function grant(p,id,qty=1){
  const entry=p.bag[id]??={qty:0,ammo:0,sp:byId.get(id)?.sp}
  require(entry.qty+qty<=999999,'Quantidade acima do limite.')
  entry.qty+=qty
 }
 function advance(p,q){
  const r=q.role,s=p.campaign
  require(integer(r,0,9),'Função inválida.')
  let current=RED.career(p,r)
  if(!current){
   require(careers(p).at(-1).rank>=4,'A função mais recente precisa chegar ao grau 4.')
   current={role:r,rank:0,special:{role:r,points:Array(Roles.names[r]?.length||0).fill(0),formulas:[],fleet:[]}}
   s.roles.push(current)
  }
  const old=current.rank,n=old+1,cost=spend(s,n,60)
  const v=current.special??=Roles.get(current)
  let detail=''
  const add=i=>{
   require(Number.isInteger(i)&&Roles.names[r]?.[i],'Selecione o ramo.')
   v.points[i]++
   detail+=' · '+Roles.names[r][i]+' '+v.points[i]
  }
  if(r===1)add(5)
  if(r===2){
   add(q.first)
   require(v.points[q.first]<=5,'Máximo de cinco pontos por ramo de Medicina.')
   if(q.first===1){
    require(Number.isInteger(q.formula)&&Roles.drugs[q.formula]&&!v.formulas.includes(q.formula),'Escolha uma fórmula nova.')
    v.formulas.push(q.formula);detail+=' · '+Roles.drugs[q.formula].name
   }
   if(q.first===2){
    const l=v.points[2]
    if(l===1)grant(p,'red.equipamentos.cryopump')
    if(l>=3)grant(p,'red.equipamentos.cryotank',l-2)
    detail+=' · '+['','Bomba','Acesso a tanque','Um tanque','Dois tanques e bomba dupla','Três tanques e bomba tripla'][l]
   }
  }
  if(r===4){
   require(q.first!==q.second,'Selecione dois ramos diferentes.')
   add(q.first);add(q.second)
  }
  if(r===6){
   if(n===1)for(const part of ['footwear','jacket','bottoms','top'])grant(p,'red.roupas.businesswear-'+part)
   if([3,5,9].includes(n)){
    require(Number.isInteger(q.job)&&Roles.jobs[q.job]&&integer(q.row,1,6)&&integer(q.loyalty,1,6),'Confira a função e os dois d6 do funcionário.')
    const member={job:q.job,row:q.row-1,loyalty:q.loyalty+1}
    if(n===3){p.staff=member;v.job=q.job}
    else (v.members??=[]).push(member)
    detail+=' · '+Roles.jobs[q.job]+' · linha '+q.row+' · lealdade '+member.loyalty
   }
  }
  if(r===8&&[3,5,7].includes(n)){
   const count=n===3?1:n===5?2:3
   for(let j=0;j<count;j++){
    const lang=label(q.languages?.[j],48)
    require(!knows(p,21,lang),'Escolha idiomas ainda desconhecidos.')
    if(n===3)v.language=lang
    else (v.languages??=[]).push(lang)
    detail+=' · '+lang+' 4'
   }
  }
  if(r===9)detail+=' · '+fleetChoice(p,v,q)
  current.rank=n
  if(!r&&!p.net){p.net=Net.state(p);p.worm=false}
  require(Roles.valid({...current,language:p.story?.language,extras:p.story?.extras},v),'Revise a especialização na ficha antes de evoluir.')
  return roleData[r].name+' · '+old+' → '+n+cost+detail+' · '+benefit(r,n)
 }
 // Uma linha por função na ordem do catálogo. Colunas dos graus 1–4, 5–7, 8–10.
 const weeks=['120222','122101','121021','203332','012111','322203','302332','120122','222023','111210']
 function hustle(r,n,d){
  require(integer(r,0,9)&&integer(n,1,10)&&integer(d,1,6),'Confira a função e o d6.')
  return [[0,100,300],[100,200,500],[200,300,600],[300,500,800]][weeks[r][d-1]][n>=8?2:n>=5?1:0]
 }
 const reach=p=>[100,100,100,500,500,500,500,1000,1000,5000,Infinity][rank(p,8)]
 function trade(p,q){
  const x=byId.get(q.id),sell=q.type==='sell',s=p.campaign
  require(market.includes(x)&&variants(x).includes(q.variant),'Confira o item e a opção.')
  const item=purchase(x,q.variant),fix=rank(p,8)
  const cabin={'red.veiculos.cabin-cruiser':2,'red.veiculos.yacht':4,'red.veiculos.aerozep':2}[x.id]||1
  const price=item.cost*cabin
  require(sell||price<=reach(p)||q.access===true,'Confirme o acesso por Fixer ou Mercado Noturno.')
  require(integer(q.count,1,999),'Confira o número de lotes.')
  require(['list','discount','bonus','half'].includes(q.deal),'Acordo inválido.')
  if(q.deal!=='list')require(fix&&q.won===true,'É preciso vencer a negociação como Fixer.')
  if(q.deal==='bonus')require(!sell&&fix>=3&&q.count>=5,'O brinde exige Operador 3 e cinco lotes iguais.')
  const qty=item.qty*(q.count+Number(q.deal==='bonus'))
  const subtotal=price*q.count
  if(q.deal==='half'){
   require(fix>=7&&!sell&&price>=5000,'Parcelar exige Operador 7 e compra de luxo ou superior.')
   ;(s.debts??=[]).push({id:s.version+1,name:item.label,amount:subtotal/2})
  }
  const amount=q.deal==='half'?subtotal/2:subtotal+(q.deal==='discount'?(sell?1:-1)*subtotal/(fix>=9?5:10):0)
  const ammo=x.category==='Munições',implant=x.category==='Cyberware'
  if(ammo)p.reserves=structuredClone(Fight.reserves(p))
  if(implant){
   let row=s.storage.find(t=>t.id===x.id&&t.variant===q.variant)
   if(!row){row={id:x.id,variant:q.variant,qty:0};s.storage.push(row)}
   require(!sell||row.qty>=qty,'Somente implantes em estoque podem ser vendidos.')
   row.qty+=sell?-qty:qty
  }else if(sell){
   const held=p.bag[x.id]
   require(held&&held.qty>=qty,'Estoque insuficiente.')
   require(![p.gun,p.suit,p.head].includes(x.id)&&!(x.id.endsWith('bulletproof-shield')&&p.blocking),'Troque o equipamento em uso antes de vender.')
   require(!held.ammo,'Descarregue a arma antes de vender.')
   const installed=p.net?.slots.filter(slot=>Net.item(slot.k||slot.saved)?.id===x.id).length||0
   require(held.qty-qty>=installed,'Desinstale o programa ou hardware antes de vender.')
   if(x.id.includes('cyberdeck-'))require(!p.net?.online&&!p.net?.slots.some(t=>t.k||t.saved)&&!p.bag[cyberId('cyberdeck')],'Desconecte e esvazie o deck. Deck integrado não pode ser vendido.')
   if(p.net?.online)require(!x.id.endsWith('virtuality-goggles'),'Faça Jack Out antes de vender.')
   if(ammo){
    let left=qty
    for(const row of p.reserves)if(row.id===x.id&&row.type===q.variant){
     const use=Math.min(left,row.qty);row.qty-=use;left-=use
    }
    require(!left,'Reserva insuficiente desse calibre.')
   }
   held.qty-=qty
   if(!held.qty)delete p.bag[x.id]
  }else{
   grant(p,x.id,qty)
   if(ammo){
    const stock=p.reserves.find(row=>row.id===x.id&&row.type===q.variant)
    if(stock)stock.qty+=qty
    else p.reserves.push({id:x.id,type:q.variant,qty})
   }
  }
  p.cash+=sell?amount:-amount
  return (sell?'Venda':'Compra')+' · '+item.label+' · '+q.count+' lote(s) × '+price+' eb'+(q.deal==='half'?' · Restam '+amount+' eb para o próximo mês':q.deal==='bonus'?' + 1 grátis':q.deal==='discount'?' · Acordo '+(fix>=9?20:10)+'%':'')+(implant?' · Estoque sem instalação':'')+' · '+qty+' unidade(s)'
 }
 function preview(pc,q){
  const p=structuredClone(pc),s=p.campaign=state(p)
  require(q.version===s.version,'A versão mudou. Reabra a campanha.')
  let text='',ref=''
  if(['award','month','week','job'].includes(q.type)){
   const name=label(q.ref)
   ref=q.type+':'+norm(name)
   require(!s.refs.includes(ref),'Referência já registrada. Confira o histórico.')
   s.refs.push(ref);text=name+' · '
  }
  switch(q.type){
   case 'award':
    require(integer(q.amount,10,80)&&q.amount%10===0,'Prêmio da sessão entre 10 e 80 PM em dezenas.')
    s.ip+=q.amount;text+='Sessão · +'+q.amount+' PM';break
   case 'skill':case 'fixerLanguage':case 'extra':case 'new':case 'culture':text=skill(p,q);break
   case 'role':text=advance(p,q);break
   case 'income':case 'expense':
    require(integer(q.amount,1,99999999),'Valor inválido.')
    text=(q.type==='income'?'Receita':'Despesa')+' · '+label(q.ref)
    p.cash+=q.type==='income'?q.amount:-q.amount;break
   case 'job':
    require(integer(q.job,0,2),'Escolha o risco.')
    if(q.raise)require(rank(p,8)>=5,'Exige acordo de Operador 5.')
    const pay=[500,1000,2000][q.job]
    p.cash+=q.raise?(rank(p,8)===10&&q.job===2?pay*2:pay*1.2):pay
    text+='Serviço '+['fácil','típico','perigoso'][q.job]+(q.raise?' · Acordo':'');break
   case 'week':
    require(q.free===true,'Confirme sete dias livres.')
    p.cash+=hustle(q.role,rank(p,q.role),q.roll)
    text+='Bico · '+roleData[q.role].name+' '+rank(p,q.role)+' · d6 ['+q.roll+']';break
   case 'month':{
    const h=homes[q.home],m=meals[q.meal],exec=rank(p,6)
    require(h&&m&&integer(q.home,0,10)&&integer(q.meal,0,3),'Escolha moradia e alimentação.')
    require(exec>=({6:2,9:7,10:10}[q.home]||0),'Benefício corporativo indisponível.')
    const rent=exec===10&&q.home===8?0:h.price||0
    p.cash-=rent+m.price;s.home=q.home;s.meal=q.meal
    text+=h.name+' '+rent+' eb + '+m.name+' '+m.price+' eb';break
   }
   case 'pay':{
    const i=s.debts?.findIndex(x=>x.id===q.debt)
    require(i>=0,'Parcela indisponível ou já quitada.')
    const [debt]=s.debts.splice(i,1)
    p.cash-=debt.amount;text='Quitação #'+debt.id+' · '+debt.name;break
   }
   case 'fleet':{
    const moto=RED.career(p,9)
    require(moto?.rank===10,'A liderança exige Moto 10.')
    const choice=fleetChoice(p,moto.special,q)
    let price=1000
    if(q.vehicle.startsWith('v')){
     const vehicle=Roles.vehicles[+q.vehicle.slice(1)]
     price=vehicle.price*(vehicle.id.endsWith('yacht')?4:/cabin-cruiser|aerozep/.test(vehicle.id)?2:1)
    }
    p.cash-=price;text='Frota · '+choice+' · '+price+' eb';break
   }
   case 'buy':case 'sell':text=trade(p,q);break
   default:throw Error('Lançamento inválido.')
  }
  require(p.cash>=0,'Saldo insuficiente. Faltam '+(-p.cash)+' eb.')
  require(integer(p.cash,0,99999999)&&Number.isSafeInteger(s.ip),'Saldo fora dos limites.')
  const entry={version:++s.version,text,ip:s.ip,pm:s.ip-state(pc).ip,cash:p.cash,eb:p.cash-pc.cash}
  s.journal.unshift(entry)
  return {p,entry}
 }
 return {state,preview,benefit,careers,languages,gifts,rank,market,homes,meals,hustle,reach,training}
})()
