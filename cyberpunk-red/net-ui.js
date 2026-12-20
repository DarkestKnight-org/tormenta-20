// Sessão da ficha. A arquitetura privada nunca faz parte do objeto do jogador.
const InterfaceUI=(()=>{
 const select=(key,label,entries)=>'<label>'+label+'<select name="'+key+'">'+entries.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('')+'</select></label>'
 const flag=(name,label,on=false)=>'<label class="tick"><input type="checkbox" name="'+name+'" '+(on?'checked':'')+'>'+label+'</label>'
 const focus=()=>{dialog.scrollTop=0;const title=$('#modalTitle');title.tabIndex=-1;title.focus()}
 function show(title,body){
  modal(title,'<div class="network">'+body+'<p role="alert" id="netError"></p></div>')
  focus()
 }
 let lastButton=''
 function open(message=''){
  const pc=c,owner=key,n=Net.state(pc),g=Net.inventory(pc),limit=Net.budget(pc,n)
  const scene=Cloud.uid()?null:Encounter.source()
  const s=scene?.scene,actor='pc'+id,inScene=s?.round&&s.order.some(r=>r.key===actor)
  const available=n.meat?0:limit-n.spent
  const action=(a,label=a,i='')=>{
   const physical=['Scanner','Apagar fogo','Restaurar','Física'].includes(a)
   const free=['Próximo turno','Distância','Desconexão','Decisão','Encontro','Ataque ICE','ICE própria','Defender','Avançar','Voltar','Copiar arquivo','Senha conhecida','Instalar'].includes(a)
   const blocked=physical?n.meat||n.spent||n.online&&!g.vision:!free&&!available
   const disabled=blocked||a==='Jack In'&&(!g.ready||n.wall||n.meters>Net.range(n))||a==='Backdoor'&&n.opened.includes(n.floor)||a==='Instalar'&&inScene||
    a==='Programa'&&!(n.slots[i].rez>0)&&(n.used.includes(i)||n.once.includes(i))||
    a==='Voltar'&&n.floor===1||a==='Slide'&&n.slide||a==='Operar'&&n.nodes[i].last===n.turn||
    n.pending&&!['Decisão','Jack Out','Distância','Desconexão','Próximo turno'].includes(a)
   return '<button type="button" data-net="'+a+'" data-index="'+esc(i)+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
  }
  const keys=n.slots.map(x=>x.k).filter(Boolean)
  const title='Interface '+RED.career(pc,0).rank
  const status='<div class="netStatus"><b>'+(n.online?'Andar '+esc(n.floor):'Desconectado')+'</b><span>Turno '+esc(n.turn)+' · '+available+'/'+limit+' NET</span></div>'
  const slots=n.slots.map(({k,rez,saved},i)=>{
   if(!k)return saved?'<p>'+Net.item(saved).en+' em backup</p>':''
   const x=Net.item(k)
   return '<div class="slot"><div><b>'+esc(x.en)+'</b><small>'+(!(rez>0)?(Net.hardware(k)?'Hardware':n.used.includes(i)||n.once.includes(i)?'Usado':'Instalado'):'REZ '+esc(rez))+' · '+Net.cost(k)+' esp.</small></div>'+
    (n.online&&!Net.hardware(k)?action('Programa',rez>0?'Desativar':Net.attack[k]!=null?'Atacar':'Ativar',i):'')+'</div>'
  }).join('')
  const targets=n.enemies.flatMap((e,j)=>e.hunt&&e.rez?[[j,Net.item(e.k).name+' · REZ '+esc(e.rez)]]:[])
  const missing=!g.ready?'<p>Adicione cyberdeck, conexão neural e plugues pelo inventário.</p>':''
  show(title,status+(message?'<p role="status" class="netResult">'+esc(message)+'</p>':'')+
   '<p>'+esc(n.meters)+' / '+Net.range(n)+' m · '+(n.wall?'Barreira':'Caminho livre')+' · '+(n.meat?'Ação física usada':n.spent?'Turno NET':'Física ou NET')+'</p>'+
   Tutorial.role(0)+missing+(!g.vision?'<p>Sem virtualidade, você fica inconsciente no mundo físico enquanto conectado.</p>':'')+
   (n.fire?'<p>Em chamas · 2 PV ao fim do turno</p>'+action('Apagar fogo'):'')+
   (n.pending?'<p>'+esc(n.pending.name)+' · '+esc(n.pending.total)+' vs. DV oculta. Registre a decisão do mestre.</p>'+action('Decisão','Passou',1)+action('Decisão','Falhou',0):'')+
   '<div class="netGrid">'+(n.online?action('Backdoor')+action('Jack Out'):action('Jack In')+action('Scanner'))+action('Distância','Mover no local')+(inScene?'':action('Próximo turno'))+'</div>'+
   (inScene?'<small>Avance o turno na iniciativa do mestre.</small>':'')+
   '<h3>Deck · '+keys.reduce((v,k)=>v+Net.cost(k),0)+' / '+g.size+(g.extra?' + 1 hardware':'')+'</h3>'+slots+
   (!n.online?action('Instalar','Preparar deck'):'')+
   (n.slots.some(x=>x.saved)?action('Restaurar','Restaurar backup'):'')+
   '<h3>Ação física</h3><div class="netGrid">'+(n.online?action('Scanner'):'')+action('Física','Outra ação física')+'</div>'+
   (n.online?'<h3>Arquitetura</h3><div class="netGrid">'+['Avançar','Voltar','Senha conhecida','Copiar arquivo','Control','Eye-Dee','Pathfinder','Cloak','Virus','Slide','Zap','Outra ação NET','Desconexão'].map(a=>action(a)).join('')+
    Object.keys(n.nodes).map(j=>action('Operar','Operar nó '+esc(j),j)).join('')+'</div><h3>Black ICE</h3>'+targets.map(([j,t])=>action('Ataque ICE',esc(t)+' · Atacar',j)).join('')+action('Encontro','Encontrar ICE')+action('Defender','Receber ataque de programa')+n.slots.map((x,j)=>Net.ice[x.k]&&x.rez>0?action('ICE própria','Atacar com '+Net.item(x.k).name,j):'').join(''):'')+
   '<p>Movimento e cópia são livres. Scanner usa a ação física. O mestre informa os obstáculos e conduz os inimigos. pp. 196–208.</p>')
  const fail=e=>{$('#netError').textContent=e.message;$('#netError').scrollIntoView({block:'nearest'})}
  function apply(input){
   try{
    if(owner!==key||locked)throw Error('Perfil alterado. Reabra a ficha.')
    if(pc!==c)throw Error('Outra aba ou dispositivo atualizou a ficha. Reabra a Interface.')
    const stored=JSON.parse(localStorage.getItem(key)||'{}')
    if(stored.team&&JSON.stringify(stored.team.map(RED.restore))!==JSON.stringify(team.map(RED.restore))||
       !Cloud.uid()&&scene.scene.version!==(stored.scene?.version||0))throw Error('Outra aba alterou a mesa. Recarregue a ficha.')
    const {p,text}=Net.run(pc,{...input,rev:n.rev})
    if(inScene){
     if(s.order[s.turn].key!==actor||(!pc.hp&&!s.saved))throw Error('Confira o turno e o teste de morte na iniciativa.')
     if(input.a==='Próximo turno'||input.a==='Instalar'||s.spent&&!n.spent&&!n.meat&&(p.net.spent||p.net.meat))throw Error('Ação incompatível com a iniciativa.')
     if(p.net.spent||p.net.meat)s.spent=2
     scene.all[actor]=p
     Encounter.commit(scene,text,[actor])
     if(dialog.open)return
    }else{
     p.log=[new Date().toLocaleString('pt-BR')+' · '+text,...p.log].slice(0,100)
     team[id]=p
     if(!save(p)){team[id]=pc;throw Error('Falha ao salvar. Ação cancelada.')}
     render()
    }
    open(text)
   }catch(e){fail(e)}
  }
  $('.network').onclick=e=>{
   const b=e.target.closest('[data-net]')
   if(!b||!b.isConnected)return
   const signature=b.dataset.net+':'+b.dataset.index
   if(e.detail>1&&signature===lastButton)return
   lastButton=signature
   const a=b.dataset.net,i=Number(b.dataset.index),k=n.slots[i]?.k
   let fields='',note='',label='Confirmar'
   const attacker=a==='Programa'&&Net.attack[k]!=null
   const check=['Backdoor','Control','Eye-Dee','Virus'].includes(a)
   if(a==='Instalar'){
    const copy=keys.slice(),options=g.options.slice()
    for(const {saved} of n.slots)if(saved&&options.includes(saved))options.splice(options.indexOf(saved),1)
    fields=select('deck','Cyberdeck',g.decks.map(d=>[d,byId.get('red.equipamentos.cyberdeck-'+d+'-quality').name]))+
     options.map((v,j)=>{
      const pos=copy.indexOf(v)
      if(pos>=0)copy.splice(pos,1)
      return '<label class="tick"><input type="checkbox" name="slot" value="'+v+'" '+(pos>=0?'checked':'')+'>'+Net.item(v).en+' · '+Net.cost(v)+'</label>'
     }).join('')
    note='Uma hora por instalação ou remoção. Trocar de deck usa uma ação física. Prepare fora do combate. Para preservar as cópias, restaure o backup antes de remover o dispositivo. p. 368.'
   }else if(a==='Distância')fields=numberField('meters','Distância em metros',n.meters,0,999)+flag('wall','Barreira entre você e o ponto',n.wall)
   else if(a==='Avançar')fields=flag('password','Há senha neste andar',!n.opened.includes(n.floor))
   else if(a==='Defender'){
    fields=select('program','Atacante',Object.keys(Net.attack).slice(2).map(x=>[x,Net.item(x).en]))+numberField('rank','Interface adversária',4,1,10)
    note='Flak anula ATK. Shield intercepta o primeiro dano cerebral. Armor reduz em 4 o dano que passar.'
   }else if(a==='ICE própria'){
    const anti=['killer','sabertooth','dragon'].includes(k)
    fields=anti?select('enemy','Programa alvo',[...targets,['program','Externo']]):''
    fields+=numberField('def',anti?'DEF externa':'Interface inimiga',4,0,10)
    note='O mestre conduz a ICE no topo da iniciativa. Mantenha o alvo até desativar e ativar de novo. '+Net.item(k).detail
   }else if(a==='Encontro')fields=select('ice','Programa à espreita',Object.keys(Net.ice).map(v=>[v,Net.item(v).name]))
   else if(check){
    fields=flag('hidden','DV oculta pelo mestre')+numberField('dv','Dificuldade',10,1,99)
    if(a==='Virus')fields+=flag('bottom','Último andar confirmado')+numberField('cost','Ações exigidas pelo mestre',n.workCost||1,1,99)
    note=({Backdoor:'Abra uma senha com Interface + 1d10. Cada Worm ativo soma 2. A DV é o valor de dificuldade. Empatar não basta.',Control:'Assuma um nó. Operar um dispositivo custa outra ação, uma vez por nó a cada turno.',Virus:'Combine até duas mudanças com o mestre. Invista uma ação por vez.', 'Eye-Dee':'Identifique o conteúdo e o valor de um arquivo.'})[a]
   }else if(attacker||a==='Zap'||a==='Slide'){
    const anti=attacker&&!['sword','banhammer'].includes(k)
    fields=select('enemy','Alvo',[...(anti?[]:targets),...(a==='Slide'?[]:anti?[['runner','Netrunner']]:[['program','Programa externo'],...(attacker?[]:[['runner','Netrunner']])])])+
     (a==='Slide'?flag('forward','Avançar em vez de recuar',n.floor===1)+flag('password','Há senha no caminho à frente',!n.opened.includes(n.floor)):numberField('def','DEF ou Interface do alvo externo',4,0,99))+(anti?flag('flak','Alvo com Flak'):'')
    note=a==='Slide'?'Escolha um andar vizinho livre. Uma senha fechada impede o avanço. O mestre reposiciona a ICE. p. 200.':attacker?Net.item(k).detail:'Contra DEF ou Interface + 1d10. Dano de 1d6.'
   }else if(a==='Desconexão')note='Saída insegura. Todas as ICE encontradas ainda com REZ aplicam seus efeitos.'
   else if(a==='Próximo turno')note='Encerrar o turno atual e renovar as ações?'
   else if(a==='Scanner')note='O mestre indica os pontos de acesso encontrados.'
   else if(a==='Pathfinder')note='Mapeie os próximos andares. O mestre descreve o caminho até o limite do resultado ou o primeiro bloqueio superior, sem revelar as dificuldades.'
   else if(a==='Cloak')note='Oculte os rastros da incursão antes de sair. Seu total vira a dificuldade para outro Netrunner descobrir suas ações.'
   else return apply({a,i,ok:!!i,enemy:i})
   const rolling=check||attacker||['Scanner','Cloak','Pathfinder','Slide','Zap'].includes(a)
   if(rolling)label=a==='Virus'?'Investir ação':'Rolar 1d10'
   show(esc(attacker?Net.item(k).en:a),'<form id="netCheck">'+status+'<p>'+esc(note)+'</p>'+fields+'<p id="netFormula" role="status"></p><button class="red">'+label+'</button><button type="button" id="netBack">Voltar</button></form>')
   const f=$('#netCheck')
   if(a==='Distância')f.elements.meters.step='any'
   if(g.deck&&f.elements.deck)f.elements.deck.value=g.deck
   $('#netBack').onclick=()=>open()
   f.oninput=()=>{
    const v=f.elements
    if(a==='Instalar'){
     const chosen=new FormData(f).getAll('slot')
     const deck=v.deck.value
     try{
      const used=Net.validate({...pc,net:{...n,deck}},chosen)
      $('#netFormula').textContent=used+' espaços ocupados'
      f.querySelector('.red').disabled=!deck
     }catch(e){$('#netFormula').textContent=e.message;f.querySelector('.red').disabled=true}
    }
    if(check){
     v.dv.disabled=v.hidden.checked
     v.dv.parentElement.hidden=v.hidden.checked
    }
    if(rolling)$('#netFormula').textContent=Net.preview(pc,n,a,attacker&&!v.flak?.checked?Net.attack[k]:0).parts+(check?' vs. DV '+(v.hidden.checked?'oculta':v.dv.value+(v.dv.validity.valid?' · Sucesso a partir de '+(v.dv.valueAsNumber+1):'')):'')
   }
   f.oninput()
   f.onsubmit=event=>{
    event.preventDefault()
    if(!f.isConnected)return
    const data=new FormData(f),v=Object.fromEntries(data)
    apply({a,i,rank:+v.rank,program:v.program,forward:!!v.forward,meters:+v.meters,wall:!!v.wall,keys:data.getAll('slot'),deck:v.deck,ice:v.ice,password:!!v.password,
     dv:v.hidden?null:+v.dv,bottom:!!v.bottom,cost:+v.cost,enemy:Number(v.enemy),target:v.enemy,def:+v.def,flak:!!v.flak})
   }
  }
 }
 return {open,show,select,flag}
})()
