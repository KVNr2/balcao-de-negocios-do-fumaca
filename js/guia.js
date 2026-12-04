/* ================= guia de cada página ================= */
// [o que é, o que dá para fazer, como usar]
const GUIA = {
  "p-voce": ["O resumo do seu dia no Albion, montado a partir da sua ficha.",
    "Ver de uma vez o que mais compensa fazer hoje: onde gastar o foco, o que refinar, fabricar e cozinhar, aonde ir coletar e quais builds combinam com as suas armas.",
    "Primeiro preencha a página Minha ficha (leva alguns minutos e só precisa fazer uma vez). Aqui você vê a \"Mercadoria do dia\" (o melhor uso do seu foco) e um resumo em cartões: Refino, Craft, Cozinha, Aonde ir, Builds, Coleta e Pesca. Clique num cartão para abrir o detalhe, ou em \"Mostrar tudo\" para ver tudo de uma vez. Para atualizar os preços, use o botão laranja no alto."],
  "p-ficha": ["A sua ficha de personagem, salva só no seu navegador.",
    "Digitar o seu Destiny Board: maestria e cada item de combate, craft, coleta, refino, cozinha, alquimia e fazenda. Todos os cálculos do site (custo de foco, recomendações, builds) usam esta ficha.",
    "Escreva o nome do personagem e abra cada grupo para digitar os níveis; o resumo ao lado mostra o que já está preenchido. O que você não souber, deixe em branco. Para usar em outro aparelho, copie o link da ficha e abra lá."],
  "p-refino": ["A oficina de refino: custo, venda e lucro de cada recurso refinado (barra, tecido, couro, tábua e bloco de pedra) com os preços de agora.",
    "Descobrir qual tier e encantamento dá mais lucro por unidade refinada e conferir a conta de uma fornada. Foco é o recurso do jogo que reduz o custo de fabricar; aqui o lucro já considera taxas e o foco da sua ficha.",
    "Escolha o material em cima (metal, tecido ou couro). Veja as \"Melhores combinações agora\" e a tabela colorida: verde é lucro, vermelho é prejuízo. Clique numa combinação ou numa célula para abrir a calculadora, o histórico de preço e a rota: onde comprar a matéria-prima, onde refinar e onde vender. O botão com a sacola põe o item na bag, que soma peso e valor e indica a montaria para a viagem."],
  "p-craft": ["A oficina: receita, custo e lucro de cada item que dá para fabricar.",
    "Achar o que vale a pena fabricar para vender. Cada linha mostra o item, o custo, o preço de venda e o lucro: linha verde dá lucro, vermelha dá prejuízo. A lista abre já ordenada, do maior lucro para o menor.",
    "Escolha a categoria, o tier e o encantamento (\"Todos\" mostra tudo) e como você compra e vende. Clique numa linha para abrir a conta logo abaixo dela: cada ingrediente com quantidade, cidade e preço, e o histórico. Clique no título de uma coluna para ordenar de outro jeito. Se a receita tiver muitos itens, use a barra de rolagem lateral. O botão com a sacola põe o item na bag, que soma peso e valor e indica a montaria para a viagem."],
  "p-mk": ["O comparador de mercado, com todos os itens do jogo.",
    "Ver onde cada item está mais barato e mais caro entre as cidades e quanto dá para ganhar comprando numa e vendendo na outra (coluna Diferença). A lista abre ordenada pela maior diferença: verde é ganho, amarelo é 0%.",
    "Procure pelo nome em português ou inglês, ou use os filtros de categoria, tipo, tier, encantamento, qualidade e cidade (\"Todos\" não filtra nada). Clique numa linha ou em Detalhe para abrir as ofertas de venda e compra, o resumo e o histórico de 7 ou 30 dias. Para ver mais itens, use o botão \"Consultar mais\" no fim da lista. O botão com a sacola põe o item na bag, que soma peso e valor e indica a montaria para a viagem."],
  "p-encantar": ["Vale a pena encantar uma peça ou comprar já encantada?",
    "Comparar o custo de subir a peça de nível (usando runa, alma ou relíquia) com o preço de comprar ou fabricar a peça já no nível novo. A coluna Economia é a diferença: verde quer dizer que encantar sai mais barato.",
    "Escolha a mercadoria e o tier (\"Todos\" mostra tudo). A lista abre ordenada da maior economia para a menor; passos sem preço ficam no fim. Clique numa linha para ver a conta completa: a peça de base, o material e o que custaria comprar pronta."],
  "p-cozinha": ["Lucro de comidas (Caerleon) e poções (Brecilien).",
    "Ver o que rende mais ao fabricar uma fornada com foco e o que as builds usam. Verde é lucro, vermelho é prejuízo; receitas sem preço de ingrediente ficam no fim da lista.",
    "Escolha Comidas ou Poções, quantas fornadas vai fazer e de onde vêm os ingredientes (comprar na hora, ordem de compra, produzir na ilha ou já ter). Marque \"Só o que as builds usam\" se quiser filtrar. Clique numa linha para abrir a conta logo abaixo: ingredientes, taxas, lucro por fornada e histórico de preço. Clique no nome de uma coluna para ordenar por ela e use a linha Filtrar para esconder o que não serve (lucro mínimo, lucro %, prata por foco, vendas por dia)."],
  "p-plano": ["O que fazer hoje com o seu foco, o seu dinheiro e os lotes da ilha.",
    "Saber o que produzir hoje para o foco e o dinheiro renderem mais prata, e o que fazer com os lotes da ilha: vender a colheita, criar animais ou cozinhar com o que a ilha dá.",
    "No topo, diga quanto foco e quanto dinheiro quer usar, quantos lotes tem, em quantos dias quer vender e o que entra (equipamentos, comidas e poções, refino, rega). Clique em Montar plano: sai a lista na ordem, cada linha dizendo se é com foco ou sem foco, quanto fazer, o investimento e o lucro. Embaixo, Da ilha até a venda mostra a melhor opção para os seus lotes, com o passo a passo. O foco daqui é o mesmo teto da Cozinha e da Fazenda."],
  "p-pesca": ["Onde pescar e o que fazer com cada peixe.",
    "Achar os mapas que mais rendem por fisgada para a sua vara e saber se compensa vender, picar ou cozinhar cada peixe, com os preços de agora.",
    "Escolha o tier da sua vara, a região e a água. A lista de mapas abre do que mais rende para o que menos; clique num mapa para ver tudo o que sai ali, com a chance e o valor. Embaixo, cada peixe com o melhor uso."],
  "p-fazenda": ["Quanto rende a sua ilha: plantações, ervas, animais e criação.",
    "Comparar o lucro de cada semente, de cada animal que dá leite ou ovos e de criar filhotes até adultos, com os preços de agora.",
    "Escolha o que quer ver (Plantações, Ervas, Leite e ovos ou Criação) e quantos lotes ou animais você tem, e diga de onde vêm sementes, filhotes e ração (comprar na hora, ordem de compra, plantar na ilha ou já ter). A lista abre ordenada do maior lucro para o menor; clique no nome de uma coluna para ordenar por ela e use a linha Filtrar para esconder o que não serve. A spec vem da sua ficha. O foco gasto muda de planta para planta: se o jogo mostrar outro valor, digite na linha e o site guarda."],
  "p-trab": ["Diários e trabalhadores da ilha.",
    "Ver se o diário cheio compensa contra o valor dos recursos que o seu trabalhador devolve, e quanto volta de cada item.",
    "Adicione cada trabalhador que você tem (tipo, tier, felicidade e quantidade). A lista mostra os diários que ele aceita, o que volta de cada um e o lucro; Detalhes abre item por item e o rendimento por tier."],
  "p-mercado": ["O Mercado Negro de Caerleon, que compra equipamento.",
    "Achar peças que dão lucro: fabricando para vender lá, ou comprando na cidade mais barata e revendendo. O valor mostrado é o pedido de compra atual do Mercado Negro, nunca um preço de venda. Mostra também quantas peças são vendidas ao Mercado Negro por dia. Linha verde é lucro, vermelha é prejuízo.",
    "Use os mesmos filtros do Mercado: procure pelo nome (ex.: cajado de gelo) ou escolha categoria e tipo, e depois tier, encantamento e qualidade; nesses três dá para marcar mais de um ao mesmo tempo, como T6 e T7 (o site lembra a última escolha). Com vários tipos de uma vez, ele consulta alguns primeiro e o botão \"Consultar mais tipos\" busca os outros. Escolha o modo: Fabricar e vender ou Comprar barato e revender. A lista mostra as 100 de maior lucro. Clique numa linha para ver a conta e o histórico; o botão \"Craft\" leva a peça para a aba Craft. A idade ao lado do preço mostra quão recente é a ordem. O botão com a sacola põe o item na bag, que soma peso e valor e indica a montaria para a viagem."],
  "p-rot": ["Sua rotação de craft: um craft fixo por cidade, uma cidade por visita.",
    "Planejar a semana de craft: qual cidade visitar hoje, quanto fabricar de cada item com o foco que você tem, onde vender e quais ordens de compra deixar abertas para pegar o material mais barato até a próxima visita.",
    "Escolha as cidades e quantos dias passam entre uma visita e outra. Em cada cidade, procure e ponha os itens (o site mostra primeiro os que têm bônus ali). Ao terminar o craft numa cidade, clique em Fiz a visita: o site passa a sugerir a próxima."],
  "p-compras": ["Tudo o que você precisa comprar, separado por cidade.",
    "Juntar numa lista só os materiais do Craft, Refino, Cozinha e Rotação de craft, com a quantidade, o preço e de onde veio cada um, e ir marcando o que já comprou.",
    "Nas outras páginas, abra uma receita (ou o bloco de ordens da Rotação) e clique em Pôr na lista de compras. Aqui, marque a caixa de cada material comprado. Copiar gera o texto da cidade para colar onde quiser."],
  "p-transp": ["Rotas de transporte: comprar barato numa cidade e vender mais caro em outra.",
    "Achar o que vale levar de uma cidade para outra (corações de facção, recursos refinados e matéria-prima), quanto cabe na montaria, quanto investir e quanto sobra depois das taxas.",
    "Escolha o que levar, as cidades de saída e de chegada e a sua montaria. Cada cartão mostra onde comprar, onde vender, o lucro por unidade e por viagem, e o risco do caminho. O botão da sacola põe a carga na bag para conferir o peso."],
  "p-prata": ["Uma comparação das atividades que mais rendem prata por hora.",
    "Comparar o ganho e o risco de cada atividade (corrompidas, brumas, coleta, craft e outras). A barra mostra a faixa de prata por hora; a cor mostra o risco: verde baixo, amarelo médio, vermelho alto.",
    "Use os botões Tudo, Solo, Grupo e Sem risco para ver só o que combina com o seu jeito de jogar. Passe o mouse numa linha para ver mais detalhes. São estimativas de uma tabela da comunidade: servem para comparar, não para prometer."],
  "p-portais": ["Lembretes dos portais para as Terras Ancestrais.",
    "Não perder a hora em que um portal abre ou fecha, em qualquer mapa: azul, amarelo, vermelho, preto ou de Avalon.",
    "Pesquise o mapa pelo nome, escolha o tamanho (pequeno 1 a 5, médio 5 a 7, grande 15 a 20) e digite o tempo que aparece no jogo. Se o portal já está aberto, marque Já aberto e digite quanto falta para fechar. Com o Albion Overlay aberto, o aviso aparece por cima do jogo, com som."],
  "p-avalon": ["Os mapas das Estradas de Avalon.",
    "Achar um mapa pelo nome, ver tier, recursos e dungeons, e montar a rota da sua saída com o horário em que cada portal fecha.",
    "Digite o nome (ou parte dele) e filtre por tier, tipo e recurso. A estrela salva o mapa (até 6) na Rota: escolha em quanto tempo o portal fecha e copie o texto para o grupo. As conexões entre mapas mudam toda semana e não existem nos arquivos do jogo, por isso a rota é montada por você."],
  "p-mapas": ["Onde pescar e coletar hoje.",
    "Ver os peixes mais valiosos do dia (pelo preço de agora) e os mapas com mais lagos e recursos para o seu tier.",
    "Em Onde coletar, escolha o recurso (minério, fibra, pelego, madeira ou pedra). Os mapas dizem onde o recurso existe, não onde ele está agora: nenhum site mostra isso em tempo real. Os hotspots aparecem no mapa dentro do jogo."],
  "p-builds": ["As builds mais votadas de cada tipo de conteúdo.",
    "Ver armas, peças, comida e poção de cada build, com as que combinam com a sua ficha primeiro.",
    "Em \"Pela comunidade\", escolha o tipo de conteúdo e abra uma build. Em \"Nossas\", use o segmento para ver \"Individuais\" ou \"Composições\". Vote com a seta e crie a sua em \"Criar build\": dê um nome, escolha o conteúdo e clique em cada casa para escolher a peça. Para juntar várias builds numa entrada só, clique em \"Criar composição\", dê um nome, escolha quantos jogadores vão entrar e marque cada build como principal ou opcional; na composição, \"Copiar para a party\" leva o texto com as builds na ordem. Ao salvar, ela é publicada para todos os visitantes (se a sincronização estiver ligada) ou fica salva só neste navegador. O custo para montar a build aparece em cada card: escolha a cidade e o tier e veja o valor logo abaixo do IP (média de vendas dos últimos 7 dias na cidade, ou 30 dias se não houver; cada peça usa o equivalente mais barato do tier). Para levar a build ao jogo, use \"Copiar para o Albion\" e, no Albion, abra Loadouts e cole (Colar texto). O número verde é o IP aproximado da build pela sua ficha: ele muda conforme o \"Tier das peças\" escolhido no card (T8 equivalente = tudo com a mesma força de um T8, como 8.0, 7.1 ou 6.2). Para trazer uma build do jogo, em \"Nossas\" use \"Importar do Albion\" depois de clicar em \"Copiar como texto\" no Loadouts."],
  "p-zvz": ["O que o ZvZ está usando agora.",
    "Ver, por função, as armas mais usadas nas maiores lutas recentes e as builds de cada uma no mesmo formato da aba Builds, e como cada aliança monta a sua composição.",
    "Em \"Armas e builds\", escolha a função e, se quiser, uma aliança. Clique numa arma para ver as builds dela: cada conjunto visto nas lutas vira um card com as peças, o IP pela sua ficha e o custo. Abra o card para ver o loadout, as habilidades sugeridas, o IP que os jogadores tinham na luta e use \"Copiar para o Albion\" para colar no Loadouts do jogo. Em \"Composições\", veja como todas as lutas, quem venceu e cada aliança dividem os jogadores por função; clique numa arma para abrir as builds dela."],
  "p-pvp": ["Quais builds estão ganhando em cada conteúdo de PvP.",
    "Ver o winrate das builds de Hellgate, Corrompidas, Brumas, Profundezas e Terras Antigas, com o seu IP e o custo de cada uma, e quais builds as vencem ou perdem para elas.",
    "Escolha o conteúdo e o tamanho do grupo, e a lista por build ou por jogador. Abra uma build para ver as peças, as builds fortes e fracas contra ela e o custo. A ordem \"Winrate confiável\" dá menos peso às builds com poucas lutas."],
  "p-matchup": ["Fichas das armas que você mais encontra nas Brumas e Corrompidas.",
    "Saber, antes da luta, qual é o golpe perigoso de cada arma, quando entrar nela e o que guardar para responder. Os ícones mostram as habilidades mais usadas.",
    "Procure a arma pelo nome ou role pela lista. Clique num cartão para abrir a ficha completa. Marque a caixa \"Destacar o que as minhas armas fazem bem\" para marcar as fichas em que as suas armas se dão bem."],
  "p-patch": ["O que mudou no último patch do jogo e o que mudou desde que o grupo parou de jogar.",
    "Ver rápido o que subiu e o que caiu: cada item mostra o valor de antes, o de agora e a variação em %. Cartão verde é buff, vermelho é nerf. A tabela do fim mostra, update por update, o efeito na economia de prata.",
    "Toque em \"Buffs\" ou \"Nerfs\" para filtrar, ou num item do resumo para ir direto ao cartão dele. Use esta aba para decidir que armas e atividades vale rever depois de uma atualização."],
  "p-live": ["Transmissões e salas de voz do grupo, direto no navegador, sem YouTube.",
    "Em Transmissões, assistir a quem está transmitindo o Albion, escolher qual live ver e transmitir a sua tela. Em Salas de voz, conversar por microfone e assistir juntos a uma tela compartilhada. O ponto vermelho ao lado da aba avisa que há live no ar.",
    "Para transmitir, digite /live no Discord: o bot posta o link para assistir e manda só para você o link de transmitir; a live aparece sozinha em Transmissões. Para conversar, abra Salas de voz, escreva seu nome e entre numa sala ou crie uma em Nova sala. As salas somem quando ficam vazias."],
  "p-versao": ["Qual versão do site está no ar e quando ela foi publicada.",
    "Conferir se você está usando a versão mais nova, a hora da publicação e quando cada base de dados foi atualizada.",
    "Compare o código da versão com o que foi informado. Se aparecer versão nova, use o botão para recarregar, ou atualize a página com Ctrl+F5."],
  "p-fontes": ["De onde vêm os dados do site.",
    "Conferir de onde vem cada número (preços, receitas, custo de foco, prata por hora) e abrir os sites de apoio usados.",
    "É só leitura. Clique num cartão (com a seta ↗) para abrir o site em outra aba."]
};
(function(){
  // O guia abre sozinho só na primeira visita de cada página; depois fica fechado, a não ser que a pessoa abra.
  let closed={}, seen={}; try{ closed=JSON.parse(localStorage.getItem("guiaFechado")||"{}"); seen=JSON.parse(localStorage.getItem("guiaVisto")||"{}"); }catch(e){}
  const io=("IntersectionObserver" in window)?new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ seen[e.target.dataset.p]=1; io.unobserve(e.target); try{ localStorage.setItem("guiaVisto",JSON.stringify(seen)); }catch(_){} } })):null;
  for(const [id,[que,pode,como]] of Object.entries(GUIA)){
    const panel=document.getElementById(id); if(!panel) continue;
    const d=document.createElement("details"); d.className="guide"; d.dataset.p=id; if(closed[id]===false || (!seen[id] && closed[id]!==true && !matchMedia("(max-width:700px)").matches)) d.open=true; if(io) io.observe(d);
    d.innerHTML=`<summary>Como usar esta página</summary><dl><dt>Dá para</dt><dd></dd><dt>Como usar</dt><dd></dd></dl>`;
    const dds=d.querySelectorAll("dd"); dds[0].textContent=pode; dds[1].textContent=como;
    d.addEventListener("toggle",()=>{ closed[id]=!d.open; try{ localStorage.setItem("guiaFechado",JSON.stringify(closed)); }catch(e){} });
    const asides=[...panel.querySelectorAll(":scope > p.aside")];
    if(asides.length){ const m=document.createElement("details"); m.className="more"; m.innerHTML="<summary>Mais detalhes</summary>"; asides[0].replaceWith(m); m.append(...asides); }
    const banner=panel.querySelector(":scope > .banner"); (banner||null) ? banner.after(d) : panel.prepend(d);
  }
})();
