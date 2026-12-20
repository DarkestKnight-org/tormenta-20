// Mesa de Arton. A ordem local usa os identificadores estáveis da sessão.
const Mesa=(()=>{
 const m=()=>state.mestre;
 const e=v=>escapeHtml(String(v??''));
 const arg=v=>escapeAttr(JSON.stringify(String(v)));
 const icon=k=>Arton.icon(k);
 const botao=(nome,acao,classe='ar-outline')=>`<button class="${classe}" onclick="${acao}">${nome}</button>`;
 const opcao=(v,atual)=>`<option ${v===atual?'selected':''} value="${escapeAttr(v)}">${e(v)}</option>`;
 function lista(){
   const mesas=m().mesasCriadas||[];
   return `<section class="ar-paper gm-list"><small>Campanhas</small><h2>Abrir mesa</h2>
     ${mesas.map(t=>botao(icon('pericias')+'<b>'+e(t.nome)+'</b>'+icon('seta'),`selecionarMesaMestre(${arg(t.id)},${arg(t.nome)})`,'gm-open')).join('')||'<p>Crie sua primeira mesa para reunir o grupo.</p>'}
     ${botao('Criar mesa','criarMesaMestre()','ar-primary')}</section>`;
 }
 function ordem(itens){
   return `<aside class="ar-paper gm-order"><div class="ar-row"><h2>Iniciativa</h2><small>${itens.length} em cena</small></div>
    <p>Arraste ou use as setas. A ordem fica neste navegador.</p>
    <ol>${itens.map((t,i)=>{
      const perigo=t.origem==='ameaca',npc=t.idOriginal.startsWith('npc_local:');
      const a=perigo&&m().ameacasEmCena.find(a=>a.instanciaId===t.idOriginal);
      const nome=a?.edicao?.nome||t.nome;
      const ativo=perigo?m().ameacaSelecionadaInstanciaId===t.idOriginal:String(m().fichaSelecionadaId)===t.idOriginal;
      return `<li draggable="true" ondragstart="iniciarDragIniciativaMestre(${i})" ondragover="permitirDropIniciativaMestre(event)" ondrop="soltarItemIniciativaMestre(${i})" ondragend="finalizarDragIniciativaMestre()">
       <button class="gm-pick" data-ameaca="${perigo}" aria-pressed="${ativo}" onclick="Mesa.ver(${arg(t.idOriginal)},${perigo})"><b>${i+1}</b><span>${e(nome)}<small>${perigo?'Ameaça':npc?'NPC':'Jogador'}</small></span></button>
       ${[-1,1].map(d=>`<button aria-label="${d<0?'Subir':'Descer'} ${e(nome)}" ${!itens[i+d]?'disabled':''} onclick="Mesa.mover(${i},${d})">${d<0?'↑':'↓'}</button>`).join('')}</li>`
    }).join('')}</ol>${itens.length?'':'<p>Convide jogadores ou adicione uma ameaça para começar.</p>'}</aside>`;
 }
 function ver(id,perigo){
    if(perigo)selecionarAmeacaMestre(id);
    else {
       if(String(m().fichaSelecionadaId)!==id)Arton.iniciar();
       selecionarFichaMestre(id);
    }
    const painel=app.querySelector(perigo?'#gm-ameaca':'#gm-personagem');
    painel?.focus({preventScroll:true});
    if(painel&&(!matchMedia('(min-width: 860px)').matches||painel.getBoundingClientRect().top<0))painel.scrollIntoView({block:'start'});
 }
 function mover(i,d){
    moverItemIniciativaMestre(i,i+d);
    const linha=app.querySelectorAll('.gm-order li')[i+d];
    (linha.querySelector('button:nth-child('+(d<0?2:3)+'):enabled')||linha.firstElementChild).focus();
 }
 function remoto(f){
    const valorAtaque=(a,k)=>a.origemEquipamento?
      [a[k+'Base'],a[k+'Extra']].filter(v=>v!=null&&v!=='').join(' '):a[k];
    const ataques=(f.ataques||[]).map(a=>({
      nome:valorAtaque(a,'nome'),
      linha:['bonus','dano','critico','tipo','alcance'].map(k=>valorAtaque(a,k)).filter(v=>v!=null&&v!=='').join(' · ')
    })).filter(a=>a.nome||a.linha);
    const resumo=[['PV',f.pvAtual+' / '+f.pvMax],['PM',f.pmAtual+' / '+f.pmMax],['Defesa',f.defesa],['CD',f.cdMagias]];
    const dados=[['Raça',f.raca],['Origem',f.origem],['Devoção',f.divindade],['Deslocamento',f.deslocamento],['Tamanho',f.tamanho],['XP',f.xp]];
    const bloco=(titulo,lista,linha)=>`<details><summary>${titulo} · ${lista?.length||0}</summary>${(lista||[]).map(x=>`<p><b>${e(x.nome)}</b> ${e(linha(x))}</p>`).join('')}</details>`;
    return `<section class="ar-paper gm-read"><small>Jogador · Somente leitura</small><h2>${e(f.nome)}</h2>
      <p>${e((f.classesPersonagem||[]).map(c=>c.nome+' '+c.niveis).join(' · ')||f.classe)}</p>
      <div class="gm-stat">${resumo.map(([k,v])=>`<div><small>${k}</small><b>${e(v)}</b></div>`).join('')}</div>
      <div class="ar-attrs">${['forca','destreza','constituicao','inteligencia','sabedoria','carisma'].map(k=>`<div><small>${k.slice(0,3)}</small><b>${getAtributoFinal(f,k)}</b></div>`).join('')}</div>
      <div class="gm-info">${dados.map(([k,v])=>`<div>${k} <b>${e(v??'')||'—'}</b></div>`).join('')}</div>
      ${bloco('Perícias',f.pericias,p=>calcularTotalPericia(f,p)+(p.treinada?' · Treinada':''))}
      ${bloco('Ataques',ataques,a=>a.linha)}
      ${bloco('Habilidades e poderes',f.habilidades,h=>h.descricao)}
      ${bloco('Magias',f.magias,h=>h.descricao)}
      ${bloco('Equipamento',f.inventario?.map(i=>({...i,nome:getBaseItemDaEntrada(i)?.nome||i.nomeManual})),i=>'× '+(i.quantidade||1)+(i.equipado?' · Equipado':''))}
    </section>`;
 }
 function ameaca(a){
    if(!Catalogos.pronto('ameacas'))return Catalogos.estado('ameacas')==='carregando'?'Carregando ameaça…':botao('Carregar dados da ameaça',"Catalogos.entrar('ameacas',render)");
    const base=getAmeacaCompletaPorId(a.ameacaId)||a;
    const ed=a.edicao||{};
    const campos={pv:'PV',pm:'PM',defesa:'Defesa',iniciativa:'Iniciativa',percepcao:'Percepção',fort:'Fortitude',ref:'Reflexos',von:'Vontade',for:'FOR',des:'DES',con:'CON',int:'INT',sab:'SAB',car:'CAR',tamanho:'Tamanho',deslocamento:'Deslocamento'};
    const valor=k=>ed[k]??a[k]??base[k]??'';
    const campo=(k,label,txt=false)=>`<label>${label}<input name="${k}" type="${txt?'text':'number'}" value="${escapeAttr(String(txt?valor(k):(Number.isFinite(parseFloat(valor(k)))?parseFloat(valor(k)):'')))}" onchange="updateAmeacaSelecionadaCampo('${k}',this.value)"></label>`;
    return `<section class="ar-paper gm-read ameaca-sheet-wrap"><small>Ameaça · ND ${e(base.nd)} · ${e(base.tipo)}</small>
    ${campo('nome','Nome',true)}<p>${e(base.resumo)}</p>
    <div class="gm-fields">${Object.entries(campos).map(([k,v])=>campo(k,v,['tamanho','deslocamento'].includes(k))).join('')}</div>
    ${['percepcao','von'].map(k=>e(ed[k+'Complemento']??extrairValorEComplementoAmeaca(base[k]).complemento)).filter(Boolean).join(' · ')}
    ${Object.entries({pericias:'Perícias',poderesTexto:'Poderes',magiasTexto:'Magias',equipamentoTexto:'Equipamento',tesouroTexto:'Tesouro'}).map(([k,v])=>{
      const origem=base[k.replace('Texto','')];
      const texto=ed[k]??(Array.isArray(origem)?formatarTextoEditavelListaAmeaca(origem):origem);
      return `<details><summary>${v}</summary><textarea aria-label="${v}" rows="6" onchange="updateAmeacaSelecionadaCampo('${k}',this.value)">${e(texto)}</textarea></details>`;
    }).join('')}
    <div class="ar-tools">${botao('Remover ameaça',`removerAmeacaMestre(${arg(a.instanciaId)})`)}${botao('Remover todas','excluirTodasAmeacasMestre()','')}</div></section>`;
 }
 function bestiario(){
    const f=m().ameacasModal;
    const valores=k=>[...new Set(AMEACAS_DB.ameacas.map(a=>a[k]).filter(Boolean))].sort();
    return `<div class="overlay gm-overlay"><section class="ar gm-book"><div class="ar-row"><h2>Ameaças</h2>${botao('Fechar','fecharModalAmeacas()','')}</div>
    <div class="gm-fields"><label>Nome<input type="search" value="${escapeAttr(f.busca)}" oninput="Mesa.filtrar('busca',this.value)"></label>
    ${[['nd','ND',getNdsAmeacasDisponiveis()],['tipo','Tipo',valores('tipo')],['tamanho','Tamanho',valores('tamanho')]].map(([k,label,l])=>`<label>${label}<select name="${k}" onchange="Mesa.filtrar('${k}',this.value)"><option value="">Todos</option>${l.map(v=>opcao(v,f[k])).join('')}</select></label>`).join('')}</div>
    <div class="gm-results"></div>
    <div class="ar-row">${botao('Anterior','Mesa.pagina(-1)','gm-prev')}<span role="status"></span>${botao('Próxima','Mesa.pagina(1)','gm-next')}</div>
    ${botao('Adicionar','adicionarAmeacasSelecionadas()','ar-primary gm-add')}</section></div>`;
 }
 function pagina(delta=0){
    const f=m().ameacasModal;
    const busca=normalizarTextoBusca(f.busca);
    const lista=getAmeacasFiltradasModal().filter(a=>(!f.tipo||a.tipo===f.tipo)&&(!f.tamanho||a.tamanho===f.tamanho)&&normalizarTextoBusca(a.nome).includes(busca));
    f.pag=Math.max(0,(f.pag||0)+delta);
    const ini=f.pag*30;
    const livro=app.querySelector('.gm-book');
    livro.querySelector('.gm-prev').disabled=!ini;
    livro.querySelector('.gm-next').disabled=ini+30>=lista.length;
    livro.querySelector('[role=status]').textContent=lista.length?`${ini+1}–${Math.min(ini+30,lista.length)} de ${lista.length}`:'Sem resultados';
    const resultados=livro.querySelector('.gm-results');
    resultados.innerHTML=lista.slice(ini,ini+30).map(a=>{
       const qtd=f.selecionadas[a.id]?.quantidade;
       return `<div><label><input type="checkbox" ${qtd?'checked':''} onchange="Mesa.escolher(this,${arg(a.id)})"><span><b>${e(a.nome)}</b> · ND ${e(a.nd)}<br>${e(a.tipo)} · ${e(a.tamanho)} · ${e(a.pv)} PV · Defesa ${e(a.defesa)}</span></label>
        <input type="number" aria-label="Quantidade de ${e(a.nome)}" min="1" max="99" value="${qtd||1}" oninput="Mesa.escolher(this,${arg(a.id)})"></div>`;
    }).join('')||'<p>Tente outro nome ou remova um filtro.</p>';
    resultados.scrollTop=0;
    total();
 }
 function filtrar(k,v){Object.assign(m().ameacasModal,{[k]:v,pag:0});pagina()}
 function total(){
   const b=app.querySelector('.gm-add'),n=getTotalAmeacasSelecionadasModal();
   b.disabled=!n||!!m().adicionando;
   b.textContent=m().adicionando?'Adicionando…':`Adicionar à cena (${n})`;
 }
 function escolher(el,id){
   const grupo=el.closest('div');
   const check=grupo.querySelector('[type=checkbox]'),q=grupo.querySelector('[type=number]');
   if(el===q){check.checked=true;if(+q.value>99)q.value=99}
   const sel=m().ameacasModal.selecionadas;
   if(check.checked)sel[id]={quantidade:Math.min(99,Math.max(1,Math.floor(+q.value)||1))};
   else delete sel[id];
   total();
 }
 function renderizar(){
    garantirEstadoAmeacasMestre();
    const s=m(),ativa=!!s.mesaId;
    const foco=document.activeElement?.getAttribute('onclick');
    const rolagem=app.querySelector('.gm-order')?.scrollTop;
    const abertos=new Map();
    for(const painel of app.querySelectorAll('.gm-painel')){
      abertos.set(painel.id,{id:painel.dataset.id,top:painel.scrollTop,
        secoes:[...painel.querySelectorAll('.gm-read details[open]')].map(d=>d.querySelector('summary').textContent)});
    }
    let corpo='',npc=false;
    if(!ativa)corpo=lista();
    else{
      if(!s._iniciativaCarregada){carregarIniciativaMestreDoStorage();s._iniciativaCarregada=true}
      const itens=s.carregando||s.falha?[]:sincronizarIniciativaMestre();
      const ficha=getFichaMestreSelecionada(),a=getAmeacaAtivaMestreSelecionada();
      npc=ficha?.tipo==='npc_local'&&!s.carregando&&!s.falha;
      const dupla=!!(ficha&&a&&!s.carregando&&!s.falha);
      let detalhe='';
      if(s.carregando)detalhe='<p role="status">Abrindo mesa…</p>';
      else if(s.falha)detalhe='<p role="alert">Conexão interrompida. Use Atualizar para retomar a mesa.</p>';
      else {
        if(dupla)detalhe+='<nav class="gm-saltos" aria-label="Ir para a ficha"><a href="#gm-personagem">Personagem</a><a href="#gm-ameaca">Ameaça</a></nav>';
        if(ficha){
          const conteudo=npc?`<div class="ar-row"><small>NPC da mesa</small>${botao('Excluir NPC',`excluirNpcLocalMestre(${arg(ficha.ficha.id)})`,'')}</div><div id="gm-npc"></div>`:remoto(ficha.ficha_json);
          detalhe+=`<section id="gm-personagem" class="gm-painel" tabindex="-1" aria-label="Personagem" data-id="${e(ficha.id)}">${conteudo}</section>`;
        }
        if(a)detalhe+=`<section id="gm-ameaca" class="gm-painel" tabindex="-1" aria-label="Ameaça" data-id="${e(a.instanciaId)}">${ameaca(a)}</section>`;
        if(!ficha&&!a)detalhe='<section class="ar-paper gm-read"><h2>Prepare a cena</h2><p>Selecione um participante na iniciativa ou use as ferramentas para adicionar NPCs e ameaças.</p></section>';
      }
      corpo=`<div class="ar-limit gm-tools">
       ${!s.falha&&!s.carregando?botao(icon('ataques')+' Ameaças','abrirModalAmeacas()','ar-primary')+botao('+ NPC','abrirModalNpcAleatorio()'):''}
       ${botao(icon('magias')+' Regras','abrirModalRegras()')}${botao(icon('d20')+' Dados',"abrirModal('dados')")}
       ${botao('Atualizar','carregarAreaDoMestre()','')}
       <details><summary>Gerenciar mesa</summary>${lista()}${botao('Excluir mesa','excluirMesaMestre()','')}</details></div>
       <div class="ar-limit gm-grid">${ordem(itens)}<div class="gm-view ${dupla?'gm-dupla':''}">${detalhe}</div></div>`;
    }
    const html=`<main class="ar gm ${ativa?'gm-live':''}"><header class="ar-bar"><div class="ar-limit">${botao(icon('back')+'Início',"go('home')",'')}<span class="ar-brand">${icon('d20')}Tormenta<span>20</span></span></div></header>
     <div class="ar-sky"><div class="ar-limit"><div><small>${ativa?'Área do mestre':'Tormenta 20'}</small><h1>${ativa?e(s.mesaNome):'Área do mestre'}</h1>
     ${ativa?'<div>Para entrar, use este nome em Personagens e marque a ficha como ativa.</div>':''}</div></div></div>${corpo}</main>`;
    if(npc){
       renderFichaMobile(getFichaAtual(),false);
       const painel=app.querySelector('main');
       painel.querySelector('.ar-bar button')?.remove();
       painel.querySelector('.ar-more button[onclick*="iniciarEvolucao"]')?.remove();
       app.insertAdjacentHTML('afterbegin',html);
       app.querySelector('#gm-npc').append(painel);
    }else app.innerHTML=html;
    if(state.modal==='ameacas'){app.insertAdjacentHTML('beforeend',bestiario());pagina()}
    if(state.modal==='npc_aleatorio')app.insertAdjacentHTML('beforeend',renderNpcAleatorioModal());
    for(const painel of app.querySelectorAll('.gm-painel')){
       const salvo=abertos.get(painel.id);
       if(salvo?.id!==painel.dataset.id)continue;
       for(const d of painel.querySelectorAll('.gm-read details'))d.open=salvo.secoes.includes(d.querySelector('summary').textContent);
       painel.scrollTop=salvo.top;
    }
    if(rolagem&&ativa)app.querySelector('.gm-order').scrollTop=rolagem;
    if(foco&&!state.modal)[...app.querySelectorAll('button')].find(b=>b.getAttribute('onclick')===foco)?.focus({preventScroll:true});
 }
 return {renderizar,ver,mover,pagina,filtrar,escolher,total};
})();
