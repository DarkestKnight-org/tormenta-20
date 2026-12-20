const Jogo = (()=>{
    const esc=escape=>escapeHtml(String(escape??''));
    const prosa=v=>esc(v).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>');
    const arg=v=>escapeAttr(JSON.stringify(v));
    const icon=k=>Arton.icon(k);
    const marca=()=>`<span class="ar-brand">${icon('d20')}Tormenta<span>20</span></span>`;
    function barra(voltar='',rotulo='Início',guia=true){
        return `<header class="ar-bar"><div class="ar-limit">
        ${voltar?`<button onclick="${voltar}">${icon('back')}${rotulo}</button>`:''}
        ${marca()}${guia?`<button class="ar-edit" onclick="Jogo.guia()">${icon('magias')} Guia</button>`:''}</div></header>`;
    }
    const capa=(linha,titulo)=>`<div class="ar-sky"><div class="ar-limit"><div><small>${esc(linha)}</small><h1>${esc(titulo)}</h1></div></div></div>`;
    function inicio(){
        const destinos=[
            ['status','Personagens','Abra uma ficha, continue seu rascunho ou crie um aventureiro.',"go('personagens')"],
            ['d20','Rolar dados','Combine dados diferentes e consulte as últimas rolagens.',"go('dados')"],
            ['magias','Compêndio','Pesquise magias, poderes, equipamentos e termos de jogo.',"Jogo.guia()"],
            ['pericias','Área do mestre','Organize mesas, iniciativa, NPCs e ameaças.',"go('mestre')"]
        ];
        const f=state.fichas.find(x=>x?.id===state.fichaAtualId&&!x.npcLocal);
        return `<main class="ar jr-home">${barra('','',false)}${capa('Tormenta 20','Aventuras em Arton')}
        <div class="ar-limit ar-body">
        ${f?`<button class="jr-resume ar-primary" onclick="abrirFicha(${arg(f.id)})">Continuar com ${esc(f.nome||'personagem')} ${icon('seta')}</button>`:''}
        <div class="jr-destinos">${destinos.map(([ico,n,d,acao])=>`<button onclick="${acao}">
        <span class="ar-seal">${icon(ico)}</span><span><b>${n}</b>${d}</span>${icon('seta')}</button>`).join('')}</div>
        <div class="ar-tools"><button onclick="abrirModalRegras()">Consultar tabelas e regras ${icon('seta')}</button></div>
        </div></main>`;
    }
    function acesso(){
        const a=state.auth, cadastro=a.modo==='cadastro',u=window.T20Supabase?.SUPA?.state.user;
        const campo=(k,n,t,auto)=>`<label>${n}<input name="${k}" autocomplete="${auto}" type="${t}" ${k==='nomeExibicao'?'':'required'} value="${t==='password'?'':escapeAttr(a[k]||'')}"></label>`;
        return `<main class="ar jr-auth">${barra('','',false)}
        <div class="jr-welcome">${capa('Livro de aventuras','Tormenta 20')}
        <section class="ar-paper"><h2>${u?'Minha conta':cadastro?'Criar conta':'Entrar em Arton'}</h2>
        ${u?`<p>${esc(u.email)}</p>`:''}
        <form onsubmit="event.preventDefault();Jogo.enviar(this,${!!u})">
        ${u?campo('novaSenha','Nova senha','password','new-password')+campo('confirmarNovaSenha','Confirmar nova senha','password','new-password'):
        (cadastro?campo('nomeExibicao','Nome de exibição','text','nickname'):'')+campo('email','E-mail','email','username')+campo('senha','Senha','password',cadastro?'new-password':'current-password')}
        <button class="ar-primary">${u?'Alterar senha':cadastro?'Criar conta':'Entrar'}</button></form>
        ${u?'<button onclick="sairAuth()">Sair da conta</button>':`<button onclick="alternarModoAuth('${cadastro?'login':'cadastro'}')">${cadastro?'Já tenho uma conta':'Criar uma conta'}</button>`}
        </section></div></main>`;
    }
    async function enviar(form,logado){
        const b=form.querySelector('button');
        if(b.disabled)return;
        b.disabled=true;
        for(const [k,v] of new FormData(form)) atualizarCampoAuth(k,v);
        try{await (logado?alterarSenhaAuth():enviarAuth())}
        finally{b.disabled=false;state.auth.senha=''}
    }
    function rolagem(modal=false){
        const {grupos,ultimoResultado:r,historico}=state.dados;
        const faces=['d4','d6','d8','d10','d12','d20','d100'];
        const miolo=`<div class="jr-dice">
        <section class="ar-paper"><div class="ar-row"><h2>Combinação</h2><small>${getTotalDadosSelecionados()} / 50</small></div>
        ${grupos.map((g,i)=>`<div class="jr-grupo">
        <label>Quantidade<input type="number" min="1" step="1" max="50" value="${Number(g.quantidade)}" oninput="Jogo.quantidade(this,${i})" onchange="this.value=state.dados.grupos[${i}].quantidade"></label>
        <label>Dado<select onchange="updateGrupoDado(${arg(g.id)},'tipo',this.value);render()">${faces.map(n=>`<option ${n===g.tipo?'selected':''}>${n}</option>`).join('')}</select></label>
        <button aria-label="Remover grupo ${i+1}" onclick="removeGrupoDado(${arg(g.id)})" ${grupos.length<2?'disabled':''}>×</button></div>`).join('')}
        <button onclick="addGrupoDado()" ${getTotalDadosSelecionados()>=50?'disabled':''}>${icon('mais')} Adicionar dado</button>
        <button class="ar-primary jr-rolar" onclick="rolarTodosDados()">${icon('d20')} Rolar ${grupos.map(g=>esc(g.quantidade)+esc(g.tipo)).join(' + ')}</button>
        </section><section class="ar-paper jr-total" role="status"><small>Último resultado</small>
        <div class="ar-total">${icon('d20')}<strong>${r?esc(r.total):'—'}</strong></div>
        ${r?r.grupos.map(g=>`<div class="ar-row"><b>${esc(g.quantidade)}${esc(g.tipo)}</b> ${esc(g.resultados.join(' + '))} <b>${esc(g.subtotal)}</b></div>`).join(''):'<p>Escolha os dados e role para ver a soma.</p>'}
        </section></div>
        <section class="ar-paper jr-history"><div class="ar-row"><h2>Histórico</h2>${historico.length?'<button onclick="limparHistoricoDados()">Limpar histórico</button>':''}</div>
        ${historico.length?historico.map((h,i)=>`<div class="ar-row"><span>${esc(h.formula)}</span><b>${esc(h.total)}</b>
        <button aria-label="Repetir ${esc(h.formula)}" onclick="Jogo.repetir(${i})">Repetir ${icon('d20')}</button></div>`).join(''):'<p>As últimas 20 rolagens ficam disponíveis aqui.</p>'}</section>`;
        return modal?`<div class="overlay" onclick="fecharModal()"><div class="ar jr-float" role="dialog" aria-label="Dados" onclick="event.stopPropagation()"><button class="jr-close" onclick="fecharModal()">Fechar ×</button>${miolo}</div></div>`:
            `<main class="ar">${barra("go('home')")}${capa('Mesa de jogo','Rolar dados')}<div class="ar-limit ar-body">${miolo}</div></main>`;
    }
    function repetir(i){
        const grupos=state.dados.historico[i]?.grupos;
        if(!grupos?.length || grupos.some(g=>!Number.isInteger(g.quantidade)||g.quantidade<1||!/^d(4|6|8|10|12|20|100)$/.test(g.tipo)))return;
        state.dados.grupos=grupos.map(g=>({id:uid(),tipo:g.tipo,quantidade:g.quantidade}));
        rolarTodosDados();
    }


    function quantidade(input,i){
        const g=state.dados.grupos[i];
        updateGrupoDado(g.id,'quantidade',Math.trunc(+input.value),false);
        const area=input.closest('.jr-dice');
        area.querySelector('small').textContent=getTotalDadosSelecionados()+' / 50';
        area.querySelector('.jr-rolar').innerHTML=icon('d20')+' Rolar '+esc(state.dados.grupos.map(x=>x.quantidade+x.tipo).join(' + '));
        area.querySelector('[onclick="addGrupoDado()"]').disabled=getTotalDadosSelecionados()>=50;
    }
    const termos=[
        ['Teste de perícia','Role 1d20 e aplique o bônus da perícia. Ele reúne atributo, metade do nível, treino e outros modificadores. Na ficha, toque no dado para ver a soma ou no nome para ler as regras.'],
        ['CD · Classe de Dificuldade','É o número que um teste precisa alcançar. Por exemplo, contra CD 15, um resultado 11 no dado com bônus +4 basta. A mesa define a CD quando a situação não tem um valor fixo.'],
        ['PV · Pontos de Vida','Acompanham a saúde. Ao sofrer dano ou receber cura, altere o valor atual. O máximo é a referência para a recuperação.'],
        ['PM · Pontos de Mana','São gastos ao usar poderes e magias. Antes de confirmar uma magia, confira o custo básico e os aprimoramentos marcados. Consultar este guia não gasta PM.'],
        ['Defesa e armadura','A Defesa é o alvo do teste de ataque. A penalidade de armadura afeta determinadas perícias. Confira o detalhamento de uma rolagem para saber quando ela entrou na conta.'],
        ['Treino e Ofício','O treino acrescenta um bônus à perícia. Algumas só permitem testes com treino. Para Ofício, escolha a especialidade na edição da ficha.'],
        ['Iniciativa','Use o teste rápido de Iniciativa no resumo. Informe o resultado ao mestre para organizar a ordem de atuação.'],
        ['Atributos','FOR é Força, DES é Destreza, CON é Constituição, INT é Inteligência, SAB é Sabedoria e CAR é Carisma. Confira a sigla ao lado de cada perícia.'],
        ['Pré-requisito','É uma condição para escolher uma opção. Pode exigir outro poder, treino, valor de atributo ou nível. A escolha de um poder pode liberar outros nos próximos níveis.'],
        ['Classe e multiclasse','O nível do personagem soma os níveis das classes. Os benefícios da primeira classe e os dos níveis seguintes podem ser diferentes. Examine a prévia antes de confirmar.'],
        ['Círculo e aprimoramento','O círculo indica o grau da magia. Os aprimoramentos alteram seu efeito e podem custar PM adicionais. Confira as condições da descrição antes de usar.'],
        ['T$ e proficiência','T$ indica o preço em tibares. A proficiência representa treinamento com uma categoria de equipamento. Confira as exigências de cada item antes de equipá-lo.'],
        ['Ataque e dano','Faça o teste de ataque e, se acertar, role o dano indicado. Em 2d6, por exemplo, some dois dados de seis faces. A mesa resolve modificadores situacionais e críticos.']
    ].map(([nome,descricao])=>({nome,descricao}));
    const categorias={
        Glossário:()=>termos,
        Magias:()=>PODERES_MAGIAS_DB.registros.filter(r=>r.tipoRegistro==='magia'),
        Poderes:()=>PODERES_MAGIAS_DB.registros.filter(r=>r.tipoRegistro==='poder'),
        Classes:()=>CLASSES_DB,
        'Poderes de classe':()=>CLASSES_DB.flatMap(c=>c.poderes.map(p=>({...p,grupo:c.nome}))),
        Habilidades:()=>[...CLASSES_DB,...RACAS_DB].flatMap(c=>c.habilidades.map(h=>({...h,grupo:c.nome}))),
        Raças:()=>RACAS_DB, Origens:()=>ORIGENS_DB, Divindades:()=>DIVINDADES_DB,
        Equipamento:()=>ITENS_EQUIPAMENTOS_DB.registros,
        Perícias:()=>REGRAS_DB.pericias,
        Combate:()=>[...REGRAS_DB.acoes,...REGRAS_DB.manobras_combate,...REGRAS_DB.tipos_acao]
    };
    function descrever(r,tipo){
        const item=tipo==='Equipamento'?getAtributosItemEquipamento(r.id):null;
        const custos=o=>[['PM',o.custoPm],['PV',o.custoVida],['PM permanentes',o.custoPmPermanente],['PV permanentes',o.custoVidaPermanente]].filter(([,v])=>Number(v)).map(([k,v])=>`${v} ${k}`).join(' · ');
        const dados=[['Custo',custos(r)],['Exige',r.preRequisitos],['Execução',r.execucao],['Alcance',r.alcance||item?.alcance],['Área',r.area],['Duração',r.duracao],['Resistência',r.resistencia],['Nível mínimo',r.nivelMinimo],['Treino necessário',r.proficienciaNecessaria],['Dano',item?.dano],['Crítico',item?.critico],['Propriedades',item?.propriedadesTexto],['Preço',r.preco!=null?'T$ '+r.preco:''],['Carga',r.carga],['PV iniciais',r.pvNivel1],['PV por nível',r.pvPorNivel],['PM por nível',r.pmPorNivel],['Tamanho',r.tamanho],['Deslocamento',r.deslocamento],['Poderes',r.poderes && typeof r.poderes==='string'?r.poderes.replaceAll('|',', '):''],['Obrigações',r.obrigacoes_restricoes]];
        const inc=['Magias','Poderes'].includes(tipo)?getIncrementosPoderMagia(r.id):r.incrementos||[];
        return `<dl>${dados.filter(([,v])=>v||v===0).map(([n,v])=>`<dt>${n}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        <p>${prosa(r.descricao)}</p>
        ${(r.habilidades||[]).map(h=>`<p><b>${esc(h.nome)}</b> ${prosa(h.descricao)}</p>`).join('')}
        ${inc.length?'<h3>Aprimoramentos</h3>':''}${inc.map(o=>`<p><b>${esc(custos(o))}</b> ${prosa(o.descricao||o.efeitoResumo)}</p>`).join('')}`;
    }
    function guia(tipo='Glossário'){
        const d=document.createElement('dialog');
        d.className='ar jr-guia';
        d.setAttribute('aria-label','Compêndio de Arton');
        d.innerHTML=`<div class="ar-row"><h2>Compêndio</h2><button aria-label="Fechar compêndio">Fechar ×</button></div>
        <div class="jr-filtros"><select aria-label="Assunto">${Object.keys(categorias).map(n=>`<option>${n}</option>`).join('')}</select>
        <input type="search" aria-label="Pesquisar no compêndio" placeholder="Nome, termo ou efeito"></div>
        <div class="jr-filtros jr-extra"></div><p role="status"></p><div class="jr-itens"></div>`;
        document.body.append(d);
        d.onclose=()=>d.remove();
        d.querySelector('button').onclick=()=>d.close();
        const select=d.querySelector('select'),busca=d.querySelector('input'),lista=d.querySelector('.jr-itens'),extra=d.querySelector('.jr-extra'),aviso=d.querySelector('[role=status]');
        select.value=tipo;
        const texto=v=>normalizarTextoRegra(String(v??''));
        let lote=0;
        async function listar(){
            const n=++lote,t=select.value;
            extra.innerHTML=lista.innerHTML='';
            aviso.textContent='Consultando…';
            busca.oninput=null;
            try{
                if(t!=='Glossário')await Catalogos.preparar(['Combate','Perícias'].includes(t)?'regras':t==='Origens'?'criacao':'ficha');
            }catch{
                if(n!==lote)return;
                aviso.textContent='Não foi possível carregar esta seção.';
                const b=document.createElement('button');b.textContent='Tentar novamente';b.onclick=listar;lista.append(b);return;
            }
            if(n!==lote||!d.open)return;
            const dados=categorias[t]().map(r=>({r,chave:texto([r.nome,r.grupo,r.tipo,r.categoria,r.escola,r.tradicao,r.descricao,r.preRequisitos].join(' '))}));
            const filtros=t==='Magias'?['circulo','tradicao','escola']:t==='Equipamento'?['categoria']:['Habilidades','Poderes de classe'].includes(t)?['grupo']:[];
            const nomes={circulo:'Círculo',tradicao:'Tradição',escola:'Escola',grupo:'Classe ou raça',categoria:'Categoria'};
            extra.innerHTML=filtros.map(k=>`<select name="${k}" aria-label="${nomes[k]}"><option value="">${nomes[k]}</option>${[...new Set(dados.map(x=>x.r[k]).filter(Boolean))].sort().map(v=>`<option>${esc(v)}</option>`).join('')}</select>`).join('');
            function filtrar(){
                const chave=texto(busca.value);
                const resultados=dados.filter(({r,chave:c})=>c.includes(chave)&&[...extra.children].every(e=>!e.value||String(r[e.name])===e.value));
                aviso.textContent=resultados.length?`${resultados.length} ${resultados.length===1?'entrada':'entradas'}`:'Nenhum resultado. Tente outro termo ou filtro.';
                lista.innerHTML=resultados.map(({r})=>`<details><summary>${esc(r.nome)}<span>${esc([r.grupo,r.tipo||r.categoria,r.circulo?r.circulo+'º círculo':'',r.tradicao,r.escola].filter(Boolean).join(' · '))}</span></summary></details>`).join('');
                [...lista.children].forEach((e,i)=>e.ontoggle=()=>{
                    if(e.open&&e.children.length===1)e.insertAdjacentHTML('beforeend',descrever(resultados[i].r,t));
                });
                lista.scrollTop=0;
            }
            busca.oninput=extra.onchange=filtrar;
            filtrar();
        }
        select.onchange=()=>{busca.value='';listar()};
        d.showModal();
        listar();
    }


    const passos=[
        ['Identidade','Escolha um nome e, se quiser, um retrato. Ao sair, você pode retomar esta criação no mesmo navegador.','Glossário'],
        ['Atributos','Distribua os pontos com + e −. Os ajustes de raça entram depois. Use o ponto extra apenas se a mesa autorizou.','Glossário'],
        ['Raça','Compare atributos e habilidades. Preencha as opções da raça escolhida para liberar o próximo passo.','Raças'],
        ['Classes','Planeje os níveis e resolva as escolhas na ordem. Algumas habilidades liberam outras opções.','Classes'],
        ['Origem','Escolha os benefícios da sua história. Uma perícia já treinada pode não estar disponível de novo.','Origens'],
        ['Divindade','Confira os deveres do devoto e escolha o poder concedido. Quando permitido, escolha Nenhum para seguir sem devoção.','Divindades'],
        ['Equipamento','Confira dinheiro, inventário e proficiências. Abra o resumo abaixo antes de concluir a ficha.','Equipamento']
    ];
    function topoCriacao(evolucao=false){
        const i=state.criacao?.etapa||0;
        const [titulo,dica,categoria]=evolucao?['Evolução','Escolha a classe que recebe o próximo nível. Confira os efeitos automáticos e resolva as escolhas antes de confirmar.','Classes']:passos[i]||['Revisão','Confira o resumo antes de concluir.','Glossário'];
        const etapas=passos.filter((_,n)=>n!==5||i<6||!criacaoDevePularEtapaDivindade());
        const atual=Math.min(i+1,etapas.length);
        return `${barra(evolucao?"state.screen='ficha'; render()":"cancelarCriacaoFicha()",evolucao?'Ficha':'Salvar e sair')}
        ${capa(evolucao?getFichaEvolucaoAtual()?.nome||'Ficha':`Criação · ${atual} de ${etapas.length}`,titulo)}
        <div class="ar-limit jr-orientacao">
        ${evolucao?'':`<ol>${etapas.map(([n],j)=>`<li ${j+1===atual?'aria-current="step"':''} class="${j+1<=atual?'jr-ok':''}">${esc(n)}</li>`).join('')}</ol>`}
        <div class="ar-row"><span>${dica}</span><button onclick="Jogo.guia('${categoria}')">${icon('magias')} ${categoria}</button></div></div>`;
    }
    function classeInfo(c,nivel){
        if(!c)return '';
        const nomes=getHabilidadesExatasClasseNoNivel(c,nivel).map(h=>h.nome);
        return `<div class="jr-classe"><p>${prosa(c.descricao)}</p>${nomes.length?`<b>No nível ${Number(nivel)}</b> · ${esc(nomes.join(', '))}`:''}</div>`;
    }
    const orientacao={
        ataques:['Seu equipamento pode gerar ataques. Ajustes manuais ficam nos campos da arma. Use o rolador para resolver o teste e o dano.','Glossário'],
        poderes:['Abra o nome para ver o efeito. Marque os poderes que pretende usar e confira o custo em PM antes de confirmar.','Poderes'],
        magias:['Abra a magia para escolher aprimoramentos. O custo final inclui as opções marcadas.','Magias'],
        equipamento:['Abra um item para ver detalhes e melhorias. Equipar ou guardar pode mudar Defesa, ataques e perícias.','Equipamento']
    };
    function secao(f,t){
        const [dica,categoria]=orientacao[t];
        const c=MF_TABS.find(x=>x.id===t);
        return `<div class="ar-row"><h2>${esc(c.nome)}</h2><button onclick="Jogo.guia('${categoria}')">${icon('magias')} Consultar</button></div>
        <p class="jr-note">${dica}</p>${({ataques,poderes,magias,equipamento})[t](f)}`;
    }
    function ataques(f){
        return `<div class="ar-row"><button class="ar-outline" onclick="addAtaque()">+ Ataque</button><button class="ar-primary" onclick="abrirModalDadosMenuUsuario()">${icon('d20')} Rolar dados</button></div>
        ${(f.ataques||[]).map((a,i)=>{
            const auto=a.origemEquipamento;
            const campos={nome:'Nome do ataque',bonus:'Teste',dano:'Dano',critico:'Crítico',tipo:'Tipo',alcance:'Alcance'};
            return `<section class="jr-ataque"><div class="ar-row"><small>${auto?'Arma equipada':'Ataque manual'}</small>
            ${auto?'':`<button onclick="removeAtaque(${i})">Remover</button>`}</div>
            <div class="jr-campos">${Object.entries(campos).map(([k,label])=>{
                const base=auto?a[k+'Base']:null;
                const valor=auto?a[k+'Extra']:a[k];
                return `<label>${label}${auto&&base!=null?` · ${esc(base)}`:''}<input placeholder="${auto?'Ajuste':'—'}" value="${escapeAttr(valor??'')}" onchange="updateAtaque(${i},'${k}',this.value)"></label>`;
            }).join('')}</div></section>`;
        }).join('')}`;
    }
    const filtros=new WeakMap();
    function restaurarFiltro(){
        const input=app.querySelector('.jr-busca');
        if(!input)return;
        const salvo=filtros.get(getFichaAtual())?.[getFichaMobileTab()];
        if(!salvo)return;
        input.value=salvo.valor;
        const circulo=app.querySelector('.jr-circulo');
        if(circulo&&salvo.filtro)circulo.value=salvo.filtro;
        localizar();
    }
    function localizar(){
        const input=app.querySelector('.jr-busca');
        if(!input)return;
        const termo=normalizarTextoRegra(input.value);
        const filtro=app.querySelector('.jr-circulo')?.value;
        const ficha=getFichaAtual();
        if(!filtros.has(ficha))filtros.set(ficha,{});
        filtros.get(ficha)[getFichaMobileTab()]={valor:input.value,filtro};
        let visiveis=0;
        for(const el of app.querySelectorAll('.jr-linha')){
            el.hidden=!normalizarTextoRegra(el.textContent).includes(termo)||(!!filtro&&el.dataset.circulo!==filtro);
            if(!el.hidden) visiveis++;
        }
        const vazio=app.querySelector('.jr-vazio');
        if(vazio)vazio.hidden=visiveis>0;
    }
    function pesquisa(itens,magia=false){
        return `<div class="jr-filtros"><input type="search" class="jr-busca" aria-label="Filtrar lista" placeholder="Filtrar lista" oninput="Jogo.localizar()">
        ${magia?`<select class="jr-circulo" aria-label="Círculo" onchange="Jogo.localizar()"><option value="">Todos os círculos</option>${[...new Set(itens.map(m=>m.circulo).filter(Boolean))].sort().map(c=>`<option value="${escapeAttr(c)}">${esc(c)}º círculo</option>`).join('')}</select>`:''}</div>`;
    }
    function poderes(f){
        const total=getCustoTotalHabilidadesSelecionadas();
        const pm=Number(f.pmAtual)||0;
        const grupos=[['Habilidades raciais','habilidadesRaciais',getHabilidadesRaciaisVisiveis(f)],['Poderes e habilidades','poderes',getPoderesVisiveis(f)]];
        return `<div class="ar-row"><button class="ar-outline" onclick="addHabilidade()">+ Habilidade</button>
        <button class="ar-primary" onclick="usarHabilidadesSelecionadas()" ${total>pm||!f.habilidades.some(h=>h.selecionada)?'disabled':''}>Usar · ${total} PM</button></div>
        <p>${total>pm?'PM insuficientes':`${pm} → ${pm-total} PM após o uso`}</p>
        ${pesquisa()}${grupos.map(([titulo,k,itens])=>`<button class="jr-toggle" aria-expanded="${secaoFichaEstaAberta(k)}" onclick="toggleSecaoFicha('${k}')">${titulo} · ${itens.length} ${secaoFichaEstaAberta(k)?'−':'+'}</button>
        ${secaoFichaEstaAberta(k)?itens.map(h=>`<div class="jr-linha">
        <button class="jr-nome" onclick="abrirDetalheHabilidade(${arg(h.id)})">${esc(h.nome||'Sem nome')}<span>${esc(h.origemDetalhe||h.origem)}</span></button>
        <label>${Number(h.custoPm)||0} PM<input aria-label="Selecionar ${esc(h.nome)}" type="checkbox" ${h.selecionada?'checked':''} onchange="updateHabilidade(${arg(h.id)},'selecionada',this.checked)"></label></div>`).join(''):''}`).join('')}
        <p class="jr-vazio" hidden>Nenhum resultado nas seções abertas.</p>`;
    }
    function magias(f){
        const itens=f.magias||[];
        return `<div class="ar-row"><button class="ar-outline" onclick="addMagia()">+ Magia</button><strong>${Number(f.pmAtual)||0} PM disponíveis</strong></div>
        ${pesquisa(itens,true)}${itens.map(m=>{
            const custo=getCustoTotalMagia(m);
            const resumo=[m.circulo?m.circulo+'º círculo':'',m.execucao,m.alcance,m.duracao].filter(Boolean).join(' · ');
            return `<div class="jr-linha" data-circulo="${esc(m.circulo)}"><button class="jr-nome" onclick="abrirDetalheMagia(${arg(m.id)})">
              ${esc([m.prefixoExibicao,m.nome||'Sem nome'].filter(Boolean).join(' · '))}<span>${esc(resumo)}</span></button>
              <button class="ar-outline" onclick="abrirDetalheMagia(${arg(m.id)})">${custo} PM ${icon('seta')}</button>
              ${custo>f.pmAtual?'<span class="jr-alerta">PM insuficientes</span>':''}</div>`;
        }).join('')}<p class="jr-vazio" ${itens.length?'hidden':''}>Nenhuma magia encontrada.</p>`;
    }
    function equipamento(f){
        const itens=f.inventario||[];
        return `<div class="ar-row">${renderFichaMobileDinheiro(f)}<button class="ar-outline" onclick="abrirModalAdicionarItemInventario()">+ Item</button></div>
        ${pesquisa()}${itens.map(item=>{
            const base=getBaseItemDaEntrada(item);
            const nome=base?.nome||item.nomeManual||'Item';
            const extra=getAtributosItemEquipamento(item.baseId);
            return `<div class="jr-linha"><button class="jr-nome" onclick="abrirDetalhesItemInventario(${arg(item.id)})">${esc(nome)} × ${Number(item.quantidade)||1}
            <span>${esc([base?.categoria,extra?.dano,extra?.alcance].filter(Boolean).join(' · '))}</span></button>
            <label>Equipar<input aria-label="Equipar ${esc(nome)}" type="checkbox" ${item.equipado?'checked':''} onchange="alternarEquipadoInventario(${arg(item.id)},this.checked)"></label>
            <button aria-label="Remover ${esc(nome)}" onclick="removerItemInventario(${arg(item.id)})">×</button>
            ${!personagemPodeUsarItem(f,item)?`<span class="jr-alerta">Exige proficiência · ${esc(base?.proficienciaNecessaria)}</span>`:''}</div>`;
        }).join('')}<p class="jr-vazio" ${itens.length?'hidden':''}>Nenhum item encontrado.</p>`;
    }

    let anterior='',foco=null,retorno=null;
    document.addEventListener('focusin',e=>{
        const el=e.target;
        if(el.closest('.jr-build,.jr-dice,.ar-main,.ar-more,.ar-stats,.overlay'))foco=el;
        else foco=null;
    });
    function acessibilidade(){
        restaurarFiltro();
        const atual=state.screen+(state.screen==='criacao'?state.criacao.etapa:'');
        if(atual!==anterior){
            anterior=atual;
            foco=retorno=null;
            window.scrollTo(0,0);
        }
        app.querySelectorAll('.field,.mf-magia-detail-field').forEach(c=>{
            const nome=c.querySelector('label')?.textContent.trim();
            if(nome)c.querySelectorAll('input,select,textarea').forEach(el=>{
                if(!el.hasAttribute('aria-label'))el.setAttribute('aria-label',nome);
            });
        });
        app.querySelectorAll('.attr').forEach(el=>{
            const nome=el.querySelector('.attr-header')?.textContent;
            for(const b of el.querySelectorAll('button'))b.setAttribute('aria-label',(b.textContent.trim()==='+'?'Aumentar ':'Diminuir ')+nome);
        });
        for (const op of app.querySelectorAll('.overlay input[type=checkbox]:not([aria-label])')){
            const linha=op.closest('.list-item,.mf-raca-escolha-row');
            if(linha)op.setAttribute('aria-label',linha.querySelector('button')?.innerText.trim().split('\n')[0]||'Selecionar');
        }
        const modal=[...app.querySelectorAll('.overlay:not(.hidden)')].at(-1);
        const localizar=(root,antigo)=>{
            if(!antigo)return;
            const seletor=['onclick','onchange','oninput','id','aria-label'].find(a=>antigo.getAttribute(a));
            if(!seletor)return;
            return [...root.querySelectorAll(antigo.localName+'['+seletor+']')].find(e=>e.getAttribute(seletor)===antigo.getAttribute(seletor));
        };
        if(modal){
            if(foco&&!foco.closest('.overlay'))retorno=foco;
            const card=modal.firstElementChild;
            if(card){
                card.setAttribute('role','dialog');
                card.setAttribute('aria-modal','true');
                card.setAttribute('aria-label',card.querySelector('.overlay-title')?.textContent.trim()||'Detalhes');
            }
            modal.addEventListener('keydown',e=>{
                if(e.key==='Escape'&&!modal.matches('.pericia-regra-overlay')){
                    if(state.modal==='ficha_mobile_edicao'){e.preventDefault();fecharModal();return}
                    const fechar=[...modal.querySelectorAll('button')].find(b=>/^(Fechar|Cancelar)/.test(b.textContent.trim()));
                    if(fechar){e.preventDefault();fechar.click()}
                }
                if(e.key!=='Tab')return;
                const els=[...modal.querySelectorAll('button,input,textarea,select,[tabindex="0"]')].filter(el=>!el.disabled&&el.offsetHeight>0);
                const limite=e.shiftKey?els[0]:els.at(-1);
                if(limite&&limite===document.activeElement){e.preventDefault();(e.shiftKey?els.at(-1):els[0]).focus()}
            });
            const alvo=localizar(modal,foco)||modal.querySelector('button:not(:disabled),input:not([type=hidden]),select');
            alvo?.focus({preventScroll:true});
        }else if(document.activeElement===document.body){
            const el=localizar(app,retorno||foco);
            retorno=null;
            el?.focus({preventScroll:true});
        }
    }

    function leitura(h,f,magia){
        const custo=magia?getCustoTotalMagia(h):Number(h.custoPm)||0;
        const pm=Number(f.pmAtual)||0;
        const detalhes=magia?[['Execução',h.execucao],['Alcance',h.alcance],['Área',h.area],['Duração',h.duracao],['Resistência',h.resistencia]]:
            [['Origem',h.origemDetalhe],['Pré-requisitos',h.preRequisitos],['Custo de vida',h.custoVida],['PM permanentes',h.custoPmPermanente],['PV permanentes',h.custoVidaPermanente]];
        const tipo=magia?`${h.circulo?h.circulo+'º círculo · ':''}${Number(h.custoPm)||0} PM de base`:h.origem||'Habilidade';
        return `<div class="overlay" onclick="fecharModal()"><article class="ar jr-float jr-leitura" onclick="event.stopPropagation()">
            <div class="ar-row"><small>${esc(tipo)}</small><button onclick="fecharModal()">Fechar ×</button></div>
            <h2>${esc(h.nome||'Sem nome')}</h2><p>${prosa(h.descricao||'Sem descrição cadastrada.')}</p>
            <dl>${detalhes.filter(([,v])=>v).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
            ${(h.escolhas||[]).map(e=>`<p>${prosa(e.descricao||e.titulo||e.nome||e.label)}</p>`).join('')}
            ${h.incrementos?.length?'<h3>Aprimoramentos</h3>':''}
            ${(h.incrementos||[]).map((o,i)=>`<label>${magia?`<input type="checkbox" aria-label="Aprimoramento ${i+1}" onchange="updateIncrementoMagia(${arg(h.id)},${arg(o.id)},'selecionado',this.checked)" ${o.selecionado?'checked':''} ${!o.selecionado&&!podeSelecionarIncremento(h,o.id)?'disabled':''}>`:''}<span><b>${esc(sinalCusto(o.custoPm))} PM</b> ${prosa(o.descricao)}</span></label>`).join('')}
            <div class="jr-confirmar">
                ${magia?`<b>${custo>pm?'PM insuficientes':`${pm} → ${pm-custo} PM`}</b>
                <button class="ar-primary" ${custo>pm?'disabled':''} onclick="Jogo.conjurar(this)">Usar magia · ${custo} PM</button>`:`<b>Custo · ${custo} PM</b>`}
                <button onclick="state.modalPayload.editar=true;render()">Editar ${icon('edit')}</button>
            </div></article></div>`;
    }
    const sinalCusto=n=>(Number(n)>0?'+':'')+(Number(n)||0);
    function conjurar(btn){
        if(btn.disabled||!btn.isConnected||state.modal!=='magia')return;
        const f=getFichaAtual(),m=getMagiaAtual();
        if(!f||!m||getCustoTotalMagia(m)>f.pmAtual)return;
        btn.disabled=true;
        usarMagiaAtual();
        fecharModal();
    }
    return {restaurarFiltro,leitura,conjurar,acessibilidade,inicio,acesso,enviar,rolagem,repetir,quantidade,guia,topoCriacao,classeInfo,secao,localizar};
})();
