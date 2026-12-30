/* ================= wiring ================= */
const tabs=[...document.querySelectorAll("nav.tabs [role=tab]")];
function setPageHead(btn){ if(!btn) return; let g=btn.previousElementSibling; while(g&&!g.classList.contains("grp")) g=g.previousElementSibling;
  const fl=(btn.querySelector(".fl")||{}).textContent||""; $("phKick").textContent=(typeof GRUPO_DE!=="undefined"&&GRUPO_DE[btn.id])?(GRUPO_DE[btn.id].kick||GRUPO_DE[btn.id].nome):g?g.textContent:"";
  $("phTitle").textContent=btn.querySelector(".tl").textContent; $("phDesc").textContent=(typeof GUIA!=="undefined"&&GUIA[btn.getAttribute("aria-controls")])||""; document.title=`${btn.querySelector(".tl").textContent} · Balcão de Negócios do Fumaça`; }
/* Menu agrupado: Builds (no grupo Combate: Builds, Build ZvZ, PVP, Matchups) e Sobre o site (Patch, Fontes, Versão) viram uma entrada só no menu,
   com as páginas como sub-abas no alto. As abas continuam existindo (links, atalhos e #endereços seguem funcionando). */
const GRUPOS=[{k:"combate",nome:"Builds",kick:"Combate",ids:["t-builds","t-zvz","t-pvp","t-matchup"]},{k:"sobre",nome:"Sobre o site",ids:["t-patch","t-fontes","t-versao"]}];
const GRUPO_DE={}; for(const g of GRUPOS){ g.ids=g.ids.filter(i=>$(i)); if(g.ids.length<2) continue;
  const first=$(g.ids[0]), rep=first.cloneNode(true); rep.id="tg-"+g.k; rep.removeAttribute("aria-controls"); rep.setAttribute("aria-selected","false"); rep.dataset.rep=g.k;
  const tl=rep.querySelector(".tl"); if(tl) tl.textContent=g.nome; const fl=rep.querySelector(".fl"); if(fl) fl.textContent=`${g.ids.length} páginas`;
  first.before(rep); g.rep=rep; for(const i of g.ids){ GRUPO_DE[i]=g; $(i).classList.add("tab-sub"); }
  let ultimo=g.ids[0]; try{ ultimo=localStorage.getItem("grupo:"+g.k)||ultimo; }catch(e){} if(!g.ids.includes(ultimo)) ultimo=g.ids[0];
  rep.addEventListener("click",()=>{ let u=g.ids[0]; try{ u=localStorage.getItem("grupo:"+g.k)||u; }catch(e){} showTab(g.ids.includes(u)?u:g.ids[0]); }); }
/* Builds: uma fileira só, pela origem dos dados (Pedro, 30/12/2026). As duas primeiras são a mesma página (t-builds), com a lista dos sites ou a nossa.
   Builds ou composições é o primeiro filtro ("Ver") em todas. */
const BQ=[["t-builds","com","Da comunidade","Dos sites, as mais votadas"],["t-builds","nos","Nossas","Criadas pelo nosso grupo"],["t-zvz","","ZvZ","Das battleboards"],["t-pvp","","PvP","Das mortes e kills do Albion"],["t-matchup","","Matchups","Armas que você mais enfrenta"]];
const bqOrigem=()=>{ try{ return typeof nbSrc!=="undefined"?nbSrc:store.get("bSrc")==="nos"?"nos":"com"; }catch(e){ return "com"; } };
function bqMonta(bar,id){ bar.setAttribute("aria-label","De onde vêm as builds");
  for(const [t,src,nome,sub] of BQ){ if(!$(t)) continue; const b=el("button",{type:"button"}); b.append(el("b",{text:nome}),el("small",{text:sub})); b.dataset.t=t; b.dataset.src=src;
    b.addEventListener("click",()=>{ if(src&&typeof nbSrc==="undefined") store.set("bSrc",src); if($(t).getAttribute("aria-selected")!=="true") showTab(t); const s=src&&$("bSrc"); if(s&&nbSrc!==src) s.children[src==="nos"?1:0].click(); bqPinta(); }); bar.append(b); }
  bqPinta(); }
function bqPinta(){ const bar=$("subTabs"); if(!bar||!bar.classList.contains("bq")) return; const o=bqOrigem(); [...bar.children].forEach(b=>b.setAttribute("aria-pressed",String($(b.dataset.t).getAttribute("aria-selected")==="true"&&(!b.dataset.src||b.dataset.src===o)))); }
function subTabs(id){ let bar=$("subTabs"); const g=GRUPO_DE[id];
  if(!g){ if(bar) bar.hidden=true; GRUPOS.forEach(x=>x.rep&&x.rep.setAttribute("aria-selected","false")); return; }
  if(!bar){ bar=el("div",{id:"subTabs",class:"seg subtabs",role:"group","aria-label":"Páginas deste grupo"}); const ph=$("pagehead"); ph.after(bar); }
  bar.hidden=false; bar.textContent=""; bar.className=g.k==="combate"?"bq":"seg subtabs";
  if(g.k==="combate") bqMonta(bar,id); else
  for(const i of g.ids){ const t=$(i), b=el("button",{type:"button",text:t.querySelector(".tl").textContent}); b.setAttribute("aria-pressed",String(i===id)); b.addEventListener("click",()=>showTab(i)); bar.append(b); }
  GRUPOS.forEach(x=>x.rep&&x.rep.setAttribute("aria-selected",String(x===g))); try{ localStorage.setItem("grupo:"+g.k,id); }catch(e){} }
function showTab(id, quiet){ document.documentElement.classList.remove("fora-ini"); if(id!=="t-bug") try{ sessionStorage.setItem("bug:pagina",id.slice(2)); }catch(e){} setPageHead(tabs.find(b=>b.id===id)); tabs.forEach(b=>b.tabIndex=b.id===id?0:-1);
  { const sel=(GRUPO_DE[id]&&GRUPO_DE[id].rep)||tabs.find(b=>b.id===id); if(sel&&matchMedia("(max-width:900px)").matches) sel.scrollIntoView({block:"nearest",inline:"center",behavior:quiet||RM?"auto":"smooth"}); } let panel=null; tabs.forEach(b=>{const on=b.id===id; b.setAttribute("aria-selected",String(on)); const p=$(b.getAttribute("aria-controls")); p.hidden=!on; if(on) panel=p;}); tip.hidden=true; store.set("tab",id); try{ if(id!=="t-admin") sessionStorage.setItem("tab",id); }catch(e){} if(window.Tour) Tour.pinta(); document.dispatchEvent(new CustomEvent("pagina",{detail:id})); subTabs(id); { const t=tabs.find(b=>b.id===id), g=GRUPO_DE[id]; moveTabLamp(g&&g.rep?g.rep:t, quiet); }
  if(!quiet&&panel) animatePanel(panel);
  if(!partesFaltam(id)){ abaPronta(id,panel,quiet); return Promise.resolve(); }
  /* primeira vez nesta aba: o código dela entra agora (js/partes.js) */
  if(panel){ panel.classList.add("abrindo"); panel.setAttribute("aria-busy","true"); const v=panel.querySelector(":scope > .aba-erro"); if(v) v.remove(); }
  const fim=()=>{ if(panel){ panel.classList.remove("abrindo"); panel.removeAttribute("aria-busy"); } };
  return pede(...PARTES_ABA[id]).then(()=>{ fim(); if(!panel||!panel.hidden) abaPronta(id,panel,quiet); },()=>{ fim(); if(!panel||panel.hidden) return;
    const c=el("div",{class:"aba-erro",role:"alert"}); const b=el("button",{type:"button",class:"btn",text:"Tentar de novo"}); b.addEventListener("click",()=>{ c.remove(); showTab(id,true); }); c.append(el("p",{text:"Não consegui abrir esta aba. Confira a sua conexão."}),b); panel.prepend(c); }); }
/* o desenho de cada aba, com o código dela já carregado */
function abaPronta(id,panel,quiet){
  if(id==="t-inicio"&&window.renderInicio) renderInicio(); if(id==="t-craft") renderCraft(); if(id==="t-builds") renderBuilds(); if(id==="t-ficha") renderPlanoEvo();
  if(id==="t-cozinha") renderCook(); if(id==="t-avalon") renderAv(); if(id==="t-portais"&&window.renderPortais) renderPortais(); if(id==="t-mapas") renderMaps(); if(id==="t-mercado") renderBM(); if(id==="t-transp") renderTransp(); if(id==="t-rot") renderRot(); if(id==="t-compras") renderCompras(); if(id==="t-trab") renderWK(); if(id==="t-matchup") renderMU(); if(id==="t-craft"||id==="t-refino") renderOf(); if(id==="t-mk") renderMk(); if(id==="t-encantar") renderEN(); if(id==="t-fazenda") renderFZ(); if(id==="t-pesca") renderPesca(); if(id==="t-plano") renderPlano(); if(id==="t-craft"||id==="t-refino"||id==="t-plano") fichaLembrete(id.replace("t-","p-")); if(id==="t-zvz") renderZvz(); if(id==="t-pvp") renderPvp(); if(id==="t-versao") renderVersao(); if(id==="t-patch") renderPatch(); if(id==="t-live"&&window.renderLive) renderLive();
  addFlourishes(panel||document);
  if(!quiet&&panel&&FX.ok&&!RM){ revealOnScroll(); tiltCards(); if(window.ScrollTrigger) ScrollTrigger.refresh(); } }
function animatePanel(panel){
  if(!window.gsap||RM) return;
  const bk=document.querySelector("#pagehead"); if(bk&&bk.getBoundingClientRect().top<-40&&matchMedia("(min-width:901px)").matches) window.scrollTo({top:bk.getBoundingClientRect().top+scrollY-12,behavior:"smooth"});
  gsap.fromTo(panel,{opacity:0,rotationY:-8,x:-22,transformPerspective:1600,transformOrigin:"0% 50%"},{opacity:1,rotationY:0,x:0,duration:.55,ease:"power3.out",clearProps:"transform,opacity"});
  const cells=panel.querySelectorAll("table.heat td"); if(cells.length) gsap.from(cells,{opacity:0,scale:.86,duration:.28,stagger:{each:.012},ease:"power1.out",clearProps:"opacity,transform"});
  const bars=panel.querySelectorAll(".plot .bar"); if(bars.length) gsap.from(bars,{scaleX:0,duration:.7,stagger:.05,ease:"power3.out",clearProps:"transform"});
  const recs=panel.querySelectorAll("ol.recs li"); if(recs.length) gsap.from(recs,{opacity:0,x:-12,duration:.35,stagger:.05,ease:"power2.out",clearProps:"opacity,transform"});
}
tabs.forEach(b=>b.addEventListener("click",()=>showTab(b.id)));
// teclado no menu: setas sobem e descem entre as páginas, Home e End vão para a primeira e a última
document.querySelector("nav.tabs").addEventListener("keydown",ev=>{ const vis=[...document.querySelectorAll("nav.tabs [role=tab]")].filter(b=>b.offsetParent); const i=vis.indexOf(document.activeElement); if(i<0) return;
  const k=ev.key, n=k==="ArrowDown"||k==="ArrowRight"?i+1:k==="ArrowUp"||k==="ArrowLeft"?i-1:k==="Home"?0:k==="End"?tabs.length-1:null; if(n==null) return;
  ev.preventDefault(); const b=vis[(n+vis.length)%vis.length]; b.focus(); b.click(); });
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.goto)));
document.querySelectorAll("[data-res]").forEach(b=>b.addEventListener("click",()=>{ document.querySelectorAll("[data-res]").forEach(x=>x.setAttribute("aria-pressed",String(x===b))); st.res=b.dataset.res; $("resNote").textContent=RES[st.res].note; renderHeat(); calc(true); }));
document.querySelectorAll("[data-g]").forEach(b=>b.addEventListener("click",()=>{ const g=b.dataset.g; document.querySelectorAll(`[data-g="${g}"]`).forEach(x=>x.setAttribute("aria-pressed",String(x===b))); st[g]= g==="sell"?b.dataset.v:parseFloat(b.dataset.v); recompute(g==="sell"); }));
$("bSort").addEventListener("change",e=>{ bSort=e.target.value; renderBuilds(); });
for(const idR of ["bRefresh","zRefresh"]){ const btR=$(idR); if(btR) btR.addEventListener("click",async()=>{ const bt=btR; if(bt.disabled) return; bt.disabled=true; const old=bt.textContent; bt.textContent="Atualizando…"; FORCE=true;
  try{ await Promise.all([...BLD_PANELS].filter(p=>p.isConnected).map(p=>p._upd(true))); bt.textContent="Atualizado "+new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); }
  catch(e){ bt.textContent="Não consegui atualizar"; }
  finally{ FORCE=false; setTimeout(()=>{ bt.disabled=false; if(bt.textContent!=="Atualizando…") bt.textContent=old; },4000); } }); }
$("bOnlyMine").addEventListener("change",()=>renderBuilds());
document.querySelectorAll("[data-ck]").forEach(b=>b.addEventListener("click",()=>{ document.querySelectorAll("[data-ck]").forEach(x=>x.setAttribute("aria-pressed",String(x===b))); ckKind=b.dataset.ck; ckSel=null; renderCook(); }));
$("ckBuilds").addEventListener("change",renderCook);
/* encantamento da Cozinha: liga e desliga cada nível; pelo menos um fica marcado */
{ const g=$("ckEnc"), pinta=()=>g.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(CK_ENC.has(+b.dataset.e))));
  pinta(); g.addEventListener("click",ev=>{ const b=ev.target.closest("button"); if(!b) return; const e=+b.dataset.e; if(CK_ENC.has(e)){ if(CK_ENC.size>1) CK_ENC.delete(e); } else CK_ENC.add(e); try{ store.set("ckEnc",JSON.stringify([...CK_ENC])); }catch(err){} pinta(); renderCook(); }); }
{ const vs=$("ckVS"), pinta=()=>vs.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.v===CKV.s)));
  pinta(); vs.addEventListener("click",ev=>{ const b=ev.target.closest("button"); if(!b) return; CKV.s=b.dataset.v; ckVSave(); pinta(); renderCook(); });
  mselUI("ckVC",SHOP_LOCS.map(c=>[c,c]),CKV.c,"Melhor cidade","cidades",()=>{ ckVSave(); renderCook(); });
  mselUI("ckCC",COOK_LOCS.map(c=>[c,c]),CKV.b,"Todas","cidades",()=>{ ckVSave(); renderCook(); }); }
{ const l=$("ckLotes"), au=$("ckAuto"); if(l){ if(SRC.lotes>0) l.value=String(SRC.lotes); let tm; l.addEventListener("input",()=>{ const v=Math.round(+l.value); SRC.lotes=v>0?v:0; srcSave(); const fp=$("fzPlots"); if(fp&&v>0) fp.value=String(v); clearTimeout(tm); tm=setTimeout(renderCook,300); }); }
  if(au){ au.checked=!!SRC.ckAuto; au.addEventListener("change",()=>{ SRC.ckAuto=au.checked; srcSave(); if(au.checked&&!(ilhaL()>0)&&l) l.focus(); renderCook(); }); } }
{ const n=$("ckN"); if(n){ if(SRC.ckN) n.value=String(SRC.ckN); let tm; n.addEventListener("input",()=>{ const v=Math.round(+n.value); SRC.ckN=v>0?v:1; srcSave(); clearTimeout(tm); tm=setTimeout(renderCook,300); }); } }
["tier","ench"].forEach(id=>$(id).addEventListener("change",()=>calc(true)));
["pRaw","pPrev","pBar","focusCost","focusPool"].forEach(id=>$(id).addEventListener("input",()=>calc(false)));
$("fee").addEventListener("input",()=>recompute(false));
["cSlot","cMat","cSet"].forEach(id=>$(id).addEventListener("change",renderCraft));
$("reload").addEventListener("click",()=>loadLive(true));
document.querySelectorAll("[data-lang]").forEach(b=>{ b.setAttribute("aria-pressed",String(b.dataset.lang===LANG)); b.addEventListener("click",()=>setLang(b.dataset.lang)); });
$("muFind").addEventListener("input",renderMU); $("muMine").addEventListener("change",renderMU);
function applyMeta(){ if(DATA.ouro){ $("goldV").textContent=fmt(DATA.ouro); $("premV").textContent=fmtS(DATA.ouro*3750); } if(DATA.janela){ const d=DATA.geradoEm?new Date(DATA.geradoEm):null;
    $("when").textContent=LIVE?DATA.janela:(d&&!isNaN(d)?`salvos em ${d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})}`:DATA.janela);
    $("whenBox").classList.toggle("stale",!LIVE); $("whenBox").classList.remove("off");
    $("whenBox").title=LIVE?"Consultados agora no Albion Online Data; cada preço é o anúncio mais recente de até 3 dias":"Preços salvos no site: "+DATA.janela; } }
async function loadCraftFamilies(){ const keys=Object.keys(PF.craft).filter(k=>PF.craft[k].lv>0); for(const k of keys){ const [s,m]=k.split("_"); await ensureFamily(s,m); } renderRecs(); renderHero(); }
function recompute(reset){ $("resNote").textContent=RES[st.res].note; renderHeat(); calc(!!reset); renderRecs(); renderHero(); if(!$("p-builds").hidden&&typeof renderBuilds==="function") renderBuilds(); if(!$("p-craft").hidden) renderCraft(); if((!$("p-refino").hidden||!$("p-craft").hidden)&&typeof renderOf==="function") renderOf(); if(!$("p-mercado").hidden) renderBM(); if(!$("p-fazenda").hidden&&FARM) renderFZ(); if(!$("p-encantar").hidden&&GEAR) renderEN(); if(LIVE) loadCraftFamilies(); }

/* endereço com aba (#craft): o código dela já entra junto com a página */
{ const h="t-"+location.hash.slice(1).split("/")[0].split("=")[0]; let s=""; try{ s=sessionStorage.getItem("tab")||""; }catch(e){} const i=PARTES_ABA[h]?h:document.documentElement.classList.contains("em-overlay")?store.get("tab"):s; if(PARTES_ABA[i]) pede(...PARTES_ABA[i]).catch(()=>{}); }
loadProfile(); renderProfile(); renderWho(); renderActs("all");
stallIntro();
(async()=>{
  try{ const [p,c,z,g,sp,io]=await Promise.all([need("precos"),need("cook"),need("zones"),need("gear"),need("specs"),need("ipoff").catch(()=>({}))]); DATA=p; COOK=c; cookExpand(); ZONES=z; GEAR=g; SPECS=sp; IPOFF=io||{}; indexSpecs(); }catch(e){ $("when").textContent="Não consegui abrir os dados do site"; }
  applyMeta(); renderSpecs(); renderCookProfile(); importFromHash();
  /* visita nova abre no Início; recarregar (F5 ou versão nova) volta para a mesma página; dentro do overlay vale a última página usada */
  let daSessao=null; try{ daSessao=sessionStorage.getItem("tab"); }catch(e){}
  const noOverlay=document.documentElement.classList.contains("em-overlay"), padrao=noOverlay?(store.get("tab")||"t-voce"):(daSessao||"t-inicio");
  const hash=location.hash.slice(1).split("/")[0].split("=")[0], start=tabs.find(b=>b.id==="t-"+hash)?"t-"+hash:padrao; recompute(true); showTab($(start)?start:"t-inicio",true);
  loadBuilds(); loadLive();
})();



$("muClose").addEventListener("click",()=>{ const d=$("muDlg"); if(d.close) d.close(); else d.removeAttribute("open"); });
$("muDlg").addEventListener("click",ev=>{ if(ev.target===$("muDlg")) $("muClose").click(); });

/* ================= Para você: resumo em cartões; clicar num tópico abre o detalhe ================= */
(function(){
  const panel=document.getElementById("p-voce"); if(!panel) return;
  const T=[["recRefino","Refino","Metal, tecido e couro com o seu foco"],["recCraft","Craft","O que fabricar com o seu foco"],["recCook","Cozinha e alquimia","Comidas e poções"],["recGo","Aonde ir hoje","Pesca e coleta"],["recBrumas","Builds das Brumas","As que combinam com a sua ficha"],["recCorr","Builds das Corrompidas","As que combinam com a sua ficha"],["recColeta","Coleta","Preço da matéria-prima no seu tier"],["recPesca","Pesca","Peixes mais valiosos"]];
  const blocks=T.map(([id])=>{ const e=document.getElementById(id); return e&&e.closest(".block"); });
  if(blocks.some(b=>!b)) return;
  const hero=panel.querySelector(".deal");
  const wrap=document.createElement("div"); wrap.className="vc";
  wrap.innerHTML='<div class="vc-h"><h2>Resumo do dia</h2><span class="tiny muted">Clique num tópico para ver o detalhe.</span><button type="button" class="btn ghost" id="vcAll" aria-pressed="false">Mostrar tudo</button></div><div class="vc-tiles" id="vcTiles"></div><div class="vc-detail" id="vcDetail"></div>';
  (hero||panel.firstElementChild).after(wrap);
  const tiles=wrap.querySelector("#vcTiles"), det=wrap.querySelector("#vcDetail"), allBtn=wrap.querySelector("#vcAll");
  panel.querySelectorAll(":scope > .cols").forEach(c=>c.remove());   // os blocos vão para a área de detalhe
  const btns=[];
  const trunc=(s,n)=>s.length>n?s.slice(0,n-1).trimEnd()+"…":s;
  T.forEach(([id,nome,sub],i)=>{
    const b=blocks[i]; b.classList.add("vc-det"); b.dataset.vc=id; det.append(b);
    const btn=document.createElement("button"); btn.type="button"; btn.className="vc-tile"; btn.dataset.vc=id; btn.setAttribute("aria-expanded","false");
    btn.innerHTML='<span class="vc-n"></span><b class="vc-t"></b><span class="vc-s"></span><span class="vc-go">Ver detalhe ›</span>'; btn.querySelector(".vc-n").textContent=nome;
    tiles.append(btn); btns.push(btn);
    const upd=()=>{
      btn.hidden=b.hidden; if(b.hidden) return;
      const el=document.getElementById(id); let t="", s="", ic=null;
      if(el.tagName==="OL"){ const li=el.querySelector("li:not(.empty)"); if(li){ t=li.querySelector("strong")?li.querySelector("strong").textContent:""; const sp=li.querySelectorAll("span:not(.rec-ic)"); s=sp[0]?sp[0].textContent:""; const im=li.querySelector(".rec-ic img"); ic=im?im.cloneNode(true):null; } else { const e=el.querySelector("li"); s=e?e.textContent:""; } }
      else { const tr=el.querySelector("tbody tr"); if(tr){ const c=[...tr.cells].map(x=>x.textContent.trim()).filter(Boolean); t=c[0]||""; s=c.slice(1,3).join(" · "); } }
      btn.querySelector(".vc-t").textContent=trunc(t||"Sem dados ainda",60); btn.querySelector(".vc-s").textContent=trunc(s||sub,90);
      { let w=btn.querySelector(".vc-ic"); if(!w){ w=document.createElement("span"); w.className="vc-ic"; btn.prepend(w); } w.textContent=""; if(ic){ ic.width=ic.height=44; w.append(ic); } w.hidden=!ic; }
      btn.classList.toggle("gain",/\+\d/.test(s)||/\+\d/.test(t)); };
    new MutationObserver(upd).observe(b,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]}); upd();
  });
  const show=id=>{ btns.forEach(x=>{ const on=x.dataset.vc===id; x.classList.toggle("on",on); x.setAttribute("aria-expanded",String(on)); }); det.querySelectorAll(".vc-det").forEach(b=>b.classList.toggle("open",b.dataset.vc===id)); };
  let cur=null;
  tiles.addEventListener("click",ev=>{ const b=ev.target.closest(".vc-tile"); if(!b) return; const id=b.dataset.vc; cur=cur===id?null:id; wrap.classList.remove("all"); allBtn.setAttribute("aria-pressed","false"); show(cur); if(cur) setTimeout(()=>{ const d=det.querySelector(".vc-det.open"); if(d) d.scrollIntoView({block:"nearest",behavior:"smooth"}); },50); });
  allBtn.addEventListener("click",()=>{ const on=allBtn.getAttribute("aria-pressed")!=="true"; allBtn.setAttribute("aria-pressed",String(on)); allBtn.textContent=on?"Recolher":"Mostrar tudo"; wrap.classList.toggle("all",on); cur=null; show(null); });
})();

/* ================= ícones nos títulos de cada tópico (no lugar da estrelinha) ================= */
(function(){
  const MAP=[[/ca[cç]ada|rastre|pegada/i,"t-pegadas"],[/combate|arma|zvz/i,"t-zvz"],[/craft|fabric|oficina/i,"t-craft"],[/coleta|miner|colher/i,"t-trab"],[/refin/i,"t-refino"],[/cozinha|aliment|comida|poç|alquimia/i,"t-cozinha"],[/fazenda|ilha|plant|animal|cria/i,"t-fazenda"],[/encant/i,"t-encantar"],[/portal|portais|terras ancestrais|ancient/i,"t-portais"],[/avalon|estrada|road/i,"t-avalon"],[/plano|hoje|foco do dia/i,"t-plano"],[/pesca|pescar|peixe/i,"t-pesca"],[/mapa|onde coletar|aonde/i,"t-mapas"],[/prata|ganho/i,"t-prata"],[/mercado negro/i,"t-mercado"],[/mercado/i,"t-mk"],[/matchup/i,"t-matchup"],[/build/i,"t-builds"],[/patch|mudou/i,"t-patch"],[/fonte|n[uú]mero/i,"t-fontes"],[/vers/i,"t-versao"],[/resumo|dia|ficha|para voc/i,"t-voce"]];
  const tabOf=h=>{ const p=h.closest("section.panel"); return p?p.getAttribute("aria-labelledby"):null; };
  function run(root){ (root||document).querySelectorAll("h2:not(.has-ic),h3.orn:not(.has-ic)").forEach(h=>{
      if(h.closest("dialog,header,nav")) return;
      const txt=h.textContent; let id=null; for(const [rx,t] of MAP) if(rx.test(txt)){ id=t; break; } if(!id) id=tabOf(h);
      const src=id&&document.querySelector(`#${id} svg.ic`); if(!src) return;
      const ic=src.cloneNode(true); ic.setAttribute("class","hic"); ic.setAttribute("aria-hidden","true"); h.classList.add("has-ic"); h.prepend(ic); }); }
  run();
  document.querySelectorAll("nav.tabs [role=tab]").forEach(b=>b.addEventListener("click",()=>setTimeout(run,300)));
  new MutationObserver(()=>{ clearTimeout(run._t); run._t=setTimeout(run,200); }).observe(document.querySelector("main")||document.body,{childList:true,subtree:true});
})();
iniciarLimpar();

try{ if(/[?&]diag=1/.test(location.search)){ const sc=document.createElement("script"); sc.src="js/diag.js?v="+(document.documentElement.dataset.v||Date.now()); document.body.append(sc); } }catch(e){}

/* o mapa de lucro das armaduras lembra se ficou aberto */
{ const d=$("cMapa"); if(d){ try{ d.open=localStorage.getItem("cMapaAberto")==="1"; }catch(e){} d.addEventListener("toggle",()=>{ try{ localStorage.setItem("cMapaAberto",d.open?"1":"0"); }catch(e){} }); } }

/* ================= Live: esconder a aba =================
   Para quem não usa as salas de voz (preferência deste navegador; o botão do rodapé traz a aba de volta).
   As transmissões (/live) foram removidas: a aba agora é só das salas de voz. */
(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };
  function ls(k, v){ try{ if(v === undefined) return localStorage.getItem(k); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} return null; }
  function aplicarOculta(){
    var o = ls("lv:ocultar") === "1", t = $("t-live"), g = t && t.previousElementSibling;
    if(t) t.style.display = o ? "none" : ""; if(g && g.classList.contains("grp")) g.style.display = o ? "none" : "";
    var m = $("lvMostrar"); if(m) m.hidden = !o;
  }
  function ocultar(o){
    ls("lv:ocultar", o ? "1" : null); aplicarOculta();
    if(o){ try{ history.replaceState(null, "", location.pathname + location.search + "#voce"); }catch(e){} var v = $("t-voce"); if(v) v.click(); }
    else { var t = $("t-live"); if(t) t.click(); }
  }
  function iniciar(){
    if(!$("p-live")) return;
    var b = $("lvOcultar"), m = $("lvMostrar");
    if(b) b.addEventListener("click", function(){ ocultar(true); });
    if(m) m.addEventListener("click", function(){ ocultar(false); });
    aplicarOculta();
    if(ls("lv:ocultar") === "1" && !$("p-live").hidden){ var vv = $("t-voce"); if(vv) vv.click(); }
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();

/* ================= o que precisa rodar mesmo com a aba fechada =================
   Lembrete de portal guardado: o aviso toca em qualquer aba. Desenho da Rede guardado: é apagado quando a conta sai ou perde o acesso. */
{ let pt=false, rd=false; try{ const j=JSON.parse(localStorage.getItem("portais:v1")||"null"); pt=!!(j&&Array.isArray(j.d)&&j.d.some(p=>!p.ok)); rd=!!localStorage.getItem("rede:pos"); }catch(e){}
  if(pt) setTimeout(()=>pede("portais").catch(()=>{}),3000);
  if(rd&&window.FumacaLogin) FumacaLogin.aoMudar(e=>{ if(!(e.logado&&(!e.ativo||e.status==="liberado"||e.admin===true))) pede("rede").catch(()=>{}); }); }
