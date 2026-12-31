/* ================= descrição de cada página ================= */
// Uma frase por página, embaixo do título. O "como usar" virou o tour de cada página (js/tour.js).
const GUIA = {
  "p-inicio": "O que rende mais hoje, o que está acontecendo agora e o caminho para cada página do site.",
  "p-voce": "O resumo do seu dia no Albion, montado a partir da sua ficha.",
  "p-ficha": "A sua ficha de personagem. Com login, ela fica salva na sua conta.",
  "p-refino": "A oficina de refino: custo, venda e lucro de cada recurso refinado (barra, tecido, couro, tábua e bloco de pedra) com os preços de agora.",
  "p-craft": "A oficina: receita, custo e lucro de cada item que dá para fabricar.",
  "p-mk": "O comparador de mercado, com todos os itens do jogo.",
  "p-encantar": "Vale a pena encantar uma peça ou comprar já encantada?",
  "p-cozinha": "Lucro de comidas (Caerleon) e poções (Brecilien).",
  "p-plano": "O que fazer hoje com o seu foco, o seu dinheiro e os lotes da ilha.",
  "p-pesca": "Onde pescar e o que fazer com cada peixe.",
  "p-fazenda": "Quanto rende a sua ilha: plantações, ervas, animais e criação.",
  "p-trab": "Diários e trabalhadores da ilha.",
  "p-mercado": "O Mercado Negro de Caerleon, que compra equipamento.",
  "p-rot": "Sua rotação de craft: um craft fixo por cidade, uma cidade por visita.",
  "p-compras": "Tudo o que você precisa comprar, separado por cidade.",
  "p-transp": "Rotas de transporte: comprar barato numa cidade e vender mais caro em outra.",
  "p-prata": "Uma comparação das atividades que mais rendem prata por hora.",
  "p-portais": "Lembretes dos portais para as Terras Ancestrais.",
  "p-rede": "Os portais da Estrada de Avalon que estão abertos agora.",
  "p-avalon": "Os mapas das Estradas de Avalon.",
  "p-mapas": "Onde pescar e coletar hoje.",
  "p-builds": "Escolha de onde vem a build, depois o conteúdo e a arma.",
  "p-zvz": "O que o ZvZ está usando agora.",
  "p-pvp": "Quais builds estão ganhando em cada conteúdo de PvP.",
  "p-matchup": "Fichas das armas que você mais encontra nas Brumas e Corrompidas.",
  "p-patch": "O que mudou no último patch do jogo e o que mudou desde que o grupo parou de jogar.",
  "p-live": "Salas de voz do grupo, direto no navegador, como um canal de voz do Discord.",
  "p-perguntar": "Pergunte sobre itens, receitas, monstros, habilidades, mapas, cidades, regras do jogo, patches e builds mais votadas.",
  "p-bug": "Conte o que deu errado no site, no overlay ou no bot.",
  "p-versao": "O que mudou no site e no Albion Overlay, e qual versão está no ar.",
  "p-fontes": "De onde vêm os dados do site."
};
(function(){
  // os textos longos de cada página ficam recolhidos em "Mais detalhes"
  for(const id of Object.keys(GUIA)){
    const panel=document.getElementById(id); if(!panel) continue;
    const asides=[...panel.querySelectorAll(":scope > p.aside,:scope > p.nota-fonte")];
    if(asides.length){ const m=document.createElement("details"); m.className="more"; m.innerHTML="<summary>Mais detalhes</summary>"; asides[0].replaceWith(m); m.append(...asides); }
  }
  try{ localStorage.removeItem("guiaFechado"); localStorage.removeItem("guiaVisto"); }catch(e){}
})();

/* ================= botão do tour, ao lado do título =================
   Toda aba tem o seu tour. Os textos e a janelinha ficam em js/tour.js, que só é baixado quando alguém clica. */
window.Tour=(function(){
  "use strict";
  const LS="tour:visto", bt=document.getElementById("tourBt"); let visto={}; try{ visto=JSON.parse(localStorage.getItem(LS)||"{}")||{}; }catch(e){}
  const pagina=()=>{ const p=document.querySelector(".leaves > section.panel:not([hidden])"); return p?p.id:""; };
  function pinta(){ if(!bt) return; const p=pagina(); bt.hidden=!p||p==="p-admin"; bt.classList.toggle("novo",!visto[p]); bt.querySelector("span").textContent=p==="p-inicio"?"Conhecer o site":"Tour desta aba"; }
  const T={pinta,aberto:()=>false,visto:p=>!!visto[p],marca:p=>{ visto[p]=1; try{ localStorage.setItem(LS,JSON.stringify(visto)); }catch(e){} pinta(); },
    abre:p=>pede("tour",...(PARTES_ABA["t-"+p.slice(2)]||[])).then(()=>{ if(pagina()===p) T.abre(p); })};
  if(bt) bt.addEventListener("click",()=>{ bt.setAttribute("aria-busy","true"); Promise.resolve(T.abre(pagina())).catch(()=>{ if(typeof toast==="function") toast("Não consegui abrir o tour. Confira a sua conexão."); }).then(()=>bt.removeAttribute("aria-busy")); });
  return T;
})();

/* filtros de Builds, ZvZ e PvP: no computador ficam sempre à vista, numa linha; no celular começam recolhidos, com "Ver" (builds ou composições) do lado de fora */
{ const cel=matchMedia("(max-width:760px)"), L=[...document.querySelectorAll("details.filter-block")].map(d=>[d,d.querySelector(".filter-row.ver"),d.querySelector(".filter-body")]),
    aj=()=>L.forEach(([d,v,b])=>{ d.open=!cel.matches; if(v){ if(cel.matches) d.before(v); else b.prepend(v); } }); aj(); cel.addEventListener("change",aj); }
