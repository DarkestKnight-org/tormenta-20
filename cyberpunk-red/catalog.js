// Cada ficha guarda IDs, quantidades e recursos. O conteúdo comum permanece no catálogo.
const roleData=coreData.filter(item=>item.category==='Funções').sort((a,b)=>a.role-b.role)
const skillNames='Perception|Stealth|First Aid|Backdoor|Handgun|Concentration|Resist Torture/Drugs|Endurance|Conceal/Reveal Object|Lip Reading|Tracking|Accounting|Animal Handling|Bureaucracy|Business|Composition|Criminology|Cryptography|Deduction|Education|Gamble|Language (Streetslang)|Library Search|Local Expert (Your Home)|Science|Tactics|Wilderness Survival|Athletics|Contortionist|Dance|Brawling|Evasion|Martial Arts|Melee Weapon|Drive Land Vehicle|Pilot Air Vehicle|Pilot Sea Vehicle|Riding|Archery|Autofire|Heavy Weapons|Shoulder Arms|Acting|Bribery|Interrogation|Persuasion|Personal Grooming|Streetwise|Trading|Wardrobe & Style|Conversation|Human Perception|Play Instrument|Air Vehicle Tech|Basic Tech|Cybertech|Demolitions|Electronics/Security Tech|Forgery|Land Vehicle Tech|Paint/Draw/Sculpt|Paramedic|Photography/Film|Pick Lock|Pick Pocket|Sea Vehicle Tech|Weaponstech'.split('|')
const skillPages=[131, 132, 141, 199, 138, 131, 132, 132, 131, 131, 131, 133, 133, 133, 134, 134, 134, 134, 134, 135, 135, 135, 135, 135, 135, 136, 136, 131, 131, 132, 136, 137, 137, 137, 132, 132, 132, 133, 137, 138, 138, 138, 137, 138, 139, 139, 139, 139, 139, 139, 138, 139, 137, 140, 140, 140, 140, 141, 141, 141, 141, 141, 141, 142, 142, 142, 142]
const catalog=[...coreData,...RED.skills.flatMap(([name,key],i)=>key?[{
 id:'red.skill.'+i,category:'Perícias',name,en:skillNames[i],page:skillPages[i],price:null,
 detail:'Base = '+key+' + nível · Custo '+(name.includes('×2')?'dobrado':'normal'),skillIndex:i
}]:[])]
const byId=new Map(catalog.map(x=>[x.id,x]))
const standardGun='red.armas.heavy-pistol',standardArmor='red.armaduras.light-armorjack'
const canCarry=x=>['Armas','Armas exóticas','Armaduras','Equipamentos','Acessórios','Munições','Cyberware','Roupas','Hardware','Programas','Black ICE','Drogas','Fármacos','Veículos','Modificações de veículo'].includes(x.category)
const price=x=>x.price==null?'':x.price.toLocaleString('pt-BR')+' eb'
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
function info(x){
 const range=x.range?.length?'<details><summary>DV por distância</summary>'+x.range.map((dv,i)=>stat(['0–6','7–12','13–25','26–50','51–100','101–200','201–400','401–800'][i]+' m',dv)).join('')+'<small>Disparo único · p. 173</small></details>':''
 const npc=x.gear?'<h3>Bases de perícias</h3><p>'+esc(x.bases)+'</p><h3>Equipamento especial</h3><p>'+esc(x.gear)+'</p>':''
 return `<p>${esc(x.detail)}</p>${x.skillIndex!=null?`<p>${esc(Tutorial.skills[x.skillIndex])}</p>`:x.category==='Funções'?Tutorial.role(x.role):''}${npc}${range}<small>Livro básico 1.22 · p. ${x.page}</small>`
}
function compendium(owner=null){
 const categories=[...new Set(catalog.map(x=>x.category))].sort((a,b)=>a.localeCompare(b,'pt-BR'))
 modal('Compêndio',`<section class="library">
 <div class="filters"><input type="search" id="query" aria-label="Buscar no compêndio" placeholder="Nome, efeito ou atributo…" autofocus>
 <select id="category" aria-label="Categoria"><option value="">Todas as categorias</option>${categories.map(k=>'<option>'+k+'</option>').join('')}</select>
 <input id="ceiling" type="number" min="0" placeholder="Até (eb)" aria-label="Preço máximo em eurodólares"></div>
 <div class="row counter"><small aria-live="polite" id="count"></small><button id="clearCatalog">Limpar filtros</button></div>
 <div class="results"></div></section>`)
 const query=$('#query'),cat=$('#category'),limit=$('#ceiling'),results=$('.results')
 let page=0
 function show(){
  const words=norm(query.value).split(/\s+/)
  const matches=catalog.filter(x=>(!cat.value||cat.value===x.category)&&
   (limit.value===''||x.price!=null&&x.price<=limit.valueAsNumber)&&
   words.every(w=>norm([x.en,x.name,x.category,x.detail,x.gear,x.bases,Tutorial.skills[x.skillIndex]].join(' ')).includes(w)))
  const start=page*25
  $('#count').textContent=matches.length? (start+1)+'–'+Math.min(start+25,matches.length)+' de '+matches.length:'Nenhum resultado'
  results.innerHTML=matches.slice(start,start+25).map(x=>`
   <details class="entry"><summary><span>${esc(x.name)}<small>${esc(x.en)} · ${x.category}</small></span><b>${price(x)}</b></summary>
   ${info(x)}
   ${canCarry(x)&&team.length?`<div class="assign">${owner===null?`<select aria-label="Personagem">${team.map((p,j)=>`<option value="${j}">${esc(p.name)}</option>`).join('')}</select>`:''}
   <button data-add="${x.id}" class="red">Adicionar${owner===null?' à ficha':' a '+esc(team[owner].name)}</button></div><small role="status"></small>`:
   x.skillIndex!==undefined&&owner!==null?btn('Testar perícia','test:'+x.skillIndex):''}
   </details>`).join('')||'<p>Tente outro termo ou aumente o limite de preço.</p>'
  results.innerHTML+='<div class="row">'+(page?'<button data-page="-1">Anterior</button>':'<span></span>')+(start+25<matches.length?'<button data-page="1">Próxima</button>':'')+'</div>'
  results.scrollTop=0
 }
 $('#clearCatalog').onclick=()=>{query.value=cat.value=limit.value='';page=0;show();query.focus()}
 $('.filters').oninput=()=>{page=0;show()}
 results.onclick=e=>{
  const button=e.target.closest('button')
  if(!button)return
  if(button.dataset.page){page+=Number(button.dataset.page);show();return}
  const x=byId.get(button.dataset.add)
  if(!x)return
  const p=team[owner??Number(button.parentElement.querySelector('select').value)]
  if(!p||!button.isConnected||!dialog.open)return
  const item=p.bag[x.id]??={qty:0}
  item.qty++
  if(x.category==='Munições'&&p.reserves)p.reserves.push({id:x.id,type:variants(x).length===1?variants(x)[0]:'',qty:1})
  if(!log(p,'Inventário +1 · '+x.name))return
  button.parentElement.nextElementSibling.textContent=p.name+' · '+item.qty+' no inventário'+(local?'':' · Não salvo')
 }
 show()
}
function inventory(){
 const list=Object.entries(c.bag).map(([key,state])=>{
  const x=byId.get(key)
  if(!x)return ''
  const active=c.gun===key||c.suit===key||(c.effects&&c.head===key&&state.qty===1)||!!c.story?.cart?.some(l=>l.id===key&&x.category==='Cyberware')
  const equip=x.category==='Armas'||x.sp>0
  return `<details class="entry"><summary><span>${esc(x.name)}<small>${active?'Equipado · ':''}${x.category}</small></span><b>× ${state.qty}</b></summary>
   ${info(x)}<div class="assign">${equip&&!active?btn('Equipar'+(x.sp?' no corpo':''),'equip:'+key,'red'):''}
   ${!active||state.qty>1?btn('Remover 1','remove:'+key):''}</div></details>`
 }).join('')
 modal('Inventário',`<div class="locker">${btn(icon('plus')+'Adicionar item','catalog','wide red')}
 <p>Armas comuns e armaduras corporais podem ser equipadas. Os demais itens ficam registrados para consulta. Sem cobrança automática.</p>${list}</div>`)
}
function changeItem(key,remove){
 const x=byId.get(key),item=c.bag[key]
 if(!item)return
 if(c.net?.online&&(/cyberdeck|interface-plugs|neural-link|virtuality|bodyweight-suit/.test(key)||x.sp||Net.item(key.split('.').pop())?.id===key)){
  modal('Deck conectado',notice('Faça Jack Out antes de alterar o equipamento da NET.'));return
 }
 if(remove){
  if(c.net?.slots.some(slot=>slot.saved)&&(key==='red.hardware.backup-drive'||c.net.slots.some(slot=>slot.saved&&Net.item(slot.saved)?.id===key))){
   modal('Programa em backup',notice('Restaure o backup antes de remover este item.'));return
  }
  if(item.qty===1&&(c.gun===key||c.suit===key))return
  if(x.category==='Munições'){
   c.reserves=Fight.reserves(c)
   const row=c.reserves.find(r=>r.id===key&&r.qty>0)
   if(row)row.qty--
  }
  if(--item.qty===0)delete c.bag[key]
  if(c.net){
   const copies=c.net.slots.filter(t=>t.k&&Net.item(t.k)?.id===key)
   if(copies.length>item.qty){const slot=copies.at(-1);slot.k=null;delete slot.rez}
  }
 }else if(x.sp){
  if(c.suit)c.bag[c.suit].sp=c.armor
  c.suit=key;c.armor=Math.max(item.sp??x.sp,(c.effects?.skin||0)-c.skinWear.body)
 }else if(x.category==='Armas'){
  if(c.gun)c.bag[c.gun].ammo=c.ammo
  c.gun=key;c.ammo=item.ammo??(c.effects?0:x.capacity)
 }else return
 if(!log(c,(remove?'Inventário −1 · ':'Equipado · ')+x.name))return
 inventory()
}
function combatPanel(){
 const weapon=byId.get(c.gun),suit=byId.get(c.suit)
 return stat('Cabeça',c.headSP+' SP')+stat('Corpo',c.armor+' SP')+'<small>'+(suit?.name||'Sem armadura vestida')+'</small>'+(Fight.hasShield(c)?stat('Escudo',c.shield+' / 10 PV')+btn(c.blocking?'Guardar escudo':'Usar escudo','shield','wide'):'')+'<h3>'+(weapon?.name||'Sem arma equipada')+'</h3>'+
 (weapon?'<p>'+weapon.damage+' · ROF '+weapon.rof+' · '+weapon.skill+'</p>'+
 (weapon.capacity?stat('Munição',c.ammo+' / '+weapon.capacity)+stat('Reserva compatível',Fight.reserves(c).filter(x=>Fight.accepts(c).includes(x.type)).reduce((n,x)=>n+x.qty,0))+btn('Recarregar','reload')+' ':'')+
 btn(weapon.range.length?'Atirar':'Atacar',c.gun===standardGun?'test:4':'attack','red'):'')+
 btn('Resolver impacto','impact','wide')+btn('Inventário','inventory','wide')+btn(icon('plus')+'Adicionar item','catalog','wide')
}
