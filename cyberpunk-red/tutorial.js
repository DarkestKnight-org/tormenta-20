// Ajuda de mesa. Os exemplos são ilustrativos e não alteram as fichas.
const Tutorial=(()=>{
 const roles=[
 ['Entre numa arquitetura NET para abrir passagens, investigar arquivos e assumir dispositivos. Interface substitui atributo e perícia nesses testes.',
 'Perto de um ponto de acesso, use Jack In, ative Worm e tente Backdoor. No grau 4, isso ocupa suas três ações NET. Com 5 no dado e sem penalidades, o total é 4 + 2 + 5 = 11. Contra DV 10, você abre a senha. Sem Worm, o total 9 falha.',
 'O mestre descreve os andares e pode esconder a DV. Nesse caso, informe seu total e registre a decisão sem rolar outra vez.','147, 196–203'],
 ['Distribua pontos entre vantagens de combate. Você pode priorizar agir cedo, notar uma emboscada, acertar tiros ou resistir ao primeiro dano da rodada.',
 'No grau 4, gaste 3 pontos em Precisão para ganhar +1 nos ataques e 1 em Iniciativa para somar +1 ao entrar em combate. Se estiver de vigia, os quatro pontos em Percepção ajudam a detectar ameaças.',
 'Deflexão custa 2 por ponto de dano evitado. Recuperar falha custa 4 e mantém o 1 no ataque sem subtrair outro dado. Ponto fraco reforça o primeiro acerto da rodada. Redistribuir em combate custa uma ação.','146'],
 ['Trate lesões que um kit de primeiros socorros não resolve. Você divide os pontos de Medicina entre Cirurgia, Fármacos e Criogenia.',
 'Com 2 pontos em Cirurgia, 1 em Fármacos e 1 em Criogenia, você tem Cirurgia 4, Tecnologia médica 2 e uma fórmula. Em uma hora, gaste 200 eb e supere DV 13 em Tecnologia médica para produzir duas doses. Se falhar, perde os materiais.',
 'Cirurgia trata lesões graves. A criobomba permite transportar um ferido em suspensão. Combine com o mestre a aplicação dos remédios e o atendimento ao paciente.','149–150, 223–226'],
 ['Transforme admiração em ajuda concreta. Fora do combate, tente conquistar alguém que ainda não seja hostil. Depois, peça um favor compatível com seu grau.',
 'Quer entrar pelos bastidores? Peça a um fã que distraia a segurança. Role Impacto carismático + 1d10. Supere DV 8 para uma pessoa, 10 para até seis ou 12 para uma multidão.',
 'O mestre define quem já é fã e o que o grupo aceita arriscar. Uma plateia que compra sua música pode recusar uma briga.','144–145'],
 ['Conserte equipamentos em campo, aprimore um item existente, fabrique uma cópia ou invente um projeto. Cada grau dá dois níveis para distribuir entre ramos diferentes.',
 'Um drone quebrou durante a fuga. Use Campo e a perícia técnica adequada para fazê-lo funcionar temporariamente. Com Campo 2, o reparo de emergência dura 20 minutos.',
 'Para construir algo permanente, escolha Fabricar. Para algo inédito, combine o projeto com o mestre antes de inventar. Categoria de preço, prazo e materiais importam.','147–149'],
 ['Investigue rumores e publique matérias capazes de mudar o comportamento do público. O grau determina tanto o alcance da notícia quanto a chance de acreditarem nela.',
 'Uma fonte denuncia descarte tóxico. Antes de publicar, procure imagens e testemunhas. Uma prova clara aumenta a chance de aceitação em 1 e mais de quatro provas sólidas acrescentam 2. Os bônus podem se somar.',
 'O mestre cuida dos rumores passivos e das consequências. A aceitação usa um limite em 1d10, sem Sorte. Para insistir em uma matéria rejeitada, encontre fatos novos.','151–153'],
 ['Use os recursos da corporação e coordene sua equipe. No grau 4, você já conta com traje social, moradia corporativa e um funcionário com especialidade própria.',
 'Escolha um motorista se o grupo precisa de uma saída rápida. Para uma ordem arriscada, compare 1d6 com a Lealdade do funcionário. Um resultado abaixo dela favorece a obediência.',
 'Lealdade não é perícia do personagem. O tratamento dado ao funcionário influencia esse valor. O mestre interpreta reações e conflitos de interesse.','153–157'],
 ['Quando há perigo, gaste uma ação para chamar apoio. Role 1d10 e tente tirar um valor igual ou inferior ao grau de Reforços.',
 'No grau 4, tirar 4 funciona. Role 1d6 para saber quantas rodadas a equipe demora. Um 6 significa seis rodadas de espera e apoio de um escalão superior nesse grau.',
 'Se ninguém responder, tente de novo no turno seguinte. O mestre controla a equipe e decide as consequências de um chamado abusivo.','158–159'],
 ['Encontre fornecedores, consiga mercadorias difíceis e negocie condições melhores. Seu alcance dá acesso ao vendedor. Você ainda precisa pagar pelo produto.',
 'No grau 4, encontre um item da categoria Cara e negocie com COOL + Negociação + Operador + 1d10 contra a outra parte. Com um desconto de 10%, uma compra de 500 eb sai por 450 eb.',
 'Escolha um acordo disponível por transação. Em vez do desconto, ao comprar cinco unidades iguais você pode negociar uma sexta. O mestre interpreta contatos e disponibilidade.','159–161'],
 ['Peça veículos à família e adapte a frota à missão. Some Moto aos testes compatíveis de condução, pilotagem e manutenção de veículos.',
 'Para transportar o grupo, escolha um carro e depois uma melhoria compatível. Na perseguição, REF 6 + Dirigir 4 + Moto 4 dá base 14 antes do dado e de eventuais penalidades.',
 'O grau libera modelos e melhorias. Registre o veículo em uso e combine com o mestre a troca, o acesso à garagem e as consequências de danos à frota.','161–165']
 ]
 // Cada posição acompanha RED.skills, inclusive a posição reservada para Backdoor.
 const skills=[
 'Perceba uma pista, uma pessoa escondida ou um som fora do lugar. Para interpretar o significado da pista, use Dedução.',
 'Mova-se sem chamar atenção. Ao passar por uma sentinela, sua Furtividade pode enfrentar a Percepção dela.',
 'Estabilize um ferido e faça os primeiros cuidados. Confira na lesão se o tratamento exige Paramédico ou Cirurgia.',
 'Rompa uma senha na NET usando Interface, sem somar INT.',
 'Atire com uma arma curta ou use uma submetralhadora em disparo simples. Para rajadas automáticas, use Disparo automático.',
 'Mantenha a atenção sob pressão, por exemplo durante uma disputa de intimidação.',
 'Resista à dor, à coerção ou aos efeitos de substâncias que pedem esse teste.',
 'Aguente esforço prolongado, privação de sono, fome ou frio.',
 'Esconda um objeto no corpo ou encontre um item oculto ao revistar alguém.',
 'Entenda uma conversa à distância observando a boca de quem fala. Você precisa conhecer o idioma.',
 'Siga rastros físicos, como pegadas, marcas de pneus ou galhos quebrados.',
 'Examine contas e descubra movimentações suspeitas nos livros de uma empresa.',
 'Treine, acalme ou conduza um animal assustado.',
 'Descubra a repartição certa e consiga licenças ou documentos.',
 'Entenda o funcionamento de uma empresa e avalie oportunidades comerciais.',
 'Crie uma letra, um roteiro ou um texto de reportagem. Para apresentar a obra, use a perícia artística adequada.',
 'Analise uma cena de crime e interprete vestígios, como manchas de sangue.',
 'Reconheça e interprete mensagens em código dentro da história.',
 'Ligue pistas e descarte explicações incompatíveis. Percepção encontra o detalhe, Dedução explica a conexão.',
 'Lembre conhecimentos gerais de história, geografia, matemática ou cultura.',
 'Entenda as probabilidades de um jogo e reconheça truques à mesa.',
 'Compreenda e fale o idioma escolhido. Streetslang é a língua comum das ruas de Night City.',
 'Localize informação em arquivos, bibliotecas e bases de dados. Use para achar uma notícia antiga.',
 'Conheça atalhos, moradores e costumes de uma região específica.',
 'Aplique a disciplina escolhida, como Química para identificar uma substância.',
 'Leia a situação de combate, antecipe uma emboscada ou planeje uma retirada.',
 'Encontre abrigo, água e comida fora das áreas urbanas.',
 'Salte, escale, nade ou arremesse objetos, inclusive granadas lançadas à mão.',
 'Passe por uma abertura apertada ou tente escapar de amarras.',
 'Execute uma coreografia ou acompanhe o estilo de uma pista de dança.',
 'Lute sem armas, agarre ou tente se soltar de alguém. Artes marciais dá acesso a técnicas específicas.',
 'Evite golpes em combate corpo a corpo. Para esquivar de tiros, em regra você precisa de REF 8 ou mais.',
 'Lute usando o estilo escolhido. Cada modalidade oferece manobras próprias, com condições para ativá-las.',
 'Ataque com facas, espadas, bastões ou outras armas de contato.',
 'Controle carros e motos em manobras difíceis, como uma curva em alta velocidade.',
 'Conduza aeronaves, como helicópteros e veículos aéreos.',
 'Manobre barcos e outras embarcações em condições difíceis.',
 'Controle uma montaria assustada e faça manobras enquanto cavalga.',
 'Dispare arcos e bestas. Confira se há uma flecha adequada disponível.',
 'Controle rajadas de armas compatíveis. Use a tabela de distância e as regras próprias do disparo automático.',
 'Opere armamento pesado, como lança-granadas e lança-foguetes.',
 'Faça disparos individuais com fuzis e espingardas. Rajadas usam outra perícia.',
 'Interprete um papel ou sustente uma identidade falsa durante uma abordagem.',
 'Avalie quanto oferecer e como abordar alguém para obter um favor ilícito.',
 'Extraia respostas de alguém sob pressão. Para sondar discretamente, use Conversa.',
 'Convença alguém com argumentos, promessas ou uma mentira plausível.',
 'Cuide da aparência e prepare cabelo e maquiagem para uma ocasião.',
 'Encontre contatos no submundo e reconheça os códigos das ruas.',
 'Discuta o preço de um serviço ou mercadoria. O Fixer pode acrescentar Operador ao negociar um acordo.',
 'Escolha roupas e acessórios adequados ao ambiente em que deseja entrar.',
 'Leve alguém a revelar informações durante um papo aparentemente casual.',
 'Leia gestos, tom de voz e emoções para perceber hesitação ou possíveis mentiras.',
 'Toque o instrumento escolhido. Composição serve para escrever a música.',
 'Identifique falhas e conserte aeronaves. Pilotar é uma perícia separada.',
 'Conserte aparelhos e mecanismos comuns que não exigem uma especialidade técnica própria.',
 'Faça manutenção e reparos em implantes. Uma instalação cirúrgica exige atendimento adequado.',
 'Avalie, prepare ou desarme explosivos na cena, sob orientação do mestre.',
 'Entenda e repare circuitos, alarmes e fechaduras eletrônicas. Para uma fechadura mecânica, use Abrir fechaduras.',
 'Crie ou reconheça documentos e objetos falsificados dentro da história.',
 'Diagnostique e conserte carros, motos e outros veículos terrestres.',
 'Produza uma ilustração, pintura ou escultura.',
 'Estabilize pacientes e trate lesões que exigem cuidados mais avançados. Algumas ainda exigem Cirurgia.',
 'Registre imagens ou vídeos úteis, como uma prova para uma reportagem.',
 'Abra uma fechadura mecânica sem a chave. Sistemas eletrônicos exigem Eletrônica e segurança.',
 'Retire ou coloque discretamente um objeto no bolso de alguém.',
 'Encontre defeitos e faça reparos em embarcações.',
 'Faça manutenção e reparos em armas. Para disparar, use a perícia de ataque correspondente.'
 ]

 const terms=[
 ['DV · Valor de dificuldade','É o número que seu total precisa superar. O mestre informa a DV. Numa disputa, ela é o total de quem se defende. Empate favorece a defesa.',
 'DV de tarefas comuns · Simples 9 · Cotidiana 13 · Difícil 15 · Profissional 17 · Heroica 21 · Incrível 24 · Lendária 29. Armas e habilidades podem ter tabelas próprias.','128–130','difficulty value dificuldade empate rolagem'],
 ['Base, nível e grau','O atributo representa uma aptidão. A perícia mede o treino. A soma dos dois forma a base do teste. Grau mede o avanço na habilidade de uma função.',
 'Com INT 6 e Percepção 3, sua base é 9. Some o dado e os modificadores da situação. Interface é uma exceção e usa o grau da função.','128–131, 143, 147','habilidade rank skill stat'],
 ['1d10, 2d6 e resultados críticos','O primeiro número indica quantos dados rolar. O número depois de “d” indica as faces. Em 2d6, some dois dados de seis faces.',
 'Em um teste comum, se o primeiro d10 mostrar 10, some mais um d10. Se mostrar 1, subtraia outro d10. Faça isso uma única vez. O teste de morte tem outra regra.','22–24, 130, 222','dados crítico falha natural'],
 ['Sorte · LUCK','Antes de rolar um teste que aceite Sorte, escolha quantos pontos gastar. Cada ponto acrescenta 1 ao total e sai da reserva mesmo se o teste falhar.',
 'Base 9, dado 4 e 1 de Sorte dão 14. A reserva volta ao máximo no início da sessão.','73, 130','luck sorte'],
 ['Atributos mentais e sociais','INT é inteligência para investigar e raciocinar. WILL é força de vontade para resistir à pressão. COOL é presença e autocontrole social. EMP é empatia para perceber e entender pessoas.',
 'Para encontrar uma câmera, use Percepção com INT. Para notar se o segurança está escondendo algo, use Percepção humana com EMP.','72–73','INT WILL COOL EMP atributos'],
 ['Atributos físicos e técnicos','REF mede reflexos para dirigir e atirar. DEX é destreza para se mover e lutar de perto. TECH cobre trabalhos técnicos e médicos. MOVE mede deslocamento e BODY representa vigor físico.',
 'Com MOVE 5, você pode percorrer até 10 m em uma ação de movimento normal. BODY e WILL entram no cálculo dos PV.','72–73, 79, 169','REF DEX TECH MOVE BODY atributos'],
 ['PV · Pontos de vida','Medem quanto dano você ainda suporta. Abaixo do limite grave, costuma haver −2 nas ações. Com zero PV você está mortalmente ferido e precisa fazer testes de morte.',
 'Com 35 PV máximos, seu limite grave é 18. Com 18 PV você ainda não sofre o redutor grave. Com 17, sofre.','79, 186, 220–223','hp vida ferimentos saúde'],
 ['SP · Proteção da armadura','A proteção da área atingida absorve dano. Num tiro comum que ultrapassa o SP, desconte a diferença dos PV e reduza a proteção daquela área em 1. Esse desgaste é chamado de ablação.',
 'Dano 14 no corpo contra SP 11 tira 3 PV e deixa SP 10. A proteção da cabeça continua igual. Se o dano comum empatar com o SP, não há penetração.','184–187','stopping power ablação blindagem armadura'],
 ['ROF · Cadência de ataque','Indica quantos ataques cabem na ação de ataque com aquela arma. O movimento continua separado. Usar duas armas não dobra sua cadência.',
 'Com ROF 2, você pode disparar uma vez, mover-se e fazer o segundo disparo. Um ataque visado consome a ação inteira.','169–170','rate of fire tiro cadência'],
 ['Rodada, turno e iniciativa','A rodada dura cerca de três segundos. Cada participante tem seu turno na ordem da iniciativa, normalmente REF + 1d10. No turno, você dispõe de uma ação e uma ação de movimento.',
 'Você pode sair de trás de um carro, disparar e usar o movimento restante para voltar à cobertura. A iniciativa do mestre controla os turnos da cena.','167–170','rodada turno combate'],
 ['Crítico de dano e lesão','Em um ataque comum, dois ou mais dados de dano mostrando 6 causam uma lesão crítica e 5 PV de dano direto, mesmo que o SP segure o ataque. Consulte a lesão para saber como tratá-la.',
 'Um tiro de 3d6 com 6, 6 e 2 contra SP 11 tira 3 PV pela penetração e mais 5 pela lesão. Não aplique esse bônus duas vezes.','187–188, 220–223','crítico lesao dano'],
 ['Estabilização e teste de morte','Com zero PV, no início de cada turno role 1d10 e some as penalidades de morte. O resultado precisa ficar abaixo de BODY. Um 10 natural sempre falha. A cada teste a penalidade aumenta em 1.',
 'Para estabilizar, use Primeiros socorros ou Paramédico. A DV é 10 para ferimento leve, 13 para grave e 15 para mortal. Quem estava com zero volta a 1 PV e fica inconsciente por um minuto.','222–223','morrer estabilizar cura saúde'],
 ['HUM · Humanidade e implantes','Humanidade representa a conexão com outras pessoas. Alguns implantes reduzem a reserva e seu limite de recuperação. A EMP atual acompanha as dezenas completas de Humanidade.',
 'Com 47 de HUM, use EMP 4. Confira o custo do implante e o limite antes de instalá-lo. Comprar uma peça na campanha não realiza a cirurgia.','79, 110–117, 229–232','cyberware emp implante psicose'],
 ['eb · Eurodólares','É a moeda de Night City. O preço mostrado pode valer por unidade ou por lote. Confira a quantidade antes de confirmar.',
 'Para debitar o saldo, faça a compra em Campanha. Adicionar pelo Compêndio serve para registrar equipamento entregue pelo mestre e não desconta dinheiro.','91–105, 340–346','dinheiro preço eurobucks saldo'],
 ['Streetrat, Edgerunner ou Complete Package?','Streetrat oferece um modelo de personagem quase pronto. Edgerunner permite rolar atributos e escolher como distribuir o treino da função. Complete Package dá controle sobre pontos e compras.',
 'Para começar hoje, escolha Streetrat. Se já imaginou cada implante e cada perícia, escolha Complete Package. A criação rápida do site é uma demonstração com valores predefinidos.','40–42','métodos criação de personagem'],
 ['Lifepath · História de vida','É o conjunto de escolhas e acontecimentos que explicam como você chegou a Night City. Inclui origem cultural, motivações, amizades e inimigos.',
 'Um antigo rival pode virar o cliente do próximo serviço. Dê ao mestre uma pista de como vocês se conheceram.','44–69','origem criação passado'],
 ['Choomba e Flatline · Gírias da rua','Choomba é alguém próximo, como um amigo ou parceiro de confiança. Flatline pode indicar que alguém morreu ou foi eliminado.',
 'Se a Fixer disser que um choomba sumiu, há uma relação pessoal por trás do pedido. Pergunte quando ele deu sinal de vida pela última vez.','24–25','choom choomba amigo flatline gíria'],
 ['Ripperdoc e cyberware','Cyberware é tecnologia incorporada ao corpo. Um ripperdoc é um cirurgião ligado à instalação de implantes clandestinos.',
 'Comprar olhos cibernéticos e instalá-los são etapas diferentes. Antes de fechar negócio, confira compatibilidade, custo em Humanidade e onde fazer a cirurgia.','25, 110–117, 226','implante cirurgia cibernética'],
 ['Meatspace e NET','Meatspace é o mundo físico. A NET é o ambiente digital em que o Netrunner age por meio de um cyberdeck. Uma arquitetura local pode ligar computadores, câmeras e defesas.',
 'Enquanto você abre uma senha na NET, um aliado pode proteger seu corpo no corredor. Se ele arrastar você para longe do ponto de acesso, a conexão pode cair.','25, 196–198','mundo físico digital netrunning'],
 ['Demônio e NC · Número de combate','Um demônio é um programa que administra defesas de uma arquitetura. Para atacar ou defender com dispositivos no mundo físico, ele usa o número de combate, que já reúne atributo e perícia.',
 'Com NC 14, o mestre soma 1d10 a 14 para resolver o disparo da torre. Não some outro atributo ao NC.','212–213','demônio drone torre combat number'],
 ['PM · Pontos de melhoria','O mestre concede pontos pela sessão. Para aprender ou avançar, pague pelo próximo nível. Uma perícia comum custa 20 vezes o nível novo, uma ×2 custa 40 vezes e uma habilidade de função custa 60 vezes o novo grau.',
 'Subir de 2 para 3 custa 60 PM numa perícia comum ou 120 PM numa ×2. A marca ×2 altera o custo, não dobra o resultado do teste.','143, 408–411','ip evolução campanha experiência dobro']
 ]
 const net=[
 ['Acesso, Jack In e Jack Out','Use Scanner como ação física para procurar um ponto de acesso. Para entrar, equipe cyberdeck, conexão neural e plugues de interface. A distância usual é até 6 m, ou 8 m com a extensão. Paredes costumam bloquear o acesso.',
 'Jack In conecta e Jack Out encerra a sessão em segurança. Cada um custa uma ação NET. Afastar-se demais força a saída e expõe você aos efeitos das Black ICE encontradas que ainda estão ativas.','196–199, 368'],
 ['Ações NET e ação física','Escolha entre uma ação física e suas ações NET no turno. O movimento físico continua disponível. Interface 1–3 concede 2 ações NET, 4–6 concede 3, 7–9 concede 4 e grau 10 concede 5.',
 'Sem óculos de virtualidade ou equivalente, você fica alheio ao mundo físico enquanto está conectado. Combine com a equipe quem vai proteger seu corpo.','196–198'],
 ['REZ, programas e Black ICE','REZ mede quanto dano um programa ativo aguenta. ATK e DEF são bônus de ataque e defesa virtuais. Black ICE é um programa de segurança que pode perseguir invasores e atacar a mente ou outros programas.',
 'Um programa guardado no inventário precisa estar instalado no deck. Worm só dá +2 com a cópia ativa. Shield protege contra dano cerebral de um programa comum e se desativa após absorvê-lo.','201–208, 368–371'],
 ['Arquitetura, Pathfinder e Backdoor','Uma arquitetura é uma rede organizada em andares. Pathfinder revela o caminho até o alcance do resultado ou até o primeiro obstáculo superior, sem mostrar as dificuldades. Backdoor tenta abrir uma senha.',
 'Uma senha conhecida permite prosseguir sem quebrá-la. Com a dificuldade oculta, informe seu total ao mestre e aguarde o resultado.','198–200'],
 ['Eye-Dee, Control e nós','Eye-Dee identifica o conteúdo e o valor de um arquivo. Control disputa um nó, a ligação entre a rede e um dispositivo físico.',
 'Para desligar uma câmera, primeiro conquiste o nó. Depois gaste outra ação NET para operar a câmera. Cada nó pode ser usado uma vez por turno.','198–199'],
 ['Slide e Zap','Slide tenta despistar uma Black ICE em perseguição. Supere a Percepção dela mais 1d10 e vá para um andar vizinho livre. Não atravesse uma senha bloqueada. Só há uma tentativa por turno.',
 'Se preferir enfrentar o alvo, Zap é o ataque básico da Interface. Ao vencer a defesa, causa 1d6 de dano.','200–201'],
 ['Virus e Cloak','No último andar, Virus permite propor até duas mudanças na arquitetura. O mestre define o tempo e a dificuldade conforme a proposta.',
 'Quer que a câmera ignore o grupo? Combine o efeito com o mestre. Antes de sair, use Cloak para esconder os rastros da invasão. Seu resultado vira a dificuldade para descobri-los.','199–201']
 ]

 const groups=['Guia rápido','Glossário','Funções','Perícias','NET']
 const pages=p=>'<small>Livro básico · '+(String(p).match(/[,–]/)?'pp. ':'p. ')+esc(p)+'</small>'
 function body([text,example,note,page]){
  return '<p>'+esc(text)+'</p><p class="tryIt">'+esc(example)+'</p>'+(note?'<p>'+esc(note)+'</p>':'')+pages(page)
 }
 function role(i){
  return '<details class="explain"><summary>Como usar '+esc(roleData[i].ability)+'</summary>'+body(roles[i])+'</details>'
 }
 function skill(i){
  const source=i<skills.length?i:RED.training(c)?.extras?.[i-skills.length-1]?.i??21
  return '<div class="skillUse">'+esc(skills[source])+' '+pages(skillPages[source])+'</div>'
 }
 const options=(values,current)=>values.map(v=>'<option '+(v===current?'selected':'')+'>'+v+'</option>').join('')
 function demo(){
  return '<div class="practice"><strong>Experimente um teste de Percepção</strong><p>INT 6 + Percepção 3 = base 9. Mude os valores sem gastar ações ou Sorte.</p>'+
   '<div class="practicePick"><label>DV<select data-practice="dv">'+options([9,13,15,17,21,24,29],13)+'</select></label><label>Dado<select data-practice="die">'+options([1,2,3,4,5,6,7,8,9,10],4)+'</select></label></div>'+
   '<div class="practiceResult" role="status">9 + 4 = 13 · Empate, falha. Precisa de 14.</div></div>'
 }
 function updateDemo(el){
  const box=el.closest('.practice'),dv=Number(box.querySelector('[data-practice=dv]').value)
  const die=Number(box.querySelector('[data-practice=die]').value)
  const values=[die,3],r=RED.roll(9,dv,()=>values.shift()),out=box.querySelector('.practiceResult')
  out.classList.toggle('pass',r.success)
  out.textContent='9 + '+die+(r.extra?(r.extra>0?' + 3':' − 3'):'')+' = '+r.total+' · '+
   (r.success?'Sucesso.':(r.total===dv?'Empate, falha. ':'Falha. ')+'Precisa de '+(dv+1)+'.')+
   (r.extra?' Neste exemplo, o segundo dado vale 3.':'')
 }
 function book(pc,section){
  const list=[]
  const add=(group,title,html,alias='')=>list.push({group,title,html,alias})
  const topic=pc&&section===3&&!RED.career(pc,0)?2:section
  const topicEntry=i=>add(0,rules[i][0],'<p>'+esc(rules[i][1])+'</p>'+pages(rules[i][2]))
  if(pc&&section!==3)topicEntry(topic)
  if(pc)for(const career of Campaign.careers(pc)){
   const r=career.role
   add(0,roleData[r].ability+' · '+roleData[r].name,body(roles[r]))
  }
  const [title,desc,example,page,alias]=terms[0]
  add(0,title,'<p>'+esc(desc)+'</p>'+demo()+'<p class="scaleDV">'+esc(example)+'</p>'+pages(page),alias)
  for(const i of [2,4,0,1,3])if(!pc||section===3||topic!==i)topicEntry(i)
  for(const [title,desc,example,page,alias] of terms.slice(1))add(1,title,body([desc,example,'',page]),alias)
  roleData.forEach((r,i)=>add(2,r.name+' · '+r.ability,body(roles[i]),r.en))
  RED.skills.forEach(([name,attr],i)=>{
   if(attr)add(3,name+' · '+attr,'<p>'+esc(skills[i])+'</p><p>'+attr+' + nível + 1d10'+(name.includes('×2')?' · Custa o dobro para evoluir.':'')+'</p>'+pages(skillPages[i]),skillNames[i])
  })
  for(const [title,desc,example,page] of net)add(4,title,body([desc,example,'',page]))
  return '<section class="handbook">'+
   '<input type="search" aria-label="Pesquisar regras" placeholder="Buscar DV, armadura, Interface…" autocomplete="off">'+
   '<div class="guideNav" role="group" aria-label="Assuntos">'+groups.map((t,i)=>'<button type="button" data-topic="'+i+'" aria-pressed="'+(!i)+'">'+t+'</button>').join('')+'</div>'+
   '<small class="guideCount" role="status">Guia rápido · '+list.filter(x=>!x.group).length+' tópicos</small>'+
   '<p class="guideEmpty" hidden>Nenhum resultado. Tente uma sigla ou parte do nome.</p>'+
   list.map(({group,title,html,alias},i)=>'<details class="guideItem" data-order="'+i+'" data-group="'+group+'" data-alias="'+esc(alias)+'" '+(group?'hidden ':'')+(i===0?'open':'')+'><summary>'+esc(title)+'</summary>'+html+'</details>').join('')+'</section>'
 }
 function filter(box,topic){
  const input=box.querySelector('input')
  if(topic!=null)input.value=''
  const query=norm(input.value).replace(/[?!.]/g,'').replace(/^o que (e|significa) (a |o )?/,'')
  const words=query.split(/\s+/).filter(Boolean)
  const selected=words.length?-1:Number(topic??0)
  box.querySelectorAll('[data-topic]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.topic===selected))
  const rows=[...box.querySelectorAll('.guideItem')]
  if(!words.length)rows.sort((a,b)=>a.dataset.order-b.dataset.order).forEach(row=>box.append(row))
  let count=0
  for(const row of rows){
   const haystack=norm(row.dataset.alias+' '+[...row.children].map(x=>x.textContent).join(' '))
   const matches=words.every(w=>w.length===2?haystack.split(/[^a-z0-9]+/).includes(w):haystack.includes(w))
   row.hidden=words.length?!matches:+row.dataset.group!==selected&&!(selected===1&&row.dataset.alias.startsWith('difficulty'))
   row.open=false
   if(!row.hidden)count++
  }
  const result=rows.filter(row=>!row.hidden)
  const first=words.length&&result.find(row=>norm(row.querySelector('summary').textContent).startsWith(query)||norm(row.dataset.alias)===query)
  if(first){box.querySelector('.guideCount').after(first);first.open=true}
  else if(count===1||selected===0)result[0].open=true
  box.querySelector('.guideEmpty').hidden=count!==0
  box.querySelector('.guideCount').textContent=(selected<0?'Todos os assuntos':groups[selected])+' · '+count+(count===1?' tópico':' tópicos')
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-topic]')
  if(b)filter(b.closest('.handbook'),b.dataset.topic)
 })
 document.addEventListener('input',e=>{
  if(e.target.matches('[data-practice]'))updateDemo(e.target)
  if(e.target.matches('.handbook input'))filter(e.target.closest('.handbook'))
 })
 return {book,skill,role,roles,skills}
})()

