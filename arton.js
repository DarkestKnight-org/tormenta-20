const Arton = (() => {
    const paths={
        d20:'M12 1 22 7v10l-10 6-10-6V7zM2 7l10-1 10 1-5 10H7L2 7m5 10 5-11 5 11M12 1v5m0 17-5-6-5 0m20 0h-5l-5 6',
        status:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM12 6v12M6 9h12',
        pericias:'M12 2a10 10 0 1 0 .01 0M16 7l-2 7-6 3 2-7z',
        ataques:'M3 2l4 1 13 14-3 3L3 6zM14 21l7-7m-3 4 4 4M14 8l5-5 3-1-1 4-5 5M3 14l7 7M2 22l7-8',
        poderes:'M12 1 14 9 21 12 14 14 12 23 10 14 2 12 10 9zM20 2v5m-2-2h4M5 16v5m-2-2h4',
        magias:'M12 6Q7 2 2 4v15q6-2 10 2 5-4 10-2V4q-5-2-10 2v15M6 9l3 1m6 0 3-1',
        equipamento:'M4 20V8q0-3 8-3t8 3v12q0 2-2 2H6q-2 0-2-2M9 5V2h6v3M4 9q8 6 16 0M10 12v3h4v-3M8 18h8',
        back:'M10 5l-7 7 7 7M3 12h18', edit:'M4 16 17 3l4 4-13 13-5 1zM14 6l4 4',
        pv:'M12 21 3 12C-2 4 7 0 12 7 17 0 26 4 21 12z',
        pm:'M12 2C10 6 5 11 5 15a7 7 0 1 0 14 0c0-4-5-9-7-13zM9 15q0 3 3 3',
        mais:'M5 12h14M12 5v14',seta:'m9 6 6 6-6 6', lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3'
    };
    const icon=k=>`<svg class="ar-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
    const txt=v=>escapeHtml(String(v??''));
    const sinal=n=>n>=0?'+'+n:String(n);
    const logs=new WeakMap();
    let edicao=null,busca='',treinadas=false;
    function iniciar(){
        edicao=null; ajuste=-1; busca=''; treinadas=false;
        state.ui = state.ui || {}; state.ui.fichaMobileTab='status';
    }
    function topo(destino,rotulo,acao=''){
        return `<header class="ar-bar"><div class="ar-limit">
            <button onclick="go('${destino}')">${icon('back')}${rotulo}</button>
            <span class="ar-brand">${icon('d20')}Tormenta<span>20</span></span>${acao}
        </div></header>`;
    }
    function selo(f){
        const tipo=f.classesPersonagem?.[0]?.classeId;
        const glifo=['arcanista','clerigo','druida','bardo'].includes(tipo)?'poderes':['ladino','cacador'].includes(tipo)?'pericias':'ataques';
        return `<span class="ar-seal">${f.avatarPersonagemUrl?`<img src="${escapeAttr(f.avatarPersonagemUrl)}" alt="">`:icon(glifo)}</span>`;
    }
    const info=f=>`${txt(f.raca||'Raça indefinida')} · ${txt((f.classesPersonagem||[]).map(c=>c.nome).join(' / ')||getResumoClasseCurtoFicha(f))}`;
    const idAttr=f=>escapeAttr(JSON.stringify(f.id));
    function lista(){
        const fichas=state.fichas.filter(f=>f&&!f.npcLocal);
        const r=carregarRascunhoCriacaoSalvo();
        return `<main class="ar">${topo('home','Início')}
        <div class="ar-sky"><div class="ar-limit"><div><small>Livro de aventuras</small><h1>Personagens</h1></div></div></div>
        <div class="ar-limit ar-body">
        <input id="inputImportarFichas" type="file" accept=".json,application/json" hidden onchange="handleInputImportarFichas(this)">
        <div class="ar-row"><h2>Minhas fichas</h2><button class="ar-primary" onclick="iniciarCriacaoFicha()">${icon('mais')}Criar ficha</button></div>
        ${r?`<section class="ar-paper ar-row"><strong>Rascunho · ${txt(r.criacao.ficha.nome||'Sem nome')}</strong>
        <button onclick="continuarRascunhoCriacao()">Continuar</button><button onclick="descartarRascunhoCriacao()">Descartar</button></section>`:''}
        ${state.fichasCarregando?'<p role="status">Carregando fichas…</p>':!fichas.length?'<p>Crie sua primeira ficha para começar.</p>':
        `<div class="ar-list">${fichas.map(f=>`<article class="ar-paper">
            <button class="ar-open" onclick="abrirFicha(${idAttr(f)})">${selo(f)}
                <span><small>Nível ${txt(getNivelTotalPersonagem(f))}</small><b>${txt(f.nome||'Sem nome')}</b>${info(f)}</span>${icon('seta')}</button>
            <div class="ar-row"><span>PV <b>${txt(f.pvAtual)}/${txt(f.pvMax)}</b></span><span>PM <b>${txt(f.pmAtual)}/${txt(f.pmMax)}</b></span>
            <details><summary aria-label="Ações de ${escapeAttr(f.nome)}">•••</summary><button onclick="excluirFicha(${idAttr(f)})">Excluir ficha</button></details></div>
            ${state.mesaOnlineId?`<label><input type="checkbox" ${f.onlineAtivaMesaId===state.mesaOnlineId?'checked':''} onchange="toggleFichaAtivaOnline(${idAttr(f)}, this.checked)"> Ativa na mesa</label>`:''}
        </article>`).join('')}</div>`}
        <form class="ar-paper ar-connect" onsubmit="event.preventDefault();state.mesaOnlineNome=this.elements.mesa.value;conectarMesaPorNome()">
        <label for="personagensMesaNome">${state.mesaOnlineId?'Mesa conectada':'Nome da mesa'}</label>
        <input name="mesa" required id="personagensMesaNome" value="${escapeAttr(state.mesaOnlineNome||'')}" placeholder="Digite o nome da mesa">
        <button class="ar-outline">${state.mesaOnlineId?'Trocar mesa':'Conectar à mesa'}</button></form>
        </div></main>`;
    }

    function editor(f){
        const attrs={forca:'FOR',destreza:'DES',constituicao:'CON',inteligencia:'INT',sabedoria:'SAB',carisma:'CAR'};
        return `<div class="ar-row"><h2>Editar personagem</h2>${renderControleImagemPersonagemFicha(f)}</div>
        <label>Nome<input class="ar-name" value="${escapeAttr(f.nome)}" onchange="updateFicha('nome', this.value)"></label>
        <div class="ar-row"><h3>Atributos</h3><button class="ar-outline" onclick="adicionarPontoAtributo()">Pontos disponíveis: ${txt(f.pontosAtributoAtuais||0)} · +1</button></div>
        <div class="ar-attrs">${Object.entries(attrs).map(([k,v])=>`<div>
        <button data-focus="${k}mais" aria-label="Aumentar ${v}" onclick="subirAtributo('${k}')">+</button>
        <small>${v}</small><b>${sinal(getAtributoFinal(f,k))}</b>
        <button data-focus="${k}menos" aria-label="Diminuir ${v}" onclick="descerAtributo('${k}')">−</button></div>`).join('')}</div>
        <div class="ar-grid">${[['tamanho','Tamanho'],['deslocamento','Deslocamento'],['xp','Experiência'],['cdMagias','CD de magias']].map(([k,v])=>`<button class="ar-row" onclick="abrirModalEdicaoFichaMobile('${k}')">${v} · ${txt(f[k])} ${icon('edit')}</button>`).join('')}</div>
        <h3>Perícias</h3>
        ${(f.pericias||[]).map((p,i)=>`<div class="ar-skill-edit">
        <b>${txt(p.nome)} (${txt(p.atributo)})</b>${controles(p,i,f)}</div>`).join('')}`;
    }
    const oficio=p=>normalizarTextoRegra(p.nome)==='oficio';
    const especialidades=f=>(f.oficios||f.especializacoesOficio||[]).join(', ');
    function controles(p,i,f){
        return `<label>Outros <input type="number" aria-label="Outros em ${escapeAttr(p.nome)}" value="${Number(p.outros)||0}" onchange="updatePericia(${i},'outros',this.value)"></label>
        ${oficio(p)?`<button onclick="abrirModalEspecializacoesOficioFicha(${i})">Escolher ofícios</button>${especialidades(f)?`<span class="ar-oficios">${txt(especialidades(f))}</span>`:''}`:
        `<label><input type="checkbox" aria-label="Treino em ${escapeAttr(p.nome)}" ${p.treinada?'checked':''} onchange="updatePericia(${i},'treinada',this.checked)"> Treino</label>`}`;
    }
    let ajuste=-1;
    function ajustar(i){
        ajuste=ajuste===i?-1:i;
        render();
        app.querySelector('[data-ajuste="'+i+'"]')?.focus({preventScroll:true});
    }
    function campo(f,k,nome){
        return `<button class="ar-row ar-campo" aria-label="Editar ${nome}" onclick="abrirModalEdicaoFichaMobile('${k}')">${nome}<b>${txt(f[k])||'—'}</b>${icon('edit')}</button>`;
    }

    function recurso(f,k){
        const valor=Number(f[k+'Atual'])||0,max=Number(f[k+'Max'])||0;
        const label=k.toUpperCase();
        const ajustar=k==='pv'?'ajustarPv':'ajustarPm';
        return `<div class="ar-res ar-${k}">
          <button data-focus="${k}m" aria-label="Diminuir ${label}" onclick="${ajustar}(-1)">−</button>
          <button aria-label="Editar ${label}, ${valor} de ${max}" onclick="abrirModalEdicaoFichaMobile('${k}')">
            <span>${icon(k)} ${label} <strong><b>${valor}</b> / ${max}</strong></span>
            <i><i style="width:${max>0?Math.min(100,Math.max(0,valor/max*100)):0}%"></i></i></button>
          <button data-focus="${k}p" aria-label="Aumentar ${label}" onclick="${ajustar}(1)">+</button></div>`;
    }
    function linha(f,p,i){
        const bloqueada=p.somenteTreinada&&!p.treinada;
        const total=calcularTotalPericia(f,p);
        return `<div class="ar-skill" data-skill="${i}">
          <button data-regra="${i}" onclick="Arton.regra(${i})" aria-label="Regras de ${escapeAttr(p.nome)}">
          <i class="${p.treinada?'ar-trained':''}" aria-hidden="true"></i><span>${txt(p.nome)}${oficio(p)&&especialidades(f)?`<em>${txt(especialidades(f))}</em>`:''}${bloqueada?'<em>Exige treino</em>':p.treinada?'<em>Treinada</em>':''}</span>
          <small>${txt(p.atributo)}</small></button>
          <button data-ajuste="${i}" aria-label="${oficio(p)?'Escolher ofícios':'Editar treino de '+escapeAttr(p.nome)}" ${oficio(p)?'':`aria-expanded="${ajuste===i}"`} onclick="${oficio(p)?'abrirModalEspecializacoesOficioFicha':'Arton.ajustar'}(${i})">${icon('edit')}</button>
          <button data-roll="${i}" ${bloqueada?'disabled':''} aria-label="${bloqueada?'Exige treino em':'Rolar'} ${escapeAttr(p.nome)} ${bloqueada?'':sinal(total)}" onclick="Arton.rolar(${i})">
          ${bloqueada?icon('lock'):sinal(total)+icon('d20')}</button>
          ${ajuste===i?`<div class="ar-skill-edit">${controles(p,i,f)}</div>`:''}</div>`;
    }
    function pericias(f){
        return `<div class="ar-row"><h2>Perícias</h2><button class="ar-outline" aria-pressed="${treinadas}" onclick="Arton.filtrar(true)">Treinadas</button></div>
        <p class="ar-ensino">Use o lápis para ajustar o treino ou escolher ofícios.</p>
        <input class="ar-search" type="search" aria-label="Buscar perícia" placeholder="Buscar perícia ou atributo" value="${escapeAttr(busca)}" oninput="Arton.filtrar(false)">
        <div class="ar-grid">${(f.pericias||[]).map((p,i)=>linha(f,p,i)).join('')}</div>
        <p id="ar-vazio" hidden>Nenhuma perícia encontrada.</p>`;
    }
    function filtrar(alternar){
        const input=app.querySelector('.ar-search');
        if(!input)return;
        if(alternar)treinadas=!treinadas;
        busca=input.value;
        const f=getFichaAtual();
        const termo=normalizarTextoBusca(busca);
        let visiveis=0;
        app.querySelector('.ar-row [aria-pressed]').setAttribute('aria-pressed',treinadas);
        app.querySelectorAll('[data-skill]').forEach(el=>{
            const p=f.pericias[el.dataset.skill];
            el.hidden=(treinadas&&!p.treinada)||!normalizarTextoBusca(p.nome+' '+p.atributo+(oficio(p)?' '+especialidades(f):'')).includes(termo);
            if(!el.hidden)visiveis++;
        });
        app.querySelector('#ar-vazio').hidden=!!visiveis;
    }
    function regra(i){
        if(!Catalogos.pronto("regras"))return Catalogos.entrar("regras",()=>regra(i));
        const p=getFichaAtual()?.pericias?.[i];
        if(!p)return;
        abrirModalRegraPericia(p.nome);
        const fechar=app.querySelector('.pericia-regra-fechar');
        if(!fechar)return;
        fechar.focus({preventScroll:true});
        fechar.closest('.overlay').addEventListener('keydown',event=>{
            if(event.key==='Escape'){event.preventDefault();fechar.click()}
        });

        fechar.addEventListener('click',()=>app.querySelector('[data-regra="'+i+'"]')?.focus({preventScroll:true}));
    }
    function rolar(i){
        const f=getFichaAtual(),p=f?.pericias?.[i];
        if(!p||(state.screen!=='ficha'&&!(state.screen==='mestre'&&f.npcLocal))||state.mestre?.renderizandoFichaRemota||(p.somenteTreinada&&!p.treinada))return;
        const bonus=calcularTotalPericia(f,p);
        const dado=rolarGrupo(1,'d20').subtotal;
        const partes=[[p.atributo,getValorAtributoPericia(f,p.atributo)],['Metade do nível',getMetadeNivel(f)],
            ['Treino',p.treinada?getBonusTreino(f):0],['Raça',p.outrosRacial],['Poder',p.outrosPoder],
            ['Outros',p.outros],['Armadura',p.penalidadeArmadura?f.penalidadeArmadura:0]];
        const resultado={nome:p.nome,dado,bonus,total:dado+bonus,partes};
        logs.set(f,[resultado,...logs.get(f)||[]].slice(0,20));
        app.querySelector('#ar-log').innerHTML=historico(f);
        mostrar(0);
    }
    function mostrar(i){
        const f=getFichaAtual(),r=logs.get(f)?.[i];
        if(!r)return;
        const d=app.querySelector('#ar-result');
        d.innerHTML=`<small>Teste de perícia</small><h2 id="ar-title">${txt(r.nome)}</h2>
        <div class="ar-total">${icon('d20')}<strong>${r.total}</strong></div>
        <b>1d20 (${r.dado}) ${sinal(r.bonus)} = ${r.total}</b>
        ${r.partes.filter(([,v],j)=>j<2||Number(v)).map(([k,v])=>`<div class="ar-row">${txt(k)}<b>${sinal(Number(v))}</b></div>`).join('')}
        <form method="dialog"><button autofocus class="ar-primary">Fechar</button></form>`;
        d.showModal();
    }
    function historico(f){
        const itens=logs.get(f)||[];
        return `<h3>Rolagens da sessão</h3>${itens.map((r,i)=>`<button onclick="Arton.mostrar(${i})">${icon('d20')} ${txt(r.nome)} <b>${r.total}</b></button>`).join('')||'<p>Toque no dado de uma perícia para registrar o primeiro teste.</p>'}`;
    }
    function status(f){
        const attrs={forca:'FOR',destreza:'DES',constituicao:'CON',inteligencia:'INT',sabedoria:'SAB',carisma:'CAR'};
        const atalhos=['Iniciativa','Percepção','Fortitude','Reflexos','Vontade','Luta'];
        return `<h2>Atributos</h2><div class="ar-attrs">${Object.entries(attrs).map(([k,v])=>
            `<div><small>${v}</small><b>${sinal(getAtributoFinal(f,k))}</b></div>`).join('')}</div>
            <div class="ar-row"><h2>Testes rápidos</h2><button onclick="setFichaMobileTab('pericias')">Ver perícias ${icon('seta')}</button></div>
            <div class="ar-grid">${atalhos.map(n=>f.pericias?.findIndex(p=>p.nome===n)).filter(i=>i>=0).map(i=>linha(f,f.pericias[i],i)).join('')}</div>`;
    }

    function painelFicha(f,tab,editando){
        const corpo=editando?editor(f):tab==="status"?status(f):tab==="pericias"?pericias(f):Jogo.secao(f,tab);
        return `<section class="ar-paper ar-main">${corpo}</section>`;
    }
    // Preserva o cabeçalho, foco, recursos e histórico ao trocar somente a seção.
    function trocarAba(f){
        const anterior=app.querySelector('.ar-columns > section');
        if(!anterior || !f || edicao===f || state.mestre?.renderizandoFichaRemota)return false;
        const tab=getFichaMobileTab();
        const origem=anterior.contains(document.activeElement);
        anterior.outerHTML=painelFicha(f,tab,false);
        for(const botao of app.querySelectorAll('.ar-tabs button')){
            const ativo=botao.dataset.focus===tab;
            botao.setAttribute('aria-pressed',ativo);
            if(ativo && origem) botao.focus();
        }
        if(tab==='pericias')filtrar(false);
        else Jogo.restaurarFiltro();
        return true;
    }
    function ficha(f){
        const editando=edicao===f;
        const tab=getFichaMobileTab();
        return `<main class="ar">${topo('personagens','Personagens',editando?'<button class="ar-edit" onclick="Arton.editar(false)">Concluir</button>':`<button class="ar-edit" onclick="Arton.editar(true)">${icon('edit')}Editar</button>`)}
            <div class="ar-sky"><div class="ar-limit">${selo(f)}<div><small>Nível ${txt(getNivelTotalPersonagem(f))}</small><h1>${txt(f.nome||'Sem nome')}</h1><div>${info(f)}</div></div></div></div>
            <div class="ar-limit ar-page">
            <div class="ar-paper ar-stats">${recurso(f,'pv')}${recurso(f,'pm')}<button class="ar-def" onclick="abrirModalEdicaoFichaMobile('defesa')">${icon('status')} Defesa <b>${txt(f.defesa)}</b></button></div>
            <nav ${editando?"hidden":""} class="ar-tabs" aria-label="Seções da ficha">${MF_TABS.map(t=>`<button data-focus="${t.id}" aria-pressed="${t.id===tab}" onclick="setFichaMobileTab('${t.id}')">${icon(t.id)}${t.id==='status'?'Resumo':txt(t.nome)}</button>`).join('')}</nav>
            <div class="ar-columns ${editando?'ar-ed':''}">${painelFicha(f,tab,editando)}
            <aside><button class="ar-outline jr-abrir" onclick="Jogo.guia()">${icon("magias")} Compêndio</button><section class="ar-paper ar-log" id="ar-log">${historico(f)}</section>
            <section class="ar-paper ar-more"><h3>Personagem</h3>
            ${campo(f,'xp','Experiência')}${campo(f,'cdMagias','CD de magias')}
            ${campo(f,'deslocamento','Deslocamento')}${campo(f,'tamanho','Tamanho')}
            ${[['Origem',f.origem],['Divindade',f.divindade],['Penalidade de armadura',f.penalidadeArmadura||0]].map(([k,v])=>`<div class="ar-row">${k}<b>${txt(v??'')||'—'}</b></div>`).join('')}
            <button onclick="abrirModalClassesFichaMobile()">Classes ${icon('seta')}</button>
            <button onclick="abrirModalProficiencias()">Proficiências ${icon('seta')}</button>
            ${f.divindade?'<button onclick="abrirModalDetalhesDivindade()">Devoção</button>':''}
            <button onclick="iniciarEvolucaoFicha()">Subir nível ${icon('seta')}</button></section></aside></div></div>
            <dialog id="ar-result" aria-labelledby="ar-title"></dialog></main>`;
    }
    function editar(ativo){
        edicao=ativo?getFichaAtual():null;
        render();
        window.scrollTo(0,0);
        app.querySelector(".ar-edit")?.focus({preventScroll:true});
    }
    return {ajustar,icon,lista,ficha,trocarAba,regra,filtrar,rolar,mostrar,iniciar,editar};
})();
