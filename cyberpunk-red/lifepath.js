// Resumos em português das tabelas de histórico, pp. 45–69.
const cultures=[
 ['América do Norte','Chinês, Cree, Crioulo, Inglês, Francês, Navajo, Espanhol'],
 ['América Central ou do Sul','Crioulo, Inglês, Alemão, Guarani, Maia, Português, Quéchua, Espanhol'],
 ['Europa Ocidental','Holandês, Inglês, Francês, Alemão, Italiano, Norueguês, Português, Espanhol'],
 ['Europa Oriental','Inglês, Finlandês, Polonês, Romeno, Russo, Ucraniano'],
 ['Oriente Médio e norte da África','Árabe, Berbere, Inglês, Persa, Francês, Hebraico, Turco'],
 ['África Subsaariana','Árabe, Inglês, Francês, Hauçá, Lingala, Oromo, Português, Suaíli, Twi, Iorubá'],
 ['Ásia Meridional','Bengali, Dari, Inglês, Hindi, Nepali, Cingalês, Tâmil, Urdu'],
 ['Sudeste Asiático','Árabe, Birmanês, Inglês, Filipino, Hindi, Indonésio, Khmer, Malaio, Vietnamita'],
 ['Ásia Oriental','Cantonês, Inglês, Japonês, Coreano, Mandarim, Mongol'],
 ['Oceania e Pacífico','Inglês, Francês, Havaiano, Maori, Pama-nyungan, Taitiano']
]
const roots={
 'Origem cultural':cultures.map(x=>x[0]).join('|'),
 'Personalidade':'Reservada|Rebelde|Orgulhosa|Impulsiva|Exigente|Séria|Distraída|Dissimulada|Analítica|Extrovertida',
 'Estilo':'Casual|Esportivo|Urbano|Executivo|Alta moda|Boêmio|Traje de rua|Cores de gangue|Couro nômade|Pop asiático',
 'Cabelo':'Moicano|Longo e desgrenhado|Curto e espetado|Revolto|Raspado|Com listras|Cores vibrantes|Curto e alinhado|Curto e cacheado|Longo e liso',
 'Marca pessoal':'Tatuagens|Óculos espelhados|Cicatrizes rituais|Luvas com espinhos|Argola no nariz|Piercings|Unhas implantadas|Botas com espinhos|Luvas sem dedos|Lentes incomuns',
 'Valor principal':'Dinheiro|Honra|Palavra dada|Honestidade|Conhecimento|Vingança|Amor|Poder|Família|Amizade',
 'Visão das pessoas':'Neutralidade|Neutralidade|Simpatia|Antipatia|São ferramentas|Todas têm valor|São obstáculos|Desconfiança|Desprezo absoluto|Adoração',
 'Vínculo principal':'Pai ou mãe|Irmão ou irmã|Par romântico|Amizade|Eu mesmo|Animal de estimação|Mentor|Figura pública|Herói pessoal|Ninguém',
 'Objeto estimado':'Arma|Ferramenta|Roupa|Foto|Livro ou diário|Gravação|Instrumento musical|Joia|Brinquedo|Carta',
 'Família de origem':'Executivos|Gerentes corporativos|Técnicos corporativos|Clã nômade|Gangue|Zona de combate|Sem moradia|Habitantes de megaestrutura|Reconstrutores|Edgerunners',
 'Infância':'Nas ruas|Zona corporativa protegida|Clã itinerante|Clã de transportadores|Bairro em decadência|Ocupação em zona de combate|Megaestrutura|Cidade em reconstrução|Cidade flutuante|Arranha-céu de luxo',
 'Crise familiar':'Traição|Falência por má gestão|Exílio|Prisão da família|Desaparecimento|Massacre|Conspiração|Dispersão|Rivalidade hereditária|Dívida herdada',
 'Objetivo':'Limpar meu nome|Conquistar poder|Sair das ruas|Punir quem me desafia|Esquecer o passado|Vingar minha ruína|Recuperar o que é meu|Resgatar alguém|Ganhar fama|Inspirar temor e respeito'
}
const bonds=[
 {'Amizade':'Como irmão mais velho|Como irmão mais novo|Mentor|Colega|Antigo amor|Antigo inimigo|Figura parental|Amigo de infância|Contato das ruas|Interesse em comum'},
 {'Inimigo':'Ex-amigo|Ex-amor|Parente afastado|Rival de infância|Subordinado|Chefe|Colega|Executivo|Oficial do governo|Membro de gangue',
 'Motivo':'Perda de prestígio|Perda de alguém|Humilhação|Acusação de covardia|Traição|Rejeição|Antipatia|Rivalidade amorosa|Disputa comercial|Falsa acusação',
 'Parte prejudicada':'Meu personagem|O inimigo',
 'Recursos':'Quase nenhuma iniciativa|Age sozinho|Um aliado|1d6/2 aliados|1d10/2 aliados|Gangue inteira|Polícia local|Chefe de gangue ou empresa|Grande corporação|Governo',
 'Reação':'Evitar|Evitar|Lutar|Lutar|Sabotar|Sabotar|Insultar|Insultar|Armar uma acusação|Tentar matar ou mutilar'},
 {'Amor perdido':'Acidente|Desaparecimento|Incompatibilidade|Objetivo conflitante|Sequestro|Crise mental|Suicídio|Morte em luta|Rival|Prisão ou exílio'}
]
const clients='Fixers locais|Gangues locais|Executivos|Solos|Nômades e Fixers|Conta própria'
const supply='Garimpo de ruínas|Equipamentos de mortos|Fixer local|Corporação|Acesso clandestino a estoques|Mercados noturnos'
const ethics='Idealismo|Honestidade|Desvios raros|Regras flexíveis|Interesse próprio|Corrupção total'
const partnership={'Forma de trabalho':'Individual|Em parceria','Parceiro':'Familiar|Velho amigo|Interesse romântico|Mentor|Contato do crime|Contato corporativo'}
const careers=[
 {...partnership,'Parceiro':partnership.Parceiro.replace('Mentor','Possível IA rebelde'),'Especialidade':'Freelancer|Operador corporativo|Hacktivista|Curioso|Equipe fixa|Fonte de um Media','Ambiente':'Cheio de telas|Melhor em realidade virtual|Cama bagunçada|Escritório modular|Minimalista|Casa inteira','Clientes':clients,'Origem dos programas':supply.replace('Equipamentos de mortos','Roubo de outros runners'),'Ameaça':'IA ou fantasma da NET|Netrunners rivais|Corporação|Polícia|Ex-clientes|Fixer ou cliente'},
 {'Especialidade':'Guarda-costas|Mercenário de rua|Agente corporativo|Agente clandestino|Vigilante|Assassino contratado','Território':'Zona corporativa|Zonas de combate|Cidade inteira|Uma gangue|Uma empresa|Onde pagarem','Ameaça':'Corporação|Gangue|Polícia|Solo de outra empresa|Fixer|Rival pessoal','Código moral':'Só boas causas|Poupar inocentes|Desvios ocasionais|Lucro acima de tudo|Regras flexíveis|Crueldade'},
 {'Especialidade':'Cirurgia|Clínica geral|Trauma|Psiquiatria|Terapia de ciberpsicose|Ripperdoc|Criogenia|Farmácia|Escultura corporal|Patologia forense','Consultório':'Esterilização diária|Antigo e confortável|Bebidas na criogenia|Material descartável|Pouca higiene|Impecável',...partnership,'Parceiro':'Trauma Team|Velho amigo|Interesse romântico|Familiar|Contato do crime|Contato corporativo','Clientes':clients.replace('Conta própria','Trauma Team'),'Suprimentos':supply},
 {'Arte':'Música|Poesia falada|Arte urbana|Performance|Comédia|Oratória|Política|Rap|DJ|Idoru','Formação':'Grupo|Solo desde o início|Solo após sair de um grupo','Saída do grupo':'Expulsão|Caso amoroso|Acidente|Ataque de inimigos|Divergências artísticas|Decisão pessoal','Palco':'Cafés|Clubes privados|Bares|Apresentações surpresa|Casas noturnas|Data Pool','Ameaça':'Ex-integrante|Artista rival|Corporação|Crítico|Estrela veterana|Vingança pessoal'},
 {'Especialidade':'Cyberware|Veículos|Faz-tudo|Eletrônica|Armas|Invenção|Robótica|Máquinas pesadas|Sucata|Náutica',...partnership,'Oficina':'Projetos espalhados|Caos por cores|Tudo digital|Projetos no Agent|Guarda tudo|Só você entende','Clientes':clients,'Suprimentos':supply,'Ameaça':'Gangue|Técnico rival|Corporação|Fabricante|Ex-cliente|Concorrente'},
 {'Especialidade':'Blog|Livros|Vídeo|Documentários|Investigação|Cronista de rua','Ética':ethics,'Veículo':'Revista mensal|Blog|Canal de vídeo|Noticiário|Livros|Screamsheets','Pauta':'Política|Ecologia|Celebridades|Denúncias corporativas|Opinião|Propaganda'},
 {'Setor':'Finanças|Comunicação|Tecnologia médica|Biotecnologia|Consumo|Energia|Robótica|Serviços corporativos|Serviços ao consumidor|Construção','Divisão':'Compras|Fábrica|Pesquisa|Recursos humanos|Publicidade|Fusões','Ética':ethics,'Chefia':'Mentoria|Autonomia|Microgestão|Instabilidade|Amizade|Vê você como ameaça','Alcance':'Cidade|Várias cidades|Estado|País|Internacional|Global','Ameaça':'Concorrente|Polícia|Imprensa|Disputas internas|Governo|Corporação internacional'},
 {'Cargo':'Guarda|Patrulha|Investigação|Operações especiais|Patrulha motorizada|Corregedoria','Jurisdição':'Zona corporativa|Centro urbano|Zona de combate|Periferia|Reconstrução|Estradas','Ética':ethics,'Ameaça':'Crime organizado|Gangues|Fiscalização policial|Políticos corruptos|Contrabandistas|Criminosos de rua','Alvo':'Crime organizado|Gangues|Traficantes|Políticos corruptos|Contrabandistas|Criminosos de rua'},
 {'Especialidade':'Acordos entre gangues|Itens raros|Agente de profissionais|Suprimentos para mercados|Contrabando|Peças e insumos|Gestão de mercados|Contratos de maquinário|Receptação|Agente exclusivo','Escritório':'Itinerante|Bar|Data Pool|Depósito|Prédio abandonado|Hotel cápsula',...partnership,'Clientes':'Artistas e jornalistas|Gangues|Executivos|Solos|Nômades e Fixers|Políticos','Ameaça':'Gangues|Fixers rivais|Executivos|Inimigo de cliente|Ex-cliente|Concorrente'},
 {'Tamanho do clã':'Família extensa|Duas dúzias|40 a 50|Mais de 100|Família de sangue|Família afiliada','Meio':'Terra|Ar|Mar','Atividade terrestre':'Gangue motorizada|Passageiros|Escola itinerante|Circo|Agricultura|Carga|Escolta|Contrabando|Mercenários|Construção','Atividade aérea':'Pirataria|Carga|Passageiros|Escolta|Contrabando|Apoio de combate','Atividade marítima':'Pirataria|Carga|Passageiros|Contrabando|Apoio de combate|Submarinos','Papel no clã':'Batedor|Escolta|Piloto|Mestre de carga|Contrabandista|Comprador','Ameaça':'Crime organizado|Gangues|Traficantes|Políticos|Outro clã|Polícia corrupta','Filosofia':ethics}
]
