/* ================= Tour de cada página =================
   Entrou no lugar do quadro "Como usar esta página". Cada página tem um tour curto que aponta para o próprio lugar da tela.
   - Nunca abre sozinho: a pessoa chama pelo botão "Tour desta aba", ao lado do título. Na primeira visita o botão chama a atenção.
   - Teclado: setas ou Enter para andar, Esc para sair. O foco volta para onde estava.
   - Ensina o que a aba faz: o primeiro passo diz o que dá para fazer ali (onde = null e {lista:[...]}); os outros mostram como, no controle de verdade.
     {x:1} deixa a pessoa mexer no controle destacado ("Experimente"); {prep:função} prepara a tela e devolve como desfazer; {abre:"seletor"} abre a linha para mostrar o que tem dentro e fecha ao sair do passo.
   - Passo: [onde, título, texto, extras]. "onde" é um seletor, ou uma lista (vale o primeiro que estiver na tela). Se nada estiver na tela
     (lista ainda carregando, por exemplo), o passo aparece no meio, sem destaque: a explicação não se perde.
   - Mudou uma página? Confira os passos dela aqui: tests/tour.js acusa seletor que deixou de existir.
   Armazenamento local: tour:visto (quais tours a pessoa terminou ou fechou). */
/* Craft sem tier escolhido não tem lista: o tour mostra o T6 de exemplo e devolve os filtros da pessoa quando fecha */
const tourCraftT6=()=>{ if(document.querySelector("#ofTable .of-row")||!document.querySelector("#ofRoot .of-vazio")) return null; const f=ofFiltSave(); ofFiltLoad([[6],[]]); renderOf(); return ()=>{ ofFiltLoad(f); renderOf(); }; };
const TOURS = {
  "p-inicio": [
    [null, "O que dá para fazer aqui", "", {lista:["Achar qualquer aba pela busca", "Escolher pelo assunto, como fabricar ou lutar", "Ver o que mais rende hoje", "Ver quem está nas salas de voz e quais portais estão abertos"]}],
    [".ini-busca", "Ache qualquer aba", "Escreva o que você quer fazer, como refino, portal ou build. No computador, Ctrl + K abre esta busca em qualquer aba.", {x:1}],
    [".ini-porta", "Escolha pelo assunto", "Cada quadro junta as abas de um assunto. O nome grande abre a principal, e os botões levam às outras."],
    [".ini-dia", "O melhor do dia", "O que mais rende agora com o seu foco. A conta usa a sua ficha: quanto mais você preenche, mais certa ela fica."],
    [".ini-agora", "O que está acontecendo", "Quem está nas salas de voz e quantos portais da Estrada estão abertos. Os portais aparecem só para conta liberada."],
    ["#tourBt", "Cada aba tem o seu tour", "Ficou em dúvida em alguma aba? Clique aqui e ela mostra o que dá para fazer nela."]],
  "p-voce": [
    [null, "O que dá para fazer em Para você", "", {lista:["Ver o melhor uso do seu foco hoje", "Ver num resumo o que refinar, fabricar e cozinhar", "Saber aonde ir pescar e coletar", "Achar builds que combinam com as suas armas"]}],
    [["#exampleBanner:not([hidden])", ".who-chip"], "Comece pela sua ficha", "Tudo aqui é calculado com as suas specs. Preencha Minha ficha uma vez, leva uns 5 minutos."],
    [".deal", "Mercadoria do dia", "O que mais rende com o seu foco agora: quanto dá com foco, sem foco e num dia inteiro."],
    ["#vcTiles .vc-tile", "Um cartão para cada assunto", "O cartão mostra a melhor opção. Clique nele para ver as outras e o motivo."],
    ["#vcAll", "Abra tudo de uma vez", "Mostrar tudo abre os detalhes de todos os cartões juntos."],
    ["#reload", "Preços de agora", "Os preços se atualizam sozinhos. Este botão busca de novo na hora."]],
  "p-plano": [
    [null, "O que dá para fazer no Plano do dia", "", {lista:["Receber uma lista pronta do que produzir hoje", "Respeitar o foco e o dinheiro que você tem", "Saber o que fazer com os lotes da ilha, passo a passo"]}],
    ["label:has(>#ppFoc)", "Quanto foco usar", "O plano nunca passa deste número. Ele vale também para a ilha.", {x:1}],
    ["label:has(>#ppCap)", "Quanto dinheiro investir", "É a prata que você topa deixar parada em materiais e taxas. Vazio quer dizer sem limite.", {x:1}],
    ["label:has(>#ppDias)", "Em quantos dias vender", "Menos dias dão uma lista menor e mais segura. Ao lado, Sua parte das vendas diz quanto do que o mercado vende você espera vender."],
    [".pp-cats", "O que entra na conta", "Marque só o que você topa fazer. Só o que tenho spec deixa de fora o que a sua ficha não cobre."],
    ["#ppGo", "Monte o plano", "Sai a lista na ordem: o que fazer, quanto, com foco ou sem foco, o investimento e o lucro. Na primeira vez leva perto de um minuto."],
    ["#plIlha", "Da ilha até a venda", "Com os seus lotes informados, aparece a melhor opção: vender a colheita, criar animais ou cozinhar."]],
  "p-ficha": [
    [null, "O que dá para fazer na Minha ficha", "", {lista:["Guardar as suas specs, para as contas do site ficarem suas", "Ver o que vale subir a seguir", "Usar a mesma ficha em outro aparelho"]}],
    ["#pfName", "Seu personagem", "A ficha fica salva só neste navegador."],
    ["#pfViewFicha .sheet:has(#pfCombat), #pfViewFicha details:has(#pfCombat), #pfCombat", "Preencha por grupo", "Combate, craft, coleta, refino, fazenda e cozinha. Abra o grupo e digite os níveis do seu Destiny Board. O que não souber, deixe em branco."],
    ["#pfProg", "Quanto já está pronto", "Quanto mais itens preenchidos, mais certos ficam o custo de foco e as recomendações."],
    ["#pfView", "Plano de evolução", "Na segunda parte, escolha a arma e o tipo de armadura e veja qual spec subir primeiro para ganhar mais IP com menos fama."],
    ["#p-ficha .row-ctl details", "Leve para outro aparelho", "Copie o link ou o código da ficha e abra no outro aparelho. Aqui também dá para colar um código que você recebeu."]],
  "p-mapas": [
    [null, "O que dá para fazer em Mapas", "", {lista:["Ver quais peixes valem mais hoje e onde eles saem", "Achar mapas com o recurso que você coleta", "Saber quanto vale cada unidade no seu tier"]}],
    ["#mapFish", "Os peixes de hoje", "Do mais valioso para o menos, com o preço de agora e os mapas com mais lagos daquele tipo."],
    ["#mapResSeg", "Escolha o recurso", "Minério, fibra, pelego, madeira ou pedra.", {x:1}],
    ["#mapGather", "Aonde ir coletar", "Os mapas do seu tier, com a zona e a qualidade. Eles dizem onde o recurso existe, não onde ele está neste momento."],
    ["#p-mapas .linkbtn", "Vai pescar?", "A aba Pesca mostra mapa por mapa, com o valor de cada fisgada."]],
  "p-perguntar": [
    [null, "O que dá para fazer em Perguntar", "", {lista:["Tirar dúvidas do jogo em português", "Saber receitas, quem dropa um item e o que uma habilidade faz", "Perguntar o que mudou no último patch"]}],
    ["#pgQ", "Escreva como falaria com um amigo", "Diga o nome do item ou do monstro, e o tier quando importar, como T6 ou 6.1.", {x:1}],
    ["#pgEx", "Sem ideia?", "Clique num destes exemplos para ver como a resposta vem."],
    ["#pgForm", "Confira antes de confiar", "Embaixo da resposta aparecem as fichas do jogo que foram usadas. A IA não sabe preços nem lucro: para isso, use Craft e Mercado. Não escreva dados pessoais."]],
  "p-refino": [
    [null, "O que dá para fazer no Refino", "", {lista:["Achar o recurso que dá mais lucro para refinar", "Saber onde comprar, onde refinar e onde vender", "Ver quantas unidades o seu foco cobre", "Simular uma fornada com os seus números"]}],
    ["#ofRoot .of-g:has(#ofCat)", "Escolha o recurso", "Barra, tecido, couro, tábua ou bloco de pedra. Também dá para escrever o nome.", {x:1}],
    ["#ofRoot .of-card:has(#ofQty)", "Quanto foco gastar", "Cada linha passa a mostrar quantas unidades esse foco refina e o lucro delas."],
    ["#ofCityCard", "Onde comprar e onde vender", "No automático, o site escolhe a cidade que deixa mais prata. Abra para fixar as suas."],
    [["#ofTable .of-row", "#ofNote"], "Leia uma linha", "Verde dá lucro. A linha mostra o custo, a venda, a cidade com bônus de refino e onde comprar a matéria-prima. Clique para abrir a conta inteira."],
    ["#heatTop", "Melhores combinações agora", "Os cinco refinos que mais rendem no material escolhido, um clique para abrir."],
    ["#calcTitle", "Calculadora", "Mude preço, quantidade, taxa e foco para conferir a sua fornada antes de gastar."]],
  "p-craft": [
    [null, "O que dá para fazer no Craft", "", {lista:["Achar a peça que dá mais lucro para fabricar agora", "Ver a conta inteira, com cada material e a cidade onde comprar", "Comparar fabricar com foco e sem foco", "Mandar os materiais para a lista de compras"]}],
    ["#ofRoot .of-g:has(#ofCat)", "Escolha o que fabricar", "Comece por uma categoria ou escreva o nome da peça. Só favoritos mostra as que você marcou com a estrela.", {x:1}],
    ["#ofRoot .of-g:has(#ofTier)", "Tier, encantamento e qualidade", "Dá para marcar mais de um tier. Em Item encantado, o site compara fabricar já encantado com fabricar .0 e encantar, e usa o mais barato.", {prep:tourCraftT6}],
    [".of-card:has(#ofQty)", "Quantas receitas", "O número vale para a lista inteira. Material de N conta as receitas que você paga. N peças finais conta as peças que você quer ter no fim."],
    ["#ofCityCard", "Onde comprar e onde vender", "No automático, o site escolhe a cidade que deixa mais prata. Abra para fixar as suas. Logo abaixo, em Estratégia, você diz se compra na hora ou por ordem."],
    [".of-card:has(#ofRRv)", "A conta com os seus números", "Taxa da estação, retorno, Premium e foco mudam o lucro. O custo de foco vem das specs da Minha ficha."],
    [".of-sortw", "Ordene e esconda o que não serve", "Lucro, lucro %, vendas por dia ou ganho por foco. Em Filtrar, some o que lucra pouco ou quase não vende."],
    [["#ofTable .of-row", "#ofNote"], "Leia uma linha", "Verde dá lucro, vermelha dá prejuízo. A linha mostra o custo, a venda, quantas saem por dia e a cidade de cada material. Sem tier escolhido, o tour mostra o T6 de exemplo.", {prep:tourCraftT6}],
    [["#ofTable .of-row.open + .of-drow", "#ofTable .of-row", "#ofNote"], "Abra a conta da peça", "Clique numa linha e ela abre assim: preço e cidade de cada material, as taxas, o lucro total e a diferença entre usar foco ou não.", {prep:tourCraftT6, abre:"#ofTable .of-row"}],
    [["#ofTable .of-row.open + .of-drow div:has(> button.ghost)", "#ofTable .of-row", "#ofNote"], "Leve o plano com você", "Ponha os materiais na lista de compras, já separados por cidade, ou na bag, que soma o peso e diz qual montaria aguenta.", {prep:tourCraftT6, abre:"#ofTable .of-row"}]],
  "p-rot": [
    [null, "O que dá para fazer na Rotação de craft", "", {lista:["Fixar um craft por cidade e visitar uma cidade por vez", "Saber quanto fabricar com o foco que você tem", "Deixar as ordens de compra certas até a próxima visita"]}],
    ["label:has(>#rotCidades)", "Escolha as cidades", "São as que você visita na sua volta. Ao lado, diga quantos dias passam entre uma visita e outra e quanto dinheiro tem."],
    ["#rotCid > *", "Ponha os itens de cada cidade", "Escreva o item, como espada larga t6.1, ou abra Sugestões de craft. Com a caixa marcada, só aparecem os que têm bônus ali."],
    ["label:has(>#rotMinPct)", "Só o que vale a pena", "Lucro mínimo, vendas por dia e em quantos dias vender. O que não passa fica fora do plano."],
    ["#rotHoje", "A visita de hoje", "Com os itens escolhidos, aqui aparece a cidade de hoje, quanto fabricar com o seu foco e onde vender."],
    ["#rotOrd", "Materiais para comprar", "As ordens de compra para deixar abertas até a próxima visita. Dá para mandar tudo para a Lista de compras."],
    ["#rotHoje", "Terminou na cidade?", "Clique em Fiz a visita, e o site passa a mostrar a próxima cidade."]],
  "p-encantar": [
    [null, "O que dá para fazer em Encantar", "", {lista:["Saber se vale encantar a peça ou comprar já encantada", "Comparar runa, alma e relíquia com os preços de agora", "Achar as peças em que encantar economiza mais"]}],
    ["label:has(>#enGroup)", "Escolha a mercadoria", "Uma família de peças, como Espadas, ou todas.", {x:1}],
    ["#enTier", "E o tier", "Todos mostra tudo de uma vez.", {x:1}],
    [["#enTable tbody tr", "#enNote"], "Leia uma linha", "Passo é a subida, como .1 para .2. Custo final é a peça de base mais o material."],
    [["#enTable th:nth-last-child(1)", "#enNote"], "Economia", "Verde: encantar sai mais barato do que ter a peça pronta. Vermelho: compre ou fabrique já encantada. A lista começa pela maior economia."],
    [["#enTable tbody tr", "#enNote"], "Veja a conta", "Clique numa linha para ver o preço da peça de base, do material e da peça pronta."]],
  "p-cozinha": [
    [null, "O que dá para fazer na Cozinha", "", {lista:["Achar a comida ou poção que mais rende por fornada", "Fazer a conta com o que a sua ilha produz", "Ver o que as builds usam, que é o que mais vende"]}],
    ["#p-cozinha .seg.big", "Comidas ou poções", "Comidas têm bônus em Caerleon e poções em Brecilien.", {x:1}],
    ["#ckEnc", "Encantamento", "Dá para ligar mais de um nível ao mesmo tempo."],
    ["label:has(>#ckN)", "Quantas fornadas", "Se você tem ilha, diga os lotes e marque Fornadas pelo máximo dos lotes: o site calcula sozinho."],
    [["#p-cozinha .seg:has(> [data-src])", "label:has(>#ckN)"], "De onde vêm os ingredientes", "Compro na hora, Ordem de compra, Produzo na ilha ou Já tenho. Ao abrir uma receita, dá para mudar ingrediente por ingrediente."],
    ["#ckSum", "O que mais rende", "A melhor opção com as suas escolhas, já sem ingredientes, taxa da estação e taxas de venda."],
    [["#ckTable tbody tr", "#ckNote"], "Compare e abra a conta", "Clique numa linha para ver ingredientes, taxas e histórico. Clique no título de uma coluna para ordenar por ela."],
    ["#ckFil", "Esconda o que não serve", "Lucro mínimo, lucro em %, prata por foco e vendas por dia."]],
  "p-fazenda": [
    [null, "O que dá para fazer em Ilha e fazenda", "", {lista:["Achar o que mais rende nos seus lotes", "Comparar plantas, ervas, leite, ovos e criação", "Ver se vale gastar foco para regar"]}],
    ["#p-fazenda .seg.big", "O que a ilha vai dar", "Plantações, ervas, leite e ovos ou criação de animais.", {x:1}],
    ["label:has(>#fzPlots)", "Seus lotes", "Diga quantos lotes ou animais você tem.", {x:1}],
    ["label:has(#fzFocus)", "Com foco ou sem foco", "Marque para ver a conta regando ou cuidando com foco. O teto ao lado trava quanto gastar."],
    ["#fzSum", "O que mais rende", "A melhor opção por colheita, já sem as sementes e as taxas."],
    [["#fzTable tbody tr", "#fzNote"], "Compare todas", "Clique numa linha para ver as sementes que voltam, o foco e a conta com e sem regar."],
    ["#fzFil", "Esconda o que não serve", "Lucro mínimo, prata por foco e vendas por dia."]],
  "p-pesca": [
    [null, "O que dá para fazer na Pesca", "", {lista:["Achar o mapa que mais rende para a sua vara", "Ver quanto a roupa, a comida e a isca mudam o ganho", "Saber se vale vender, picar ou cozinhar cada peixe"]}],
    ["label:has(>#pcRod)", "Sua vara", "O tier decide em quais mapas você pesca. Ao lado, escolha a região e a água.", {x:1}],
    ["label:has(>#pcGear)", "Equipamento", "Roupa, comida e isca aumentam os peixes por hora. Mude e veja a frase de baixo mudar junto."],
    ["#pcSum", "O que mais rende", "O melhor mapa para você, com a prata por hora e por fisgada."],
    [["#pcZTable tbody tr", "#pcNote"], "Mapas, do melhor para o pior", "Clique num mapa para ver tudo o que sai ali, com a chance e o valor de cada peixe."],
    [["#pcFTable tbody tr", "#p-pesca .pc-live"], "O que fazer com cada peixe", "Quanto vale vendendo, picado ou no prato, com os preços de agora."]],
  "p-trab": [
    [null, "O que dá para fazer em Trabalhadores", "", {lista:["Ver se o diário cheio compensa", "Saber o que cada trabalhador devolve", "Comparar comprar o diário direto ou por ordem"]}],
    ["#p-trab .wk-add", "Adicione os seus", "Tipo, tier, felicidade e quantidade. Se o jogo mostra o rendimento em %, pode usar ele no lugar da felicidade.", {x:1}],
    ["#wkBuy", "Como você compra o diário", "Direto paga o preço da hora. Por ordem costuma sair mais barato, mas demora."],
    [["#wkTable tbody tr", "#wkStatus"], "Lucro de cada diário", "É o valor do que volta menos o preço do diário cheio. Detalhes abre item por item."],
    [["#p-trab .cols", "#wkStatus"], "Como ler", "Aqui ficam as regras de felicidade e rendimento."]],
  "p-mk": [
    [null, "O que dá para fazer no Mercado", "", {lista:["Comparar o preço de qualquer item do jogo nas sete cidades", "Achar onde comprar barato e onde vender caro", "Ver as ofertas de venda e de compra e o histórico de preço", "Montar uma carga e conferir o peso"]}],
    ["label:has(>#mkFind)", "Procure um item", "Escreva o nome em português ou em inglês. Experimente com: bolsa.", {x:1}],
    ["label:has(>#mkCat)", "Ou navegue pelas categorias", "Escolha a categoria, depois o tipo e o tier. Mais filtros guarda encantamento, qualidade e cidade."],
    [["#mkTable tbody tr", "#mkNote"], "Compare as cidades", "Cada linha é um item, com o preço de cada cidade. O menor fica em verde e o maior em âmbar."],
    [["#mkTable th[aria-sort]:not([aria-sort=none])", "#mkTable thead", "#mkNote"], "A coluna que mostra o ganho", "Diferença é quanto sobra entre a cidade mais barata e a mais cara, antes das taxas. Clique no título de uma coluna para ordenar por ela."],
    [["#mkTable tbody tr .bm-det, #mkTable tbody tr td:nth-last-child(1)", "#mkNote"], "Veja ofertas, histórico e peso", "Clique na linha para abrir as ofertas de cada cidade e o gráfico de 7 ou 30 dias. A sacola põe o item na bag, que soma peso e valor."]],
  "p-mercado": [
    [null, "O que dá para fazer no Mercado Negro", "", {lista:["Achar peças que o Mercado Negro de Caerleon paga bem", "Escolher entre fabricar ou comprar barato e revender", "Ver quantas peças ele compra por dia"]}],
    ["label:has(>#bmFind)", "Procure uma peça", "Pelo nome, como cajado de gelo. Ou use a categoria, o tipo e o tier ao lado.", {x:1}],
    ["#p-mercado .row-ctl > .seg", "Fabricar ou revender", "Fabricar e vender usa os seus materiais e o seu foco. Comprar barato e revender usa o preço da cidade mais barata."],
    [["#bmTable thead", "#bmNote"], "Pedido e idade", "Pedido é quanto o Mercado Negro paga agora, com o tempo desde que o preço foi visto. Quanto mais novo, mais confiável."],
    [["#bmTable tbody tr", "#bmNote"], "As 100 de maior lucro", "Verde é lucro. Clique numa linha para ver a conta, as vendas por dia e o histórico. O botão Craft leva a peça para a aba Craft."],
    ["#p-mercado details.more:last-of-type", "Como ler a tabela", "As regras de qualidade e de cor ficam explicadas aqui."]],
  "p-transp": [
    [null, "O que dá para fazer no Transporte", "", {lista:["Achar o que comprar numa cidade e vender em outra", "Saber quanto cabe na sua montaria", "Ver o lucro da viagem já sem as taxas", "Acompanhar o preço dos corações de facção"]}],
    ["#trGrp", "O que levar", "Corações de facção, refinados, matéria-prima ou tudo.", {x:1}],
    ["label:has(>#trDe)", "De onde para onde", "Escolha uma ou mais cidades de saída e de chegada. Todas compara todos os caminhos."],
    ["label:has(>#trMount)", "Montaria e dinheiro", "A montaria decide quanto peso cabe. Ao lado, diga quanto dinheiro vai na carga e em quantos dias quer vender."],
    ["label:has(>#trSeguro)", "Só rotas seguras", "Deixa Caerleon e Brecilien de fora."],
    [["#trHearts", "#trNote"], "Corações de facção agora", "O menor anúncio em cada cidade: verde é onde está mais barato e dourado onde está mais caro."],
    [["#trList > *", "#trNote"], "Cada cartão é uma viagem", "Onde comprar, onde vender, o lucro por unidade e por viagem e o risco. A sacola põe a carga na bag."]],
  "p-compras": [
    [null, "O que dá para fazer na Lista de compras", "", {lista:["Juntar os materiais de várias receitas numa lista só", "Ver o que comprar em cada cidade e por quanto", "Marcar o que já comprou e copiar a lista"]}],
    [["#t-craft", "nav.tabs"], "Como pôr itens aqui", "No Craft, no Refino, na Cozinha ou na Rotação, abra uma receita e clique em Pôr na lista de compras."],
    ["#lcBox", "Separada por cidade", "Cada material aparece com a quantidade, o preço e de qual receita ele veio."],
    [["#lcBox input[type=checkbox]", "#lcBox"], "Marque e copie", "Marque a caixa do que já comprou. Copiar leva a lista da cidade para colar onde quiser."]],
  "p-prata": [
    [null, "O que dá para fazer em Onde está a prata", "", {lista:["Comparar quanto cada atividade rende por hora", "Ver o risco de cada uma", "Escolher pelo seu jeito de jogar"]}],
    ["#p-prata .seg", "Do seu jeito", "Solo, em grupo ou sem risco.", {x:1}],
    ["#rows > *", "Leia a barra", "Ela mostra a faixa de prata por hora, do mínimo ao máximo. A cor é o risco: verde baixo, amarelo médio, vermelho alto."],
    ["#p-prata .cols", "Antes de sair", "As regras de risco. Os valores são estimativas da comunidade, bons para comparar e não para prometer."]],
  "p-avalon": [
    [null, "O que dá para fazer em Avalon", "", {lista:["Achar um mapa da Estrada pelo nome", "Ver recursos, baús e dungeons de cada mapa", "Montar a rota da sua saída e mandar para o grupo"]}],
    ["#avQ", "Ache um mapa", "Digite o nome ou só uma parte dele.", {x:1}],
    ["#p-avalon .av-filters", "Ou filtre pelo que procura", "Tier, tipo, recurso, baús, dungeons e portal da Brecilien."],
    [["#avList > *", "#avList"], "Leia o cartão", "O desenho do mapa, quantos pontos de cada recurso ele tem e os baús. Clique para ampliar."],
    ["#avList .av-star", "Salve na rota", "A estrela guarda até 6 mapas."],
    [["#avSaved", "#avOut"], "Sua rota", "Diga em quanto tempo cada portal fecha e copie o texto para o grupo. Para os portais abertos agora, use a aba Rede."]],
  "p-rede": [
    [null, "O que dá para fazer na Rede", "", {lista:["Ver quais portais da Estrada estão abertos agora", "Saber quanto tempo falta para cada um fechar", "Achar o caminho a pé até a cidade mais perto"]}],
    ["#rdBox", "Leia o desenho", "Cada figura é um mapa, com o tier no meio. Cada linha é um portal aberto, e a etiqueta em cima dela é o tempo que falta para fechar."],
    [".rd-leg", "As cores dizem quanto tempo resta", "Azul tem folga, amarela tem menos de 3 horas e vermelha menos de 1. A cinza foi atravessada, mas ninguém leu o tempo ainda. A tracejada é o caminho a pé."],
    ["#rdBusca", "Ache um mapa", "Escreva o nome ou o número e aperte Enter: o desenho vai até ele.", {x:1}],
    ["#p-rede .rd-bar", "Ande pelo desenho", "Arraste para andar e use a roda do mouse ou dois dedos para aproximar. Segure um mapa para mudar ele de lugar. Rearrumar desfaz."],
    ["#rdSt", "De onde vêm os portais", "Quem joga com o Albion Overlay aberto grava o portal ao atravessar. Aqui a página se atualiza a cada 30 segundos."]],
  "p-portais": [
    [null, "O que dá para fazer em Portais", "", {lista:["Criar um lembrete para a hora em que o portal abre ou fecha", "Usar em qualquer mapa: azul, amarelo, vermelho, preto ou de Avalon", "Ser avisado por cima do jogo, com o Albion Overlay"]}],
    ["#ptQ", "Qual mapa?", "Pesquise pelo nome. A zona ao lado ajuda a filtrar.", {x:1}],
    ["#ptTam", "Tamanho do portal", "Pequeno, médio ou grande, pelo número de jogadores."],
    ["#ptAb", "Vai abrir ou já abriu?", "Escolha a situação e digite o tempo que aparece no jogo: quanto falta para abrir ou para fechar."],
    ["#ptAvis", "Quando avisar", "Na hora ou alguns minutos antes."],
    ["#ptAdd", "Salve", "O lembrete entra na lista de baixo. O aviso aparece nesta página ou, com o Albion Overlay aberto, por cima do jogo, com som."]],
  "p-builds": [
    [null, "O que dá para fazer em Builds", "", {lista:["Ver as builds mais votadas de cada conteúdo", "Saber o custo e o IP com a sua ficha", "Copiar a build direto para o Albion", "Criar builds e composições da guilda"]}],
    ["#bSrc", "Da comunidade ou nossas", "Pela comunidade traz as mais votadas. Nossas mostra as que a guilda criou."],
    ["#bView", "Uma build ou o grupo todo", "Individuais mostra uma por vez. Composições junta as builds de uma party."],
    ["#bFilters", "Escolha o conteúdo e a arma", "Dá para marcar mais de um. Também dá para ver só as linhas de arma em que você tem spec."],
    [["#bList .bcard", "#bCount"], "Leia o cartão", "As peças, a comida, a poção, os votos e o IP aproximado com a sua ficha."],
    [["#bList .bc-tog", "#bCount"], "Abra os detalhes", "Habilidades, custo na cidade e no tier que você escolher, e Copiar para o Albion: no jogo, abra Loadouts e cole."],
    ["#bSrc", "Crie a sua", "Em Nossas, use Criar build e clique em cada casa para escolher a peça. Ao salvar, o grupo vê e pode votar."]],
  "p-zvz": [
    [null, "O que dá para fazer em Build ZvZ", "", {lista:["Ver as armas mais usadas nas maiores lutas recentes", "Abrir as builds de cada arma", "Ver como cada aliança monta a composição"]}],
    ["#zView", "Armas ou composições", "Armas e builds mostra peça por peça. Composições mostra como cada lado divide os jogadores por função."],
    ["#zRoles", "Escolha a função", "Tank, curandeiro, suporte, dano à distância ou corpo a corpo.", {x:1}],
    ["label:has(>#zAli)", "Uma aliança só", "Escolha uma aliança para ver o que ela usou."],
    [["#zList > *", "#zCount"], "Leia o cartão", "Quantos jogadores usaram a arma e quantos estavam em quem venceu. O botão abre as builds, com IP, custo e Copiar para o Albion."],
    ["#zNote", "De onde vem", "Das maiores lutas recentes. A data de atualização fica aqui."]],
  "p-pvp": [
    [null, "O que dá para fazer em PVP", "", {lista:["Ver quais builds ganham mais em cada conteúdo", "Saber contra quais builds cada uma é forte ou fraca", "Ver o custo e o IP com a sua ficha"]}],
    ["#pvCont", "Qual conteúdo?", "Hellgate, Corrompidas, Brumas, Profundezas ou Terras Antigas."],
    ["#pvFilters .seg", "Tamanho do grupo", "E, logo abaixo, se a lista é por build, por composição ou por jogador."],
    ["#pvSort", "A ordem importa", "Winrate confiável dá menos peso às builds com poucas lutas."],
    ["#pvList .pv-arm", "Tier list de armas", "Abra para ver as armas de S a C neste conteúdo."],
    [["#pvList .bcard", "#pvCount"], "Abra uma build", "Ver detalhes mostra as peças, o custo e contra quais builds ela ganha ou perde."]],
  "p-matchup": [
    [null, "O que dá para fazer em Matchups", "", {lista:["Saber o golpe perigoso de cada arma antes da luta", "Ver a hora certa de entrar", "Destacar as lutas boas para as suas armas"]}],
    ["#muFind", "Contra qual arma?", "Procure pelo nome.", {x:1}],
    ["#muCards > *", "Leia a ficha", "Os ícones são as habilidades mais usadas. O perigo diz o que evitar, e Quando entrar diz a hora de atacar."],
    ["#muCards > *", "Ficha completa", "Clique no cartão para ver o que guardar para responder."],
    ["label:has(>#muMine)", "Suas armas em destaque", "Marca as fichas em que as armas da sua ficha se dão bem."]],
  "p-live": [
    [null, "O que dá para fazer na Live", "", {lista:["Conversar por voz com até 6 pessoas por sala", "Escrever no chat da sala", "Transmitir a sua tela com som", "Fazer uma sala privada, só com convite"]}],
    [".dz-eu", "Seu nome e avatar", "É assim que os outros veem você. Clique na figura para trocar."],
    [["#vzVazio:not([hidden]) .dz-criar", "#vzMais"], "Crie uma sala", "Dê um nome e entre. Sala privada fica fora da lista e só entra quem tem o convite."],
    [["#vzVazio:not([hidden]) .dz-abertas", "#vzCanais"], "Ou entre numa aberta", "Clique na sala para conversar. A sala some quando fica vazia."],
    [["#vzOn:not([hidden]) .dz-ctl", "#vzVazio"], "Os controles", "Dentro da sala: microfone, áudio, transmitir a tela, convidar por link e sair. Uma pessoa transmite por vez."],
    [["#vzChat:not([hidden])", "#vzVazio"], "Chat da sala", "Cada sala tem o seu, bom para quem está sem microfone. Ele aparece para conta liberada, e as mensagens são apagadas quando a sala fecha."],
    [["#vzOn:not([hidden]) .dz-ctl", "#vzDica"], "Continue ouvindo", "Pode abrir outra aba do site: a conversa segue, e uma barrinha embaixo mostra a sala e as mensagens novas."]],
  "p-patch": [
    [null, "O que dá para fazer em Patch", "", {lista:["Ver o que mudou na última atualização do jogo", "Saber se a sua arma ficou mais forte ou mais fraca", "Conferir os números de antes e de agora"]}],
    ["#patchBox .pt-chips", "Filtre", "Buffs, nerfs, conteúdo novo ou correções."],
    ["#pt-glance", "Sua arma foi mexida?", "Todos os itens que mudaram. Clique num deles para ir direto aos números."],
    ["#pt-0", "Antes e agora", "Cada cartão mostra o valor antigo, o novo e a variação. Verde é buff e vermelho é nerf."]],
  "p-fontes": [
    [null, "O que dá para fazer em Fontes", "", {lista:["Ver de onde vem cada número do site", "Abrir os sites que ele usa de apoio"]}],
    ["#p-fontes .links", "Sites de apoio", "Clique num cartão para abrir o site em outra guia."],
    ["#p-fontes .block", "De onde vem cada número", "Preços, receitas, custo de foco e prata por hora."]],
  "p-versao": [
    [null, "O que dá para fazer em Versão", "", {lista:["Conferir se você está na versão mais nova", "Ler o que mudou no site e no Albion Overlay", "Ver quando cada base de dados foi atualizada"]}],
    ["#vBox .v-hero", "Versão no ar", "O código e a hora da publicação. Se sair uma mais nova, aparece um botão para recarregar."],
    ["#vBox .v-todas", "O que mudou", "A lista de todas as atualizações."],
    ["#vBox .v-grid", "Idade dos dados", "Quando cada base foi atualizada pela última vez."]],
  "p-bug": [
    [null, "O que dá para fazer em Relatar um bug", "", {lista:["Avisar de um problema no site, no overlay ou no bot", "Mandar um print junto", "Acompanhar se já foi resolvido"]}],
    ["#bgArea", "Onde aconteceu", "Site, overlay, bot, preços e assim por diante."],
    ["#p-bug .seg", "Quanto atrapalha", "Ajuda a decidir o que arrumar primeiro."],
    ["#bgDes", "Conte o que viu", "Um título curto e o que houve. Em Mais detalhes, os passos para repetir ajudam muito."],
    ["#p-bug .bg-solta", "Mande um print", "Escolha, arraste ou cole com Ctrl + V. Confira se não aparece nada particular."],
    [["#bgMeus > *", "#p-bug .bg-pe"], "Acompanhe", "Os relatos enviados aparecem embaixo, com a situação de cada um."]]
};
(function(){
  "use strict";
  const LS="tour:visto";
  let visto={}; try{ visto=JSON.parse(localStorage.getItem(LS)||"{}")||{}; }catch(e){}
  const marca=p=>{ visto[p]=1; try{ localStorage.setItem(LS,JSON.stringify(visto)); }catch(e){} pinta(); document.dispatchEvent(new CustomEvent("tour",{detail:p})); };
  const calmo=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
  const FECHADO="details:not([open]),.gav:not(.gav-aberta) > .gav-x";   // recolhidos: no celular os filtros ficam numa gaveta (js/ui.js)
  const naTela=e=>{ if(!e) return false; const r=e.getBoundingClientRect(); return r.width>4&&r.height>4; };
  const acha=s=>{ for(const q of [].concat(s)){ let e=null; try{ e=[...document.querySelectorAll(q)].find(x=>naTela(x)||x.closest(FECHADO)); }catch(x){} if(e) return e; } return null; };
  const pagina=()=>{ const p=document.querySelector(".leaves > section.panel:not([hidden])"); return p?p.id:""; };

  /* ---- botão ao lado do título ---- */
  const bt=document.getElementById("tourBt"); if(!bt) return; bt.addEventListener("click",()=>abre(pagina()));
  function pinta(){ const p=pagina(), t=TOURS[p]; bt.hidden=!t; if(!t) return; const novo=!visto[p]; bt.classList.toggle("novo",novo);
    bt.querySelector("span").textContent=p==="p-inicio"?"Conhecer o site":"Tour desta aba"; bt.title=t.length+" passos curtos"; }

  /* ---- o tour ---- */
  let st=null;
  function abre(p){
    const passos=TOURS[p]; if(!passos||st) return;
    const raiz=document.createElement("div"); raiz.className="tour"; raiz.setAttribute("role","dialog"); raiz.setAttribute("aria-modal","true"); raiz.setAttribute("aria-labelledby","tourT"); raiz.setAttribute("aria-describedby","tourX");
    raiz.innerHTML='<div class="tour-bl"></div><div class="tour-foco" aria-hidden="true"></div><div class="tour-c" tabindex="-1"><div class="tour-h"><span class="tour-n"></span><button type="button" class="tour-x" aria-label="Sair do tour">×</button></div><div class="tour-t" id="tourT" role="heading" aria-level="2"></div><p id="tourX"></p><ul class="tour-l" hidden></ul><span class="tour-e" hidden>Experimente agora</span><div class="tour-p"><span class="tour-pts" aria-hidden="true"></span><button type="button" class="tour-v">Voltar</button><button type="button" class="tour-s"></button></div></div>';
    const q=s=>raiz.querySelector(s);
    st={p,passos,i:0,raiz,foco:q(".tour-foco"),c:q(".tour-c"),antes:document.activeElement,alvo:null,abertos:[],y:scrollY};
    q(".tour-pts").append(...passos.map(()=>document.createElement("i")));
    q(".tour-x").onclick=fecha; q(".tour-v").onclick=()=>vai(st.i-1); q(".tour-s").onclick=()=>vai(st.i+1);
    document.body.append(raiz); document.documentElement.classList.add("com-tour");
    document.addEventListener("keydown",tecla,true); addEventListener("resize",poe); addEventListener("scroll",poe,true); st.t=setInterval(confere,250);
    vai(0);
  }
  function fecha(){ if(!st) return; const s=st; st=null; clearInterval(s.t); if(s.linha) fechaLinha(s.linha); if(s.desfaz) s.desfaz(); document.removeEventListener("keydown",tecla,true); removeEventListener("resize",poe); removeEventListener("scroll",poe,true);
    s.raiz.remove(); s.abertos.forEach(f=>f()); document.documentElement.classList.remove("com-tour"); marca(s.p); scrollTo({top:s.y,behavior:calmo()?"auto":"smooth"});
    const f=s.antes; if(f&&f.isConnected&&f!==document.body) f.focus({preventScroll:true}); }
  function tecla(e){ if(!st) return; const k=e.key, op=st.passos[st.i][3]||{};
    if([...document.querySelectorAll("dialog[open]")].length) return;               // janela aberta por cima do tour: o teclado é dela
    if(op.x&&st.alvo&&st.alvo.contains(document.activeElement)&&k!=="Escape"&&k!=="Tab") return;   // está experimentando o campo
    if(k==="Escape"){ e.preventDefault(); e.stopPropagation(); fecha(); }
    else if(k==="ArrowRight"){ e.preventDefault(); e.stopPropagation(); vai(st.i+1); }
    else if(k==="ArrowLeft"){ e.preventDefault(); e.stopPropagation(); vai(st.i-1); }
    else if(k==="Tab"){ const f=[...st.c.querySelectorAll("button:not([hidden])"),...(op.x&&st.alvo?[st.alvo,...st.alvo.querySelectorAll("input,select,button")].filter(x=>x.matches("input,select,button")&&naTela(x)):[])], i=f.indexOf(document.activeElement); e.preventDefault(); f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus(); } }
  function vai(i){
    if(!st) return; if(i<0) return; if(i>=st.passos.length){ fecha(); return; }
    if(st.linha){ const l=st.linha; st.linha=null; if(!((st.passos[i][3]||{}).abre)) fechaLinha(l); else st.linha=l; }
    st.i=i; const [onde,tit,tx,op={}]=st.passos[i], q=s=>st.raiz.querySelector(s), ult=i===st.passos.length-1;
    q(".tour-n").textContent=(i+1)+" de "+st.passos.length; q("#tourT").textContent=tit; q("#tourX").textContent=tx; q("#tourX").hidden=!tx;
    { const l=q(".tour-l"); l.hidden=!op.lista; l.textContent=""; (op.lista||[]).forEach(t=>{ const li=document.createElement("li"); li.textContent=t; l.append(li); }); q(".tour-e").hidden=!op.x; }
    if(op.prep&&!st.desfaz) st.desfaz=op.prep();
    abreLinha(op);
    q(".tour-v").hidden=i===0; q(".tour-s").textContent=ult?"Concluir":op.lista?"Começar":"Próximo"; q(".tour-pts").querySelectorAll("i").forEach((x,k)=>x.classList.toggle("on",k===i));
    const e=st.alvo=onde?acha(onde):null;
    if(e){ for(let d=e.closest(FECHADO);d;d=e.closest(FECHADO)){ if(d.matches("details")){ d.open=true; st.abertos.push(()=>{ d.open=false; }); } else { const g=d.closest(".gav"), b=g.querySelector(".gav-btn"); b.click(); st.abertos.push(()=>{ if(g.classList.contains("gav-aberta")) b.click(); }); } }
      rola(e,true); }
    st.desde=Date.now();
    poe(); q(".tour-s").focus({preventScroll:true});
  }
  function abreLinha(op){ if(!op.abre||st.linha) return; const l=acha(op.abre); if(l&&!l.classList.contains("open")){ l.click(); st.linha=op.abre; } }
  function fechaLinha(sel){ const l=document.querySelector([].concat(sel)[0]+".open"); if(l) l.click(); }
  function rola(e,suave){
    const fixo=e.closest(".ledger-book,.vip-top"); if(fixo&&getComputedStyle(fixo).position==="sticky") return;
    for(let c=e.parentElement;c&&c!==document.body;c=c.parentElement){ const o=getComputedStyle(c).overflowY; if((o==="auto"||o==="scroll")&&c.scrollHeight>c.clientHeight+4){ const a=e.getBoundingClientRect(), b=c.getBoundingClientRect(); c.scrollTop+=a.top-b.top-Math.max(12,(b.height-a.height)/2); } if(c.scrollWidth>c.clientWidth+4&&getComputedStyle(c).overflowX!=="visible"){ const a=e.getBoundingClientRect(), b=c.getBoundingClientRect(); if(a.width<b.width&&(a.left<b.left||a.right>b.right)) c.scrollLeft+=a.left-b.left-(b.width-a.width)/2; } }   // coluna com rolagem própria
    const r=e.getBoundingClientRect(), vh=innerHeight, cel=innerWidth<=700, topo=cel?70:90, alto=Math.min(r.height,vh*.45), sobra=vh-(cel?st.c.offsetHeight+30:0);
    const d=r.top-Math.max(topo,(sobra-alto)/2-(cel?0:60));
    scrollTo({top:Math.max(0,scrollY+d),behavior:suave&&!calmo()&&Math.abs(d)<vh*1.5?"smooth":"auto"}); // longe demais: vai direto, sem passear pela página
  }
  /* se a página mudou de altura no meio do caminho e o alvo ficou fora da tela, vai até ele de novo */
  function confere(){ if(!st) return; abreLinha(st.passos[st.i][3]||{}); poe(); const e=st&&st.alvo; if(!e||Date.now()-st.desde<900||st.refez===st.i) return;
    const r=e.getBoundingClientRect(); if(r.bottom<60||r.top>innerHeight-60||(r.top<(innerWidth<=700?50:80)&&scrollY>0&&!e.closest(".vip-top,.ledger-book"))){ st.refez=st.i; rola(e,false); poe(); } }
  function poe(){
    if(!st) return; const onde=st.passos[st.i][0]; if(onde&&(!st.alvo||!st.alvo.isConnected||!naTela(st.alvo)||st.alvo.closest&&[].concat(onde).length>1&&!st.alvo.matches([].concat(onde)[0]))) st.alvo=acha(onde); // a lista pode ter sido redesenhada
    const {foco,c}=st, e=naTela(st.alvo)?st.alvo:null, W=innerWidth, H=innerHeight, cel=W<=700;
    st.raiz.classList.toggle("sem-alvo",!e);
    const bl=st.raiz.querySelector(".tour-bl"), solto=!!(e&&(st.passos[st.i][3]||{}).x);
    if(!solto) bl.style.clipPath="";
    if(!e){ c.style.left=c.style.top=""; return; }
    const r=e.getBoundingClientRect(), g=6, x=Math.max(4,r.left-g), y=Math.max(4,r.top-g), x2=Math.min(W-4,r.right+g), y2=Math.min(H-4,r.top+Math.min(r.height,H*.55)+g);
    if(solto) bl.style.clipPath=`path(evenodd,"M0 0H${W}V${H}H0ZM${x} ${y}H${x2}V${y2}H${x}Z")`;   // buraco: dá para usar o campo destacado
    foco.style.transform=`translate(${x}px,${y}px)`; foco.style.width=Math.max(0,x2-x)+"px"; foco.style.height=Math.max(0,y2-y)+"px";
    if(cel){ c.style.left=c.style.top=""; const cima=y2>H-c.offsetHeight-16&&y>c.offsetHeight+16; st.raiz.classList.toggle("em-cima",cima); return; }
    const cw=c.offsetWidth, ch=c.offsetHeight; let l,t;
    if(H-y2>ch+20){ t=y2+12; l=x; } else if(y>ch+20){ t=y-ch-12; l=x; } else if(W-x2>cw+20){ l=x2+12; t=y; } else if(x>cw+20){ l=x-cw-12; t=y; } else { l=x2-cw-14; t=y2-ch-14; }
    c.style.left=Math.max(12,Math.min(W-cw-12,l))+"px"; c.style.top=Math.max(12,Math.min(H-ch-12,t))+"px";
  }
  window.Tour={abre,fecha,pinta,aberto:()=>!!st,visto:p=>!!visto[p]};
})();
