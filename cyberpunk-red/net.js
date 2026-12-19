// RED 1.22, pp. 196–208 e 368–371. Cada posição identifica uma cópia física.
const Net=(()=>{
 const ice={
  asp:[4,6,2,2,15],giant:[2,2,8,4,25],hellhound:[6,6,6,2,20],kraken:[6,2,8,4,30],
  liche:[8,2,6,2,25],raven:[6,4,4,2,15],scorpion:[2,6,2,2,15],skunk:[2,4,4,2,10],
  wisp:[4,4,4,2,15],dragon:[6,4,6,6,30],killer:[4,8,6,2,20],sabertooth:[8,6,6,2,25]
 }
 const attack={banhammer:1,sword:1,deckkrash:0,hellbolt:2,nervescrub:0,'poison-flatline':0,superglue:2,vrizzbolt:1}
 const boost={Backdoor:'worm',Cloak:'eraser',Pathfinder:'see-ya',Velocidade:'speedy-gonzalvez'}
 const defender=['armor','flak','shield']
 const list=coreData.filter(x=>['Hardware','Black ICE','Programas'].includes(x.category))
 const code=x=>x.id.split('.').pop()
 const item=k=>list.find(x=>code(x)===k)
 const hardware=k=>item(k)?.category==='Hardware'
 const cost=k=>ice[k]||['backup-drive','dna-lock','krash-barrier'].includes(k)?2:1
 const require=(ok,msg)=>{if(!ok)throw Error(msg)}
 const rank=p=>RED.career(p,0)?.rank??p.rank
 const limit=p=>2+Math.floor((rank(p)-1)/3)
 const initial=()=>({rev:0,turn:1,spent:0,meters:6,wall:false,online:false,slots:[],enemies:[],nodes:{},opened:[],used:[],once:[],floor:1})
 function inventory(p){
  const has=k=>!!p.bag['red.'+k]?.qty
  const gear=k=>has('equipamentos.'+k),cyber=k=>has('cyberware.'+k)
  const decks=['excellent','standard','poor'].filter(q=>gear('cyberdeck-'+q+'-quality'))
  const deck=decks.includes(p.net?.deck)?p.net.deck:decks[0]
  const size=({excellent:9,standard:7,poor:5}[deck]||0)+Number(cyber('cyberdeck')&&!!deck)
  const options=list.flatMap(x=>Array.from({length:Math.min(11,p.bag[x.id]?.qty||0)},()=>code(x)))
  const extra=Number(p.suit==='red.armaduras.bodyweight-suit')
  const ready=!!deck&&cyber('neural-link')&&cyber('interface-plugs')
  const vision=gear('virtuality-goggles')||p.bag['red.cyberware.virtuality']?.qty>=2
  return {size,extra,ready,vision,options,decks,deck}
 }
 function validate(p,keys){
  const {options,size,extra}=inventory(p)
  let total=0,software=0
  for(const k of keys){
   const i=options.indexOf(k)
   require(i>=0,'Cópia indisponível no inventário.')
   options.splice(i,1)
   total+=cost(k)
   if(!hardware(k))software+=cost(k)
  }
  require(total<=size+extra&&software<=size,'Sem espaço no deck. O espaço do traje só aceita hardware.')
  return total
 }
 function state(p){
  if(p.net)return structuredClone(p.net)
  const n=initial()
  for(const k of inventory(p).options){
   try{validate(p,[...n.slots.map(x=>x.k),k]);n.slots.push({k})}catch{}
  }
  return n
 }
 const active=(n,k)=>n.slots.filter(x=>x.k===k&&x.rez>0).length
 const has=(n,k)=>n.slots.some(x=>x.k===k)
 const range=n=>has(n,'range-upgrade')?8:6
 const budget=(p,n)=>Math.max(2,limit(p)-(n.loss||0))
 function preview(p,n,a,atk=0){
  const bonus=boost[a]?2*active(n,boost[a]):0,pen=RED.derive(p).penalty
  return {base:rank(p)+bonus+atk-pen,parts:'Interface '+rank(p)+(bonus?' + '+item(boost[a]).en+' '+bonus:'')+(atk?' + ATK '+atk:'')+(pen?' − Ferimento '+pen:'')+' + 1d10'}
 }
 function next(n){
  n.turn++;n.spent=0;n.meat=false;n.used=[];n.slide=false;n.loss=n.nextLoss||0;n.nextLoss=0
 }
 // Prévia e execução nunca alteram o objeto recebido. A gravação vem depois da validação.
 function run(pc,input,roll=die){
  const p=structuredClone(pc),n=state(p),{a,i,dv}=input
  const gear=inventory(p),slot=n.slots[i],k=slot?.k
  const charge=physical=>{
   require(!p.dead&&!p.unconscious,'Sem condições de agir.')
   require(!n.meat&&(!physical?n.spent<budget(p,n):!n.spent),'Ação indisponível neste turno.')
   if(physical){
    require(!n.online||gear.vision,'Sem virtualidade, saia da NET antes de agir fisicamente.')
    n.meat=true
   }else n.spent++
  }
  require(RED.career(p,0)&&input.rev===n.rev,'A ficha mudou. Reabra a Interface.')
  const check=(base,target)=>RED.roll(base,target,()=>roll(10))
  const dice=count=>Array.from({length:count},()=>roll(6)).reduce((s,v)=>s+v,0)
  const pick=arr=>arr.length?arr[roll(arr.length)-1]:null
  let text=a
  const harm=v=>{Object.assign(p,RED.health(p,1,v));text+=' · −'+v+' PV'}
  function incoming(){
   const program=input.program
   require(Object.hasOwn(attack,program)&&!['sword','banhammer'].includes(program),'Selecione um atacante antipessoal.')
   require(Number.isInteger(input.rank)&&input.rank>=1&&input.rank<=10,'Interface adversária inválida.')
   const atk=active(n,'flak')?0:attack[program]
   const offense=check(input.rank+atk,0),defense=check(preview(p,n,'Defesa').base,0)
   text+=' · '+item(program).en+' · Interface '+input.rank+' + ATK '+atk+' → '+offense.total+' vs. '+defense.total
   if(offense.total<=defense.total){text+=' · Defesa bem-sucedida';return}
   if(program==='deckkrash'){
    if(has(n,'krash-barrier'))text+=' · KRASH Barrier'
    else exit(true)
   }
   if(program==='hellbolt'||program==='vrizzbolt'){
    const shield=n.slots.find(x=>x.k==='shield'&&x.rez>0)
    if(shield){shield.rez=0;text+=' · Shield absorveu o dano'}
    else harm(Math.max(0,dice(program==='hellbolt'?2:1)-(active(n,'armor')?4:0)))
    if(program==='hellbolt'&&!has(n,'insulated-wiring'))n.fire=true
    if(program==='vrizzbolt')n.nextLoss=(n.nextLoss||0)+1
   }
   if(program==='nervescrub')text+=' · Por 1 h, reduza INT, REF e DEX em '+dice(1)+' (mínimo 1)'
   if(program==='superglue'){n.lock=Math.max(n.lock||0,n.turn+dice(1)-1);text+=' · Preso até o fim do turno '+n.lock}
   if(program==='poison-flatline')destroy('poison')
  }
  function destroy(key){
   const target=pick(n.slots.filter(x=>x.k&&!hardware(x.k)&&(key==='asp'||(key==='poison'?!ice[x.k]:x.rez>0))))
   if(!target){text+=' sem alvo';return}
   if(!['asp','poison'].includes(key))target.rez-=dice(key==='killer'?4:6)
   text+=' → '+item(target.k).en
   if(['asp','poison'].includes(key)||target.rez<=0){
    const saved=has(n,'backup-drive')&&!ice[target.k]
    text+=saved?' em backup':' destruído'
    if(!saved){
     const id=item(target.k).id
     if(!--p.bag[id].qty)delete p.bag[id]
    }
    target.saved=saved?target.k:null;target.k=null;delete target.rez
   }else text+=' · REZ '+target.rez
  }
  function effect(e,leaving=false){
   const key=e.k
   text+=' · '+item(key).name
   if(['killer','dragon','sabertooth','asp'].includes(key)){
    return destroy(key)
   }
   if(key==='raven'){
    const t=pick(n.slots.filter(x=>defender.includes(x.k)&&x.rez>0))
    if(t){t.rez=0;text+=' · '+item(t.k).name+' REZ 0'}
   }
   const count={raven:1,wisp:1,hellhound:2,kraken:3,giant:3}[key]
   if(count)harm(Math.max(0,dice(count)-(active(n,'armor')?4:0)))
   if(key==='hellhound'&&!has(n,'insulated-wiring'))n.fire=true
   if(key==='wisp')n.nextLoss=(n.nextLoss||0)+1
   if(key==='kraken')n.lock=Math.max(n.lock||0,n.turn+1)
   if(key==='skunk')e.skunk=true
   if(key==='liche'||key==='scorpion')text+=' · Por 1 h, reduza '+(key==='liche'?'INT, REF e DEX':'MOVE')+' em '+dice(1)+' (mínimo 1)'
   if(key==='giant'&&!leaving&&!has(n,'krash-barrier'))exit(true,e)
  }
  function exit(unsafe,except){
   if(unsafe)for(const e of n.enemies)if(e.rez>0&&e!==except)effect(e,true)
   Object.assign(n,{online:false,enemies:[],floor:1,nodes:{},opened:[],once:[],lock:0,work:0,pending:null})
   n.slots.forEach(x=>delete x.rez)
   text+=unsafe?' · Saída forçada':' · Defesas reiniciadas'
  }
  function resolve(name,ok,total){
   if(name==='Backdoor'&&ok)n.opened.push(n.floor)
   if(name==='Control'&&ok)n.nodes[n.floor]={...n.nodes[n.floor],dv:total}
   if(name==='Virus'&&ok)n.virus=total
   text+=ok?' · Sucesso':' · Falha'
  }
  const reachable=()=>!n.wall&&n.meters<=range(n)
  const test=(name,target,atk=0)=>{
   const {base,parts}=preview(p,n,name,atk),r=check(base,target)
   text+=' · '+parts+' ['+r.d+']'+(r.extra?' + ('+r.extra+')':'')+' = '+r.total
   if(target===null){
    n.pending={name,total:r.total};text+=' · DV oculta, aguarde o mestre'
   }else if(target!==undefined){
    require(Number.isInteger(target),'Informe a dificuldade.')
    text+=' vs. DV '+target
    resolve(name,r.success,r.total)
   }
   return r
  }
  if(a==='Instalar'){
   require(!n.online,'Saia da rede antes de alterar o deck.')
   require(gear.decks.includes(input.deck),'Escolha um deck disponível.')
   if(gear.deck!==input.deck)charge(true)
   n.deck=input.deck;p.net=n
   validate(p,input.keys)
   const previous=n.slots.slice()
   const backups=previous.filter(x=>x.saved)
   if(backups.length){
    require(input.keys.includes('backup-drive'),'Restaure os programas antes de remover o Backup Drive.')
    const stock=inventory(p).options
    for(const key of [...backups.map(x=>x.saved),...input.keys]){
     const pos=stock.indexOf(key)
     require(pos>=0,'Cópia em backup. Use Restaurar backup antes de instalar.')
     stock.splice(pos,1)
    }
   }
   n.slots=input.keys.map(k=>{
    const pos=previous.findIndex(x=>x.k===k)
    return pos<0?{k}:previous.splice(pos,1)[0]
   })
   if(has(n,'backup-drive'))n.slots.push(...previous.filter(x=>x.saved))
   n.used=n.slots.map((x,j)=>x.turn===n.turn?j:-1).filter(j=>j>=0)
   text+=' · '+input.keys.map(k=>item(k).name).join(', ')
  }else if(a==='Distância'){
   require(Number.isFinite(input.meters)&&input.meters>=0,'Distância inválida.')
   n.meters=input.meters;n.wall=input.wall
   text+=' · '+n.meters+' m'+(n.wall?' · Barreira':'')
   if(n.online&&!reachable())exit(true)
  }else if(a==='Próximo turno'){
   if(n.fire)harm(2)
   next(n)
  }else if(a==='Física'||a==='Scanner'||a==='Apagar fogo'||a==='Restaurar'){
   charge(true)
   if(a==='Scanner')test(a)
   if(a==='Apagar fogo'){require(n.fire,'Não há fogo para apagar.');n.fire=false}
   if(a==='Restaurar'){
    require(has(n,'backup-drive')&&n.slots.some(x=>x.saved),'Sem backup.')
    validate(p,n.slots.map(x=>x.k||x.saved).filter(Boolean))
    for(const x of n.slots)if(x.saved){x.k=x.saved;delete x.saved}
   }
  }else if(a==='Desconexão'){require(n.online,'Já desconectado.');exit(true)}
  else{
   require(gear.ready,'Equipe um cyberdeck, conexão neural e plugues de interface.')
   validate(p,n.slots.map(x=>x.k).filter(Boolean))
   require(reachable(),'Confira a barreira e o alcance de '+range(n)+' m.')
   require(a==='Jack In'?!n.online:n.online,'Confira a conexão com a arquitetura.')
   if(a==='Jack In'){charge(false);n.online=true;delete n.cloak}
   else if(a==='Jack Out'){require(!(n.lock>=n.turn),'Saída segura bloqueada.');charge(false);exit(false)}
   else if(a==='Decisão'){
    require(n.pending,'Nenhum teste pendente.')
    resolve(n.pending.name,input.ok,n.pending.total);n.pending=null
   }else{
    require(!n.pending,'Resolva a DV oculta antes de continuar.')
    const enemy=n.enemies[input.enemy],live=enemy?.rez>0&&enemy.hunt
    if(a==='Defender')incoming()
    else if(a==='ICE própria'){
     require(ice[k]&&slot.rez>0&&slot.last!==n.turn,'ICE indisponível neste turno.')
     const antiProgram=['killer','dragon','sabertooth'].includes(k)
     const opponent=antiProgram&&live?ice[enemy.k][3]:input.def
     const power=check(ice[k][2],0),def=check(opponent,0)
     text+=' · '+item(k).name+' · ATK '+power.total+' vs. '+def.total
     if(power.total>def.total){
      const count={dragon:6,killer:4,sabertooth:6,giant:3,hellhound:2,kraken:3,raven:1,wisp:1}[k]
      if(count){
       const amount=dice(count)
       text+=' · '+amount+(antiProgram?' REZ':' de dano cerebral')
       if(antiProgram&&live){enemy.rez=Math.max(0,enemy.rez-amount);if(!enemy.rez)text+=' · Destruído'}
      }
      text+=' · '+item(k).detail
     }
     slot.last=n.turn
    }
    else if(a==='Avançar'||a==='Voltar'){
     if(a==='Avançar'){
      require(!(n.lock>=n.turn)&&(!input.password||n.opened.includes(n.floor)),'Passagem bloqueada.')
      n.floor++
     }else{require(n.floor>1,'Já está na entrada.');n.floor--}
     text+=' · Andar '+n.floor
     for(const e of n.enemies)if(e.floor===n.floor&&e.rez&&!e.hunt){
      e.hunt=true
      const speed=check(ice[e.k][1],0),def=check(preview(p,n,'Velocidade').base,0)
      text+=' · Reencontro '+item(e.k).name+' '+speed.total+' vs. '+def.total
      if(speed.total>def.total)effect(e)
      if(!n.online)break
     }
    }else if(a==='Senha conhecida')n.opened.push(n.floor)
    else if(a==='Copiar arquivo')text+=' · Andar '+n.floor
    else if(a==='Encontro'||a==='Ataque ICE'){
     const ambush=a==='Encontro'
     const e=ambush?{k:input.ice,rez:ice[input.ice]?.[4],hunt:true}:enemy
     require(e?.rez&&e.hunt&&e.last!==n.turn,'ICE indisponível.')
     if(ambush)n.enemies.push(e)
     const speed=preview(p,n,'Velocidade')
     const offense=check(ice[e.k][ambush?1:2],0),defense=check(ambush?speed.base:preview(p,n,'Defesa').base,0)
     text+=' · '+item(e.k).name+' '+(ambush?'SPD':'ATK')+' '+offense.total+' vs. '+defense.total
     if(!ambush)e.last=n.turn
     if(offense.total>defense.total)effect(e)
    }else{
     charge(false)
     if(a==='Programa'){
      require(k&&!hardware(k),'Programa indisponível.')
      text=item(k).name
      if(slot.rez>0){delete slot.rez;text+=' desativado'}
      else{
       require(!n.used.includes(i)&&!n.once.includes(i),'Esta cópia já foi usada.')
       if(defender.includes(k)){
        require(!n.slots.some(x=>x.k===k&&x.rez>0),'Já há uma cópia em execução.')
        n.once.push(i)
       }
       if(k==='superglue')n.once.push(i)
       slot.turn=n.turn;n.used.push(i)
       if(Object.hasOwn(attack,k)){
        const program=['sword','banhammer'].includes(k)
        require(program?live||input.target==='program':input.target==='runner','Confira o tipo de alvo.')
        const target=program&&live?ice[enemy.k][3]:input.def
        const r=test(a,check(target,0).total,input.flak?0:attack[k])
        if(r.success){
         const count=program?((k==='sword')===!!live?3:2):({hellbolt:2,vrizzbolt:1,superglue:1,nervescrub:1}[k]||0)
         if(count){const v=dice(count);if(program&&live)enemy.rez=Math.max(0,enemy.rez-v);text+=' · '+v+(program?' REZ':k==='superglue'?' rodadas':k==='nervescrub'?' em INT, REF e DEX':' de dano cerebral')}
         text+=' · '+item(k).detail
        }
       }else{slot.rez=ice[k]?.[4]||7;text+=' ativo · REZ '+slot.rez}
      }
     }else if(a==='Operar'){
      const node=n.nodes[i]
      require(node&&node.last!==n.turn,'Nó indisponível.');node.last=n.turn;text+=' · Nó '+i
     }else if(a==='Slide'||a==='Zap'){
      const slide=a==='Slide'
      if(slide){
       const free=input.forward?!(n.lock>=n.turn)&&(input.password===false||n.opened.includes(n.floor)):n.floor>1
       require(live&&!n.slide&&free,'Slide exige perseguição e um andar adjacente livre. Uma vez por turno. p. 200.')
       n.slide=true
      }
      const def=live?ice[enemy.k][slide?0:3]:input.def
      const penalty=slide?-2*n.enemies.filter(x=>x.skunk&&x.rez).length:0
      if(test(a,check(def,0).total,penalty).success){
       if(slide){enemy.hunt=false;enemy.floor=n.floor;n.floor+=input.forward?1:-1}
       else{const v=dice(1);if(live)enemy.rez=Math.max(0,enemy.rez-v);text+=' · '+v+' de dano'}
      }
     }else if(a==='Virus'){
      require(input.bottom&&Number.isInteger(input.cost)&&input.cost>0,'Confirme o último andar e o custo definido pelo mestre.')
      require(!n.work||n.workCost===input.cost&&n.workDV===dv&&n.workFloor===n.floor,'Mantenha o andar, custo e DV definidos no início.')
      n.workCost=input.cost;n.workDV=dv;n.workFloor=n.floor
      n.work=(n.work||0)+1;text+=' · '+n.work+'/'+input.cost
      if(n.work>=input.cost){test(a,dv);n.work=0}
     }else if(['Backdoor','Control','Eye-Dee'].includes(a)){
      require(a!=='Backdoor'||!n.opened.includes(n.floor),'Senha já liberada.')
      test(a,dv)
     }else if(a==='Cloak'||a==='Pathfinder'){
      const r=test(a)
      if(a==='Cloak')n.cloak=r.total
      else text+=' · Até '+Math.max(0,r.total)+' andares, pare no primeiro bloqueio superior. Sem revelar DVs.'
     }else require(a==='Outra ação NET','Ação desconhecida.')
    }
   }
  }
  n.rev++;p.net=n;p.worm=!!active(n,'worm')
  return {p,text}
 }
 return {state,inventory,validate,active,budget,preview,run,next,range,ice,attack,item,hardware,cost}
})()
