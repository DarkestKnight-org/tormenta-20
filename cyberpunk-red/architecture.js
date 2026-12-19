// Anotações exclusivas da aba do mestre. Sem inclusão em cenas, fichas, cache ou tráfego.
const Architecture=(()=>{
 const {select,show}=InterfaceUI
 const defenses=coreData.filter(x=>x.category==='Defesas NET')
 const demons={Imp:[15,3,2],Efreet:[25,4,3],Balron:[30,7,4]}
 const kinds=['Senha','Arquivo','Nó','Black ICE','Vazio']
 const floor=(kind='Vazio')=>({kind,dv:10,ice:['hellhound'],defense:0,note:'',on:false})
 let floors=[],owner,turn=1
 function open(at=0,result=''){
  if(owner!==key){owner=key;floors=[floor('Senha'),floor('Black ICE'),floor('Nó')];turn=1}
  const f=floors[at],d=defenses[f.defense],demon=demons[f.demon]
  const options=Object.keys(Net.ice).map(k=>[k,Net.item(k).name])
  const node=f.kind==='Nó',black=f.kind==='Black ICE'
  const levels=floors.map((x,i)=>'<button type="button" data-floor="'+i+'" aria-pressed="'+(at===i)+'">'+(i+1)+' · '+x.kind+'</button>').join('')
  show('Arquitetura NET','<p>Privado nesta aba até recarregar ou trocar de perfil. Use seu próprio dispositivo. Comunique apenas o que o grupo descobriu.</p>'+
   '<div class="netGrid">'+levels+'</div><div class="netGrid"><button id="extend">Adicionar andar</button><button id="shrink">Retirar último</button></div>'+
   '<form id="floorEdit" autocomplete="off"><h3>Andar '+(at+1)+' · Rodada '+turn+'</h3>'+
   select('kind','Conteúdo',kinds.map(k=>[k,k]))+
   (!black&&f.kind!=='Vazio'?numberField('dv','DV privada · padrões 6 / 8 / 10 / 12',f.dv,1,99):'')+
   (black?[0,1,2].map(i=>select('ice'+i,'Black ICE '+(i+1),i?[['','Nenhuma'],...options]:options)).join(''):'')+
   (node?select('defense','Defesa',defenses.map((x,i)=>[i,x.name]))+'<p>'+esc(d.detail)+' · p. '+d.page+' · '+(f.on?'Ligada':'Desligada')+'</p><button type="button" id="toggleDefense">Operar nó</button>':'')+
   select('demon','Demônio',[['','Nenhum'],...Object.keys(demons).map(k=>[k,k])])+
   (demon?'<p>REZ '+demon[0]+' · Interface '+demon[1]+' · NC 14 · '+(demon[2]-(f.spent||0))+' ações</p>'+select('act','Ação do demônio',[['Control','Control'],['Zap','Zap'],['NC','Defesa física']])+'<button id="demonTurn" type="button">Rolar ação</button>':'')+
   '<label>Gatilho, ramificação ou segredo<input name="note" maxlength="400" value="'+esc(f.note)+'"></label>'+
   numberField('total','Total informado pelo jogador',11,-99,199)+'<button class="red">Comparar em privado</button><button type="button" id="gmNext">Nova rodada</button>'+numberField('credibility','Credibilidade do Media',4,1,10)+'<button type="button" id="rumor">Rumor passivo</button>'+
   '<p id="gmResult" role="status">'+esc(result)+'</p></form><p>Pathfinder revela até o total em andares, incluindo a primeira senha acima do resultado. Guarde a DV. O mestre controla os gatilhos, a ordem das ICE e os alvos. pp. 151, 205, 209–217, 372–375.</p>')
  const form=$('#floorEdit'),v=form.elements,out=$('#gmResult')
  for(const k of ['kind','defense','demon'])if(v[k])v[k].value=f[k]??''
  if(black)for(let i=0;i<3;i++)v['ice'+i].value=f.ice[i]||''
  $('.network').onclick=e=>{
   const i=e.target.closest('[data-floor]')?.dataset.floor
   if(i!=null)open(+i)
  }
  const error=t=>$('#netError').textContent=t
  $('#extend').onclick=()=>{if(floors.length>=18)return error('Máximo de 18 andares.');open(floors.push(floor())-1)}
  $('#shrink').onclick=()=>{
   const size=floors.length-1
   if(size<3||floors.slice(0,size).filter(x=>x.kind==='Nó').length>(size<=6?2:size<=12?3:Infinity)||floors.slice(0,size).filter(x=>x.demon).length>Math.ceil(size/6))return error('Confira os limites antes de remover o andar.')
   floors.pop();open(Math.min(at,size-1))
  }
  form.oninput=e=>{
   if(e.target===v.note)f.note=v.note.value
   if(e.target===v.dv&&v.dv.validity.valid)f.dv=+v.dv.value
  }
  form.onchange=e=>{
   if(e.target.tagName!=='SELECT'||e.target===v.act)return
   if(v.kind.value==='Nó'&&floors.filter(x=>x!==f&&x.kind==='Nó').length>=(floors.length<=6?2:floors.length<=12?3:Infinity)){v.kind.value=f.kind;return error('Limite de nós atingido.')}
   if(v.demon.value&&floors.filter(x=>x!==f&&x.demon).length>=Math.ceil(floors.length/6)){v.demon.value=f.demon||'';return error('Um demônio por seis andares ou fração.')}
   if(black)f.ice=[0,1,2].map(i=>v['ice'+i].value).filter(Boolean)
   if(node)f.defense=+v.defense.value
   f.kind=v.kind.value;f.demon=v.demon.value
   open(at)
  }
  if(node)$('#toggleDefense').onclick=()=>{
   if(f.last===turn)return error('Este nó já foi ativado na rodada.')
   f.last=turn;f.on=!f.on;open(at)
  }
  if(demon)$('#demonTurn').onclick=()=>{
   if(f.spent>=demon[2])return error('Ações esgotadas.')
   const a=v.act.value,r=RED.roll(a==='NC'?14:demon[1],+v.total.value)
   f.spent=(f.spent||0)+1
   open(at,a+' · '+r.total+(r.success?' · Sucesso'+(a==='Zap'?' · Dano '+die(6):''):' · Falha'))
  }
  $('#gmNext').onclick=()=>{turn++;floors.forEach(x=>x.spent=0);open(at)}
  $('#rumor').onclick=()=>{
   if(!v.credibility.reportValidity())return
   const t=RED.roll(+v.credibility.value,0).total
   out.textContent='Credibilidade '+t+' · '+['Nenhum','Vago','Comum','Substancial','Detalhado'][[7,9,11,13].filter(d=>t>d).length]
  }
  form.onsubmit=e=>{
   e.preventDefault()
   out.textContent=black?f.ice.map(k=>Net.item(k).name+' · '+Net.item(k).detail).join(' / '):v.dv?(+v.total.value>f.dv?'Sucesso':'Falha'):'Livre'
  }
 }
 return {open,clear(){owner=null;floors=[];turn=1;if($('#floorEdit')){dialog.close();dialog.replaceChildren()}}}
})()
