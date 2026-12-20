// O mestre controla a cena. A ordem pública guarda identificadores, não cópias de fichas.
const Encounter=(()=>{
 const npcs=coreData.filter(x=>x.category==='NPCs')
 const defaults=()=>({version:0,round:0,turn:0,spent:0,order:[],npcs:{},history:[]})
 const gunMap={
  bodyguard:['shotgun',25],'boosterganger':['very-heavy-pistol',30],'road-ganger':['very-heavy-pistol',20],
  'security-operative':['assault-rifle',40],netrunner:['very-heavy-pistol',50],'reclaimer-chief':['shotgun',25],
  'security-officer':['assault-rifle',50],outrider:['assault-rifle',60],pyro:['heavy-pistol',50],cyberpsycho:['heavy-smg',100]
 }
 function npc(x,name){
  const numbers=x.detail.split('→ ')[1].split(' · ')[0].replace(/\d+ \((\d+)\)/g,'$1').replace('—','0').split(' ').map(Number)
  const stats=Object.fromEntries(statKeys.map((k,i)=>[k,numbers[i]]))
  const max=Number(x.detail.match(/PV (\d+)/)[1]),sp=Number(x.detail.match(/Head (\d+)/)[1])
  const bases=Object.fromEntries(skillNames.map((key,i)=>[i,Number(x.bases.split(', ').find(v=>v.startsWith(key+' '))?.match(/\d+/g)?.pop()||0)]))
  const [weapon,qty]=gunMap[x.id.split('.').pop()],gun='red.armas.'+weapon
  const bag={[gun]:{qty:1}}
  if(x.gear.includes('Bulletproof Shield'))bag['red.armaduras.bulletproof-shield']={qty:1}
  if(x.gear.includes('Kerenzikov'))bag[cyberId('kerenzikov')]={qty:1}
  const ammo=Math.min(qty,byId.get(gun).capacity)
  return {npc:x.id,name,stats,hp:max,max,bases,armor:sp,headSP:sp,gun,bag,ammo,stock:qty-ammo,levels:[],ammoTypes:{},injuries:[],fixed:[],drugs:[],shield:10,deathPenalty:0,log:[],effects:{pain:x.gear.includes('Pain Editor')}}
 }
 const current=s=>s.order[s.turn]
 function initiative(s,players,roll=die){
  const totals=new Map()
  for(const row of s.order){
   const p=players[row.key],ref=RED.derive(p).stats.REF
   row.ref=ref;row.die=roll(10);row.bonus=(p.bag[cyberId('kerenzikov')]?2:0)+(RED.career(p,1)?.special?.points?.[2]||0)
   delete row.weak;delete row.deflected
   row.total=ref+row.die+row.bonus
   row.ties=[]
   if(!totals.has(row.total))totals.set(row.total,[])
   totals.get(row.total).push(row)
  }
  function breakTies(group){
   if(group.length<2)return group
   const sub=new Map()
   for(const r of group){
    const v=r.ref+r.bonus+roll(10)
    r.ties.push(v)
    if(!sub.has(v))sub.set(v,[])
    sub.get(v).push(r)
   }
   return [...sub.keys()].sort((a,b)=>b-a).flatMap(v=>breakTies(sub.get(v)))
  }
  s.order=[...totals.keys()].sort((a,b)=>b-a).flatMap(v=>breakTies(totals.get(v)))
  s.round=1;s.turn=s.spent=0;s.saved=false
 }
 function advance(s){
  delete current(s).noMove
  if(++s.turn>=s.order.length){s.turn=0;s.round++}
  s.spent=0;s.saved=false
 }
 function source(){
  const remote=Cloud.uid()?Cloud.battle():null
  const data=remote?null:JSON.parse(localStorage.getItem(key)||'{}')
  if(Cloud.uid()&&!remote)throw Error('Mesa indisponível.')
  const scene=structuredClone(remote?.scene||data?.scene||defaults())
  const players=remote?Object.fromEntries(remote.rows.map(r=>[r.id,RED.restore(r.ficha_json)])):Object.fromEntries(team.map((p,i)=>['pc'+i,structuredClone(p)]))
  const all={...players,...scene.npcs}
  const active=current(scene)?.key
  scene.order=scene.order.filter(row=>Object.hasOwn(all,row.key))
  const index=scene.order.findIndex(r=>r.key===active)
  if(index>=0)scene.turn=index
  else{scene.turn=0;scene.spent=0;scene.saved=false}
  if(!scene.order.length)scene.round=0
  return {scene,all,players,remote,stamp:JSON.stringify(data?.team),owner:key}
 }
 function strip(s){
  if(!s?.round||!Array.isArray(s.order)||!current(s))return ''
  return '<details class="initiative"><summary>Rodada '+esc(s.round)+' · '+esc(current(s).name)+' em ação</summary><ol>'+s.order.map((r,i)=>'<li>'+(i===s.turn?'▶ ':'')+esc(r.name)+' · '+esc(r.total??'—')+'</li>').join('')+'</ol><p>'+esc(s.history?.[0]||'')+'</p></details>'
 }
 function playerView(p,i){
  if(Cloud.uid())return strip(Cloud.playerScene(p))
  try{
   const s=JSON.parse(localStorage.getItem(key)||'{}').scene
   return s?.order.some(r=>r.key==='pc'+i)?strip(s):''
  }catch{return ''}
 }
 function panel(){
  if(Cloud.uid()&&!Cloud.battle())return '<p>Rodadas compartilhadas aguardam a ativação da etapa 06.</p>'
  let model
  try{model=source()}catch{return notice('Não foi possível abrir a cena salva.')}
  const {scene:s,all,players}=model,actor=current(s)
  const choices=Object.entries(players).filter(([k])=>!s.order.some(r=>r.key===k))
  const active=s.round&&actor?all[actor.key]:null
  const controls=active?'<div class="turn"><small>Rodada '+s.round+' · turno '+(s.turn+1)+' de '+s.order.length+'</small><h2>'+esc(actor.name)+'</h2>'+
   '<p>'+esc(byId.get(active.gun)?.name||'Sem arma')+' · '+active.ammo+' disparos · MOVE '+RED.derive(active).stats.MOVE+'</p>'+(actor.noMove?notice('Sem movimento neste turno.'):'' )+
   (active.dead?notice('Morto'):!active.hp&&!s.saved?notice('Teste de morte no início deste turno.')+btn('Testar morte','scene-death','red'):
   active.unconscious||active.net?.online&&!Net.inventory(active).vision?notice('Inconsciente'):s.spent>=2?(active.net?.spent?'<p>Turno NET · '+(Net.budget(active,active.net)-active.net.spent)+' ações restantes na ficha</p>':'<p>Ação concluída.</p>'):'<div class="storyTools">'+btn(s.spent?'Segundo ataque':'Atacar','scene-attack','red')+
   (!s.spent&&byId.get(active.gun)?.capacity?(active.npc?btn('Recarregar · '+active.stock,'scene-load'):model.remote?'<small>Recarga na ficha do jogador</small>':btn('Recarregar','scene-stock')):'')+
   (!s.spent?btn('Estabilizar','scene-aid'):'')+'</div>')+
   '<div class="storyTools">'+btn((s.turn===s.order.length-1?'Próxima rodada':'Próximo turno')+icon('arrow'),'scene-next')+btn('Encerrar cena','scene-end')+'</div></div>':''
  const rows=s.order.map((row,i)=>{
   const p=all[row.key],sp='Cabeça '+p.headSP+' · Corpo '+p.armor+' SP'
   return `<li ${s.round&&s.turn===i?'aria-current="step"':''}><b>${row.total??'–'}</b><div>${esc(row.name)}<small>${p.hp} PV · ${RED.derive(p).status}</small><small>${sp}</small>
    <small>${row.total?'REF '+row.ref+' + d10 ['+row.die+']'+(row.bonus?' + '+row.bonus:'')+(row.ties?.length?' · desempate '+row.ties.join(' / '):''):''}</small></div>
    <div class="sort">${i?'<button aria-label="Subir '+esc(row.name)+'" data-do="scene-up:'+i+'">↑</button>':''}${i<s.order.length-1?'<button aria-label="Descer '+esc(row.name)+'" data-do="scene-down:'+i+'">↓</button>':''}${btn('Ver','scene-info:'+i)}</div></li>`
  }).join('')
  return `<section class="encounter panel"><div class="row"><h2>Iniciativa</h2><small>p. 168</small></div>
  ${controls}<details ${active?'':'open'}><summary>Participantes · ${s.order.length}</summary>
  <form id="addActor"><label>Ficha ou NPC<select name="who">${choices.map(([k,p])=>'<option value="'+k+'">'+esc(p.name)+'</option>').join('')}${npcs.map((x,i)=>'<option value="npc'+i+'">NPC · '+x.name+'</option>').join('')}</select></label>
  <label>Apelido do NPC<input name="alias" maxlength="32" placeholder="Opcional"></label><button>Adicionar</button></form></details>
  <ol class="queue">${rows}</ol>
  ${!active&&rows?btn(icon('die')+'Rolar iniciativa','scene-start','red'):''}
  ${s.history.length?'<details><summary>Histórico da cena</summary>'+s.history.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>':''}</section>`
 }
 let busy=false
 async function commit(model,text,updated=[]){
  if(busy)return
  busy=true
  const {scene:s,all,remote,owner,stamp}=model
  try{
   if(locked||key!==owner)throw Error('Perfil indisponível.')
   const entry=(s.round?'R'+s.round:'Cena')+' · Mestre · '+text
   const version=s.version++
   s.history=[entry,...s.history].slice(0,60)
   const changes=updated.filter(k=>!all[k].npc)
   if(remote)await Cloud.saveBattle(remote,s,changes.map(k=>({id:k,version:remote.rows.find(r=>r.id===k).versao,pc:all[k]})),entry)
   else{
    const data=JSON.parse(localStorage.getItem(key)||'{}')
    if(version!==(data.scene?.version||0)||stamp!==JSON.stringify(data.team)||data.team&&JSON.stringify(data.team.map(RED.restore))!==JSON.stringify(team.map(RED.restore)))throw Error('A cena mudou. Recarregue antes de continuar.')
    const next=team.slice()
    for(const k of changes){
     all[k].log=[entry,...all[k].log].slice(0,100)
     next[Number(k.slice(2))]=all[k]
    }
    localStorage.setItem(key,JSON.stringify({...data,scene:s,team:next}))
    savedTeam=JSON.stringify(next)
    team=next
   }
   if(key!==owner)return
   dialog.close();render()
   const focus=$('.turn h2')||$('.encounter h2')
   if(focus){focus.tabIndex=-1;focus.focus({preventScroll:true});focus.scrollIntoView({block:'nearest'})}
  }catch(e){if(key===owner)modal('Cena não atualizada',notice(remote?'Confira a conexão e atualize a mesa. Se a versão mudou, confira o histórico antes de repetir.':e.message))}
  finally{busy=false}
 }
 function add(f){
  const model=source(),{scene:s,players}=model
  let k=f.elements.who.value,p=players[k]
  if(!p){
   const x=npcs[Number(k.slice(3))]
   k='npc:'+crypto.randomUUID()
   p=s.npcs[k]=npc(x,f.elements.alias.value.trim()||x.name)
  }
  if(s.order.some(r=>r.key===k))return
  s.order.push({key:k,name:p.name})
  commit(model,'Entrou · '+p.name)
 }
 function preview(model,message,changed){
  modal('Conferir resultado','<p>'+esc(message)+'</p><div class="storyTools">'+btn('Cancelar','close')+'<button class="red" id="applyBattle">Confirmar</button></div>')
  $('#applyBattle').onclick=e=>{e.currentTarget.disabled=true;commit(model,message,changed)}
 }
 function chooseTarget(model,aid){
  const {scene:s,all}=model,row=current(s),a=all[row.key]
  const targets=s.order.filter(r=>(aid?all[r.key].hp<RED.derive(all[r.key]).max:r!==row)&&!all[r.key].dead)
  if(!targets.length)return modal('Sem alvo',aid?'<p>Não há feridos para estabilizar.</p>':'<p>Adicione outro participante à cena.</p>')
  const options=targets.map(r=>'<option value="'+esc(r.key)+'">'+esc(r.name)+' · '+all[r.key].hp+' PV</option>').join('')
  modal(aid?'Estabilizar':'Ataque · '+esc(a.name),`<form id="strike"><label>Alvo<select name="victim">${options}</select></label>
   ${aid?'<label>Perícia<select name="skill"><option value="2">Primeiros socorros</option><option value="61">Paramédico</option></select></label>':
   '<label>Modo<select name="mode">'+(a.gun?'<option value="weapon">'+esc(byId.get(a.gun).name)+'</option>':'')+(/smg$|assault-rifle$/.test(a.gun)?'<option value="auto">Automático · 10 disparos</option>':'')+'<option value="brawl">Briga</option>'+(a.levels[32]?'<option value="martial">Artes marciais</option>':'')+'</select></label>'+
   '<div class="inputs">'+numberField('meters','Distância · m',1,0,800)+numberField('mod','Modificador',0,-99,99)+'</div>'+
   '<label>Mira<select name="aim"><option value="">Corpo</option><option value="head">Cabeça · −8</option><option value="leg">Perna · −8</option><option value="item">Objeto segurado · −8</option></select></label>'+
   '<label>Defesa<select name="defense"><option value="range">DV ou evasão em luta</option><option value="dodge">Esquiva</option><option value="shield">Interpor escudo</option></select></label>'}
   <p id="estimate" role="status"></p><small>O mestre decide visibilidade, cobertura e modificadores. Livro básico · pp. 168–188.</small><button class="wide red">Rolar e conferir</button></form>`)
  const f=$('#strike')
  f.oninput=()=>{
   const v=Object.fromEntries(new FormData(f)),b=all[v.victim]
   if(aid)$('#estimate').textContent='Estabilização · DV '+Fight.dv(b)
   else{
    const w=Fight.profile(a,v.mode),band=[6,12,25,50,100,200,400,800].findIndex(n=>Number(v.meters)<=n)
    $('#estimate').textContent=(w.range?.length?'DV da faixa '+(w.range[band]||'—'):'Alcance 2 m')+' · '+w.dice+'d6 · REF do alvo '+RED.derive(b).stats.REF+' · ROF '+(v.aim?1:w.rof)
   }
  }
  f.oninput()
  f.onsubmit=e=>{
   e.preventDefault()
   const v=Object.fromEntries(new FormData(f)),b=all[v.victim]
   try{
    if(aid){
     const dv=Fight.dv(b),base=a.npc?a.bases[v.skill]||0:RED.base(a,+v.skill).value,r=RED.roll(base-RED.derive(a).penalty,dv)
     if(r.success)Fight.stabilize(b)
     s.spent=2
     return preview(model,a.name+' → '+b.name+' · Estabilização '+r.total+' vs. DV '+dv+(r.success?' · Sucesso, '+b.hp+' PV':' · Falha'),[...new Set([row.key,v.victim])])
    }
    if(v.mode==='weapon'&&a.gun?.endsWith('bows-crossbows')&&model.remote)throw Error('Para o arco, o jogador deve registrar o gasto de flechas no inventário. Resolva o ataque na mesa.')
    if(s.spent&&(v.aim||Fight.profile(a,v.mode).rof!==2))throw Error('Somente um segundo ataque de ROF 2 está disponível.')
    const victim=s.order.find(x=>x.key===v.victim)
    const result=Fight.attack(a,b,{...v,meters:+v.meters,mod:+v.mod,weak:row.weak!==s.round,deflect:victim.deflected!==s.round})
    if(result.hit)row.weak=s.round
    if(result.harmed)victim.deflected=s.round
    s.spent+=result.actions
    preview(model,result.text,[row.key,v.victim])
   }catch(err){$('#estimate').textContent=err.message}
  }
 }
 function action(a,i){
  if(busy)return
  const model=source(),{scene:s,all}=model,row=current(s),p=all[row?.key],item=s.order[i]
  if(a==='scene-info'){
   const pc=all[item.key],x=byId.get(pc.npc)
   modal(esc(pc.name),stat('PV',pc.hp)+stat('Morte','+'+(pc.deathPenalty+RED.deathBase(pc)))+
    pc.injuries.map(k=>'<p>'+esc(Fight.injuryMap.get(k).detail)+'</p>').join('')+(x?info(x):statGrid(RED.derive(pc).stats))+
    (x&&Fight.hasShield(pc)?btn(pc.blocking?'Guardar escudo':'Usar escudo','scene-shield:'+i):'')+btn('Retirar da cena','scene-remove:'+i))
   return
  }
  if(a==='scene-shield'){
   const pc=all[item.key];pc.blocking=!pc.blocking
   return commit(model,item.name+' · Escudo '+(pc.blocking?'em uso':'guardado'))
  }
  if(a==='scene-remove'){
   s.order.splice(i,1);delete s.npcs[item.key]
   if(row===item){s.turn%=s.order.length||1;s.spent=0;s.saved=false}
   else s.turn=s.order.indexOf(row)
   if(!s.order.length)s.round=0
   return commit(model,'Saiu · '+item.name)
  }
  if(a==='scene-up'||a==='scene-down'){
   const j=i+(a==='scene-up'?-1:1)
   if(!item||!s.order[j])return
   s.order.splice(i,1);s.order.splice(j,0,item)
   if(s.round)s.turn=s.order.indexOf(row)
   return commit(model,'Ordem ajustada · '+item.name)
  }
  if(a==='scene-start'){
   initiative(s,all)
   const reset=[]
   if(!model.remote)for(const r of s.order)if(all[r.key].net){Net.next(all[r.key].net);reset.push(r.key)}
   return commit(model,'Iniciativa · '+s.order.map(r=>r.name+' '+r.total).join(', '),reset)
  }
  if(a==='scene-end'){
   s.round=s.turn=s.spent=0
   return preview(model,'Encerrar combate e manter os participantes e ferimentos.',[])
  }
  if(!p||!s.round)return
  if(a==='scene-death'&&!p.hp&&!p.dead&&!s.saved){
   const result=RED.death(p)
   p.dead=result.dead;p.deathPenalty=result.deathPenalty;s.saved=true
   return preview(model,p.name+' · Morte · d10 ['+result.d+'] → '+result.total+(p.dead?' · Morreu':' · Sobreviveu'),[row.key])
  }
  if(a==='scene-next'){
   if(!p.hp&&!s.saved&&!p.dead)return modal('Teste pendente','<p>Resolva o teste de morte antes de avançar.</p>')
   const changes=[]
   if(!model.remote&&p.net){
    if(p.net.fire)Object.assign(p,RED.health(p,1,2))
    Net.next(p.net);p.net.rev++;changes.push(row.key)
   }
   const repeat=['b5','b7','h7'].filter(k=>RED.injury(p,k)).length
   const ear=RED.injury(p,'h10')||RED.injury(p,'h12')
   if((repeat||ear)&&!p.dead&&!p.unconscious){
    modal('Movimento de '+esc(p.name),'<p>Percorreu mais de 4 m a pé neste turno?</p><div class="storyTools"><button id="shortMove">Não</button><button class="red" id="longMove">Sim</button></div>')
    $('#shortMove').onclick=()=>{advance(s);commit(model,'Turno de '+current(s).name,changes)}
    $('#longMove').onclick=()=>{
     const hp=p.hp
     if(repeat){p.hp=Math.max(0,hp-5*repeat);p.stable=false}
     advance(s)
     row.noMove=ear
     preview(model,p.name+' · Movimento acima de 4 m · PV '+hp+' → '+p.hp+(ear?' · Sem movimento no próximo turno':''),[row.key])
    }
    return
   }
   advance(s)
   return commit(model,'Turno de '+current(s).name,changes)
  }
  if(p.net?.online&&!Net.inventory(p).vision)return
  if(a==='scene-stock'&&!p.npc&&!model.remote&&!s.spent){
   const options=stockOptions(p)
   if(!options.length)return modal('Sem reserva','<p>Adicione munição compatível ao inventário da ficha.</p>')
   modal('Recarregar','<label>Reserva<select id="turnStock">'+options.join('')+'</select></label><button class="red" id="turnLoad">Conferir recarga</button>')
   $('#turnLoad').onclick=()=>{
    const [index,type]=$('#turnStock').value.split('|')
    try{
     const n=Fight.load(p,Number(index),type)
     s.spent=2;preview(model,p.name+' · Recarga · '+type+' +'+n,[row.key])
    }catch(error){modal('Confira a recarga',notice(error.message))}
   }
   return
  }
  if(a==='scene-load'&&p.npc&&!s.spent){
   const n=Math.min(p.stock,byId.get(p.gun).capacity-p.ammo)
   if(!n)return modal('Sem recarga','<p>Verifique a reserva e o carregador.</p>')
   p.stock-=n;p.ammo+=n;s.spent=2
   return commit(model,p.name+' · Recarga +'+n)
  }
  
  if(a==='scene-attack'||a==='scene-aid')chooseTarget(model,a==='scene-aid')
 }
 return {source,commit,panel,playerView,add,action,defaults,initiative,advance,npc}
})()
