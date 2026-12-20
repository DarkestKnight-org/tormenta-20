// Kits Streetrat. Cada coluna segue a ordem de roleData. Quantidade após * e alternativas separadas por /.
const weaponKits=[
 'very-heavy-pistol',
 'assault-rifle very-heavy-pistol heavy-melee-weapon/shield',
 'shotgun/assault-rifle smoke*2 shield',
 'very-heavy-pistol heavy-melee-weapon/flashbang teargas*2',
 'shotgun/assault-rifle flashbang',
 'heavy-pistol/very-heavy-pistol',
 'very-heavy-pistol',
 'assault-rifle/shotgun heavy-pistol shield/smoke*2',
 'heavy-pistol/very-heavy-pistol heavy-pistol/very-heavy-pistol light-melee-weapon',
 'heavy-pistol/very-heavy-pistol heavy-melee-weapon/heavy-pistol'
]
const gearKits=[
 'agent cyberdeck-standard-quality virtuality-goggles @armor @sword @see-ya/@eraser @sword/@vrizzbolt @worm/@sword',
 'agent',
 'agent airhypo handcuffs flashlight glow-paint medtech-bag',
 'agent computer electric-guitar-or-another-instrument/bug-detector glow-paint*5 pocket-amplifier radio-scanner-music-player video-camera',
 'agent anti-smog-breathing-mask disposable-cell-phone duct-tape*5 flashlight road-flare*6 tech-bag',
 'agent audio-recorder binoculars disposable-cell-phone*2/grapple-gun flashlight computer radio-scanner-music-player scrambler-descrambler video-camera',
 'radio-communicator*4 scrambler-descrambler',
 'agent flashlight handcuffs*2 radio-communicator road-flare*10',
 'agent bug-detector computer disposable-cell-phone*2',
 'agent anti-smog-breathing-mask duct-tape flashlight grapple-gun inflatable-bed-sleep-bag medtech-bag radio-communicator*2 rope-60m-yds techtool tent-camping-equipment'
]
const fashionKits=[
 'g-top*10 l-footwear*2 l-jewelry l-bottoms*2 u-jacket',
 'l-footwear*2 l-jacket*3 l-mirrorshades l-bottoms*2 l-top*2',
 'g-jacket*3 l-footwear l-bottoms*3 l-top*5',
 'g-jacket g-jewelry*3 g-top*4 l-jewelry l-mirrorshades l-footwear u-bottoms u-top',
 'g-bottoms*8 g-top*10 l-footwear*2',
 'g-footwear g-bottoms g-top l-jacket u-mirrorshades',
 'b-footwear b-jacket b-bottoms b-mirrorshades b-top b-jewelry*2',
 'g-jacket g-bottoms*2 g-top*3 l-footwear*2 l-jacket*2 l-bottoms*2 l-mirrorshades l-top*2',
 'g-contacts g-jewelry l-mirrorshades u-footwear u-jacket u-bottoms u-top',
 'bohemian-jewelry nomad-leathers-top*4 nomad-leathers-bottoms*2 nomad-leathers-footwear*2 nomad-leathers-jacket nomad-leathers-hats'
]
const cyberKits=[
 'interface-plugs neural-link shift-tacts',
 'biomonitor neural-link sandevistan/wolvers',
 'biomonitor cybereye nasal-filters/toxin-binders teleoptics',
 'audio-recorder chemskin cyberaudio-suite techhair',
 'cybereye microoptics skinwatch tool-hand',
 'amplified-hearing/voice-stress-analyzer cyberaudio-suite light-tattoo',
 'biomonitor/techhair cyberaudio-suite internal-agent toxin-binders/nasal-filters',
 'hidden-holster subdermal-pocket',
 'cyberaudio-suite internal-agent subdermal-pocket voice-stress-analyzer/amplified-hearing',
 'interface-plugs/wolvers neural-link'
]
function outfit(s){
 const r=s.role, lines=[],bag={}
 function add(group,key,items){
  const options=items.map(([id,qty=1,label])=>{
   const x=byId.get(id)
   return {id,qty,label:(label||x.name)+(qty>1?' × '+qty:''),hl:x.hl||0}
  })
  const chosen=options[s.choices[key]]||options[0]
  lines.push({group,key,options,...chosen})
  const entry=bag[chosen.id]??={qty:0}
  entry.qty+=chosen.qty
  return chosen.id
 }
 const codes=['armas','equipamentos','roupas','cyberware']
 const styles={g:'generic-chic',l:'leisurewear',b:'businesswear',u:'urban-flash'}
 ;[weaponKits,gearKits,fashionKits,cyberKits].forEach((kits,k)=>{
  kits[r].split(' ').forEach((token,j)=>add([6,7,7,8][k],k+'-'+j,token.split('/').map(opt=>{
   const [slug,qty]=opt.split('*')
   let id=codes[k]+'.'+slug
   if(k===2)id='roupas.'+slug.replace(/^([glbu])-/,(_,v)=>styles[v]+'-')
   if(slug==='shield')id='armaduras.bulletproof-shield'
   if(slug[0]==='@')id='programas.'+slug.slice(1)
   if(['flashbang','smoke','teargas'].includes(slug))id='municoes.'+slug+'-ammunition'
   return ['red.'+id,Number(qty)||1]
  })))
 })
 const gun=lines[0].id
 add(6,'protection',[[standardArmor,2,'Jaqueta leve · Cabeça e corpo, SP 11']])
 const basic=(count,label)=>['red.municoes.basic-ammunition',count,'Munição básica · '+label]
 const caliber=byId.get(gun).name
 if(r===1){add(6,'rifle',[basic(70,'Fuzil')]);add(6,'pistol',[basic(30,'Pistola muito pesada')])}
 else if([2,4,7].includes(r)){
  const type=gun.endsWith('shotgun')?'Cartuchos':'Fuzil'
  add(6,'long'+type,r===7&&type==='Cartuchos'?[basic(100,type),basic(100,'Balotes')]:[basic(100,type)])
  if(r===2)add(6,'fire',[['red.municoes.incendiary-ammunition',10,'Incendiária · '+type]])
  if(r===7)add(6,'short',[basic(30,'Pistola pesada')])
 }else{
  const count=r===0?30:r>=8?100:50
  const opts=[basic(count,caliber)]
  if(r===8&&lines[1].id!==gun)opts.push(basic(count,byId.get(lines[1].id).name))
  add(6,'ammo',opts)
 }
 const loss=lines.reduce((total,x)=>total+x.hl,0)
 return {lines,bag,gun,loss}
}
const statKeys='INT REF DEX TECH COOL WILL LUCK MOVE BODY EMP'.split(' ')
function streetStats(s){
 return Object.fromEntries(statKeys.map((key,i)=>[key,templates[s.role].rows[s.roll-1][i]]))
}
function housing(s){
 return s.role===6?'Apartamento corporativo · Boa alimentação pré-embalada · 600 eb/mês':
 'Contêiner · '+s.zone+' · Ração · 1.100 eb/mês'
}
function finishStreet(s){
 const stats=streetStats(s),{bag,gun,loss}=outfit(s)
 return RED.restore({name:s.name.trim(),role:s.role,stats,levels:templates[s.role].levels,
  humanity:stats.EMP*10-loss,gun,bag,worm:!!bag['red.programas.worm'],cash:500,
  story:structuredClone(s),log:['Streetrat · '+roles[s.role]+' · 500 eb disponíveis']})
}
