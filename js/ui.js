/* ================= paginação das listas (20, 40, 60 ou 100 por página; abre com 20) ================= */
const PG_SIZES=[20,40,60,100], PG={};
function pgState(key){ return PG[key]||(PG[key]={size:PG_SIZES[0],page:0,last:-1}); }
/* barra de paginação: "Mostrando 1–20 de 135", páginas e "por página". st = {size,page}; change() é chamado depois de mudar o estado */
function pgFill(box,st,total,change){
  box.textContent=""; const pages=Math.max(1,Math.ceil(total/st.size)); st.page=Math.min(Math.max(0,st.page),pages-1);
  box.hidden=total<=PG_SIZES[0]; if(box.hidden) return;
  const mk=(t,title,pg,cls,dis)=>{ const b=document.createElement("button"); b.type="button"; b.textContent=t; b.title=title; b.setAttribute("aria-label",title); if(cls) b.className=cls; b.disabled=!!dis; if(!dis&&pg!=null) b.addEventListener("click",()=>{ st.page=pg; change(true); }); return b; };
  const a=st.page*st.size+1, z=Math.min(total,(st.page+1)*st.size);
  const info=document.createElement("span"); info.className="pg-info"; info.textContent=`${a}–${z} de ${total}`;
  const nav=document.createElement("div"); nav.className="pg-nav";
  nav.append(mk("«","Primeira página",0,"",st.page===0),mk("‹","Página anterior",st.page-1,"",st.page===0));
  let lo=Math.max(0,st.page-2), hi=Math.min(pages-1,lo+4); lo=Math.max(0,hi-4);
  for(let i=lo;i<=hi;i++){ const b=mk(String(i+1),"Página "+(i+1),i,i===st.page?"on":""); if(i===st.page) b.setAttribute("aria-current","page"); nav.append(b); }
  nav.append(mk("›","Próxima página",st.page+1,"",st.page>=pages-1),mk("»","Última página",pages-1,"",st.page>=pages-1));
  const lab=document.createElement("label"); lab.className="pg-size"; lab.append("Por página ");
  const sel=document.createElement("select"); sel.setAttribute("aria-label","Registros por página"); PG_SIZES.forEach(n=>{ const o=document.createElement("option"); o.value=n; o.textContent=n; sel.append(o); }); sel.value=String(st.size);
  sel.addEventListener("change",()=>{ st.size=+sel.value; st.page=0; change(true); }); lab.append(sel);
  box.append(info,nav,lab);
}
/* paginação "de verdade": devolve só a fatia da página e monta a barra (quem chama desenha apenas a fatia) */
function pgSlice(key,list,sig,rerender){
  const st=pgState(key); if(st.sig!==sig){ st.sig=sig; st.page=0; }
  const pages=Math.max(1,Math.ceil(list.length/st.size)); st.page=Math.min(st.page,pages-1);
  const box=document.createElement("nav"); box.className="pager"; box.setAttribute("aria-label","Paginação");
  pgFill(box,st,list.length,sc=>{ rerender(); if(sc){ const h=document.getElementById(key==="bList"?"bList":"nbBox")||document.body; const r=h.getBoundingClientRect(); if(r.top<0) h.scrollIntoView({block:"start"}); } });
  return {items:list.slice(st.page*st.size,(st.page+1)*st.size),bar:box};
}
/* liga a paginação a uma lista que se redesenha sozinha: esconde os grupos fora da página (classe pg-off) */
function pgBind(host,key,getGroups,anchor){
  if(host._pg) return; host._pg=1; const st=pgState(key), box=document.createElement("nav"); box.className="pager"; box.setAttribute("aria-label","Paginação"); box.hidden=true; anchor.after(box);
  let raf=0;
  const apply=(scroll)=>{ raf=0; const gs=getGroups(); if(gs.length!==st.last){ st.page=0; st.last=gs.length; }
    const pages=Math.max(1,Math.ceil(gs.length/st.size)); st.page=Math.min(st.page,pages-1);
    gs.forEach((g,i)=>{ const on=i>=st.page*st.size&&i<(st.page+1)*st.size; g.forEach(e=>e.classList.toggle("pg-off",!on)); });
    pgFill(box,st,gs.length,sc=>{ apply(); if(sc){ const r=host.getBoundingClientRect(); if(r.top<0) host.scrollIntoView({block:"start",behavior:"smooth"}); } }); };
  new MutationObserver(()=>{ if(!raf) raf=requestAnimationFrame(()=>apply()); }).observe(host,{childList:true,subtree:host.tagName==="TABLE"});
  host._pgApply=apply; apply();
}
const pgTableGroups=tb=>{ if(tb.tBodies.length>1) return [...tb.tBodies].map(b=>[b]);
  const body=tb.tBodies[0]; if(!body) return []; const groups=[];
  for(const r of body.rows){ if(r.classList.contains("total")) continue; if(r.classList.contains("of-drow")&&groups.length) groups[groups.length-1].push(r); else groups.push([r]); } return groups; };

/* ================= ordenar tabelas pelo título da coluna ================= */
// Vale para qualquer tabela dentro de .tbl (menos os mapas de calor). O sentido escolhido fica
// guardado por tabela e é reaplicado quando a tabela é redesenhada.
const SORT = {};
function cellValue(td){
  if(!td) return {n:-Infinity,s:""};
  const sel=td.querySelector("select"); let s=(sel?sel.options[sel.selectedIndex].text:td.textContent).trim();
  const m=s.replace(/−/g,"-").match(/[-+]?\d[\d.]*(,\d+)?/); s=s.replace(/−/g,"-");
  if(m&&/^[-+−]?\s*\d/.test(s)){ const n=parseFloat(m[0].replace(/\./g,"").replace(",","."));
    const u=(s.slice(m.index+m[0].length).match(/^\s*(B|M|K|mil)\b/)||[])[1]; const mult=u==="B"?1e9:u==="M"?1e6:(u==="K"||u==="mil")?1e3:1; return {n:n*mult,s}; }
  return {n:null,s};
}
function applySort(tb){
  const st=SORT[tb.id]; if(!st||!tb.tBodies[0]||!tb.tHead) return;
  const dash0=tb.id==="mkTable";   // só no Mercado a diferença vazia conta como 0%; nas demais listas, sem valor vai para o fim
  const cmp=(x,y)=>{ if(st.auto&&dash0){ if(x.n==null&&y.n!=null&&/^[—–-]?$/.test(x.s.trim()))x={n:0,s:x.s}; if(y.n==null&&x.n!=null&&/^[—–-]?$/.test(y.s.trim()))y={n:0,s:y.s}; }
    if((x.n==null)!==(y.n==null)) return x.n==null?1:-1;   // sem valor (ex.: "Sem preço") sempre no fim, qualquer que seja o sentido
    let d = (x.n!=null&&y.n!=null) ? x.n-y.n : (x.n!=null ? -1 : y.n!=null ? 1 : x.s.localeCompare(y.s,"pt-BR",{numeric:true})); return st.dir*d; };
  tb._sorting=true;
  if(tb.tBodies.length>1){   // um tbody por item (linha + painel de detalhe): ordena os tbodies inteiros
    const bodies=[...tb.tBodies]; bodies.sort((a,b)=>cmp(cellValue(a.rows[0]&&a.rows[0].cells[st.col]),cellValue(b.rows[0]&&b.rows[0].cells[st.col]))); if(bodies.some((x,i)=>x!==tb.tBodies[i])) bodies.forEach(x=>tb.append(x));
  } else {
    const body=tb.tBodies[0], rows=[...body.rows], fixed=rows.filter(r=>r.classList.contains("total"));
    // linha de detalhe (.of-drow) anda sempre junto da linha anterior
    const groups=[]; for(const r of rows){ if(r.classList.contains("total")) continue; if(r.classList.contains("of-drow")&&groups.length) groups[groups.length-1].push(r); else groups.push([r]); }
    groups.sort((a,b)=>cmp(cellValue(a[0].cells[st.col]),cellValue(b[0].cells[st.col])));
    groups.flat().concat(fixed).forEach(r=>body.append(r));
  }
  tb._sorting=false;
  [...tb.tHead.rows[0].cells].forEach((th,i)=>{ th.setAttribute("aria-sort", i===st.col ? (st.dir>0?"ascending":"descending") : "none"); });
}
/* ordem padrão: pela coluna de lucro, diferença ou economia, do maior para o menor (verde em cima) */
const PROFIT_COL=/lucro|diferen[çc]a|economia|encher e vender/i;
function autoSort(tb){
  const cur=SORT[tb.id]; if(cur&&!cur.auto) return;
  if(!tb.tHead||!tb.tHead.rows[0]) return; const col=[...tb.tHead.rows[0].cells].findIndex(th=>PROFIT_COL.test(th.textContent));
  if(col<0){ delete SORT[tb.id]; return; } SORT[tb.id]={col,dir:-1,auto:true};
}
function makeSortable(tb){
  if(!tb.id||tb.classList.contains("heat")||tb.classList.contains("nosort")||tb._sortable) return; tb._sortable=true;
  try{ store.set("sort:"+tb.id,""); }catch(e){}   // a ordem escolhida não fica salva: a lista sempre abre pelo maior lucro/diferença
  tb.addEventListener("click",ev=>{ const th=ev.target.closest("thead th"); if(!th||!th.textContent.trim()) return;
    const col=th.cellIndex, cur=SORT[tb.id]; const numeric=[...tb.rows].some(r=>r.parentNode.tagName==="TBODY"&&cellValue(r.cells[col]).n!=null);
    SORT[tb.id]={col,dir: cur&&!cur.auto&&cur.col===col ? -cur.dir : (numeric?-1:1)}; if(PG[tb.id]) PG[tb.id].page=0; applySort(tb); if(tb._pgApply) tb._pgApply(); });
  tb.addEventListener("keydown",ev=>{ if((ev.key==="Enter"||ev.key===" ")&&ev.target.matches("thead th")){ ev.preventDefault(); ev.target.click(); } });
  const mo=new MutationObserver(()=>{ if(tb._sorting) return; autoSort(tb); if(tb.tHead) [...tb.tHead.rows[0].cells].forEach(th=>{ if(th.textContent.trim()){ th.tabIndex=0; th.classList.add("sortable"); } }); applySort(tb); mo.takeRecords(); });
  mo.observe(tb,{childList:true});
}
document.querySelectorAll(".tbl table[id]").forEach(makeSortable);

/* ================= números alinhados à direita ================= */
// Coluna em que quase toda célula é um número (preço, lucro, %) fica alinhada à direita,
// para os dígitos baterem uns embaixo dos outros.
const NUMCELL=/^[-+−]?\s*[\d.,]+\s*(%|M|mil|k)?(\s+(há\s+)?\d+\s*(min|h|d))?$/;
function alignNum(tb){
  const body=tb.tBodies[0]; if(!body||!tb.tHead||!tb.tHead.rows[0]) return;
  const rows=[...body.rows], head=tb.tHead.rows[0].cells;
  for(let c=0;c<head.length;c++){
    let num=0,tot=0;
    for(const r of rows.slice(0,40)){ const td=r.cells[c]; if(!td||td.colSpan>1) continue; const t=td.textContent.trim(); if(!t||t==="—"||t==="-") continue; tot++; if(NUMCELL.test(t)) num++; }
    const on=tot>0&&num/tot>=.7; head[c].classList.toggle("n",on);
    for(const r of rows){ const td=r.cells[c]; if(td&&td.colSpan===1) td.classList.toggle("n",on); }
  }
}
document.querySelectorAll(".tbl table").forEach(tb=>{ if(tb.classList.contains("heat")) return; alignNum(tb);
  new MutationObserver(()=>{ if(!tb._sorting) alignNum(tb); }).observe(tb,{childList:true,subtree:true}); });

/* ================= menu lateral: recolher em ícones ================= */
(function(){
  const app=document.querySelector(".wrap.app"), btn=document.getElementById("navToggle"); if(!app||!btn) return;
  // sem title nos itens: com o menu aberto o nome já está escrito, e recolhido a etiqueta .tl aparece no hover (o title duplicava a dica)
  const set=on=>{ app.classList.toggle("rail",on); btn.setAttribute("aria-expanded",String(!on)); btn.title=on?"Expandir o menu":"Recolher o menu"; };
  set(store.get("rail")==="1");
  btn.addEventListener("click",()=>{ const on=!app.classList.contains("rail"); set(on); store.set("rail",on?"1":"0"); });
})();

/* ================= listas no padrão visual: cartões com verde (lucro), vermelho (prejuízo) e amarelo (zero) ================= */
function skinRows(tb){
  tb._skin=true;
  for(const body of tb.tBodies) for(const tr of body.rows){
    if(tr.classList.contains("of-drow")||tr.classList.contains("total")||tr.classList.contains("bm-row")) continue;
    tr.classList.add("bm-row");
    // só células de número decidem a cor da linha (na Pesca, "Zona Preta" vem em vermelho como aviso de risco e pintava a linha de prejuízo)
    const cells=[...tr.cells].filter(c=>c.classList.contains("num")&&(c.classList.contains("gain")||c.classList.contains("loss"))); const last=cells[cells.length-1];
    tr.classList.add(last?(last.classList.contains("gain")?"is-gain":"is-loss"):"is-flat");
  }
}
function skinTable(tb){
  if(!tb.id||tb.classList.contains("heat")||tb.classList.contains("bm2t")) return;
  tb.classList.add("bm2t","lst"); const w=tb.parentNode; if(w&&w.classList.contains("tbl")) w.classList.add("bm2");
  const go=()=>{ skinRows(tb); if(typeof hbar==="function"&&w) hbar(w); };
  let t=null; new MutationObserver(()=>{ if(tb._sorting) return; clearTimeout(t); t=setTimeout(go,30); }).observe(tb,{childList:true,subtree:true}); go();
}
document.querySelectorAll(".tbl table[id]").forEach(skinTable);

/* ================= ligar a paginação às listas ================= */
document.querySelectorAll(".tbl table[id]").forEach(tb=>{ if(tb.classList.contains("heat")) return; const w=tb.closest(".tbl")||tb; pgBind(tb,tb.id,()=>pgTableGroups(tb),w); });
{ const of=$("ofTable"); if(of) pgBind(of,"ofTable",()=>[...of.children].filter(c=>c.classList.contains("of-item")).map(c=>[c]),of.closest(".tbl")||of); }

/* ================= botão "Limpar filtros" (igual em todas as abas com busca) =================
   defs: [id, padrão] na ordem em que devem ser desfeitos (o padrão pode ser função). Só conta/zera o que difere do padrão.
   count(): filtros extras que não são campos (estado em variáveis). reset(): desfaz esses extras. btn: botão que já existe com o próprio clique. */
function limparFiltros({scope,into,after,btn,defs=[],count,reset,focus}){
  const root=typeof scope==="string"?document.getElementById(scope):scope; if(!root) return;
  const val=id=>{ const x=document.getElementById(id); return x?(x.type==="checkbox"?x.checked:(x.type==="search"||x.type==="text"?x.value.trim():x.value)):null; };
  const dflt=d=>typeof d==="function"?d():d;
  const nAtivos=()=>defs.filter(([id,d])=>{ const v=val(id); return v!==null&&v!==dflt(d); }).length+(count?count():0);
  if(!btn){
    btn=document.createElement("button"); btn.type="button"; btn.className="clr";
    btn.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span>Limpar filtros</span><b class="clr-n" hidden></b>';
    const alvo=typeof after==="string"?document.getElementById(after):after;
    if(alvo) alvo.insertAdjacentElement("afterend",btn); else (typeof into==="string"?document.getElementById(into):into||root).append(btn);
  } else { btn.classList.add("clr"); if(!btn.querySelector(".clr-n")){ btn.insertAdjacentHTML("beforeend",'<b class="clr-n" hidden></b>'); } }
  const sync=()=>{ const n=nAtivos(), b=btn.querySelector(".clr-n"); btn.classList.toggle("idle",!n); btn.setAttribute("aria-disabled",String(!n)); b.hidden=!n; b.textContent=n;
    btn.setAttribute("aria-label",n?`Limpar ${n} ${n>1?"filtros":"filtro"}`:"Limpar filtros (nenhum filtro ativo)"); };
  const agenda=()=>setTimeout(sync,80);
  ["input","change","click"].forEach(t=>root.addEventListener(t,agenda,true));
  setInterval(()=>{ if(root.offsetParent!==null) sync(); },700);   // pega mudanças feitas pelo código (ex.: "Craft" que preenche a busca)
  btn.addEventListener("click",()=>{
    if(btn.classList.contains("idle")) return;
    for(const [id,d] of defs){ const x=document.getElementById(id), v=val(id); if(!x||v===null||v===dflt(d)) continue;
      if(x.type==="checkbox") x.checked=dflt(d); else x.value=dflt(d);
      x.dispatchEvent(new Event(x.type==="search"||x.type==="text"?"input":"change",{bubbles:true})); }
    if(reset) reset();
    sync(); const f=focus&&document.getElementById(focus); if(f) f.focus({preventScroll:true});
  });
  sync(); return sync;
}
function iniciarLimpar(){
  limparFiltros({scope:"p-mk",into:document.querySelector("#p-mk .row-ctl"),focus:"mkFind",
    defs:[["mkFind",""],["mkCat",""],["mkSub",""],["mkTier",""],["mkEnch",""],["mkQual","1"],["mkCity",""],["mkOnly",true]]});
  limparFiltros({scope:"p-mercado",into:document.querySelector("#p-mercado .row-ctl"),focus:"bmFind",
    defs:[["bmFind",""],["bmCat",""],["bmSub",""],["bmTierS",""],["bmEnch",""],["bmQualS",""],["bmAtivo",false]]});
  limparFiltros({scope:"p-matchup",into:document.querySelector("#p-matchup .row-ctl"),focus:"muFind",defs:[["muFind",""],["muMine",false]]});
  limparFiltros({scope:"ofRoot",after:"ofFind",focus:"ofFind",
    defs:[["ofFind",""],["ofCat",()=>{ const s=document.getElementById("ofCat"); return s&&s.options[0]?s.options[0].value:""; }],["ofTier",""],["ofEnch",""],["ofQual","0"]]});
  limparFiltros({scope:"p-builds",into:document.querySelector("#p-builds .filter-c"),defs:[["bOnlyMine",false]],
    count:()=>(typeof bCont!=="undefined"&&bCont.length?1:0)+(typeof bLine!=="undefined"&&bLine.length?1:0)+(typeof bCompMode!=="undefined"&&bCompMode.length?1:0),
    reset:()=>{ bCont=[]; bLine=[]; bCompMode=[]; bOpen=null; cOpen=null; renderBuilds(); }});
  limparFiltros({scope:"p-avalon",btn:document.getElementById("avClear"),
    count:()=>typeof AV==="undefined"||!AV.inited?0:(AV.q.trim()?1:0)+(AV.tier?1:0)+(AV.type?1:0)+AV.res.size+AV.extra.size,reset:()=>{}, });
}

/* barra de rolagem lateral sempre visível (grudada no pé da tela), sincronizada com a lista */
function hbar(wrap){
  if(!wrap) return; let bar=wrap._hbar;
  if(!bar){ bar=el("div",{class:"hbar","aria-hidden":"true"}); bar.append(el("div")); wrap.after(bar); wrap._hbar=bar; let lock=0;
    bar.addEventListener("scroll",()=>{ if(lock){ lock=0; return; } lock=1; wrap.scrollLeft=bar.scrollLeft; });
    wrap.addEventListener("scroll",()=>{ if(lock){ lock=0; return; } lock=1; bar.scrollLeft=wrap.scrollLeft; });
    addEventListener("resize",()=>hbar(wrap)); }
  const upd=()=>{ bar.firstChild.style.width=wrap.scrollWidth+"px"; bar.style.width=wrap.clientWidth+"px"; bar.hidden=wrap.scrollWidth<=wrap.clientWidth+2; };
  upd(); setTimeout(upd,300); setTimeout(upd,1200);
}

/* ================= menu do item (botão direito, toque longo ou tecla de menu) =================
   Vale para qualquer ícone de item do site (img[data-item]). Mostra onde está mais barato agora nas cidades da royal e atalhos:
   Mercado, Mercado Negro, como fabricar (Craft, Refino ou Cozinha), equivalentes de mesmo IP mais baratos, bag e copiar o nome. */
const IM={el:null,cat:null};
async function imNome(id){ const m=/^T(\d)_(.+?)(?:@(\d))?$/.exec(id)||[]; const base=id.split("@")[0].replace(/_LEVEL\d$/,"");
  if(typeof COOK!=="undefined"&&COOK&&COOK.r&&COOK.r[id]){ const n=cookNome(id); return {pt:n,en:n}; }
  try{ if(!IM.cat){ const c=await need("catalog"); IM.cat=new Map(c.i.map(r=>[r[0],r])); } const r=IM.cat.get(base); if(r) return {pt:r[5]||r[6],en:r[6]||r[5]}; }catch(e){}
  if(m[2]&&typeof BM!=="undefined"&&BM&&BM[m[2]]){ const n=nmKey(m[2],BM[m[2]][0]); return {pt:n,en:BM[m[2]][0]}; }
  return {pt:id,en:id}; }
function imFechar(){ if(IM.el){ IM.el.remove(); IM.el=null; } }
/* menor anúncio de venda nas cidades da royal e Caerleon; com full, também onde vender: maior pedido de compra (inclui Mercado Negro) e maior anúncio */
async function imPrecos(ids,q,full){ const locs=[...CITIES,"Caerleon",...(full?["Black Market"]:[])], out={};
  try{ const j=await apiJSON(`${HOST}/api/v2/stats/prices/${ids.join(",")}.json?locations=${locs.join(",").replace(/ /g,"%20")}&qualities=${q||1}`);
    for(const x of j){ const bm=x.city==="Black Market";
      if(!bm&&x.sell_price_min>0&&fresh(x.sell_price_min_date)){ const o=out[x.item_id]; if(!o||!(o.p>0)||x.sell_price_min<o.p) out[x.item_id]={...(o||{}),p:x.sell_price_min,c:x.city};   /* o registro pode já existir só com a ordem de compra */ const a=out[x.item_id]; if(!a.anuncio||x.sell_price_min>a.anuncio.p) a.anuncio={p:x.sell_price_min,c:x.city}; }
      if(full&&x.buy_price_max>0&&fresh(x.buy_price_max_date)){ const o=out[x.item_id]||(out[x.item_id]={}); if(!o.ordem||x.buy_price_max>o.ordem.p) o.ordem={p:x.buy_price_max,c:bm?"Mercado Negro":x.city}; } } }catch(e){}
  return out; }
async function imIr(tab){ const t=$(tab); if(t) t.click(); await new Promise(f=>setTimeout(f,60)); }
async function imAcao(k,id,q,nm){
  const m=/^T(\d)_(.+?)(?:@(\d))?$/.exec(id)||[], t=+m[1]||0, e=+(m[3]||0), code=(m[2]||"").replace(/_LEVEL\d$/,"");
  if(k==="mk"||k==="craft"){ try{ await pede("oficina"); }catch(err){ if(typeof toast==="function") toast("Não consegui abrir agora. Confira a sua conexão."); return; } }
  if(k==="mk"){ await imIr("t-mk"); try{ if(typeof setupMk==="function") setupMk(); MK.cat=""; const c=$("mkCat"); if(c) c.value=""; MK.sub=""; MK.tiers.clear(); MK.enchs.clear(); if(t>=4){ MK.tiers.add(t); MK.enchs.add(e); } ["mkTier","mkEnch"].forEach(x=>{ const b=$(x); if(b&&b._msel) b._msel.paint(); }); const f=$("mkFind"); f.value=nm.pt; MK.q=nm.pt.toLowerCase(); mkGatilho(); setTimeout(()=>{ const g=$("mkGo"); if(g&&!g.hidden&&!g.disabled) g.click(); },400); }catch(err){} return; }
  if(k==="bm"){ await imIr("t-mercado"); const f=$("bmFind"); if(f){ f.value=nm.pt; f.dispatchEvent(new Event("input",{bubbles:true})); } return; }
  if(k==="craft"){
    if(typeof COOK!=="undefined"&&COOK.r&&COOK.r[id]){ const ce=cookEnc(id); if(!CK_ENC.has(ce)){ CK_ENC.add(ce); store.set("ckEnc",JSON.stringify([...CK_ENC])); document.querySelectorAll("#ckEnc button").forEach(b=>b.setAttribute("aria-pressed",String(CK_ENC.has(+b.dataset.e)))); }   // o nível do item aparece na lista
      await imIr("t-cozinha"); const kind=COOK.r[id][1]; const b=document.querySelector(`[data-ck="${kind}"]`); if(b&&b.getAttribute("aria-pressed")!=="true") b.click();
      setTimeout(()=>{ const r=document.querySelector(`#ckTable tr[data-fav="${id}"]`); if(r){ r.scrollIntoView({block:"center",behavior:"smooth"}); if(r.getAttribute("aria-expanded")!=="true") r.click(); } },900); return; }
    if(/^(METALBAR|PLANKS|CLOTH|LEATHER|STONEBLOCK)$/.test(code)){ await imIr("t-refino"); setupOf(); ofApplyMode("refine"); OF.tier=t; OF.ench=e; ofFiltLoad(ofFiltSave()); const f=$("ofFind"); f.value=""; OF.q=""; renderOf(); return; }
    if(!BM) BM=await need("bm");
    if(BM[code]){ setupOf(); ofApplyMode("craft"); const sel=$("ofCat"); sel.value="g:"+BM[code][1]; store.set("ofCat",sel.value); OF.tier=t; OF.ench=e; ofFiltLoad(ofFiltSave());
      const n=nmKey(code,BM[code][0]); OF.q=n.toLowerCase(); $("ofFind").value=n; OF2.open.clear(); OF2.open.add(id); await imIr("t-craft"); try{ ofCards(); }catch(err){} renderOf(); }
    return; }
  if(k==="bag"){ const pr=await imPrecos([id],q); const b=pr[id]; bagAdd([{id:id.replace(/_LEVEL(\d)@\d$/,"_LEVEL$1"),q:1,nm:nm.pt,sell:b?b.p:0,sellC:b?b.c:""}]); return; }
  if(k==="copy"){ try{ await navigator.clipboard.writeText(LANG==="en"?nm.en:nm.pt); }catch(err){} return; }
}
async function itemMenu(id,q,x,y,origem){
  /* fabricar, refinar e rotação aparecem no menu: o código deles entra na primeira vez (js/partes.js) */
  imFechar(); const [nm]=await Promise.all([imNome(id),pede("builds","oficina","rotacao","menucraft").catch(()=>{})]), info=/^T(\d)_(.+?)(?:@(\d))?$/.exec(id), t=info?+info[1]:0, e=info?+(info[3]||0):0, code=info?info[2].replace(/_LEVEL\d$/,""):"";
  const menu=el("div",{class:"imenu",role:"menu","aria-label":"Ações do item "+nm.pt}); IM.el=menu;
  const hd=el("div",{class:"imenu-h"}); hd.append(iconImg(id,40,q),el("span",{},el("b",{text:nm.pt}),el("small",{class:"muted",text:`${t?`T${t}.${e}`:""}${q>1?` · ${QNAME[q]}`:""}`}))); menu.append(hd);
  const preco=el("p",{class:"imenu-p",text:"Procurando o menor preço nas cidades da royal…"}); menu.append(preco);
  const itens=[]; const add=(k,txt,sub)=>{ const b=el("button",{type:"button",class:"imenu-i",role:"menuitem"}); b.append(el("span",{text:txt})); if(sub) b.append(el("small",{text:sub})); b.addEventListener("click",()=>{ imFechar(); imAcao(k,id,q,nm); }); menu.append(b); itens.push(b); return b; };
  if(!BM&&typeof need==="function"){ try{ BM=await need("bm"); }catch(err){} }
  const gear=!!(BM&&BM[code]), cook=typeof COOK!=="undefined"&&COOK&&COOK.r&&!!COOK.r[id], ref=/^(METALBAR|PLANKS|CLOTH|LEATHER|STONEBLOCK)$/.test(code);
  add("mk","Procurar no Mercado");
  if(gear) add("bm","Ver no Mercado Negro");
  if(gear||cook||ref) add("craft",cook?"Como fazer (Cozinha e alquimia)":ref?"Como refinar (Refino)":"Como fabricar (Craft)");
  const eqBox=el("div",{class:"imenu-eq",hidden:true});
  if(gear&&t>=4&&bcEquivs(t+e).length>1){ const b=el("button",{type:"button",class:"imenu-i",role:"menuitem"}); b.append(el("span",{text:"Substituição de mesmo IP mais barata"}),el("small",{text:`${t}.${e} = ${bcEquivs(t+e).filter(([a,b])=>a!==t||b!==e).map(([a,b])=>a+"."+b).join(" = ")}`}));
    b.addEventListener("click",async()=>{ eqBox.hidden=false; eqBox.textContent="Consultando…"; const ids=bcEquivs(t+e).map(([a,b])=>`T${a}_${code}${b?"@"+b:""}`); const pr=await imPrecos(ids,q); eqBox.textContent="";
      const lst=ids.map(i=>({i,r:pr[i]})).sort((a,b)=>(a.r?a.r.p:Infinity)-(b.r?b.r.p:Infinity));
      for(const {i,r} of lst){ const mm=/^T(\d)_.+?(?:@(\d))?$/.exec(i); const li=el("div",{class:"imenu-eqr"+(i===id?" cur":"")}); li.append(iconImg(i,24,q),el("span",{text:`${mm[1]}.${mm[2]||0}${i===id?" (este)":""}`}),el("span",{class:"muted",text:r?r.c:"sem anúncio"}),el("b",{text:r?fmtS(r.p):"—"})); eqBox.append(li); } });
    menu.append(b,eqBox); itens.push(b); }
  /* fabricação: qualidade esperada pela spec e fabricar .0 e encantar (calcula só ao abrir) */
  if(gear&&t>=4&&typeof mcBox==="function"){ const b=el("button",{type:"button",class:"imenu-i",role:"menuitem","aria-expanded":"false"}); b.append(el("span",{text:"Fabricar: qualidade e encantar"}),el("small",{text:e?"chance de cada qualidade e se vale fabricar .0 e encantar":"chance de cada qualidade com a sua spec"}));
    let aberto=null; b.addEventListener("click",async()=>{ if(aberto){ aberto.remove(); aberto=null; b.setAttribute("aria-expanded","false"); return; } aberto=await mcBox(id,q); b.after(aberto); b.setAttribute("aria-expanded","true"); });
    menu.append(b); itens.push(b); }
  /* refino e cozinha: o lucro de fazer, sem sair do lugar (calcula só ao abrir) */
  const abre=(txt,sub,fn)=>{ const b=el("button",{type:"button",class:"imenu-i",role:"menuitem","aria-expanded":"false"}); b.append(el("span",{text:txt}),el("small",{text:sub}));
    let aberto=null; b.addEventListener("click",async()=>{ if(aberto){ aberto.remove(); aberto=null; b.setAttribute("aria-expanded","false"); return; } aberto=await fn(); b.after(aberto); b.setAttribute("aria-expanded","true"); }); menu.append(b); itens.push(b); };
  if(typeof mcRefBox==="function"&&mcRefId(id)&&t>=4){ const x=mcRefId(id); abre(x.cru?"Refinar este recurso":"Refinar: custo e lucro",`onde tem bônus e quanto sobra por unidade`,()=>mcRefBox(id)); }
  if(cook&&typeof mcCookBox==="function") abre("Efeito e lucro de fazer","o que faz e quanto rende uma fornada",()=>mcCookBox(id));
  if(typeof bagAdd==="function") add("bag","Pôr na bag");
  if(typeof lcAdd==="function"){ const lb=el("div",{class:"imenu-lc"}), qn=el("input",{type:"number",min:"1",step:"1",value:"1","aria-label":"Quantidade para a lista de compras"}), bt=el("button",{type:"button",class:"imenu-i",role:"menuitem"});
    bt.append(el("span",{text:"Pôr na lista de compras"}),el("small",{text:"na cidade mais barata agora"}));
    bt.addEventListener("click",async()=>{ const pr=await imPrecos([id],q); const x=pr[id]; lcAdd([{id,q:Math.max(1,Math.round(+qn.value||1)),nm:nm.pt+(t?` T${t}.${e}`:""),c:x&&x.c||"",p:x&&x.p||0,modo:"inst"}],"Menu do item"); imFechar(); });
    lb.append(bt,qn); menu.append(lb); itens.push(bt); }
  if(gear&&t>=4&&typeof ROT!=="undefined"&&typeof rotItem==="function"){ const cid=BM[code]&&BM[code][2];
    if(cid&&ROT_CIDADES.includes(cid)){ const ja=(ROT.itens[cid]||[]).includes(id); const b=el("button",{type:"button",class:"imenu-i",role:"menuitem"}); b.append(el("span",{text:ja?`Já está na rotação (${cid})`:"Pôr na Rotação de craft"}),el("small",{text:`na cidade com bônus: ${cid}`})); b.disabled=ja;
      b.addEventListener("click",()=>{ (ROT.itens[cid]=ROT.itens[cid]||[]).push(id); if(!ROT.cidades.includes(cid)) ROT.cidades.push(cid); rotSave(); imFechar(); if(typeof toast==="function") toast(`${nm.pt} entrou na rotação de ${cid}`); }); menu.append(b); itens.push(b); } }
  add("copy","Copiar o nome");
  /* de olho: guarda o item com um preço-alvo; o site confere de tempos em tempos e avisa quando o menor anúncio chega no alvo */
  const ol=olhoGet(id,q), ob=el("div",{class:"imenu-olho"}), ock=el("input",{type:"checkbox"}), oin=el("input",{type:"number",min:"1",step:"1",placeholder:"preço-alvo","aria-label":"Avisar quando o preço cair até"});
  ock.checked=!!ol; if(ol&&ol.alvo) oin.value=String(ol.alvo);
  const salvar=()=>{ if(ock.checked) olhoSet({id,q,nm:nm.pt,alvo:+oin.value>0?+oin.value:0}); else olhoDel(id,q); };
  ock.addEventListener("change",()=>{ if(ock.checked&&!oin.value&&IM.min) oin.value=String(Math.round(IM.min*0.9)); salvar(); if(ock.checked) olhoPermissao(); });
  oin.addEventListener("change",()=>{ if(+oin.value>0&&!ock.checked){ ock.checked=true; olhoPermissao(); } salvar(); });
  ob.append(el("label",{class:"imenu-olc"},ock," De olho"),el("span",{class:"imenu-olt",text:"alvo"}),oin); menu.append(ob);
  document.body.append(menu);
  const W=menu.offsetWidth, H=menu.offsetHeight; menu.style.left=Math.max(8,Math.min(x,innerWidth-W-8))+"px"; menu.style.top=Math.max(8,Math.min(y,innerHeight-H-8))+"px";
  if(itens[0]) itens[0].focus({preventScroll:true});
  menu.addEventListener("keydown",ev=>{ if(ev.target.tagName==="INPUT"&&ev.key!=="Escape") return; const i=itens.indexOf(document.activeElement); if(ev.key==="Escape"){ imFechar(); if(origem&&origem.focus) origem.focus(); } else if(ev.key==="ArrowDown"||ev.key==="ArrowUp"){ ev.preventDefault(); const n=itens.length; itens[(i+(ev.key==="ArrowDown"?1:-1)+n)%n].focus(); } });
  IM.min=0; const pr=await imPrecos([id],q,true); if(IM.el!==menu) return; const b=pr[id]||{};
  preco.textContent=""; const ln=(lab,x,cls)=>{ const d=el("div"); d.append(lab,el("b",{text:fmt(x.p)})," em ",el("b",{class:cls,text:x.c})); preco.append(d); };
  if(b.p){ IM.min=b.p; ln("Comprar: ",b,"imenu-c"); } else preco.append(el("div",{text:"Sem anúncio de venda recente nas cidades da royal."}));
  if(b.ordem) ln("Vender na hora: ",b.ordem,"imenu-v"); if(b.anuncio&&b.anuncio.c!==b.c) ln("Anunciar: ",b.anuncio,"imenu-v");
  if(!oin.value&&!ock.checked&&b.p) oin.placeholder=`ex.: ${fmt(Math.round(b.p*0.9))}`;
  /* vendas por dia e média de 7 dias (todas as cidades): dizem se o item tem saída e se o preço de agora está fora do normal */
  try{ const ki=typeof nk==="function"?nk(id):id, keys=SHOP_LOCS.map(c=>ki+"|"+c);
    if(typeof histFetch==="function"&&keys.some(k=>OF2.hs[k]==null)) await histFetch(keys);
    if(IM.el!==menu) return; let vol=0, sv=0, any=false; for(const k of keys){ const h=OF2.hs[k]; if(h&&h.vol>0){ vol+=h.vol; sv+=h.vol*h.avg; any=true; } }
    if(any){ const avg=sv/vol, d=el("div",{class:"imenu-vol"}); d.append("Vende ",el("b",{text:`${fmtU(vol)} por dia`}),` · preço médio de 7 dias ${fmt(Math.round(avg))}`); d.title="Vendas por dia: mediana dos últimos 7 dias, somando as cidades. Um dia fora da curva não mexe no número.";
      if(b.p&&avg>0){ const dif=(b.p-avg)/avg; if(Math.abs(dif)>=0.15) d.append(el("span",{class:dif>0?"loss":"gain",text:` · agora ${dif>0?"+":""}${dec(dif*100)}% da média`})); }
      preco.append(d); }
    else preco.append(el("div",{class:"imenu-vol muted",text:"Sem vendas registradas nos últimos 7 dias."}));
  }catch(err){}
}
document.addEventListener("contextmenu",ev=>{ const im=ev.target.closest&&ev.target.closest("img[data-item]"); if(!im||ev.shiftKey) return; ev.preventDefault(); itemMenu(im.dataset.item,+im.dataset.q||1,ev.clientX,ev.clientY,im.closest("[tabindex]")); });
document.addEventListener("click",ev=>{ if(IM.el&&!IM.el.contains(ev.target)) imFechar(); },true);
addEventListener("resize",imFechar); addEventListener("scroll",ev=>{ if(IM.el&&!IM.el.contains(ev.target)) imFechar(); },true);
/* toque longo (celular) */
{ let tm=null, x0=0, y0=0; document.addEventListener("pointerdown",ev=>{ if(ev.pointerType!=="touch") return; const im=ev.target.closest&&ev.target.closest("img[data-item]"); if(!im) return; x0=ev.clientX; y0=ev.clientY; clearTimeout(tm); tm=setTimeout(()=>{ itemMenu(im.dataset.item,+im.dataset.q||1,x0,y0,null); },550); });
  ["pointerup","pointercancel"].forEach(t=>document.addEventListener(t,()=>clearTimeout(tm))); document.addEventListener("pointermove",ev=>{ if(Math.abs(ev.clientX-x0)+Math.abs(ev.clientY-y0)>10) clearTimeout(tm); }); }
/* teclado: tecla de menu ou Shift+F10 numa linha que tem ícone de item */
document.addEventListener("keydown",ev=>{ if(!(ev.key==="ContextMenu"||(ev.shiftKey&&ev.key==="F10"))) return; const a=document.activeElement; const im=a&&(a.matches&&a.matches("img[data-item]")?a:a.querySelector&&a.querySelector("img[data-item]")); if(!im) return; ev.preventDefault(); const r=im.getBoundingClientRect(); itemMenu(im.dataset.item,+im.dataset.q||1,r.left,r.bottom+4,a); });

/* ===== De olho: itens marcados no menu do item, com preço-alvo (guardado neste navegador) ===== */
const OLHO_K="deOlho";
const olhoList=()=>{ try{ return JSON.parse(localStorage.getItem(OLHO_K)||"[]")||[]; }catch(e){ return []; } };
const olhoSave=l=>{ try{ localStorage.setItem(OLHO_K,JSON.stringify(l)); }catch(e){} olhoBadge(); };
const olhoGet=(id,q)=>olhoList().find(x=>x.id===id&&x.q===q);
function olhoSet(o){ const l=olhoList().filter(x=>!(x.id===o.id&&x.q===o.q)); const old=olhoGet(o.id,o.q); l.push({...old,...o,avisado:old&&old.alvo===o.alvo?old.avisado:0}); olhoSave(l); }
function olhoDel(id,q){ olhoSave(olhoList().filter(x=>!(x.id===id&&x.q===q))); }
/* notificação do navegador é opcional: só quem ligar no quadro De olho; o aviso na tela vale sempre */
const olhoNotif=()=>{ try{ return localStorage.getItem("deOlhoNotif")==="1"; }catch(e){ return false; } };
function olhoPermissao(){}
function olhoBadge(){ const b=$("olhoBtn"); if(!b) return; const n=olhoList().length; b.hidden=!n; const c=b.querySelector(".olho-n"); if(c) c.textContent=String(n); const al=olhoList().some(x=>x.avisado); b.classList.toggle("alerta",al); }
async function olhoConferir(){ const l=olhoList(); if(!l.length||document.hidden) return; const porQ={}; l.forEach(x=>(porQ[x.q]=porQ[x.q]||[]).push(x));
  let mudou=false;
  for(const q in porQ){ const ids=[...new Set(porQ[q].map(x=>x.id))]; const pr=await imPrecos(ids,+q);
    for(const x of porQ[q]){ const r=pr[x.id]; x.agora=r&&r.p?{p:r.p,c:r.c}:null; x.visto=Date.now(); mudou=true;
      if(x.alvo&&r&&r.p&&r.p<=x.alvo){ if(!x.avisado){ x.avisado=Date.now(); const msg=`${x.nm}: ${fmt(r.p)} em ${r.c} (alvo ${fmt(x.alvo)})`; toast("De olho: "+msg);
          try{ if(olhoNotif()&&"Notification" in window&&Notification.permission==="granted") new Notification("Balcão do Fumaça: preço no alvo",{body:msg}); }catch(e){} } }
      else if(x.avisado&&r&&r.p>x.alvo*1.05) x.avisado=0; } }
  if(mudou){ const cur=olhoList(); for(const x of l){ const c=cur.find(y=>y.id===x.id&&y.q===x.q); if(c) Object.assign(c,{agora:x.agora,visto:x.visto,avisado:x.avisado}); } olhoSave(cur); }
  if(document.querySelector(".olho-pop")) olhoAbrir(true); }
function olhoAbrir(re){ let pop=document.querySelector(".olho-pop"); if(pop&&!re){ pop.remove(); return; } if(!pop){ pop=el("div",{class:"olho-pop",role:"dialog","aria-label":"Itens de olho"}); document.body.append(pop); }
  pop.textContent=""; const l=olhoList(); pop.append(el("b",{class:"olho-h",text:"De olho"}));
  if(!l.length){ pop.append(el("p",{class:"muted small",text:"Nada aqui. Clique com o botão direito num item e marque De olho."})); }
  for(const x of l){ const r=el("div",{class:"olho-r"+(x.avisado?" ok":"")}); const del=el("button",{type:"button",class:"linkbtn",text:"tirar","aria-label":"Tirar "+x.nm+" de olho"}); del.addEventListener("click",()=>{ olhoDel(x.id,x.q); olhoAbrir(true); });
    r.append(iconImg(x.id,28,x.q),el("span",{class:"olho-nm",text:x.nm}),el("span",{class:"olho-p",text:x.agora?`${fmtS(x.agora.p)} em ${x.agora.c}`:"—"}),el("span",{class:"olho-a muted",text:x.alvo?`alvo ${fmtS(x.alvo)}`:"sem alvo"}),del); pop.append(r); }
  if("Notification" in window){ const nl=el("label",{class:"chk olho-nt"}), nc=el("input",{type:"checkbox"}); nc.checked=olhoNotif()&&Notification.permission==="granted";
    nc.addEventListener("change",async()=>{ let on=nc.checked; if(on&&Notification.permission!=="granted"){ try{ on=(await Notification.requestPermission())==="granted"; }catch(e){ on=false; } } nc.checked=on; try{ localStorage.setItem("deOlhoNotif",on?"1":"0"); }catch(e){} });
    nl.append(nc," Avisar também com notificação do navegador (opcional)"); pop.append(nl); }
  pop.append(el("p",{class:"tiny muted",text:"Confere a cada 5 minutos enquanto o site está aberto e avisa na tela quando o menor anúncio nas cidades da royal chega no alvo. Fica guardado neste navegador."}));
  const b=$("olhoBtn").getBoundingClientRect(); pop.style.top=(b.bottom+6)+"px"; pop.style.right=Math.max(8,innerWidth-b.right)+"px"; }
{ const b=$("olhoBtn"); if(b){ b.addEventListener("click",ev=>{ ev.stopPropagation(); olhoAbrir(); if(document.querySelector(".olho-pop")) olhoConferir(); }); document.addEventListener("click",ev=>{ const p=document.querySelector(".olho-pop"); if(p&&!p.contains(ev.target)&&ev.target!==b) p.remove(); }); }
  olhoBadge(); setTimeout(olhoConferir,15000); setInterval(olhoConferir,5*60e3); }

/* ===== aviso de varredura atrasada =====
   Com o Albion Overlay aberto por alguém, os preços T4 a T8 vêm da nuvem e as listas grandes carregam em segundos.
   Quando o bloco mais antigo da varredura passa do prazo (valido_min, 90 min), o site volta para a API pública com pausas:
   o selo "nuvem atrasada" no status de preços explica por que Todas, Mercado e Mercado Negro ficam lentos. */
async function nuvemSelo(){
  const box=$("whenBox"); if(!box) return; let fr=null, min=0;
  try{ VARR.t=0; fr=await varrFresca(); const e=VARR.est; if(e&&e.mais_antigo_em) min=Math.round((Date.now()-NUVEM.skew-Date.parse(e.mais_antigo_em))/60e3); else fr=null; }catch(e){ fr=null; }
  let s=box.querySelector(".nv-atr");
  if(fr===false){ if(!s){ s=el("span",{class:"nv-atr",text:"nuvem atrasada"}); box.append(s); }
    s.title=`A varredura de preços da nuvem está ${min>=120?`${Math.floor(min/60)} h`:`${min} min`} atrasada: ninguém com o Albion Overlay aberto agora. O site está usando a API pública com pausas, então listas grandes (Todas, Mercado, Mercado Negro) demoram mais. Os preços continuam certos.`; }
  else if(s) s.remove();
}
setTimeout(nuvemSelo,6000); setInterval(()=>{ if(!document.hidden) nuvemSelo(); },5*60e3);

/* ===== celular: filtros em gaveta =====
   Em telas até 700 px, o Craft/Refino mostra só a categoria e a busca, e o Mercado só a busca; o resto dos filtros abre no botão.
   No computador nada muda (o botão e a regra só existem no celular, pelo CSS). */
function gaveta(box,manter,rotulo){
  if(!box||box.dataset.gav) return; box.dataset.gav="1"; box.classList.add("gav");
  const kids=[...box.children]; kids.slice(manter).forEach(k=>k.classList.add("gav-x"));
  const bt=el("button",{type:"button",class:"gav-btn","aria-expanded":"false"}); const upd=()=>{ const ab=box.classList.contains("gav-aberta"); bt.textContent=ab?"Fechar filtros":rotulo; bt.setAttribute("aria-expanded",String(ab)); };
  bt.addEventListener("click",()=>{ box.classList.toggle("gav-aberta"); upd(); }); upd();
  if(kids[manter]) kids[manter].before(bt); else box.append(bt);
}
gaveta(document.querySelector("#ofRoot .of2-side"),1,"Mais opções");
gaveta(document.querySelector("#p-mk > .row-ctl"),1,"Filtros");
/* dica de primeiro uso: na primeira vez que o mouse passa num ícone de item, avisa que o botão direito abre o menu */
{ let dica=false; try{ dica=localStorage.getItem("dicaMenuItem")==="1"; }catch(e){}
  if(!dica){ const f=ev=>{ const im=ev.target.closest&&ev.target.closest("img[data-item]"); if(!im) return; document.removeEventListener("mouseover",f,true);
      try{ localStorage.setItem("dicaMenuItem","1"); }catch(e){} if(typeof toast==="function") toast(matchMedia("(hover:none)").matches?"Dica: segure o dedo num ícone de item para abrir o menu dele (preços, vendas por dia, fabricar, lista de compras).":"Dica: clique com o botão direito num ícone de item para abrir o menu dele (preços, vendas por dia, fabricar, lista de compras)."); };
    document.addEventListener("mouseover",f,true); } }

/* ================= cabeçalho flutuante nas listas longas =================
   As tabelas rolam com a página (o invólucro tem rolagem lateral, então position:sticky não funciona).
   Quando o cabeçalho de uma lista sai da tela, uma cópia dele fica presa logo abaixo da barra de cima,
   com as mesmas larguras e acompanhando a rolagem lateral. Clicar num título da cópia ordena a lista de verdade. */
(function(){
  const fh=el("div",{class:"fhead","aria-hidden":"true"}); fh.hidden=true; document.body.append(fh);
  let cur=null, key="", raf=0;
  const topY=()=>{ const t=document.querySelector("header.vip-top"); if(!t||getComputedStyle(t).display==="none") return 0; return t.getBoundingClientRect().bottom+14; };
  const headOf=w=>w.querySelector(":scope > table > thead, :scope table.bm2t > thead, :scope .of-lh");
  function build(w,h){
    fh.textContent=""; let c;
    if(h.tagName==="THEAD"){ const t=h.parentElement, tb=document.createElement("table"); tb.className=t.className; tb.style.width=t.offsetWidth+"px"; tb.style.margin="0";
      const ch=h.cloneNode(true); const os=h.querySelectorAll("th"), cs=ch.querySelectorAll("th"); os.forEach((o,i)=>{ if(cs[i]) cs[i].style.width=cs[i].style.minWidth=cs[i].style.maxWidth=o.getBoundingClientRect().width+"px"; });
      tb.append(ch); c=tb; }
    else { c=h.cloneNode(true); c.style.width=h.offsetWidth+"px"; }
    c.classList.add("fhead-in"); const box=el("div",{class:w.className+" fhead-box"}); box.append(c); fh.append(box);   // mesma classe do invólucro: os estilos de cabeçalho (.tbl th button…) valem na cópia
    fh.onclick=e=>{ const sel=h.tagName==="THEAD"?"th":".of-hs"; const a=e.target.closest(sel); if(!a) return; const i=[...fh.querySelectorAll(sel)].indexOf(a); const o=h.querySelectorAll(sel)[i]; if(o){ o.click(); setTimeout(ask,60); } };
  }
  function upd(){ raf=0;
    const y=topY(), panel=[...document.querySelectorAll("section.panel")].find(p=>!p.hidden); let hit=null;
    if(panel) for(const w of panel.querySelectorAll(".tbl")){ if(!w.offsetParent) continue; const h=headOf(w); if(!h||!h.offsetParent) continue;
      const r=h.getBoundingClientRect(), wr=w.getBoundingClientRect(); if(r.top<y&&wr.bottom>y+r.height+60){ hit=[w,h]; break; } }
    if(!hit){ fh.hidden=true; cur=null; return; }
    const [w,h]=hit, k=h.textContent+"|"+h.offsetWidth; if(cur!==w||k!==key){ build(w,h); cur=w; key=k; }
    const wr=w.getBoundingClientRect(); fh.hidden=false; fh.style.top=y+"px"; fh.style.left=wr.left+"px"; fh.style.width=w.clientWidth+"px";
    fh.firstChild.style.transform=`translateX(${-w.scrollLeft}px)`; fh.firstChild.style.width=w.scrollWidth+"px";
  }
  const ask=()=>{ if(!raf) raf=requestAnimationFrame(upd); };
  addEventListener("scroll",ask,{passive:true}); addEventListener("resize",()=>{ key=""; ask(); });
  document.addEventListener("scroll",e=>{ if(e.target&&e.target.classList&&e.target.classList.contains("tbl")) ask(); },{capture:true,passive:true});
  new MutationObserver(()=>{ key=""; ask(); }).observe(document.querySelector("main")||document.body,{childList:true,subtree:true});
})();

/* ================= "Mais filtros": os filtros secundários ficam recolhidos, com a contagem dos que estão ativos ================= */
function maisFiltros(row,nodes){
  nodes=nodes.filter(Boolean); if(!row||!nodes.length) return;
  const d=el("details",{class:"maisf"}), s=el("summary"), n=el("span",{class:"maisf-n"}), box=el("div",{class:"maisf-box"});
  s.append("Mais filtros",n); d.append(s,box); nodes.forEach(x=>{ x.classList.remove("gav-x"); box.append(x); }); if(row.classList.contains("gav")) d.classList.add("gav-x"); row.append(d);
  const segDef=new Map(); box.querySelectorAll(".seg").forEach(g=>segDef.set(g,[...g.querySelectorAll("button")].findIndex(b=>b.getAttribute("aria-pressed")==="true")));
  const conta=()=>{ let k=0;
    box.querySelectorAll("input").forEach(i=>{ if(i.closest("[hidden]")) return; if(i.type==="checkbox"){ if(i.checked!==i.defaultChecked) k++; } else if(i.placeholder&&i.value!=="") k++; });   // campos de filtro têm placeholder ("qualquer"); números de configuração não
    box.querySelectorAll("select").forEach(x=>{ if(!x.hidden&&x.selectedIndex>0) k++; });
    segDef.forEach((i0,g)=>{ const i=[...g.querySelectorAll("button")].findIndex(b=>b.getAttribute("aria-pressed")==="true"); if(i!==i0) k++; });
    n.textContent=k?` (${k} ${k===1?"ativo":"ativos"})`:""; d.classList.toggle("on",k>0); };
  box.addEventListener("change",conta); box.addEventListener("input",conta); box.addEventListener("click",()=>setTimeout(conta,0)); setTimeout(conta,800);
}
{ const q=s=>document.querySelector(s), lab=id=>{ const e=document.getElementById(id); return e&&e.closest("label"); };
  // Mercado Negro: ficam à vista busca, categoria, tipo, tier e o modo (fabricar ou revender)
  maisFiltros(q("#p-mercado > .row-ctl"),[lab("bmEnch"),lab("bmQualS"),q("#bmBuyCL"),q('#p-mercado .seg[aria-label^="Conta"]'),lab("bmFocus"),q("#bmFocBox"),lab("bmAtivo"),lab("bmMinVol")]);
  // Mercado: ficam à vista busca, categoria, tipo e tier
  maisFiltros(q("#p-mk > .row-ctl"),[lab("mkEnch"),lab("mkQual"),lab("mkCity"),lab("mkOnly")]);
}

/* ===== dados parados: quando o robô de uma aba para de trazer dados, a página diz isso à vista (não só a data nos detalhes) =====
   ref = elemento antes do qual o aviso entra; iso = data dos dados; horas = idade a partir da qual já devia ter vindo atualização */
function avisoParado(id,ref,iso,horas,oque){
  let p=$(id); const d=new Date(/T/.test(iso||"")?iso:(iso||"")+"T00:00:00Z"), h=(Date.now()-d)/36e5;
  if(!ref||!(h>horas)){ if(p) p.remove(); return false; }
  if(!p){ p=el("p",{class:"dados-parados",id,role:"status"}); ref.before(p); }
  const dias=Math.max(1,Math.round(h/24));
  p.textContent=""; p.append(el("b",{text:`Dados parados desde ${d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit",...(/T/.test(iso)?{}:{timeZone:"UTC"})})} (${dias===1?"há 1 dia":`há ${dias} dias`}).`}),
    ` A busca automática não trouxe ${oque} desde então. O que aparece abaixo é daquela data.`);
  return true;
}
