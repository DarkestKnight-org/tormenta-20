// Motor independente do DOM. Referências à edição 1.22 do livro básico.
const RED = (() => {
 const attributes={INT:7,REF:7,DEX:6,TECH:6,COOL:6,WILL:5,LUCK:6,MOVE:6,BODY:5,EMP:5}
 // Identificadores estáveis para as ações do primeiro protótipo.
 const skills=[
  ['Percepção','INT'],['Furtividade','DEX'],['Primeiros socorros','TECH'],
  ['Backdoor',null],['Pistola','REF'],
  ...Object.entries({
   WILL:'Concentração|Resistir a tortura e drogas|Resistência',
   INT:'Ocultar ou revelar objetos|Leitura labial|Rastreamento|Contabilidade|Adestramento|Burocracia|Negócios|Composição|Criminologia|Criptografia|Dedução|Educação|Jogos de azar|Idioma (Streetslang)|Pesquisa|Conhecimento local (lar)|Ciência|Tática|Sobrevivência',
   DEX:'Atletismo|Contorcionismo|Dança|Briga|Evasão|Artes marciais ×2|Armas brancas',
   REF:'Dirigir veículo terrestre|Pilotar aeronave ×2|Pilotar embarcação|Cavalgar|Arco|Disparo automático ×2|Armas pesadas ×2|Armas longas',
   COOL:'Atuação|Suborno|Interrogatório|Persuasão|Cuidados pessoais|Conhecimento das ruas|Negociação|Moda e estilo',
   EMP:'Conversa|Percepção humana',
   TECH:'Tocar instrumento|Tecnologia aeronáutica|Tecnologia básica|Cibernética|Demolições ×2|Eletrônica e segurança ×2|Falsificação|Tecnologia veicular|Pintura e escultura|Paramédico ×2|Fotografia e filmagem|Abrir fechaduras|Pungar|Tecnologia naval|Tecnologia de armas'
  }).flatMap(([attr,names])=>names.split('|').map(name=>[name,attr]))
 ]
 const integer=(v,min,max,otherwise)=>Number.isInteger(v)&&v>=min&&v<=max?v:otherwise
 const maxHP=s=>10+5*Math.ceil((s.BODY+s.WILL)/2)
 // A função de origem mantém o contrato das fichas antigas.
 const career=(p,r)=>p.role===r?p:p.campaign?.roles?.find(x=>x.role===r)
 const training=p=>p.campaign?.training||p.story
 function restore(data,position){
  if(!data || typeof data.name!=='string'||!Number.isInteger(data.role)||data.role<0||data.role>=10)throw Error('Ficha inválida')
  const advanced=['complete','edgerunner'].includes(data.story?.method)
  const effects=advanced?data.effects:null
  const stats={}
  for(const [k,v] of Object.entries(attributes))stats[k]=integer(data.stats?.[k],2,advanced&&k==='BODY'?12:8,v)
  const bag={}
  for(const [key,state] of Object.entries(data.bag??{})){
   const x=byId.get(key)
   if(!x||!canCarry(x)||!state)continue
   bag[key]={qty:integer(state.qty,1,999999,1),ammo:integer(state.ammo,0,x.capacity,data.story?.method==='complete'?0:x.capacity),sp:integer(state.sp,0,x.sp,x.sp)}
  }
  if(!data.bag){bag[standardGun]={qty:1};bag[standardArmor]={qty:1}}
  const gun=bag[data.gun]&&byId.get(data.gun)?.category==='Armas'?data.gun:advanced?null:standardGun
  const suit=bag[data.suit]&&byId.get(data.suit)?.sp?data.suit:advanced?null:standardArmor
  if(gun)bag[gun]??={qty:1}
  if(suit)bag[suit]??={qty:1}
  const head=advanced?data.head:standardArmor
  const protection=id=>Math.max(byId.get(id)?.sp||0,effects?.skin||0)
  const capacity=byId.get(gun)?.capacity||0
  const injuries=Array.isArray(data.injuries)?[...new Set(data.injuries.filter(code=>/^[bh](?:[2-9]|1[012])$/.test(code)))]:[]
  const fixed=injuries.filter(code=>data.fixed?.includes(code))
  const drugs=Array.isArray(data.drugs)?data.drugs.filter(d=>byId.get(d)?.category==='Drogas'):[]
  return {
   campaign:data.campaign??undefined,
   special:typeof Roles!=='undefined'&&data.special&&!Roles.valid({...data.story,role:data.role,rank:data.rank},data.special)?undefined:data.special,
   staff:Number.isInteger(data.staff?.row)&&data.staff.row>=0&&data.staff.row<=5&&Number.isInteger(data.staff.loyalty)?data.staff:undefined,
   vehicle:data.vehicle,net:career(data,0)&&Array.isArray(data.net?.slots)?data.net:undefined,
   injuries,fixed,drugs,stable:!!data.stable,unconscious:!!data.unconscious,
   shield:integer(data.shield,0,10,10),blocking:!!data.blocking,
   ammoTypes:data.ammoTypes||{},reserves:data.reserves??null,skinWear:data.skinWear||{body:0,head:0},
   // Antes da versão 9, os três primeiros lugares eram reservados aos exemplos.
   example:data.cloudId?null:integer(data.example,0,2,data.example===undefined?integer(position,0,2,null):null),
   cloudId:typeof data.cloudId==='string'&&/^pc:[0-9a-f-]{36}$/.test(data.cloudId)?data.cloudId:undefined,
   bag,gun,suit,head,headSP:integer(data.headSP,0,protection(head),protection(head)),effects,story:data.story??null,cash:integer(data.cash,0,99999999,0),
   name:data.name,role:data.role,rank:integer(data.rank,1,10,4),stats,
   levels:skills.map((_,i)=>integer(data.levels?.[i],0,10,[5,4,2,0,4][i]??0)),
   hp:integer(data.hp,0,maxHP(stats),maxHP(stats)),armor:integer(data.armor,0,protection(suit),protection(suit)),
   humanity:integer(data.humanity,0,stats.EMP*10,stats.EMP*10),
   luck:integer(data.luck,0,stats.LUCK,stats.LUCK),
   deathPenalty:integer(data.deathPenalty,0,999,0),dead:data.dead===true,
   ammo:integer(data.ammo,0,capacity,capacity),worm:data.worm!==false,
   log:Array.isArray(data.log)?data.log.filter(x=>typeof x==='string').slice(0,100):[]
  }
 }
 const injury=(p,k)=>!!p.injuries?.includes(k)&&!p.fixed?.includes(k)
 const deathBase=p=>['b2','b3','b4','b10','b12','h2','h3','h8','h9','h11','h12'].filter(k=>injury(p,k)).length
 function derive(p){
  const max=p.max||maxHP(p.stats),threshold=Math.ceil(max/2)
  const wound=p.hp===0?4:p.hp<threshold&&!p.effects?.pain?2:0
  const penalty=wound+2*Number(injury(p,'h3'))+2*Number(injury(p,'h5'))
  const status=p.dead?'Morto':p.hp===0?'Mortalmente ferido':p.hp<threshold?'Gravemente ferido':p.hp<max?'Levemente ferido':'Ileso'
  const stats={...p.stats,EMP:Math.floor(p.humanity/10),MOVE:Math.max(1,p.stats.MOVE-(p.hp===0?6:0))}
  stats.MOVE=Math.max(1,stats.MOVE-2*injury(p,'b4')-4*injury(p,'b8')-6*injury(p,'b12'))
  for(const drug of ['black-lace','synthcoke'])if(p.drugs?.includes('red.drogas.'+drug))stats.REF=Math.max(0,stats.REF-2)
  if(p.drugs?.includes('red.drogas.boost'))stats.INT=Math.max(0,stats.INT-2)
  const armorPenalty=Math.max(byId.get(p.suit)?.penalty||0,byId.get(p.head)?.penalty||0)
  for(const key of ['REF','DEX','MOVE'])stats[key]=Math.max(key==='MOVE'&&p.hp===0?1:0,stats[key]-armorPenalty)
  return {max,threshold,penalty,status,stats}
 }
 function health(p,mode,amount){
  const damage=mode===2?-amount:Math.max(0,amount-(mode===0?p.armor:0))
  const hp=Math.min(maxHP(p.stats),Math.max(0,p.hp-damage))
  const armor=Math.max(0,p.armor-Number(mode===0&&damage>0))
  return {hp,armor,...(damage>0?{stable:false}:{}),deathPenalty:hp?0:p.deathPenalty+Number(!p.hp&&damage>0),dead:p.dead&&!hp}
 }
 function base(p,i){
  const learned=training(p)
  if(i>=skills.length&&learned){
   const extra=learned.extras?.[i-skills.length-1]
   const level=extra?.level??learned.culture??4
   const key=extra?skills[extra.i][1]:'INT'
   const name=extra?specialties[extra.i]+' · '+extra.name:'Idioma · '+learned.language
   const {stats,penalty}=derive(p)
   return {name,value:stats[key]+level,penalty,parts:key+' '+stats[key]+' + Nível '+level+(penalty?' − Ferimento '+penalty:'')}
  }
  const [name,key]=skills[i],{stats,penalty}=derive(p)
  const bonus=i===3?(p.net?2*p.net.slots.filter(x=>x.k==='worm'&&x.rez>0).length:p.worm?2:0):0
  const roleMod=[34,35,36,53,59,65].includes(i)?career(p,9)?.rank||0:i===0?career(p,1)?.special?.points?.[5]||0:0
  const field=[53,54,55,57,59,65,66].includes(i)?career(p,4)?.special?.points?.[0]||0:0
  const level=Math.max(p.levels[i],p.effects?.chipSkills?.includes(i)?3:0),mod=p.effects?.bonuses?.[i]||0
  const addiction=[28,29,42,45,50,51].includes(i)&&p.drugs?.includes('red.drogas.smash')?2:0
  const value=key?stats[key]+level+mod-addiction+roleMod+field:(career(p,0)?.rank||0)+bonus
  const parts=key?key+' '+stats[key]+' + Perícia '+level+(field?' + Campo '+field:'')+(roleMod?' + Função '+roleMod:'')+(mod?' + Implante '+mod:'')+(addiction?' − Dependência 2':''):'Interface '+(career(p,0)?.rank||0)+(bonus?' + Worm '+bonus:'')
  return {name:name+(learned?.specs?.[i]?' · '+learned.specs[i]:''),value,penalty,parts:parts+(penalty?' − Ferimento '+penalty:'')}
 }
 const d10=()=>Math.floor(Math.random()*10)+1
 function roll(value,dv,die=d10){
  const d=die(),extra=d===1?-die():d===10?die():0,total=value+d+extra
  return {d,extra,total,success:total>dv}
 }
 function death(p,die=d10){
  const d=die(),total=d+p.deathPenalty+deathBase(p)
  return {d,total,dead:d===10||total>=p.stats.BODY,deathPenalty:p.deathPenalty+1}
 }
 return {career,training,injury,deathBase,skills,restore,derive,maxHP,health,base,roll,death}
})()
