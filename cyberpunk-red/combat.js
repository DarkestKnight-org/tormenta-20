// Resolução independente da interface. Livro v1.22, pp. 168–188 e 220–230.
const Fight=(()=>{
 const shieldId='red.armaduras.bulletproof-shield'
 const injuryMap=new Map()
 for(const x of coreData.filter(x=>x.category==='Lesões críticas')){
  injuryMap.set((x.id.endsWith('head')?'h':'b')+x.detail.match(/= (\d+)/)[1],x)
 }
 const hasShield=p=>!!(p.bag[shieldId]||p.bag[cyberId('popup-shield')])
 const dv=p=>!p.hp?15:p.hp<RED.derive(p).threshold?13:10
 function stabilize(p){
  if(p.dead)throw Error('Não é possível estabilizar um morto.')
  if(!p.hp){p.hp=1;p.unconscious=true}
  p.stable=true;p.deathPenalty=0
 }
 function rest(p){
  if(!p.stable||p.dead||!p.hp)throw Error('Estabilize antes do repouso.')
  p.hp=Math.min(p.max||RED.maxHP(p.stats),p.hp+p.stats.BODY*(p.bag[cyberId('enhanced-antibodies')]?2:1))
  p.fixed=[];p.unconscious=false
  for(const [part,field] of [['head','headSP'],['body','armor']]){
   if(p.skinWear[part]>0){
    p.skinWear[part]--
    p[field]=Math.max(p[field],(p.effects?.skin||0)-p.skinWear[part])
   }
  }
 }
 function critical(p,head,roll){
  const pool=[]
  for(let i=1;i<=6;i++)for(let j=1;j<=6;j++){
   const code=(head?'h':'b')+(i+j)
   if(!p.injuries.includes(code))pool.push(code)
  }
  // Distribuição de 2d6 condicionada aos resultados ainda disponíveis.
  return pool.length?pool[roll(pool.length)-1]:null
 }
 function impact(p,{amount,head=false,half=false,block=false,criticalHit=false,round='',aim=''},roll=die){
  if(block){
   if(!p.blocking||!hasShield(p)||p.shield<=0)throw Error('Escudo indisponível.')
   const before=p.shield
   p.shield=Math.max(0,p.shield-amount)
   return 'Escudo '+before+' → '+p.shield+' PV · sem dano ao alvo'
  }
  const field=head?'headSP':'armor',part=head?'head':'body'
  const sp=p[field],effective=half?Math.ceil(sp/2):sp
  const mult=head?(RED.injury(p,'h9')?3:2):1
  const rubber=round.includes('rubber'),old=p.hp
  const harm=Math.max(0,amount-effective)*mult
  const wear=harm&&!rubber?(round.includes('armor-piercing')?2:1):0
  p[field]=Math.max(0,sp-wear)
  if(p.effects?.skin)p.skinWear[part]=Math.min(p.effects.skin,p.skinWear[part]+wear)
  const added=[]
  if(!rubber&&(criticalHit||(!old&&harm))){
   const code=critical(p,head,roll)
   if(code)added.push(code)
  }
  if(aim==='leg'&&harm&&!rubber&&!p.injuries.includes('b8')&&!added.includes('b8'))added.push('b8')
  p.injuries.push(...added)
  const bonus=added.length*5
  if(round.includes('expansive')&&added.some(k=>k.slice(1)==='7')){
   const extra=critical(p,head,roll)
   if(extra){p.injuries.push(extra);added.push(extra)}
  }
  if(harm||bonus){
   p.stable=false
   if(!old)p.deathPenalty++
  }
  p.hp=rubber&&old>1&&harm>old?1:Math.max(0,old-harm-bonus)
  return (head?'Cabeça':'Corpo')+' · Dano '+amount+' · SP efetivo '+effective+' · '+Math.max(0,amount-effective)+' × '+mult+' = '+harm+
   (bonus?' + '+bonus+' direto · '+added.map(k=>injuryMap.get(k).name).join(', '):'')+
   ' · PV '+old+' → '+p.hp+' · SP '+sp+' → '+p[field]+(aim==='item'&&harm?' · Soltar objeto':'')
 }

 // O inventário mantém o total fora do carregador. A reserva detalha calibre e tipo.
 const calibersByWeapon={
  'medium-pistol':['Pistola média'],smg:['Pistola média'],'heavy-pistol':['Pistola pesada'],'heavy-smg':['Pistola pesada'],
  'very-heavy-pistol':['Pistola muito pesada'],shotgun:['Balote','Cartucho'],'assault-rifle':['Fuzil'],'sniper-rifle':['Fuzil'],
  'grenade-launcher':['Granada'],'rocket-launcher':['Foguete'],'bows-crossbows':['Flecha']
 }
 const accepts=p=>calibersByWeapon[p.gun?.split('.').pop()]||[]
 function reserves(p){
  if(p.reserves)return p.reserves
  const list=[]
  const add=(id,type,qty)=>{
   const available=(p.bag[id]?.qty||0)-list.filter(x=>x.id===id).reduce((n,x)=>n+x.qty,0)
   if(available>0)list.push({id,type,qty:Math.min(qty,available)})
  }
  if(p.story&&p.story.method!=='complete'){
   for(const l of outfit(p.story).lines.filter(l=>l.id.startsWith('red.municoes.'))){
    const text=l.label.split(' · ')[1]?.split(' × ')[0]||'Granada'
    add(l.id,({Cartuchos:'Cartucho',Balotes:'Balote'})[text]||text,l.qty)
   }
  }
  for(const l of p.story?.cart||[])if(l.id.startsWith('red.municoes.'))add(l.id,l.variant,purchase(byId.get(l.id),l.variant).qty)
  for(const [id,x] of Object.entries(p.bag))if(id.startsWith('red.municoes.'))add(id,'',x.qty)
  return list
 }
 function load(p,index,type){
  const stock=structuredClone(reserves(p)),item=stock[index],weapon=byId.get(p.gun)
  if(!item||!p.bag[item.id]||!item.qty||!accepts(p).includes(type)||item.type&&item.type!==type||!variants(byId.get(item.id)).includes(type))throw Error('Reserva incompatível ou esgotada.')
  const old=p.ammoTypes[p.gun]
  if(p.ammo&&(!old||old.id!==item.id||old.type!==type))throw Error('Descarregue antes de trocar o tipo de munição.')
  const n=Math.min(stock.filter(x=>x.id===item.id&&(x.type===type||x===item)).reduce((sum,x)=>sum+x.qty,0),weapon.capacity-p.ammo)
  if(!n)throw Error('Carregador cheio.')
  item.type=type
  let pending=n
  for(const row of stock)if(row.id===item.id&&row.type===type){
   const used=Math.min(pending,row.qty)
   row.qty-=used;pending-=used
  }
  p.ammo+=n;p.reserves=stock.filter(x=>x.qty)
  if(!(p.bag[item.id].qty-=n))delete p.bag[item.id]
  p.ammoTypes[p.gun]={id:item.id,type}
  return n
 }
 function unload(p){
  const old=p.ammoTypes[p.gun]
  if(!old)throw Error('Tipo antigo desconhecido. Identifique a munição antes de descarregar.')
  p.reserves=structuredClone(reserves(p))
  p.reserves.push({...old,qty:p.ammo})
  ;(p.bag[old.id]??={qty:0}).qty+=p.ammo
  p.ammo=0
 }
 function profile(a,mode){
  const w=byId.get(a.gun),body=a.stats.BODY
  if(mode==='brawl'||mode==='martial'){
   if(mode==='martial'&&!a.levels[32])throw Error('Artes marciais exige treinamento.')
   const dice=body>=11?4:body>=7?3:body>=5||mode==='brawl'&&a.bag[cyberId('cyberarm')]?2:1
   return {name:mode==='brawl'?'Briga':'Artes marciais',skill:mode==='brawl'?30:32,dice,cost:0,rof:2,half:mode==='martial'}
  }
  if(!w)throw Error('Equipe uma arma ou escolha Briga.')
  const shell=a.ammoTypes[a.gun]?.type==='Cartucho'
  const auto=mode==='auto',rifle=a.gun.endsWith('assault-rifle')
  if(auto&&!rifle&&!a.gun.endsWith('smg'))throw Error('A arma não permite disparo automático.')
  const range=auto?(rifle?[22,20,17,20,25]:[20,17,20,25,30]):shell?[13]:w.range
  return {range,name:w.name,skill:auto?39:RED.skills.findIndex(([name])=>name===w.skill),dice:auto?2:shell?3:parseInt(w.damage),
   cost:auto?10:w.capacity?1:0,rof:auto?1:w.rof,half:!range.length,auto:auto?(rifle?4:3):0,shell}
 }
 function arrow(p){
  p.reserves=reserves(p)
  const item=p.reserves.find(x=>x.qty>0&&(x.type==='Flecha'||!x.type&&variants(byId.get(x.id)).includes('Flecha')))
  if(!item)throw Error('Adicione flechas ao inventário.')
  item.type='Flecha';item.qty--
  if(!--p.bag[item.id].qty)delete p.bag[item.id]
  return item
 }
 function attackAmmo(p){
  const id=p.ammoTypes[p.gun]?.id||''
  if(id.includes('smart-')&&!p.bag[cyberId('targeting-scope')])throw Error('Munição inteligente exige mira implantada.')
  if(id&&!/\.(basic|incendiary|armor-piercing|rubber|expansive|smart)-/.test(id))throw Error('Resolva o efeito especial com o mestre, conforme o compêndio.')
  return id
 }
 const base=(p,i)=>p.npc?(p.bases[i]??0)-RED.derive(p).penalty:RED.base(p,i).value-RED.derive(p).penalty
 function attack(a,b,{mode='weapon',aim='',meters=1,defense='range',mod=0,weak=false,deflect=false},roll=die){
  const w=profile(a,mode),ranged=!!w.range?.length,block=defense==='shield'
  if(a.dead||a.unconscious||b.dead)throw Error('Confira o estado dos participantes.')
  if(aim&&(w.auto||w.shell))throw Error('Este modo não permite ataque visado.')
  if(w.cost>a.ammo)throw Error('Munição insuficiente. Recarregue antes de atacar.')
  const band=[6,12,25,50,100,200,400,800].findIndex(limit=>meters<=limit)
  if(meters<0||(ranged?!Number(w.range[band]):meters>2))throw Error('Alvo fora do alcance.')
  const evade=!block&&(!ranged||defense==='dodge')&&!RED.injury(b,'b12')&&!b.unconscious
  if(defense==='dodge'&&(!evade||ranged&&RED.derive(b).stats.REF<8))throw Error('Esquiva indisponível. À distância é preciso REF atual 8 ou mais.')
  const check=(v,dv)=>RED.roll(v,dv,()=>roll(10))
  const defenseRoll=evade?check(base(b,31),0):null
  const target=evade?defenseRoll.total:ranged?Number(w.range[band]):null
  const wound=ranged?4*RED.injury(a,'h2')+2*RED.injury(a,'h4'):2*RED.injury(a,'b9')
  const points=RED.career(a,1)?.special?.points
  const precision=points?.[3]||0,oldHP=b.hp
  const value=base(a,w.skill)+precision+mod-wound-(aim?8:0)
  const hit=check(value,target??-Infinity)
  if(points?.[1]&&hit.d===1){hit.extra=0;hit.total=value+1;hit.success=hit.total>(target??-Infinity)}
  const ammo=ranged&&!w.cost?arrow(a):a.ammoTypes[a.gun]
  const round=ranged?(w.cost?attackAmmo(a):ammo.id):''
  const retry=round.includes('smart-')&&!w.auto&&!hit.success&&target-hit.total<=4?check(10,target):null
  a.ammo-=w.cost
  let text=a.name+' → '+b.name+' · '+w.name+' · '+value+' + d10 ['+hit.d+']'+(hit.extra?' '+hit.extra:'')+' = '+hit.total+
   (target===null?' · sem esquiva':(evade?' vs. Evasão [d10 '+defenseRoll.d+'] ':' vs. DV ')+target)+(w.cost?' · −'+w.cost+' munição':'')
  if(retry)text+=' · Inteligente '+retry.total+' vs. '+target
  if(hit.success||retry?.success){
   const dice=Array.from({length:w.dice},()=>roll(6)),mult=w.auto?Math.min(w.auto,hit.total-target):1
   const extra=weak?points?.[4]||0:0
   const amount=dice.reduce((n,d)=>n+d,0)*mult+extra
   if(extra)text+=' · Ponto fraco +'+extra
   text+=' · Acerto ['+dice.join(', ')+'] × '+mult+' · '+impact(b,{amount,head:aim==='head',aim,half:w.half,block,criticalHit:dice.filter(d=>d===6).length>=2,round},roll)
   if(round.includes('incendiary')&&!block)text+=' · Confira ignição se houve penetração (p. 346).'
  }else text+=' · Errou'
  const reduce=deflect?RED.career(b,1)?.special?.points?.[0]||0:0
  const harmed=b.hp<oldHP
  if(reduce&&harmed){b.hp=Math.min(oldHP,b.hp+reduce);text+=' · Deflexão '+reduce+' → '+b.hp+' PV'}
  return {text,hit:hit.success||!!retry?.success,harmed,actions:aim||w.rof===1?2:1}
 }
 return {attackAmmo,arrow,injuryMap,hasShield,dv,stabilize,rest,impact,reserves,accepts,load,unload,profile,attack}
})()

// Cada prévia é calculada em cópia. Uma confirmação só vale para a versão exibida.
function applyPersonal(p,next,description){
 if(c!==p)return
 const previous=team[id]
 next.log=[new Date().toLocaleString('pt-BR')+' · '+description,...p.log].slice(0,100)
 team[id]=next
 if(!save(next)){
  team[id]=previous
  modal('Alteração não salva',notice('Confira o armazenamento antes de tentar novamente.'));return
 }
 dialog.close();render()
}
function medicalPanel(){
 return stat('Lesões críticas',c.injuries.length)+stat('Dependências',c.drugs.length)+
 (c.unconscious?notice('Inconsciente por 1 minuto.'):c.stable?'<p>Estabilizado · repouso disponível</p>':'')+
 btn('Saúde e recuperação','medical','wide')+btn('Resolver impacto','impact','wide')
}
function medical(){
 const p=c,dv=Fight.dv(p)
 const injuryRows=p.injuries.map(k=>{
  const x=Fight.injuryMap.get(k),fixed=p.fixed.includes(k)
  const quick=['b2','b3','b12','h2','h3','h11','h12'].includes(k)?'':['b4','b10','h4','h9'].includes(k)?'Paramédico DV15':['b7','b9','h5','h7'].includes(k)?'Primeiros socorros ou Paramédico DV13':'Paramédico DV13'
  return '<details open><summary>'+esc(x.name)+'</summary><p>'+esc(x.detail)+'</p>'+
   (fixed?'<p>Alívio até o fim do dia</p>':quick?'<p>Socorro · '+quick+'</p>'+btn('Socorro bem-sucedido','fix:'+k):'')+
   btn('Tratamento concluído','treat:'+k)+'</details>'
 }).join('')
 modal('Saúde e recuperação',hp(p)+stat('Teste de morte','d10 + '+(RED.deathBase(p)+p.deathPenalty)+' < '+p.stats.BODY)+
  (p.dead?notice('Morte registrada.'):p.unconscious&&p.hp?btn('Passou 1 minuto · despertar','wake'):
  p.stable?btn('Repousar um dia','rest')+' '+btn('Interromper repouso','strain'):
  p.hp<RED.maxHP(p.stats)?'<h3>Estabilização · DV '+dv+'</h3><p>Role por conta própria ou registre o sucesso de quem prestou socorro. Com zero PV, o sucesso recupera 1 PV e causa inconsciência por um minuto.</p><div class="storyTools">'+btn('Primeiros socorros','aid:2')+btn('Paramédico','aid:61')+btn('Sucesso na mesa','aid:0')+'</div>':'')+
  '<h3>Lesões</h3><p>Registre o resultado da mesa. Socorro leva um minuto. Tratamento por outra pessoa leva quatro horas. Em peças implantadas, Cibernética pode substituir a perícia.</p>'+
  injuryRows+'<label>Registrar lesão já contabilizada<select id="trauma">'+[...Fight.injuryMap].filter(([k])=>!p.injuries.includes(k)).map(([k,x])=>'<option value="'+k+'">'+x.name+' · '+(k[0]==='b'?'Corpo':'Cabeça')+'</option>').join('')+'</select></label>'+btn('Registrar sem dano','record')+
  '<h3>Dependências</h3><p>Marque após falha contra o efeito secundário e retire após terapia. Os modificadores consideram o intervalo sem dose.</p>'+
  coreData.filter(x=>x.category==='Drogas').map(x=>'<details><summary>'+x.name+(p.drugs.includes(x.id)?' · Dependente':'')+'</summary>'+info(x)+btn(p.drugs.includes(x.id)?'Terapia concluída':'Registrar dependência','drug:'+x.id)+'</details>').join('')+
  '<small>Livro básico · pp. 220–230</small>')
}
function personalAction(action,arg){
 const p=c,next=structuredClone(p)
 let text=''
 switch(action){
 case 'aid':{
  const base=arg==='0'?null:RED.base(p,Number(arg)),dv=Fight.dv(p)
  const r=base?RED.roll(base.value-base.penalty,dv):null
  text='Estabilização · '+(r?base.name+' · '+base.parts+' + d10 ['+r.d+'] = '+r.total:'Sucesso na mesa')+' vs. DV '+dv
  if(!r||r.success){Fight.stabilize(next);text+=' · Estabilizado'}
  else text+=' · Falha'
  break
 }
 case 'wake':next.unconscious=false;text='Recobrou a consciência';break
 case 'strain':next.stable=false;text='Esforço · estabilize novamente';break
 case 'rest':Fight.rest(next);text='Repouso · PV '+p.hp+' → '+next.hp;break
 case 'drug':{
  const remove=p.drugs.includes(arg)
  next.drugs=remove?p.drugs.filter(d=>d!==arg):[...p.drugs,arg]
  text=(remove?'Terapia · ':'Dependência · ')+byId.get(arg).name;break
 }
 case 'record':{
  const k=$('#trauma').value
  if(!k)return
  next.injuries.push(k);text='Lesão · '+Fight.injuryMap.get(k).name;break
 }
 case 'fix':case 'treat':{
  const temporary=action==='fix'&&!['b7','b9','h5','h7'].includes(arg)
  if(temporary)next.fixed.push(arg)
  else{next.fixed=next.fixed.filter(k=>k!==arg);next.injuries=next.injuries.filter(k=>k!==arg)}
  text=(temporary?'Socorro · ':'Tratada · ')+Fight.injuryMap.get(arg).name;break
 }
 case 'shield':next.blocking=!p.blocking;text=next.blocking?'Escudo em uso':'Escudo guardado';break
 case 'unload':Fight.unload(next);text='Descarregou '+p.ammo+' disparos';break
 case 'identify':next.ammoTypes[p.gun]={id:$('#ammoId').value,type:$('#legacyType').value};text='Identificação do carregador antigo';break
 case 'load':{
  if(p.net&&!Cloud.uid()){
   if(Encounter.playerView(p,id))throw Error('Use a recarga na iniciativa.')
   if(p.net.spent||p.net.meat||p.net.online&&!Net.inventory(p).vision)throw Error('Ação física indisponível neste turno.')
   next.net.meat=true;next.net.rev++
  }
  const [index,type]=$('#stock').value.split('|')
  const amount=Fight.load(next,Number(index),type)
  text='Recarga · '+type+' +'+amount;break
 }
 default:return
 }
 applyPersonal(p,next,text)
}
function stockOptions(p){
 return Fight.reserves(p).flatMap((x,i)=>Fight.accepts(p).filter(t=>(!x.type||x.type===t)&&variants(byId.get(x.id)).includes(t)).map(t=>'<option value="'+i+'|'+esc(t)+'">'+esc(t)+' · '+byId.get(x.id).name+' × '+x.qty+(x.type?'':' · definir calibre')+'</option>'))
}
function reloadPanel(){
 const options=stockOptions(c)
 const old=c.ammoTypes[c.gun]
 modal('Recarregar',stat(byId.get(c.gun).name,c.ammo+' / '+byId.get(c.gun).capacity)+
  (c.ammo&&!old?'<p>Carregador antigo sem tipo definido. Identifique antes de misturar ou devolver à reserva.</p><select aria-label="Calibre" id="legacyType">'+Fight.accepts(c).map(t=>'<option>'+t+'</option>').join('')+'</select><select id="ammoId" aria-label="Tipo"></select>'+btn('Identificar','identify'):
  (c.ammo?'<p>'+esc(old.type)+' · '+byId.get(old.id).name+'</p>'+btn('Devolver à reserva','unload'):'')+
  (options.length?'<label>Reserva<select id="stock">'+options.join('')+'</select></label>'+btn('Carregar','load','red'):notice('Sem reserva compatível. Adicione munição ao inventário.')))+
  '<p>A recarga usa uma ação. Use um único tipo por carregador. Livro básico · p. 170.</p>')
 if($('#legacyType')){
  const update=()=>$('#ammoId').innerHTML=coreData.filter(x=>x.category==='Munições'&&variants(x).includes($('#legacyType').value)).map(x=>'<option value="'+x.id+'">'+x.name+'</option>').join('')
  $('#legacyType').onchange=update;update()
 }
}
function impactPanel(){
 const p=c
 modal('Resolver impacto','<form id="incoming">'+numberField('amount','Dano antes da proteção',14,1,999)+
  '<label>Local<select name="part"><option>Corpo</option><option>Cabeça</option>'+(p.blocking&&Fight.hasShield(p)&&p.shield?'<option>Escudo</option>':'')+'</select></label>'+
  '<label>Proteção<select name="kind"><option>Normal</option><option>Metade do SP</option><option>Perfurante</option></select></label>'+
  '<label>Dois ou mais resultados 6 no dano<select name="crit"><option>Não</option><option>Sim</option></select></label><p role="status" id="impactPreview"></p><button class="red">Aplicar impacto</button></form>')
 const f=$('#incoming')
 let next,text
 function update(){
  if(!f.matches(':valid'))return
  next=structuredClone(p)
  const fields=f.elements
  text=Fight.impact(next,{amount:+fields.amount.value,head:fields.part.selectedIndex===1,block:fields.part.selectedIndex===2,half:fields.kind.selectedIndex===1,round:fields.kind.selectedIndex===2?'armor-piercing':'',criticalHit:!!fields.crit.selectedIndex})
  $('#impactPreview').textContent=text
 }
 f.oninput=update;update()
 f.onsubmit=e=>{e.preventDefault();applyPersonal(p,next,text)}
}
