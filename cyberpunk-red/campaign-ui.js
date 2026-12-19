// Um lançamento só altera a ficha depois de conferir a prévia e a versão local.
const CampaignUI=(()=>{
 const {show,flag,select}=InterfaceUI
 const titles={pay:'Quitar parcela',fleet:'Ampliar frota',award:'Registrar sessão',skill:'Evoluir perícia',role:'Evoluir função',job:'Serviço',week:'Bico semanal',buy:'Comprar',sell:'Vender',month:'Custo mensal',income:'Receita',expense:'Despesa'}
 const guides={
  pay:'A segunda metade vence um mês após a compra. Acompanhe a data no calendário da mesa. Se atrasar, o benefício deixa de valer para novas compras. p. 161.',
  fleet:'Com Moto 10, novos veículos custam o preço de mercado. Cada melhoria custa 1.000 eb. pp. 162–165.',
  award:'O mestre escolhe um prêmio por sessão. Use o resultado do grupo se a missão terminou, ou o estilo primário ou secundário se ficou em aberto. Uma atuação excepcional pode valer mais. Não some as categorias. pp. 408–411.',
  skill:'Pague o próximo nível × 20 PM ou × 40 PM nas perícias difíceis. Implantes e bônus não aumentam o custo. p. 411.',
  role:'O próximo grau custa 60 PM × grau. Para começar outra função, alcance grau 4 na mais recente. Você mantém as anteriores. pp. 143 e 411.',
  job:'Pagamento de referência por pessoa, conforme o risco. Use Receita para outros valores combinados. p. 381.',
  week:'Uma semana completa de folga rende um bico. O grau e a função definem a tabela do d6. pp. 381–385.',
  month:'Pague moradia e alimentação no início do mês. A empresa cobre apenas a moradia elegível. pp. 153 e 377–380.',
  buy:'Preços por lote. Acima de 100 eb, confirme a fonte ou use o alcance do Fixer. Cyberware comprado fica guardado até instalação separada. pp. 159–161 e 385.',
  sell:'Venda lotes completos. Para proteger a ficha, descarregue e desequipe antes de vender. Confira a negociação com o mestre. pp. 159–161 e 385.',
  income:'Registre o valor recebido em jogo. A verba de criação fica preservada.',
  expense:'Registre o valor efetivamente pago. O saldo não pode ficar negativo.'
 }
 const fmt=v=>Number(v).toLocaleString('pt-BR')
 const delta=(n,unit)=>(n>0?'+':'')+fmt(n)+' '+unit
 const link=k=>'<button type="button" data-camp="'+k+'">'+titles[k]+'</button>'
 const ref=(name,example)=>'<label>'+name+'<input name="ref" placeholder="'+example+'" required maxlength="64" autocomplete="off"></label>'
 const field=(key,title)=>'<label>'+title+'<input name="'+key+'" required maxlength="48"></label>'
 const group=keys=>'<div class="netGrid">'+keys.map(link).join('')+'</div>'
 const account=p=>'<div class="campaignFunds"><div><small>Pontos de melhoria</small><b>'+fmt(Campaign.state(p).ip)+' PM</b></div><div><small>Saldo atual</small><b>'+fmt(p.cash)+' eb</b></div></div>'
 function button(p){
  return '<button class="wide campaignLink" data-do="campaign">'+icon('chip')+'Campanha <span>'+fmt(Campaign.state(p).ip)+' PM · '+fmt(p.cash)+' eb</span></button>'
 }
 function history(entries){
  return entries.map(x=>'<div class="posting"><small>#'+esc(x.version)+' · '+esc(x.when||'')+'</small><p>'+esc(x.text)+'</p><b>'+delta(x.pm||x.eb,x.pm?'PM':'eb')+'</b><small>Saldo · '+fmt(x.ip)+' PM · '+fmt(x.cash)+' eb</small></div>').join('')||'<p>Nenhum lançamento.</p>'
 }
 function home(message=''){
  const p=c,s=Campaign.state(p)
  const storage=s.storage.filter(x=>x.qty).map(x=>esc(byId.get(x.id)?.name)+' '+esc(x.variant)+' × '+esc(x.qty)).join(' · ')
  show('Campanha',account(p)+(message?'<p class="netResult" role="status">'+esc(message)+'</p>':'')+
   '<details class="campHelp"><summary>Primeira sessão</summary><p>Antes de jogar, confira Estado e Combate. Em Perícias, toque no nome para rolar. Em Ações, abra sua habilidade. No final da sessão, anote o prêmio e o pagamento separadamente.</p><p>Para evoluir, escolha o próximo nível ou grau, confira a prévia e confirme uma vez. Experimente o novo nível antes de avançar novamente. O histórico mostra cada saldo.</p></details>'+
   '<h3>Progressão</h3>'+link('award')+group(['skill','role'])+
   '<p>'+esc(Campaign.careers(p).map(x=>roles[x.role]+' '+x.rank).join(' · '))+'</p>'+
   '<h3>Trabalho e caixa</h3>'+group(['job','week','buy','sell','income','expense'])+link('month')+(s.debts?.length?'<p>Em aberto · '+fmt(s.debts.reduce((v,x)=>v+x.amount,0))+' eb</p>'+link('pay'):'')+(Campaign.rank(p,9)===10?link('fleet'):'')+
   (s.home!=null?'<small>'+Campaign.homes[s.home].name+' · '+Campaign.meals[s.meal].name+'</small>':'')+
   (storage?'<p>Cyberware guardado · '+storage+'</p>':'')+
   '<details id="ledger"><summary>Histórico · '+s.journal.length+'</summary><small>Saldo ao iniciar a campanha · '+fmt(s.initial)+' eb</small>'+history(s.journal)+'</details>')
  $('.network').onclick=e=>{const k=e.target.closest('[data-camp]')?.dataset.camp;if(k)form(k)}
 }
 function skills(p){
  const t=Campaign.training(p)
  return RED.skills.flatMap(([name,key],i)=>key?[[String(i),name+(t.specs[i]?' · '+t.specs[i]:'')+' · '+p.levels[i]]]:[])
   .concat(t.language?[['culture','Idioma · '+t.language+' · '+t.culture]]:[],
    t.extras.map((x,j)=>['x'+j,specialties[x.i]+' · '+x.name+' · '+x.level]),
    Campaign.languages(p).map((x,j)=>['f'+j,'Idioma · '+x.name+' · '+x.level+' (Fixer)']))
 }
 function branches(p,r){
  const current=RED.career(p,r),n=(current?.rank||0)+1,v=current?.special
  const opts=Roles.names[r]?.map((x,i)=>[i,x])
  if(r===2)return select('first','Especialidade +1',opts)+'<div id="formulaChoice"></div>'
  if(r===4)return select('first','Primeiro ramo +1',opts)+select('second','Segundo ramo +1',opts.slice(1).concat([opts[0]]))
  if(r===6&&[3,5,9].includes(n))return select('job','Novo funcionário',Roles.jobs.map((x,i)=>[i,x]))+'<div class="attributes pair">'+numberField('row','Atributos · d6',die(6),1,6)+numberField('loyalty','Lealdade · d6',die(6),1,6)+'</div>'
  if(r===8&&[3,5,7].includes(n))return Array.from({length:(n-1)/2},(_,i)=>field('lang'+i,'Idioma novo '+(i+1))).join('')
  if(r===9)return select('vehicle','Frota',Roles.options(v?.fleet||[]))+'<div id="giftChoice"></div>'
  return r===1?'<small>O ponto novo entra em Percepção. Redistribua em Ações.</small>':''
 }
 function form(type){
  const p=c,owner=key,index=id,s=Campaign.state(p)
  const fix=Campaign.rank(p,8),exec=Campaign.rank(p,6)
  const sale=type==='sell',trade=sale||type==='buy'
  const merchandise=trade?Campaign.market.filter(x=>!sale||p.bag[x.id]||s.storage.some(t=>t.id===x.id&&t.qty)):[]
  let content=''
  if(type==='pay')content=select('debt','Compra e valor pendente',s.debts.map(x=>[x.id,'#'+x.id+' · '+x.name+' · '+fmt(x.amount)+' eb']))
  if(type==='fleet')content=branches(p,9)
  if(type==='award')content=ref('Sessão','Ex. 01 · O resgate')+select('amount','Prêmio do mestre',Array.from({length:8},(_,i)=>[(i+1)*10,(i+1)*10+' PM']))
  if(type==='skill')content=select('skill','Perícia e nível atual',[['new','Nova especialidade'],...skills(p)])+'<div id="branch"></div>'
  if(type==='role')content=select('role','Função e grau atual',roles.map((x,r)=>[r,x+' · '+(Campaign.rank(p,r)||'nova')]))+'<div id="branch"></div>'
  if(type==='job')content=ref('Contrato','Ex. Escolta no porto')+select('job','Risco',[[0,'Fácil · 500 eb'],[1,'Típico · 1.000 eb'],[2,'Perigoso · 2.000 eb']])+(fix>=5?flag('raise','Acordo de pagamento com Operador'):'')
  if(type==='week')content=ref('Semana','Ex. 2045-03 · semana 2')+select('role','Função do bico',Campaign.careers(p).map(x=>[x.role,roles[x.role]+' '+x.rank]))+numberField('roll','Resultado de 1d6',die(6),1,6)+flag('free','Sete dias livres confirmados')
  if(type==='income'||type==='expense')content=ref('Origem ou finalidade','Ex. Transporte')+numberField('amount','Valor em eb',100,1,99999999)
  if(type==='month')content=ref('Mês no jogo','Ex. 2045-03')+select('home','Moradia',Campaign.homes.flatMap((x,i)=>exec>=({6:2,9:7,10:10}[i]||0)?[[i,x.name+' · '+fmt(i===8&&exec===10?0:x.price||0)+' eb']]:[]))+select('meal','Estilo de vida',Campaign.meals.map((x,i)=>[i,x.name+' · '+fmt(x.price)+' eb']))
  if(trade){
   content=select('category','Categoria',[...new Set(merchandise.map(x=>x.category))].map(t=>[t,t]))+'<div id="products"></div><div id="variants"></div>'+numberField('count','Lotes',1,1,999)+
    (sale?'':flag('access','Acesso confirmado por Fixer ou Mercado Noturno'))+
    (fix?select('deal','Preço',[['list','Mercado'],['discount',fix>=9?'Ajuste de 20%':'Ajuste de 10%'],...(!sale&&fix>=3?[['bonus','Cinco ou mais, ganhe um extra']]:[]),...(!sale&&fix>=7?[['half','Luxo · metade agora e metade em um mês']]:[])])+flag('won','Negociação vencida'):'')
  }
  show(titles[type],'<form id="posting">'+account(p)+content+'<p role="status" class="quote" id="quote"></p><button class="red" disabled>Confirmar lançamento</button><button type="button" id="cancelPost">Voltar sem salvar</button><small>'+guides[type]+'</small></form>')
  const f=$('#posting'),v=f.elements,submit=f.querySelector('.red')
  if(type==='month'){v.home.value=s.home??(exec>=2?6:3);v.meal.value=s.meal??(exec>=2?2:0)}
  if(type==='role')v.role.value=p.role
  if(type==='skill')v.skill.value='0'
  function dependent(key){
   if(type==='skill'&&(!key||key==='skill'))$('#branch').innerHTML=v.skill.value==='new'?select('i','Ramo',Object.entries(specialties))+field('name','Nome da especialidade'):''
   if(type==='role'){
    const r=+v.role.value
    if(!key||key==='role')$('#branch').innerHTML=branches(p,r)
    if(r===2&&(!key||['first','role'].includes(key)))$('#formulaChoice').innerHTML=v.first.value==='1'?select('formula','Fórmula',Roles.drugs.flatMap((x,i)=>RED.career(p,2)?.special?.formulas.includes(i)?[]:[[i,x.name]])):''
   }
   if(v.vehicle&&(!key||key==='role'||key==='vehicle')){
    const gift=v.vehicle.value.endsWith('-15')&&!RED.career(p,9)?.special?.fleet.some(x=>x.endsWith('-15'))
    $('#giftChoice').innerHTML=gift?select('gift','Arma da família',Campaign.gifts.map(x=>[x.id,x.name])):''
   }
   if(trade){
    if(!key||key==='category')$('#products').innerHTML=select('item','Item',merchandise.filter(x=>x.category===v.category.value).map(x=>[x.id,x.name+' · '+fmt(x.price)+' eb']))
    if(!key||['category','item'].includes(key)){
     const x=byId.get(v.namedItem('item').value)
     $('#variants').innerHTML=x&&variants(x)[0]?select('variant','Opção',variants(x).map(t=>[t,t])):''
    }
   }
  }
  function request(){
   const a=Object.fromEntries(new FormData(f))
   const q={...a,type,version:s.version,id:a.item,variant:a.variant||'',deal:a.deal||'list',free:!!a.free,access:!!a.access,won:!!a.won,raise:!!a.raise}
   for(const k of ['debt','role','first','second','job','formula','row','loyalty','home','meal','amount','roll','count','i'])q[k]=a[k]!==undefined&&a[k]!==''?Number(a[k]):NaN
   q.languages=[a.lang0,a.lang1,a.lang2]
   if(type==='skill'){
    if(['new','culture'].includes(a.skill))q.type=a.skill
    else if(a.skill.startsWith('f')){q.type='fixerLanguage';q.index=+a.skill.slice(1)}
    else if(a.skill.startsWith('x')){q.type='extra';q.index=+a.skill.slice(1)}
    else q.i=+a.skill
   }
   return q
  }
  function update(e){
   dependent(e?.target.name)
   submit.disabled=true
   const quote=$('#quote')
   try{
    const {entry}=Campaign.preview(p,request())
    quote.innerHTML=esc(entry.text)+'<strong>'+fmt(s.ip)+' → '+fmt(entry.ip)+' PM · '+fmt(p.cash)+' → '+fmt(entry.cash)+' eb</strong>'
    submit.disabled=false
   }catch(err){quote.textContent=err.message}
  }
  update()
  f.oninput=update
  $('#cancelPost').onclick=()=>home()
  let busy=false
  f.onsubmit=async e=>{
   e.preventDefault()
   if(busy||submit.disabled||!f.isConnected)return
   const q=request()
   busy=true;submit.disabled=true
   const commit=()=>{
    const data=JSON.parse(localStorage.getItem(owner)||'{}')
    if(!dialog.open||!f.isConnected||key!==owner||id!==index||c!==p||locked||data.team&&JSON.stringify(data.team.map(RED.restore))!==JSON.stringify(team.map(RED.restore)))throw Error('A ficha mudou. Recarregue e confira o histórico antes de repetir.')
    const {p:next,entry}=Campaign.preview(p,q)
    entry.when=new Date().toLocaleString('pt-BR')
    next.log=[entry.when+' · '+entry.text+' · '+delta(entry.pm||entry.eb,entry.pm?'PM':'eb'),...p.log].slice(0,100)
    // O banco limita o texto JSONB a 256 KiB e inclui espaços nos separadores.
    if(next.cloudId){
     const json=JSON.stringify(next)
     const bytes=new Blob([json]).size+(json.match(/[:,]/g)?.length||0)
     if(bytes>262144)throw Error('Ficha no limite da sincronização. Lançamento cancelado.')
    }
    team[index]=next
    if(!save(next)){team[index]=p;throw Error('Sem espaço local. Lançamento cancelado.')}
    render();home('Registrado · '+entry.text)
   }
   try{
    if(navigator.locks)await navigator.locks.request(owner+'-campaign',commit)
    else commit()
   }catch(err){
    if(!f.isConnected)return
    if(c===p&&key===owner&&!locked){busy=false;update()}
    $('#netError').textContent=err.message
    $('#netError').scrollIntoView({block:'nearest'})
   }
  }
 }
 return {home,button}
})()
