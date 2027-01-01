/* ================= aba Builds: cartões com ícones + combinações do Top Comps ================= */
let COMPS = null, bLine = [], bSort = "pop", bOpen = null, W2LINE = null, CODE2EN = null, bCompMode = [], bView = "build", cOpen = null;
const ROLE_PT = {rdps:"Dano à distância", mdps:"Dano corpo a corpo", front:"Frente", frontdps:"Frente e dano", healer:"Curandeiro"};
const LINE_ICON = {espada:"MAIN_SWORD",machado:"MAIN_AXE",maca:"MAIN_MACE",martelo:"MAIN_HAMMER",lanca:"MAIN_SPEAR",bordao:"2H_QUARTERSTAFF",adaga:"MAIN_DAGGER",luvas:"2H_KNUCKLES_SET1",arco:"2H_BOW",besta:"2H_CROSSBOW",metamorfo:"2H_SHAPESHIFTER_SET1",fogo:"MAIN_FIRESTAFF",gelo:"MAIN_FROSTSTAFF",arcano:"MAIN_ARCANESTAFF",sagrado:"MAIN_HOLYSTAFF",natureza:"MAIN_NATURESTAFF",maldito:"MAIN_CURSEDSTAFF"};
let GB = null, bCont = [];
function buildIdx(){
  if(W2LINE||!SPECS||!GEAR) return;
  W2LINE={}; for(const g of SPECS.g){ if(!g.k.startsWith("c:")) continue; for(const it of g.it) W2LINE[it[0]]=g.k.slice(2); }
  CODE2EN={}; for(const [n,k] of Object.entries(GEAR.n)) if(!CODE2EN[k]) CODE2EN[k]=n;
}
const codeName = c => nmKey(c,(CODE2EN&&CODE2EN[c])||c.replace(/^(2H_|MAIN_|OFF_|HEAD_|ARMOR_|SHOES_)/,"").replace(/_/g," ").toLowerCase());
const weaponOf = b => b.wc;
function tile(code,label,sub,big,tiers){ const t=el("div",{class:"btile"+(big?" big":"")}); const im=itemImg(code,tiers||[4,5,6,7,8,3]); t.append(im); if(label) t.append(el("span",{class:"bt-n",text:label})); if(sub) t.append(el("span",{class:"bt-s",text:sub})); return t; }
const MODOS = [["","Todas as Comps"],["Mists 2v2","Mists 2v2"],["Hellgate 2v2","Hellgate 2v2"],["Hellgate 5v5","Hellgate 5v5"],["Depths 3v3","Depths 3v3"],["Bomb (Group)","Bomb (Grupo)"],["Gank (Group)","Gank (Grupo)"],["Roaming Avalon","Roaming Avalon"],["Small Fight (ZvZ)","Pequeno Combate (ZvZ)"],["Ancient Lands 3v3","Ancient Lands 3v3"],["Ancient Lands 5v5","Ancient Lands 5v5"],["Ancient Lands 7v7","Ancient Lands 7v7"],["Ancient Lands 20v20","Ancient Lands 20v20"]];
const MODO_PT = Object.fromEntries(MODOS.filter(m=>m[0]));
let bMode = "";
const ROLE_RX = [[/heal|cura|reden|hallow|holy|vida|sacr/i,"Curandeiro"],[/tank|front|heavy|frente|stop|mace|martelo|hammer/i,"Frente"],[/rdps|range|kite|dist|ranged|bow|arco/i,"Dano à distância"],[/mdps|melee|dive|brawl|corpo|perto/i,"Dano corpo a corpo"]];
const roleOf = s => { const t=s||""; for(const [rx,n] of ROLE_RX) if(rx.test(t)) return n; return ""; };
const TIERV = {S:3,A:2,B:1};
/* Sinergia: só conta composições que usam EXATAMENTE a arma da build. Primeiro vê em qual conteúdo (modo) ela mais aparece;
   depois, nesse conteúdo, conta quais outras armas jogam junto. Pouca amostra = nenhuma recomendação. */
const SYN_MIN_COMPS = 3, SYN_MIN_PAR = 2, SYN_MIN_PCT = 0.3;
function synergyOf(b){
  const wc=weaponOf(b); const res={wc,porModo:{},modo:"",n:0,total:0,partners:{},roles:{},comps:[],ok:false};
  if(!wc||!COMPS) return res;
  const uses=COMPS.comps.filter(c=>c.slots.some(s=>s.arma===wc));
  for(const c of uses) for(const m of (c.modos||[])) if(m) res.porModo[m]=(res.porModo[m]||0)+1;
  const best=Object.entries(res.porModo).sort((x,y)=>y[1]-x[1])[0];
  res.modo=bMode||(best?best[0]:"");
  res.total=res.modo?COMPS.comps.filter(c=>(c.modos||[]).includes(res.modo)).length:0;
  for(const c of uses){
    if(res.modo&&!(c.modos||[]).includes(res.modo)) continue;
    const hit=c.slots.findIndex(s=>s.arma===wc); res.n++; res.comps.push({c,hit,w:1});
    const r=roleOf(c.slots[hit].papel); if(r) res.roles[r]=(res.roles[r]||0)+1;
    const seen=new Set([wc]);
    c.slots.forEach(s=>{ if(seen.has(s.arma)) return; seen.add(s.arma); res.partners[s.arma]=(res.partners[s.arma]||0)+1; });
  }
  res.comps.sort((x,y)=>((TIERV[y.c.tier]||0)-(TIERV[x.c.tier]||0))||(x.c.slots.length-y.c.slots.length));
  res.ok=res.n>=SYN_MIN_COMPS;
  return res;
}
const fmtN = n => Number.isInteger(n)?String(n):n.toFixed(1).replace(".",",");
const normCode = c => String(c||"").replace(/^T[0-9]+_/,"").replace(/@[0-9]+$/,"");
const COMP_GEAR = [["h","cabeca"],["a","peito"],["s","botas"],["c","cape"],["o","off"]];
const compLineOf = s => W2LINE&&W2LINE[normCode(s&&s.arma)];
/* o mesmo filtro de arma da aba Builds vale para composições: a linha escolhida tem que aparecer em alguma vaga */
const compLineOk = l => { if(!l) return false; const L=gbLinha({l}); return !!L&&L.soma>=L.min; };
const compSpec = c => Math.max(0,...(c.slots||[]).map(s=>{ const l=compLineOf(s), L=l&&gbLinha({l}); return L?L.soma:0; }));
const compKey = c => c&&c.id!=null?String(c.id):String(c&&c.nome||"");
const compData = () => `Fonte: Albion Online Builds (Top Comps) e AlbionOnlineGrind (Group Builds). Atualizado em ${(COMPS&&COMPS.atualizado||"").split("-").reverse().join("/")||" breve"}.`;
/* a estrela da composição vive no card da vista Composições (não nas builds que ela abre) */
function ccFavStar(c){
  if(typeof FAV==="undefined"||!c) return null;
  const st=FAV.star("comps",compKey(c));
  st.addEventListener("click",()=>{ if(FAV.on("comps")) renderBuilds(); });
  return st;
}
function compTags(c){
  const hd=el("div",{class:"cc-h"}); hd.append(el("b",{text:c.nome}));
  if(c.votos) hd.append(el("span",{class:"tag",text:`${c.votos} votos`}));
  if(c.tier) hd.append(el("span",{class:"tag tier-"+c.tier,text:"tier "+c.tier}));
  if(c.grupo) hd.append(el("span",{class:"tag",text:c.grupo==="grind"?"Grind":"Top Comps"}));
  (c.modos||[]).slice(0,2).forEach(m=>{ if(m) hd.append(el("span",{class:"tag",text:MODO_PT[m]||m})); });
  hd.append(el("small",{class:"muted",text:`${c.slots.length} jogadores${c.atualizado?", atualizada em "+c.atualizado.split("-").reverse().join("/"):""}`}));
  return hd;
}
function openComp(c){
  cOpen=compKey(c); bOpen=null; bView="comp"; renderBuilds();
  const box=$("bComps"); if(box) box.scrollIntoView({block:"start",behavior:"smooth"});
}
function compCard(r,opts={}){
  const {c,hit}=r, comFav=opts.fav!==false;
  const {card,act}=cardShell("ccard"+(comFav?" cc-favcard":"")+(opts.noOpen?"":" link"),false,null,"div","bcard",false);
  act.className="bc-act cc-act"; act.textContent="";   // a composição tem seu próprio botão, sem "Recolher"
  if(!opts.noOpen){ card.tabIndex=0; card.title="Ver as builds desta composição";
    const open=()=>openComp(c);
    card.addEventListener("click",open);
    card.addEventListener("keydown",e=>{ if(e.target!==card) return; if(e.key==="Enter"||e.key===" "){ e.preventDefault(); open(); } }); }
  const hd=compTags(c); card.append(hd);
  if(comFav){ const fav=ccFavStar(c); if(fav){ const rt=el("div",{class:"cc-fav"}); rt.append(fav); card.append(rt); } }
  const row=el("div",{class:"cc-row"}); const groups=[]; const idx=new Map();
  c.slots.forEach((s,i)=>{ if(idx.has(s.arma)){ groups[idx.get(s.arma)].n++; } else { idx.set(s.arma,groups.length); groups.push({s,n:1,me:false}); } if(i===hit) groups[idx.get(s.arma)].me=true; });
  groups.sort((x,y)=>(y.me-x.me)); const show=groups.slice(0,8);
  show.forEach(g=>{ const s=g.s; const sub=(s.papel&&!/^\d/.test(s.papel)?s.papel.slice(0,22):(s.tipo==="P"?"placa":s.tipo==="L"?"couro":s.tipo==="C"?"pano":"")); const t=tile(s.arma,codeName(s.arma),g.n>1?`×${g.n}`:sub,false,[8]); if(g.me) t.classList.add("me"); row.append(t); });
  if(groups.length>show.length) row.append(el("span",{class:"cc-more",text:`+${groups.length-show.length}`}));
  card.append(row);
  if(!opts.noOpen){
    const bt=el("button",{type:"button",class:"bc-more",text:"Ver builds →"});
    bt.addEventListener("click",e=>{ e.stopPropagation(); open(); });
    act.append(bt); card.append(act);
  }
  return card;
}
function goBuild(code){ const other=(GB||[]).find(x=>x.wc===code); if(!other) return false; bCont=[]; bLine=[]; bOpen=other.id; renderBuilds(); const t2=document.querySelector(".bcard.open"); if(t2) t2.scrollIntoView({block:"center",behavior:"smooth"}); return true; }
/* uma build por jogador da composição: usa o código da arma e, quando há várias builds da mesma arma,
   escolhe a que mais bate com elmo/peito/botas/capa/mão secundária da vaga */
function buildsForComp(c){
  if(!GB) return []; gbPrep();
  const idx=new Map();
  for(const b of GB){ const k=normCode(b.wc||b.w); if(k&&!idx.has(k)) idx.set(k,[]); idx.get(k).push(b); }
  const used=new Set();
  return (c.slots||[]).map(s=>{
    const arr=idx.get(normCode(s.arma))||[]; let best=null,bestScore=-1;
    for(const b of arr){ if(used.has(b.id)&&arr.length>1) continue;
      let score=0; for(const [bk,sk] of COMP_GEAR){ const want=normCode(s[sk]); if(want&&(b[bk]||[]).some(x=>normCode(x)===want)) score++; }
      if(score>bestScore){ bestScore=score; best=b; } }
    if(!best&&arr.length) best=arr[0];
    if(best) used.add(best.id);
    const wants=COMP_GEAR.filter(([,sk])=>s[sk]).length;
    return {s,b:best,exact:!!best&&bestScore===wants};
  });
}
function renderCompDetail(c){
  const wrap=el("div",{class:"cc-detail"}), head=el("div",{class:"ccd-head"});
  const back=el("button",{type:"button",class:"cc-back",text:"← Todas as composições"});
  back.addEventListener("click",()=>{ cOpen=null; renderBuilds(); }); head.append(back);
  head.append(el("h3",{class:"orn",text:c.nome}),compTags(c));
  if(c.autor) head.append(el("p",{class:"small muted",text:`Por ${c.autor}.`}));
  wrap.append(head);
  const found=buildsForComp(c), ok=found.filter(x=>x.b).length;
  wrap.append(el("p",{class:"small muted",text:`${ok} de ${c.slots.length} builds encontradas no catálogo da comunidade. Clique num card para ver os detalhes da build, como na aba Builds.`}));
  /* a lista de dentro da composição é a mesma lista da aba Builds: mesmos cards, largura, fonte e hover */
  const lista=el("div",{class:"blist ccd-list"});
  found.forEach((x,i)=>{
    const tags=[`${i+1}. ${x.s.papel||codeName(x.s.arma)}`,x.b?(x.exact?"build da vaga":"build parecida"):"sem build cadastrada"];
    if(x.b){ lista.append(buildCard(x.b,{tags,tier:8,fav:false})); return; }
    const miss=el("article",{class:"bcard"}), top=el("div",{class:"bc-top"}), mid=el("div",{class:"bc-mid"}), meta=el("div",{class:"bc-meta"});
    top.append(tile(x.s.arma,codeName(x.s.arma),null,false,[8]));
    mid.append(el("h4",{text:codeName(x.s.arma)}),meta); tags.forEach(t=>meta.append(el("span",{class:"tag",text:t})));
    top.append(mid); miss.append(top); lista.append(miss);
  });
  wrap.append(lista,el("p",{class:"tiny muted",text:compData()})); return wrap;
}
/* vista separada "Composições" dentro de Builds da comunidade: Top Comps + Group Builds do AlbionOnlineGrind */
function ensureCompBuilds(){
  if(GB||renderCompsList._g) return false;
  renderCompsList._g=1;
  need("builds-grind").then(d=>{ GB=d.builds; GBC=d.conteudos; GB_DATE=d.atualizado; gbPrep();
    renderCompsList._g=0; if(bView==="comp") renderBuilds(); }).catch(()=>{ renderCompsList._g=0; });
  return true;
}
function renderCompsList(){
  const box=$("bComps"); if(!box) return; box.textContent="";
  buildIdx();
  if(!COMPS){ box.append(el("div",{class:"cc-top"},el("h3",{class:"orn",text:"Composições"}),el("span",{class:"muted small",text:"Abrindo as composições…"}))); return; }
  const sel=cOpen?COMPS.comps.find(c=>compKey(c)===cOpen):null;
  if(cOpen&&!sel) cOpen=null;
  if(sel){
    if(ensureCompBuilds()){ box.append(el("div",{class:"cc-top"},el("h3",{class:"orn",text:"Composições"}),el("span",{class:"muted small",text:"Abrindo as builds…"}))); return; }
    box.append(renderCompDetail(sel)); return;
  }
  /* mesmos filtros da aba Builds: conteúdo, arma (a linha escolhida tem que estar na composição) e spec */
  const modos=new Map(); COMPS.comps.forEach(c=>(c.modos||[]).forEach(m=>{ if(m) modos.set(m,(modos.get(m)||0)+1); }));
  msel($("bCont"),{label:"",all:`Todas (${COMPS.comps.length} composições)`,
    opts:[...modos].sort((a,b)=>a[0].localeCompare(b[0],"pt")).map(([m,n])=>({k:m,t:MODO_PT[m]||m,n})),
    sel:bCompMode,onChange:s=>{ bCompMode=s; cOpen=null; renderBuilds(); }});
  const armasComp=c=>(c.slots||[]).map(s=>normCode(s&&s.arma)).filter(Boolean);
  msel($("bWeapons"),{label:"",all:"Todas",
    opts:armaOpts(COMPS.comps,armasComp,bLine),
    sel:bLine,onChange:s=>{ bLine=s; cOpen=null; renderBuilds(); }});
  const rf=$("bRefresh"); if(rf) rf.hidden=true;
  const only=$("bOnlyMine").checked;
  /* o mesmo “Só favoritos” do resto do site, agora filtrando as composições desta vista */
  const favRow=document.querySelector("#p-builds .bsortrow");
  const favCtl=typeof FAV!=="undefined"&&favRow?FAV.only("comps",favRow):null;
  if(favCtl) favCtl.hidden=false;
  const favOn=typeof FAV!=="undefined"&&FAV.on("comps");
  const lista=COMPS.comps.filter(c=>
    (!favOn||FAV.has("comps",compKey(c)))&&
    (!bCompMode.length||(c.modos||[]).some(m=>bCompMode.includes(m)))&&
    armaBate(bLine,armasComp(c))&&
    (!only||(c.slots||[]).some(s=>compLineOk(compLineOf(s)))));
  if(bSort==="nome") lista.sort((a,b)=>String(a.nome).localeCompare(String(b.nome),"pt"));
  else if(bSort==="spec") lista.sort((a,b)=>compSpec(b)-compSpec(a)||String(a.nome).localeCompare(String(b.nome),"pt"));
  else lista.sort((a,b)=>((+b.votos)||0)-((+a.votos)||0)||String(a.nome).localeCompare(String(b.nome),"pt"));
  const ct=$("bCount"); if(ct) ct.textContent=`${lista.length} ${lista.length===1?"composição":"composições"}`;
  box.append(el("div",{class:"cc-top"},el("h3",{class:"orn",text:"Composições"})));
  if(!lista.length){ box.append(el("p",{class:"empty",text:favOn?"Nenhuma composição favorita nesta seleção. Desmarque “Só favoritos” para ver todas.":"Nenhuma composição com estes filtros. A arma escolhida precisa estar em alguma vaga da composição."})); return; }
  const pg=pgSlice("bComps",lista,[bCompMode.join(","),bLine.join(","),only,bSort,favOn].join("|"),renderBuilds), grid=el("div",{class:"cc-grid"});
  pg.items.forEach(c=>grid.append(compCard({c,hit:-1})));
  box.append(grid,pg.bar,el("p",{class:"tiny muted",text:compData()}));
}
function synergyPanel(b){
  const box=el("div",{class:"bsyn"});
  if(!COMPS){ box.textContent="Abrindo as composições…"; return box; }
  box.append(el("h4",{text:"Combina com"}));
  const s=synergyOf(b);
  const gs=el("div",{class:"seg sm wrap",role:"group","aria-label":"Conteúdo"});
  const chips=[["","Onde mais é usada"]].concat(MODOS.filter(m=>m[0]&&s.porModo[m[0]]).sort((x,y)=>s.porModo[y[0]]-s.porModo[x[0]]))
    .map(([k,t])=>[k,k?`${t} (${s.porModo[k]})`:t]);
  segButtons(gs,chips,bMode,k=>{ bMode=k; renderBuilds(); });
  if(chips.length>1) box.append(gs);
  const nome=codeName(s.wc);
  if(!s.modo){ box.append(el("p",{class:"small muted",text:`Nenhuma composição do Top Comps usa ${nome}. Sem dados suficientes, não há recomendação de sinergia para esta build.`})); return box; }
  const cont=MODO_PT[s.modo]||s.modo;
  if(!s.ok){ box.append(el("p",{class:"small muted",text:`${nome} aparece em apenas ${s.n} composição(ões) de ${cont}. É pouco para recomendar sinergia, então não vou sugerir nada para esta build.`})); return box; }
  box.append(el("p",{class:"small",text:`${nome} é mais usada em ${cont}: aparece em ${s.n} de ${s.total} composições. Estas são as armas que jogam com ela nessas composições:`}));
  const roles=Object.entries(s.roles).sort((x,y)=>y[1]-x[1]);
  if(roles.length){ const rr=el("div",{class:"bc-meta"}); rr.append(el("small",{class:"muted",text:"Função nas composições:"})); roles.forEach(([r,n])=>rr.append(el("span",{class:"tag",text:`${r} ×${n}`}))); box.append(rr); }
  const top=Object.entries(s.partners).filter(([,n])=>n>=SYN_MIN_PAR&&n/s.n>=SYN_MIN_PCT).sort((x,y)=>y[1]-x[1]).slice(0,8);
  if(!top.length) box.append(el("p",{class:"small muted",text:"As composições são variadas e nenhuma arma se repete o bastante ao lado dela. Sem recomendação."}));
  else {
    const row=el("div",{class:"cc-row sum"});
    for(const [arma,n] of top){ const pct=Math.round(100*n/s.n); const t=tile(arma,codeName(arma),`${n} de ${s.n} (${pct}%)`); const has=(GB||[]).some(x=>x.wc===arma); if(has){ t.classList.add("link"); t.title="Ver as builds de "+codeName(arma); t.tabIndex=0; t.addEventListener("click",()=>goBuild(arma)); t.addEventListener("keydown",e=>{ if(e.key==="Enter") goBuild(arma); }); } row.append(t); }
    box.append(row);
  }
  box.append(el("h4",{text:"Composições de exemplo"}));
  const list=el("div",{class:"cc-list"}); s.comps.slice(0,4).forEach(r=>list.append(compCard(r,{fav:false}))); box.append(list);
  box.append(el("p",{class:"tiny muted",text:`Fonte: Albion Online Builds (Top Comps) e AlbionOnlineGrind (Group Builds). Atualizado em ${(COMPS.atualizado||"").split("-").reverse().join("/")||" breve"}.`}));
  return box;
}
const GEAR_SLOTS = [["h","Elmo"],["a","Peito"],["s","Botas"],["c","Capa"],["o","Secundária"]];
let IMG_TIER=0;   // quando a build vem de uma composição, todos os itens aparecem como T8
/* ícone de item; mora aqui porque builds.js entra antes de zvz.js e já pode desenhar enquanto o outro ainda baixa */
function zimg(code,t,e,cls,q=1){
  const im=el("img",{class:cls||"nico",alt:"",width:"28",height:"28",loading:"lazy",decoding:"async"}); im.referrerPolicy="no-referrer";
  let ids; const mk=()=>{ ids=[`T${t}_${code}${e?"@"+e:""}`]; if(e) ids.push(`T${t}_${code}`); }; mk();
  let i=0; const set=()=>iconSrc(im,ids[i],()=>{ if(++i<ids.length) set(); else icoSem(im); },q); set(); im._q=nq=>{ if(nq===q) return; q=nq; i=0; im.classList.remove("nico-off"); set(); };
  /* troca o tier/encanto do ícone (ex.: ao escolher "T6 equivalente") */
  im._id=(nt,ne)=>{ if(nt===t&&ne===e) return; t=nt; e=ne; mk(); i=0; im.classList.remove("nico-off"); set(); }; return im;
}
function fullImg(id,cls,q=1){
  const m=/^T(\d)_(.+?)(?:@(\d))?$/.exec(id||""); if(!m) return null;
  const cod=m[2];
  /* as composições forçam T8 nos equipamentos, mas poção/comida e alguns artefatos só existem em tiers menores */
  const tier=IMG_TIER&&typeof ICONS_LOCAL!=="undefined"&&ICONS_LOCAL.has(`T${IMG_TIER}_${cod}`)?IMG_TIER:+m[1];
  const im=zimg(cod,tier,+(m[3]||0),cls||"nico",q); const n=codeName(cod); im.title=n+(m[3]?" ."+m[3]:""); im.alt=n; return im;
}
function gbPrep(){
  buildIdx(); if(!GB||!W2LINE) return;
  for(const b of GB){ if(b.wc) continue; b.wc=b.w.replace(/^T\d_/,"").replace(/@\d$/,""); b.l=W2LINE[b.wc]||""; b.nome=codeName(b.wc); }
}
const SPEC_MED = 75;   // média por arma da linha: 75 em 8 armas = 600 de 960 (a soma que o jogo mostra no centro da linha de maestria)
/* base = maestria da linha; item = spec da arma específica da build; árvore = soma das specs da linha */
const gbBase = b => b.l ? (+((typeof spMastery==="function" ? spMastery("c:"+b.l) : ((PF.armas||{})[b.l]||0)))||0) : 0;
const gbSpec = b => b.l ? (+(((PF.sp||{})["c:"+b.l]||{}).s||{})[b.wc]||0) : 0;
/* soma das specs de todas as armas da linha, igual ao número no centro da linha de maestria no jogo (ex.: 674/960 nos arcos: 8 armas, cristal incluído) */
function gbLinha(b){ if(!b.l||typeof SPECS==="undefined"||!SPECS) return null; const g=SPECS.g.find(x=>x.k==="c:"+b.l); if(!g) return null;
  const its=g.it, sp=(((PF.sp||{})["c:"+b.l]||{}).s)||{}; const soma=its.reduce((a,[c])=>a+(+sp[c]||0),0), max=its.length*120;
  return {soma,max,min:Math.round(SPEC_MED*its.length)}; }
const gbOk = b => { const L=gbLinha(b); return !!L&&L.soma>=L.min; };
const gbSoma = b => { const L=gbLinha(b); return L?L.soma:0; };
function gbSpecTag(b){ if(!b.l) return null; const L=gbLinha(b), base=gbBase(b), nv=gbSpec(b);
  if(!L) return null;
  return el("span",{class:"tag"+(L.soma>=L.min?" good":""),text:`base ${base} · item ${nv} · árvore ${L.soma}/${L.max}`,title:`${b.nome}: base (maestria da linha) ${base}; item (spec desta arma) ${nv}; árvore (soma das specs da linha) ${L.soma} de ${L.max}. A partir de ${L.min} (média ${SPEC_MED} por arma) a build conta como sua.`}); }
function gbGaps(b){ const miss=new Set(); for(const sl of ["h","a","s"]) for(const id of (b[sl]||[]).slice(0,1)){ const m=/^T\d_(?:HEAD|ARMOR|SHOES)_(PLATE|LEATHER|CLOTH)/.exec(id); const t=m&&({PLATE:"placa",LEATHER:"couro",CLOTH:"pano"})[m[1]]; if(t&&armorLv(t)<1) miss.add(t); } return [...miss]; }
/* IP de cada peça embaixo do ícone; a mais baixa fica em vermelho (o que puxa a média para baixo) */
/* "Qualidade de todas as peças" sobe para a barra de controles (junto de Set e Tier) */
function qMoveTop(card){ const q=card.querySelector(".kx-qtop"), bar=card.querySelector(".kx-alb"); if(!q||!bar) return; const ref=bar.querySelector(".bc-more"); bar.insertBefore(q,ref); }
function ipApply(b){ const els=b._bipEls, parts=b._ipParts; if(!els||!parts) return; const vals=parts.filter(p=>p.slot!=="c").map(p=>Math.round(p.ip)), min=Math.min(...vals), mix=vals.some(v=>v!==min);   // a capa não ganha maestria, então nunca é "a que puxa para baixo"
  for(const k in els){ const p=parts.find(x=>x.slot===k); const e=els[k]; if(!p){ e.textContent=""; e.classList.remove("low"); continue; } const v=Math.round(p.ip); e.textContent=String(v); const low=mix&&k!=="c"&&v===min; e.classList.toggle("low",low); e.title=low?"A peça com menor IP: puxa a média da build para baixo":""; } }
function gbStrip(b){
  const row=el("div",{class:"bgear"}); b._bipEls={};
  const w1=[b.w].flat()[0]||"", w2=[b.w2].flat()[0]||"", d1=/^T\d_2H_/.test(w1);
  for(const [sl] of [["w"],["o"],["h"],["a"],["s"],["c"]]){ const ids=sl==="w"?[w1,w2,d1&&w2&&!/^T\d_2H_/.test(w2)?(b.o||[])[1]:""].filter(Boolean):(b[sl]||[]).filter(Boolean); if(!ids||!ids.length||!ids[0]||(sl==="o"&&d1)) continue; const box=el("div",{class:"bg"+(sl==="w"?" bg-w":"")}); const im=qImg(b,sl,ids[0],"nico bi"); if(im) box.append(im);
    const n=el("span",{class:"bg-ip"}); b._bipEls[sl]=n; box.append(n);
    if(ids.length>1){ const alt=el("div",{class:"bg-alt",title:sl==="w"?"Set 2":"ou"}); ids.slice(1,3).forEach(i=>{ const x=qImg(b,sl,i,"nico bi-s"); if(x) alt.append(x); }); box.append(alt); } row.append(box); }
  const cons=[...(b.p||[]).slice(0,2),...(b.f||[]).slice(0,2)]; if(cons.length){ const box=el("div",{class:"bg cons"}); cons.forEach(i=>{ const x=fullImg(i,"nico bi-s"); if(x) box.append(x); }); row.append(box); }
  ipApply(b); return row;
}
/* Build completa em formato de killboard: uma casa por peça, com ícone grande, nome e tier; alternativas logo abaixo. */
const KB_CONS_PT={POTION_ACID:"Poção Ácida",POTION_BERSERK:"Poção de Fúria",POTION_CLEANSE:"Poção de Purificação",POTION_CLEANSE2:"Poção de Purificação",POTION_COOLDOWN:"Poção de Recarga",POTION_ENERGY:"Poção de Energia",POTION_GATHER:"Poção de Coleta",POTION_HEAL:"Poção de Cura",POTION_LAVA:"Poção de Lava",POTION_MOB_RESET:"Poção de Reinício de Monstros",POTION_REVIVE:"Poção de Ressurreição",POTION_SLOWFIELD:"Poção Lentidão",POTION_STONESKIN:"Poção Pele de Pedra",POTION_TORNADO:"Poção Tornado",MEAL_OMELETTE:"Omelete",MEAL_OMELETTE_AVALON:"Omelete de Avalon",MEAL_OMELETTE_DRAGONAREA:"Omelete de Dragão",MEAL_OMELETTE_FISH:"Omelete de Peixe",MEAL_PIE:"Torta",MEAL_PIE_FISH:"Torta de Peixe",MEAL_ROAST:"Assado",MEAL_ROAST_FISH:"Assado de Peixe",MEAL_SANDWICH:"Sanduíche",MEAL_SANDWICH_AVALON:"Sanduíche de Avalon",MEAL_SANDWICH_FISH:"Sanduíche de Peixe",MEAL_SOUP:"Sopa",MEAL_STEW:"Ensopado",MEAL_STEW_AVALON:"Ensopado de Avalon",MEAL_STEW_FISH:"Ensopado de Peixe"};
/* nomes de itens que o dicionário de códigos não tem (ferramentas, mochilas, montarias…) vêm do catálogo, carregado sob demanda */
let CATN=null, CATN_P=null; const catLoad=()=>CATN_P||(CATN_P=need("catalog").then(c=>{ CATN=new Map(); for(const r of c.i){ const k=r[0].replace(/^T\d+_/,""); if(!CATN.has(k)) CATN.set(k,r); } return CATN; }).catch(()=>null));
const itemNome = c => { if(KB_CONS_PT[c]) return KB_CONS_PT[c]; if(CODE2EN&&CODE2EN[c]) return codeName(c); if(CATN&&CATN.has(c)){ const r=CATN.get(c); return (LANG==="en"?r[6]:r[5])||r[6]||codeName(c); } if(!CATN_P) catLoad(); return codeName(c); };
function idInfo(id){ const m=/^T(\d)_(.+?)(?:@(\d))?$/.exec(id||""); return m?{c:m[2],t:+m[1],e:+(m[3]||0)}:null; }
const SPELL = id => `https://render.albiononline.com/v1/spell/${id}.png`;
/* nome e descrição das habilidades (data/skills.json) no idioma escolhido em "Nomes" */
let SKS=null, SKS_P=null; const skLoad=()=>SKS_P||(SKS_P=need("skills").then(d=>{ SKS=d; return d; }).catch(()=>null));
const spellName=id=>{ const v=SKS&&SKS.s[id]; if(v) return LANG==="en"?v[2]:v[0];
  return id.replace(/^PASSIVE_/,"").replace(/_/g," ").toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()); };   /* sem tradução: ao menos o ID vira um nome legível */
/* ===== números da descrição por tier =====
   data/skills.json traz {d80} dano, escudo e energia, {c50} cura, {r0.15} resistência, {t1.43} segundos de controle, {m9} metros de empurrão e {k0.3} carga.
   A conta é a do jogo (gamedata.json: AbilityPowerProgression e ItemPowerProgression), com o IP da peça:
   força = poder de habilidade ÷ 100 × 1,0918^(IP÷100) (1,0825 nas armas de uma mão)
   dano = base × força · cura = base × força^0,663445601 · resistência = 200 × base × força^0,336554399 · carga = 25 × base × (força^2,264101591 − 1)
   controle = base × poder ÷ 100 × 1,0564^(IP÷100) (1,0474 em uma mão) × 0,7. Porcentagem, contagem, raio e recarga não mudam com o IP. */
const skDonoM=()=>skDonoM.m||(skDonoM.m=(()=>{ const m={}; for(const [c,g] of Object.entries(SKS.i)) g.flat().forEach(s=>{ m[s]=m[s]||"T8_"+c; }); for(const [c,g] of Object.entries(SKS.t||{})) g.forEach(s=>{ m[s]=m[s]||"T8_"+c; }); return m; })());
function skIP(id,q){ const m=idInfo(id); if(!m) return null; const fx=SKS&&SKS.ip&&SKS.ip[`T${m.t}_${m.c}`], qb=(typeof IP_QUAL!=="undefined"&&IP_QUAL[q||1])||0; if(fx) return {ip:fx+100*m.e+qb,ficha:0};
  const r=typeof ipItem==="function"&&SPECS?ipItem(id):null; const ex=typeof IS_EXAMPLE!=="undefined"&&IS_EXAMPLE;   /* a ficha de exemplo não é a da pessoa: conta sem especialização */
  return r?(ex?{ip:r.base+qb,ficha:0}:{ip:r.ip+qb,ficha:r.ip-r.base}):{ip:100*m.t+300+100*m.e+qb,ficha:0}; }
function skConta(cod,ip){ const [ap,um]=(SKS&&SKS.f&&SKS.f[cod])||[100,0], n=ip/100, P=ap/100*Math.pow(um?1.0825:1.0918,n), C=ap/100*Math.pow(um?1.0474:1.0564,n)*.7;
  return {d:v=>v*P,c:v=>v*Math.pow(P,.663445601),r:v=>200*v*Math.pow(P,.336554399),k:v=>25*v*(Math.pow(P,2.264101591)-1),t:v=>v*C,m:v=>v*C}; }
/* peça da descrição: {id,q}, só o id, ou uma função que devolve um dos dois; sem peça vale um item T8 que tem a habilidade */
const skPeca=(id,pc)=>{ pc=typeof pc==="function"?pc():pc; pc=typeof pc==="string"?{id:pc}:pc; return pc&&pc.id?pc:{id:SKS&&skDonoM()[id]||"",q:1}; };
const spellDesc=(id,pc)=>{ const v=SKS&&SKS.s[id], tx=(v&&(LANG==="en"?v[3]:v[1]))||""; if(!tx.includes("{")) return tx;
  pc=skPeca(id,pc); const x=skIP(pc.id,pc.q); if(!x) return tx.replace(/\{\w([\d.]+)\}/g,"?"); const F=skConta(idInfo(pc.id).c,x.ip);
  return tx.replace(/\{([dcrktm])([\d.]+)\}/g,(_,k,b)=>{ const n=F[k](+b), s=k==="t"||k==="m"?String(+n.toFixed(2)):n<10&&k==="d"?String(+n.toFixed(1)):String(Math.round(n+1e-9)); return (LANG==="en"?s:s.replace(".",","))+(k==="t"?" s":k==="m"?" m":""); }); };
const skTemConta=id=>{ const v=SKS&&SKS.s[id]; return !!v&&v[1].includes("{"); };
/* "T8.1, Obra-prima, IP 1300 (com a sua ficha)" */
function skDe(id,pc){ pc=skPeca(id,pc); const m=idInfo(pc.id), x=m&&skIP(pc.id,pc.q); return x?`T${m.t}${m.e?"."+m.e:""}${pc.q>1?", "+QNAME[pc.q]:""}, IP ${x.ip}${x.ficha?" (com a sua ficha)":""}`:""; }
function spellTip(im,id,pc){ const set=()=>{ const d=spellDesc(id,pc), de=d&&skTemConta(id)&&skDe(id,pc); im.title=spellName(id)+(d?"\n\n"+d:"")+(de?"\n\nValores para "+de:""); }; set(); im.addEventListener("mouseenter",set); if(!SKS) skLoad().then(set); }
function spellImg(id,cls,pc){ const im=el("img",{class:(cls||"kx-sp")+" kx-spell",alt:"",loading:"lazy",decoding:"async"}); im.referrerPolicy="no-referrer"; spellTip(im,id,pc);
  /* primeiro o arquivo local (icons/spells/ID.png, baixado pelo script), depois o render oficial do jogo */
  const fontes=[`icons/spells/${id}.png`,SPELL(id)]; let i=0; im.onerror=()=>{ if(++i<fontes.length) im.src=fontes[i]; else im.remove(); }; im.src=fontes[0]; return im; }
/* rótulo de texto: corrige sozinho quando o dicionário de skills chega depois da renderização */
function spellLabel(id){ const sp=el("span",{text:spellName(id)}); const set=()=>{ sp.textContent=spellName(id); }; if(!SKS) skLoad().then(set); return sp; }
/* comidas, poções e capas: a habilidade é fixa do item, do jogo (data/cons.json e cons-spells.json).
   Não há escolha: o efeito acompanha o item e aparece nele, como as skills do set. */
let COS=null, COS_P=null, CSPELL=null;
const cosLoad=()=>COS_P||(COS_P=Promise.all([need("cons"),need("cons-spells")]).then(([d,s])=>{
  COS=d; CSPELL=s; cosGeneric(); if(typeof CONS_PT!=="undefined") for(const k in CONS_PT) if(d.c[k]) CONS_PT[k]=d.c[k].n; return d;
}).catch(()=>null));
const cosFxTxt = d => (d||"").replace(/^Condição:\s*/,"Quando: ").replace(/\n+Efeito:\s*/,"\nEfeito: ").replace(/\s+m\s+ao seu/,"m ao seu").trim();
function cosInfo(id){ if(!COS) return null; const i=idInfo(id); if(!i) return null; const base=`T${i.t}_${i.c}`;
  if(/^CAPEITEM_/.test(i.c)) return {n:COS.kn[base]||null,p:COS.k[i.c]||[]};
  if(/^(MEAL|POTION|FISH)_/.test(i.c)){ const x=COS.c[base+(i.e?`@${i.e}`:"")]||COS.c[base]; return x?{n:x.n,d:x.d}:null; }
  return null; }
/* nome genérico por código (sem "Menor" e "Maior"), usado onde só se conhece o código */
function cosGeneric(){ if(!COS) return; const by={}; for(const k in COS.c){ if(k.includes("@")) continue; const code=k.replace(/^T\d_/,""), t=+k[1], n=COS.c[k].n; if(!n) continue; if(!by[code]||t<by[code].t) by[code]={t,n}; }
  for(const code in by) KB_CONS_PT[code]=by[code].n.replace(/\s+(Menor|Maior)$/,""); }
const consNome = key => { const x=cosInfo(String(key).replace(/^(T\d_)/,"$1")); return x&&x.n||null; };
const CONS_LAB={p:"Poção",f:"Comida",c:"Capa"}, CONS_RE=/^(MEAL|POTION|FISH|CAPEITEM)_/;
function consInfo(id){ const x=cosInfo(id); if(!x) return null; const ii=idInfo(id)||{};
  const partes=(x.p&&x.p.length?x.p.map(p=>(p.n?`${p.n}\n\n`:"")+cosFxTxt(p.d||"")):x.d?[cosFxTxt(x.d)]:[]).map(s=>s.trim()).filter(Boolean);
  return {nome:x.n||itemNome(ii.c||""),partes,txt:partes.join("\n\n").trim()||(CONS_RE.test(ii.c||"")?"Item comum, sem habilidade.":"")}; }
function consInfoWait(id,fn){ const go=()=>{ const x=consInfo(id); if(x) fn(x); }; if(COS) go(); else cosLoad().then(go); }
function consName(id,node){ consInfoWait(id,x=>{ if(x.nome&&node) node.textContent=x.nome; }); return node; }
const consShort=x=>{ const t=(x.partes[0]||x.nome||"").replace(/\s+/g," ").trim(); return t.length>104?t.slice(0,101)+"…":t; };
/* o jogo tem um spell próprio para cada efeito: @consumespell da poção/comida e craftspell da capa.
   O nome e o texto vêm do cons.json (português); o ícone vem do render de spell do jogo. */
function consSpell(id){ const i=idInfo(id); if(!i||!CSPELL) return null;
  return /^CAPEITEM_/.test(i.c)?(CSPELL.k[i.c]||null):(CSPELL.c[`T${i.t}_${i.c}${i.e?"@"+i.e:""}`]||CSPELL.c[`T${i.t}_${i.c}`]||null); }
function consSpellImg(sp,cls,id){
  const im=el("img",{class:(cls||"nico")+" kx-spell",alt:"",loading:"lazy",decoding:"async"}); im.referrerPolicy="no-referrer"; im.dataset.spell=sp;
  const fontes=[`icons/spells/${sp}.png`,SPELL(sp)]; let i=0;
  im.onerror=()=>{ if(++i<fontes.length) im.src=fontes[i]; else if(id) iconSrc(im,id,()=>im.remove()); else im.remove(); };
  im.src=fontes[0]; return im;
}
function consImg(id,cls){
  const classes=(cls||"nico")+" kb-cosi", titleIt=node=>{ if(node) consInfoWait(id,x=>{ node.title=x.nome+(x.txt?"\n\n"+x.txt:""); }); };
  const sp=consSpell(id);
  if(sp){ const im=consSpellImg(sp,classes,id); titleIt(im); return im; }
  const im=fullImg(id,classes); titleIt(im);
  /* primeira renderização pode acontecer antes do catálogo chegar: troca pelo spell assim que ele aparece */
  cosLoad().then(()=>{ const s2=consSpell(id); if(!s2||!im.parentNode) return; const fresh=consSpellImg(s2,classes,id); im.replaceWith(fresh); titleIt(fresh); });
  return im;
}
function consSkillCell(id,slot){
  const c=el("div",{class:"kx-sk",role:"listitem"});
  const im=consImg(id,"kx-sk-i"); if(im) c.append(im);
  const lab=el("small",{text:CONS_LAB[slot]||"Item"}), tx=el("span",{}); c.append(lab,tx);
  consInfoWait(id,x=>{ tx.textContent=consShort(x); c.title=x.nome+(x.txt?"\n\n"+x.txt:""); if(im) im.title=c.title; });
  return c;
}
function kxItem(id,skills,b,slot){
  const i=idInfo(id); const row=el("div",{class:"kx-it"}); if(!i) return row;
  const im=b&&slot?qImg(b,slot,id,"nico kx-i"):fullImg(id,"nico kx-i"); if(im) row.append(im);
  const tx=el("div",{class:"kx-tx"}); const nb=el("b",{text:itemNome(i.c),title:`T${i.t}${i.e?"."+i.e:""}`}); tx.append(nb);
  if(skills&&skills.length){ const sp=el("div",{class:"kx-sps"}); skills.forEach(x=>sp.append(spellImg(x))); tx.append(sp); }
  if(CONS_RE.test(i.c)) consName(id,nb);
  row.append(tx); return row;
}
/* ---- quadro de habilidades no estilo do quadro de equipamento do jogo ----
   A arma tem Q, W, E e passiva; elmo/peito/botas têm a ativa da peça e a passiva. */
/* ===== filtro por arma: família (Espadas) e, abrindo a seta, cada arma dela. Uma build conta pela arma do Set 1 e pela do Set 2. ===== */
/* peça de cada set: [Set 1, Set 2]. Sem peça própria, o Set 2 usa a do Set 1; "" na primeira posição = só o Set 2 tem */
const pecaDo=(arr,i)=>{ const a=[].concat(arr||[]); return (i&&a[1])||a[0]||""; };
const semTier=id=>String(id||"").replace(/^T\d+_/,"").replace(/@\d$/,"");
const armasDe=b=>[b.w,b.w2].flat().filter(Boolean).map(semTier);
function armaOpts(itens,armas,sel){ buildIdx(); const L=W2LINE||{}, nl=new Map(), nw=new Map(), soma=(m,k)=>m.set(k,(m.get(k)||0)+1);
  itens.forEach(x=>{ const cs=new Set(armas(x).filter(c=>L[c])); cs.forEach(c=>soma(nw,c)); new Set([...cs].map(c=>L[c])).forEach(l=>soma(nl,l)); });
  sel.forEach(k=>{ if(L[k]){ if(!nw.has(k)) nw.set(k,0); if(!nl.has(L[k])) nl.set(L[k],0); } else if(!nl.has(k)) nl.set(k,0); });
  return Object.entries(LINE_ICON).filter(([l])=>nl.has(l)).map(([l,code])=>({k:l,t:LINE_NAME[l]||l,n:nl.get(l),ic:()=>itemImg(code,[8,7,6,5,4,3]),
    sub:[...nw].filter(([c])=>L[c]===l).map(([c,n])=>({k:c,t:codeName(c),n,ic:()=>itemImg(c,[8,7,6,5,4,3])})).sort((a,b)=>a.t.localeCompare(b.t,"pt"))})); }
const armaBate=(sel,cs)=>!sel.length||cs.some(c=>sel.includes(c)||!!W2LINE&&sel.includes(W2LINE[c]));
/* ===== metamorfos: habilidades fixas da forma (data/skills.json, "t"): Q, W, E de voltar e passiva ===== */
const formaDe=id=>(SKS&&SKS.t&&SKS.t[semTier(id)])||null;
const formaNome=id=>{ const e=((SKS.i[semTier(id)]||[])[2]||[])[0]; return e?spellName(e).replace(/^.*?\s-\s/,"").replace(/ Transformation$/,""):""; };
function formaBox(id,pc){ const f=formaDe(id); pc=pc||id; if(!f) return null; const cx=el("section",{class:"forma-fx","aria-label":"Habilidades depois da transformação"});
  cx.append(el("b",{class:"forma-t",text:"Transformado: "+formaNome(id)}),el("p",{class:"muted tiny",text:"Fixas desta arma, não dá para trocar. Toque numa para ler."}));
  const g=el("div",{class:"forma-g",role:"list"}); f.forEach((x,i)=>{ if(!x) return; const c=el("details",{class:"forma-s",role:"listitem"}), r=el("summary"), t=el("span",{class:"forma-x"}); t.append(el("small",{text:skLab("w",i)}),el("b",{text:spellName(x)})); r.append(spellImg(x,"forma-i",pc),t); const d=el("p",{class:"forma-d",text:spellDesc(x,pc)}); c.addEventListener("toggle",()=>{ d.textContent=spellDesc(x,pc); }); c.append(r,d); g.append(c); }); cx.append(g); return cx; }
const SLOT_N={w:"Arma",w2:"Arma alternativa",o:"Mão secundária",h:"Elmo",a:"Peito",s:"Botas",c:"Capa",p:"Poção",f:"Comida",gb:"Bolsa",m:"Montaria"};
/* rótulo da habilidade: pelo id quando dá (armadura de placa tem 3: R, Passiva e a passiva própria de placa) */
const skLab=(k,i,n,id)=>{ if(k==="w"||k==="w2") return ["Q","W","E","Passiva"][i]||`Q${i+1}`;
  if(id&&/^PASSIVE_PLATEARMOR_/.test(id)) return "Passiva de placa"; if(id&&/^PASSIVE_/.test(id)) return "Passiva";
  if(id) return {h:"D",a:"R",s:"F"}[k]||"Ativa"; return i===(n||2)-1?"Passiva":({h:"D",a:"R",s:"F"}[k]||"Ativa"); };
/* cada arma do jogo tem um só E: ele vem sempre com a arma, mesmo quando a build foi salva sem ele */
const armaE=id=>{ const o=SKS&&SKS.i[semTier(id)]; return (o&&o[2]&&o[2][0])||""; };
/* habilidades salvas da arma -> posição certa (Q, W, E, passiva), mesmo quando alguma ficou sem escolher; o E é sempre o da arma */
const skArma=(id,l)=>{ l=[].concat(l||[]); const o=SKS&&SKS.i[semTier(id)]; if(!o) return l; const p=[];
  l.forEach((v,i)=>{ if(!v) return; const k=o.findIndex(x=>x.includes(v)); p[k<0?i:k]=v; }); const e=armaE(id); if(e) p[2]=e; return Array.from(p,v=>v||""); };
function bSkills(b,k,set){ const s=b.sk||{}; if(k==="w"||k==="w2") return skArma([b[k]].flat()[0],s[k]); const v=s[k]; return Array.isArray(v)?(v[set||0]||[]):[]; }
/* swap = o Set 2 contado do jeito de quem joga: só as peças que mudam na troca, com as habilidades delas. Mesma regra do bot (swapDe em png.ts). */
function swapDe(b){ const um=v=>[].concat(v||[])[0]||"", w1=um(b.w), w2=um(b.w2), duas=/^T\d_2H_/.test(w2||w1), l=[];
  for(const k of ["w","o","h","a","s","c","p","f"]){ if(k==="o"&&duas) continue;
    const a=k==="w"?[w1,w2]:[].concat(b[k]||[]), id=a[1]; if(!id) continue;
    const sk="whas".includes(k)?bSkills(b,k==="w"?"w2":k,1).filter(Boolean):[];
    if(id===a[0]&&(!sk.length||sk.join()===bSkills(b,k,0).filter(Boolean).join())) continue;   /* a mesma peça só conta quando as habilidades mudam */
    l.push({k,id,sk}); }
  return l.length?{pecas:l,saiSec:duas&&!/^T\d_2H_/.test(w1)&&!!um(b.o)}:null; }
const swapTexto=s=>{ const n=s.pecas.map((p,i)=>p.k==="w"?codeName(semTier(p.id)):i?SLOT_N[p.k].toLowerCase():SLOT_N[p.k]); return n.length>1?n.slice(0,-1).join(", ")+" e "+n[n.length-1]:n[0]; };
const swapTag=(b,good)=>{ const s=swapDe(b); return s?el("span",{class:"tag swap"+(good?" good":""),title:good?"A arma do filtro está no swap desta build":"Peças que mudam na troca (Set 2)",text:"Swap: "+swapTexto(s)}):null; };
function swapBox(b){ const s=swapDe(b); if(!s) return null; const bx=el("section",{class:"kb-swapbox","aria-label":"Swap"}), h=el("div",{class:"kb-swh"});
  h.append(el("b",{text:"Swap"}),el("span",{text:"Só as peças que mudam. O resto do set fica igual."})); bx.append(h);
  const g=el("div",{class:"kb-swg",role:"list"}); s.pecas.forEach(({k,id,sk})=>{ const i=idInfo(id)||{c:""}, c=el("div",{class:"kb-swp",role:"listitem"}), im=fullImg(id,"nico kb-swi",bQf(b)(k)), t=el("div",{class:"kb-swt"}), nm=el("b",{text:itemNome(i.c)});
    if(im) c.append(im); if(CONS_RE.test(i.c)) consName(id,nm); t.append(el("small",{text:SLOT_N[k]}),nm); c.append(t);
    if(sk.length){ const u=el("ul",{class:"kb-sws"}), todas="w"===k?bSkills(b,"w2"):sk; todas.forEach((x,j)=>{ if(!x) return; const li=el("li"); li.append(spellImg(x,"kb-spi",{id,q:bQf(b)(k)||1}),el("small",{text:skLab(k,j,todas.length,x)}),spellLabel(x)); u.append(li); }); c.append(u); }
    g.append(c); }); bx.append(g);
  if(s.saiSec) bx.append(el("p",{class:"kb-swn",text:"A mão secundária sai, porque a arma do swap é de duas mãos."}));
  return bx; }
function skillCell(id,lab,pc){ const c=el("div",{class:"kx-sk",role:"listitem"}); c.append(spellImg(id,"kx-sk-i",pc),el("small",{text:lab}),spellLabel(id)); return c; }
function skillGrid(ids,k,sug,pc){ const g=el("div",{class:"kx-skillgrid"+(sug?" kb-sug":""),role:"list"}), n=ids.length;
  if(!n&&!sug) g.append(el("span",{class:"small muted",text:"Sem habilidades registradas nesta peça."}));
  else (n?ids:Array(k==="w"?4:2).fill(null)).forEach((x,i)=>{ const lab=skLab(k,i,n||(k==="w"?4:2),x);
    if(x) g.append(skillCell(x,lab,pc));
    else if(sug){ const c=el("div",{class:"kx-sk kx-sk-q",role:"listitem",title:"O killboard não informa as habilidades usadas; não há sugestão para esta posição."}); c.append(el("span",{class:"kx-sk-qi",text:"?"}),el("small",{text:lab})); g.append(c); }
  }); return g; }
/* carregamento do Albion (Loadouts > Colar texto): JSON no mesmo formato que o jogo gera em "Copiar como texto" */
/* "Equivalente a TN": todas as peças passam a valer N (tier + encanto = N: T8 = 8.0, 7.1, 6.2, 5.3, 4.4; T5 = 5.0 ou 4.1; T4 = só 4.0).
   Cada peça fica no tier dela quando dá; se o tier dela passa de N, desce para TN.0; se faltam mais de 4 encantos, sobe de tier. */
function albionEquiv(id,N){ const m=/^T(\d)_(.+?)(?:@(\d))?$/.exec(id||""); if(!m||!N) return {id,ok:true}; const t=+m[1]; if(t<4) return {id,ok:true};
  const nt=Math.max(Math.max(4,N-4),Math.min(t,N)), ne=N-nt; return {id:`T${nt}_${m[2]}${ne?"@"+ne:""}`,ok:true}; }
function albionLoadout(b,set,tier,qf){
  const pick=pecaDo;
  const w=set&&b.w2?b.w2:b.w, x=b.x||{};
  const slots=[["w",w],["o",/^T\d+_2H_/.test(w)?"":pick(b.o,set)],["h",pick(b.h,set)],["a",pick(b.a,set)],["s",pick(b.s,set)],["c",pick(b.c,set)],["gb",x.gb||""],["m",x.m||""],["p",pick(b.p,set)],["f",pick(b.f,set)]];
  const equipment=[]; let miss=0; albionLoadout.slots=[]; for(let [k,id] of slots){ if(!id) continue; const cs=b._costSel&&b._costSel[k], ov=bEff(b,k,id,tier); if(ov) id=ov; else if(cs&&cs.from===id) id=cs.id; else if(tier&&["w","o","h","a","s","c"].includes(k)){ const q=albionEquiv(id,tier); if(!q.ok) miss++; id=q.id; } const gear=["w","o","h","a","s","c"].includes(k), food=k==="p"||k==="f";
    const e={item:id,quality:gear&&qf?(qf(k)||1):1}; if(gear) (albionLoadout.slots=albionLoadout.slots||[]).push(k); if(k==="p") e.stack=10; e.pref=gear?[1,1,2]:food?[0,0,1,1]:[0,0,0]; equipment.push(e); }
  albionLoadout.miss=miss; return JSON.stringify({version:1,name:String(b.t||b.nome||"Build").slice(0,40)+(tier?" T"+tier:""),icon:13,color:12,equipment});
}
/* barra de ações do card: tier das peças (muda o IP, o carregamento e o custo), set, copiar e ver custo */
const QOPT=[1,2,3,4,5];
/* imagem de uma peça da build com a borda da qualidade escolhida; guardada para trocar quando a qualidade muda */
function qImg(b,slot,id,cls){ if(!"wohasc".includes(slot)) return fullImg(id,cls); const im=fullImg(id,cls,bQf(b)(slot)); if(im){ im._orig=id; (b._qi=b._qi||[]).push([slot,im]); } return im; }
/* troca qualidade e tier (equivalente) dos ícones da build conforme as escolhas */
const bQApply=b=>(b._qi||[]).forEach(([k,im])=>{ const T=b._tier||0, cs=b._costSel&&b._costSel[k], ov=im._orig?bEff(b,k,im._orig,T):null, e=ov||(im._orig?(cs&&cs.from===im._orig?cs.id:albionEquiv(im._orig,T).id):null), m=e&&/^T(\d)_.+?(?:@(\d))?$/.exec(e); if(m&&im._id) im._id(+m[1],+(m[2]||0)); if(im._q) im._q(bQf(b)(k)); });
const bQ=b=>b._qs||(b._qs={a:1,p:{...(b.q||{})}});          // qualidade escolhida na build: a = todas as peças, p = peça específica (vale mais)
const bQf=b=>k=>{ const cs=b._costSel&&b._costSel[k]; return (cs&&cs.q)||bQ(b).p[k]||bQ(b).a; };   // qualidade usada: a escolhida, ou a que o custo achou quando faltou preço
const QCOL={1:"transparent",2:"#8b919b",3:"#c07a3a",4:"#e3e8ef",5:"#f2b632"}, QTXT={1:"",2:"#aab0ba",3:"#d9904e",4:"#e3e8ef",5:"#f2b632"}, QIP={1:0,2:20,3:40,4:60,5:100};
/* escolha de qualidade em 5 bolinhas coloridas (cor = qualidade no jogo); .value funciona como num select */
function qPick(val,label,fn){ const g=el("div",{class:"qp",role:"radiogroup","aria-label":label||"Qualidade"}), nm=el("span",{class:"qp-n"}), bs=[];
  const paint=()=>{ bs.forEach(([q,bt])=>{ const on=q===g._v; bt.classList.toggle("on",on); bt.setAttribute("aria-checked",on?"true":"false"); }); nm.textContent=QNAME[g._v]+(QIP[g._v]?" +"+QIP[g._v]:""); nm.style.color=QTXT[g._v]||""; };
  QOPT.forEach(q=>{ const bt=el("button",{type:"button",class:"qp-d",role:"radio",title:QNAME[q]+(QIP[q]?" (+"+QIP[q]+" de IP)":" (sem bônus)"),"aria-label":QNAME[q]}); bt.style.setProperty("--qc",QCOL[q]); bt.addEventListener("click",()=>{ if(g._v===q) return; g._v=q; paint(); if(fn) fn(q); }); bs.push([q,bt]); g.append(bt); });
  g.append(nm); g._v=+val||1; Object.defineProperty(g,"value",{get:()=>String(g._v),set:v=>{ g._v=+v||1; paint(); }}); paint(); return g; }

/* ENCANTAMENTO escolhido na build: a = todas as peças (-1 = automático, pelo tier), p = peça específica. Com tier equivalente N, o encanto E vira T(N-E).E (4.4 para T8 .4); sem tier, mantém o tier original */
const ECOL={0:"#6b7280",1:"#3fbf5a",2:"#3b8eea",3:"#b072e8",4:"#f2d13d"};
const bEn=b=>b._en||(b._en={a:-1,p:{}});
const bEnf=b=>k=>{ const e=bEn(b); return k in e.p?e.p[k]:e.a; };
function bEff(b,k,id,tier){ if(!"wohasc".includes(k)) return null; const e=bEnf(b)(k); if(e<0) return null; const m=idInfo(id); if(!m||m.t<4) return null;
  let t=m.t, en=e; if(tier){ t=Math.max(4,tier-e); en=tier-t; } return `T${t}_${m.c}${en?"@"+en:""}`; }
/* escolha de encantamento em bolinhas coloridas (.0 a .4); clicar de novo na escolhida volta ao automático. .value: "-1" = automático */
function ePick(val,label,fn){ const g=el("div",{class:"ep",role:"radiogroup","aria-label":label||"Encantamento"}), nm=el("span",{class:"ep-n"}), bs=[];
  const paint=()=>{ bs.forEach(([q,bt])=>{ const on=q===g._v; bt.classList.toggle("on",on); bt.setAttribute("aria-checked",on?"true":"false"); }); nm.textContent=g._v<0?"Auto":g._v?"."+g._v:".0 sem encanto"; nm.style.color=g._v>0?ECOL[g._v]:""; };
  [0,1,2,3,4].forEach(q=>{ const bt=el("button",{type:"button",class:"ep-d",role:"radio",title:q?"Encantamento ."+q:"Sem encantamento (.0)","aria-label":q?"."+q:".0"}); bt.style.setProperty("--ec",ECOL[q]); bt.addEventListener("click",()=>{ g._v=g._v===q?-1:q; paint(); if(fn) fn(g._v); }); bs.push([q,bt]); g.append(bt); });
  g.append(nm); g._v=val==null||val===""?-1:+val; Object.defineProperty(g,"value",{get:()=>String(g._v),set:v=>{ g._v=+v; paint(); }}); paint(); return g; }
const qSelect=(val,todas,label)=>{ const x=el("select",{class:"kx-q","aria-label":label||"Qualidade"}); if(todas) x.append(el("option",{value:"0",text:"= todas"})); QOPT.forEach(q=>x.append(el("option",{value:String(q),text:QNAME[q]}))); x.value=String(val); return x; };
/* custo da build direto na aba: compra tudo numa cidade, na qualidade escolhida, e usa o equivalente mais barato (T8 = 8.0, 7.1, 6.2, 5.3, 4.4) */
/* preços das peças da build: média do histórico de vendas na cidade escolhida, dos últimos 7 dias; se não houver venda, dos últimos 30 dias.
   Ficam à parte do BMP, para não misturar com as outras abas. */
const BLD_P={}, BLD_F={};
async function bldFetch(ids,cities){
  cities=[].concat(cities); const velho=(id,c)=>FORCE||!BLD_F[`${id}|${c}`]||Date.now()-BLD_F[`${id}|${c}`]>6*36e5;   // "Atualizar preços" (FORCE) busca de novo mesmo dentro das 6 h
  const todo=[...new Set(ids)].filter(id=>cities.some(c=>velho(id,c)));
  const loc=cities.map(encodeURIComponent).join(","), t7=Date.now()-7*864e5, t30=Date.now()-30*864e5;
  for(let i=0;i<todo.length;i+=20){ if(i) await lpSpace(); const part=todo.slice(i,i+20);
    const j=await apiJSON(`${HOST}/api/v2/stats/history/${part.join(",")}.json?locations=${loc}&time-scale=24`,360);
    for(const x of j){ const city=x.location; if(!cities.includes(city)) continue; const k=`${x.item_id}|${city}|${+x.quality||1}`; let n7=0,v7=0,n30=0,v30=0;
      for(const d of (x.data||[])){ const t=Date.parse(d.timestamp+"Z"), n=d.item_count||0; if(!(d.avg_price>0)||!n) continue; if(t>=t30){ n30+=n; v30+=d.avg_price*n; } if(t>=t7){ n7+=n; v7+=d.avg_price*n; } }
      BLD_P[k]={p7:n7?v7/n7:0,p30:n30?v30/n30:0}; }
    for(const id of part) for(const c of cities) BLD_F[`${id}|${c}`]=Date.now(); }
}
/* pedidos de venda ativos agora (menor preço de venda) por qualidade na cidade: Albion Data, ou o do Albion Overlay quando for mais novo */
const BLD_LV={};
async function bldLive(ids,cities){
  cities=[].concat(cities); const loc=cities.map(encodeURIComponent).join(","), todo=[...new Set(ids)]; const parts=[]; for(let i=0;i<todo.length;i+=API_CHUNK) parts.push(todo.slice(i,i+API_CHUNK));
  const res=await Promise.all(parts.map(p=>apiJSON(`${HOST}/api/v2/stats/prices/${p.join(",")}.json?locations=${loc}&qualities=1,2,3,4,5`)));
  for(const id of todo) for(const city of cities) for(let q=1;q<=5;q++) delete BLD_LV[`${id}|${city}|${q}`];
  for(const j of res) for(const x of j){ const q=+x.quality; if(!(q>=1&&q<=5)) continue; if(x.sell_price_min>0&&fresh(x.sell_price_min_date)) BLD_LV[`${x.item_id}|${x.city}|${q}`]={p:x.sell_price_min,app:x._src==="app"}; }
}
const bldLiveP=(id,c,q)=>BLD_LV[`${id}|${c}|${q}`]||null;
/* d = 7 pede só a média de 7 dias; d = 30 aceita a de 30 dias */
const bldPrice=(id,c,q,d)=>{ const r=BLD_P[`${id}|${c}|${q}`]; if(!r) return null; if(d===7) return r.p7?{p:r.p7,d:7}:null; return r.p30?{p:r.p30,d:30}:null; };
/* "best" = em cada peça, a cidade da royal (as 5 cidades e Caerleon) que vende mais barato agora */
const ROYAL_LOCS=[...CITIES,"Caerleon"], BLD_BASE="Lymhurst";
/* custo de teleporte de uma peça até Lymhurst: ceil(150 × peso × fator × G) × distância (albionfreemarket). G muda com o servidor; ~1,16.
   Distância no anel das cidades: Fort Sterling e Bridgewatch são vizinhas de Lymhurst (1); Thetford e Martlock ficam a 2. Pesos: data/peso.json (arquivos do jogo). */
const TP_G=1.16, TP_DIST={"Fort Sterling":1,"Bridgewatch":1,"Thetford":2,"Martlock":2,"Lymhurst":0};
let PESO=null; const pesoLoad=()=>PESO?Promise.resolve(PESO):need("peso").then(d=>PESO=d).catch(()=>PESO={w:{},f:{}});
function tpCusto(id,de){ const m=/^T(\d)_(.+?)(?:@\d)?$/.exec(id||""); if(!m||!PESO) return null; const w=(PESO.w[m[2]]||[])[+m[1]-1]; if(!(w>0)) return null; const d=TP_DIST[de]; if(d==null) return null; return Math.ceil(150*w*(PESO.f[m[2]]||1)*TP_G)*d; }   // base do grupo: é onde se compra quando a diferença é pequena
let BLD_CITY=(()=>{ try{ const c=localStorage.getItem("bldCity2"); return c||"best"; }catch(e){ return "best"; } })();
const bldCities=()=>BLD_CITY==="best"?ROYAL_LOCS:[BLD_CITY], bldOnde=()=>BLD_CITY==="best"?"nenhuma cidade da royal":BLD_CITY;
const BLD_PANELS=new Set();
const BLD_BARS=new Set();   // builds com barra montada: a barra geral troca o tier de todas de uma vez
let BLD_TIER=(()=>{ try{ const t=+localStorage.getItem("bldTier"); return t>=4&&t<=8?t:0; }catch(e){ return 0; } })();   // tier escolhido vale para todas as builds e não se perde ao abrir o card
function costPanel(b,get,ui){
  const box=el("div",{class:"bld-cost"}); const cs=el("select",{"aria-label":"Cidade de compra",title:"Onde comprar. \"Mais barata (base Lymhurst)\" procura cada peça nas 5 cidades da royal: fica Lymhurst se a economia em outra cidade não pagar o teleporte de volta com a peça (calculado pelo peso dela; peças de 500 mil ou mais precisam também de mais de 10% de diferença). Passe o mouse na peça para ver. Caerleon aparece ao lado quando é mais barato, mas só entra no total se a peça não existir na royal. Preço de cada peça, nesta ordem: pedido de venda atual (cada versão equivalente troca de qualidade se preciso, e vale a de menor preço; T8 = 8.0, 7.1, 6.2, 5.3, 4.4); média de 7 dias; média de 30 dias"});
  cs.append(el("option",{value:"best",text:"Mais barata (base Lymhurst)"})); SHOP_LOCS.forEach(c=>cs.append(el("option",{value:c,text:c}))); cs.value=BLD_CITY;
  const out=el("span",{class:"bld-tot",role:"status","aria-live":"polite"});
  const seg=(selEl,label,lab)=>{ const g=el("div",{class:"bld-seg",role:"group","aria-label":label});
    segButtons(g,[...selEl.options].map(o=>[o.value,lab(o),o.text]),selEl.value,v=>{ selEl.value=v; selEl.dispatchEvent(new Event("change")); });
    g._sync=()=>g._segSync(selEl.value);   // contrato antigo: relê o <select> e alinha os botões
    selEl.addEventListener("change",g._sync); return g; };
  const tierSeg=seg(ui.tsel,"Tier das peças",o=>o.value==="0"?"Original":`T${o.value}`), setSeg=ui.sel?seg(ui.sel,"Set",o=>`Set ${+o.value+1}`):null;
  ui.tsel.addEventListener("change",()=>tierSeg._sync());
  const grp=(cap,x)=>{ const d=el("div",{class:"bld-g"}); d.append(el("span",{class:"bld-k",text:cap}),x); return d; };
  const tags=el("div",{class:"bld-tags"}), por=el("div",{class:"bld-por"}); box.append(grp("Tier",tierSeg)); if(setSeg) box.append(grp("Set",setSeg)); box.append(grp("Cidade",cs),tags,out,ui.btn,ui.msg,por);
  let seen=false, run=0;
  box._upd=async(force)=>{ if(!seen&&!force) return; seen=true; const my=++run; const {set,tier,badgeUpd}=get(); tierSeg._sync(); if(setSeg) setSeg._sync(); const pick=arr=>pecaDo(arr,set);
    const w=set&&b.w2?b.w2:b.w; const base=[["w",w],["o",/^T\d+_2H_/.test(w)?"":pick(b.o)],["h",pick(b.h)],["a",pick(b.a)],["s",pick(b.s)],["c",pick(b.c)]].filter(x=>x[1]);
    const cons=[pick(b.p),pick(b.f)].filter(Boolean);
    const gear=base.map(([k,id])=>{ const m=idInfo(id); if(!m) return null; const sum=tier||Math.min(12,m.t+m.e); const ov=bEff(b,k,id,tier), om=ov&&idInfo(ov); return {k,src:id,code:m.c,q:bQ(b).p[k]||bQ(b).a||1,groups:[om?[[om.t,om.e]]:m.t<4?[[m.t,m.e]]:bcEquivs(sum)]}; }).filter(Boolean);
    const idOf=(g,t,e)=>`T${t}_${g.code}`+(e?`@${e}`:"");
    out.classList.add("load"); out.textContent="…";
    const ids=[...new Set([...gear.flatMap(g=>g.groups.flat().map(([t,e])=>idOf(g,t,e))),...cons])];
    const CS=bldCities();
    try{ await Promise.all([bldFetch(ids,CS), bldLive(ids,CS).catch(()=>{}), pesoLoad()]); }catch(err){ if(my===run){ out.classList.remove("load"); out.textContent="sem preço agora"; } return; }
    if(my!==run) return;
    /* Ordem de busca do preço de cada peça (cidade escolhida). Em cada etapa de preço (1º pedido de venda atual, 2º média de 7 dias, 3º média de 30 dias):
       a) cada versão equivalente (T8 = 8.0, 7.1, 6.2, 5.3, 4.4) acha o seu preço na qualidade pedida e, se não houver, TROCA a qualidade (a mais próxima: primeiro abaixo, depois acima);
       b) depois vale a EQUIVALÊNCIA: a versão de menor preço. Só passa para a etapa seguinte se nenhuma versão tem preço naquela etapa. */
    const qOrder=q=>[q,...Array.from({length:q-1},(_,i)=>q-1-i),...Array.from({length:5-q},(_,i)=>q+1+i)];
    /* trava contra pedido de venda absurdo (ex.: capacete T4.2 a 1,97 milhão): o pedido atual é descartado se passa de 8x a menor média (7 ou 30 dias, em qualquer qualidade) de qualquer versão equivalente da peça; sem histórico, vale o pedido */
    const refOf=id=>{ let m=0; for(const c of CS) for(let q=1;q<=5;q++){ const r=BLD_P[`${id}|${c}|${q}`]; if(!r) continue; for(const v of [r.p7,r.p30]) if(v>0&&(!m||v<m)) m=v; } return m; };
    const refG=g=>{ let m=0; for(const [t,e] of g.groups[0]){ const v=refOf(idOf(g,t,e)); if(v&&(!m||v<m)) m=v; } return m; };
    const preco=(id,d,q,ref,c)=>{ if(d!==0) return bldPrice(id,c,q,d); const l=bldLiveP(id,c,q); return l&&ref&&l.p>ref*8?null:l; };
    /* em cada etapa (pedido atual, 7 dias, 30 dias) compara todas as cidades e versões; um pedido atual em qualquer cidade vale mais que uma média */
    const pickX=(g,cs=CS)=>{ const qs=qOrder(g.q), ref=refG(g); for(const d of [0,7,30]){ let best=null;
        for(const c of cs) for(const [t,e] of g.groups[0]){ for(let k=0;k<qs.length;k++){ const r=preco(idOf(g,t,e),d,qs[k],ref,c); if(r){ if(!best||r.p<best.p||(r.p===best.p&&k<best.k)) best={...r,d,t,e,q:qs[k],k,c,id:idOf(g,t,e)}; break; } } }
        if(best) return best; } return null; };
    /* "Mais barata em cada peça": a compra é numa cidade da royal (de Caerleon não dá para voltar com a bag por teleporte).
       Lymhurst é a base: comprar em outra cidade só compensa se a economia passa do custo de voltar de teleporte com a peça (pelo peso dela, tpCusto).
       Peças de 500 mil ou mais: além disso, a diferença precisa passar de 10%. O aviso de quanto sai mais barato fora vai no título.
       Se Caerleon for mais barato, aparece ao lado como opção; só entra no total se nenhuma cidade da royal tiver a peça. */
    const escolhe=(f)=>{ if(BLD_CITY!=="best") return f(CS); let x=f(CITIES); const lym=f([BLD_BASE]), cae=f(["Caerleon"]);
      if(x&&lym&&x.c!==BLD_BASE){ const dif=lym.p-x.p, tp=tpCusto(x.id||"",x.c), lim=Math.max(tp==null?10000:tp,x.p>=500000?x.p*0.10:0);
        if(dif<=0) x=lym; else if(dif<=lim) x={...lym,outra:{c:x.c,p:x.p,pct:dif/lym.p,dif,tp}}; else x={...x,tp}; }
      if(!x&&cae) return {...cae,soCae:true};
      if(x&&cae&&cae.p<x.p) x={...x,cae:{p:cae.p,pct:(x.p-cae.p)/x.p}};
      return x; };
    const sel=gear.map(g=>({g,x:escolhe(cs=>pickX(g,cs))}));
    b._costSel={}; for(const {g,x} of sel) if(x) b._costSel[g.k]={from:g.src,id:idOf(g,x.t,x.e),q:x.q!==g.q?x.q:0}; bQApply(b); if(badgeUpd) badgeUpd();
    const pr0=(id,cs)=>{ for(const d of [0,7,30]){ let b0=null; for(const c of cs){ const r=d===0?bldLiveP(id,c,1):bldPrice(id,c,1,d); if(r&&(!b0||r.p<b0.p)) b0={p:r.p,c,d,id}; } if(b0) return b0; } return null; }, pr=id=>escolhe(cs=>pr0(id,cs));
    const SLN={w:"Arma",o:"Secundária",h:"Cabeça",a:"Peito",s:"Botas",c:"Capa"}, linhas=[];
    let tot=0, miss=0, old=0, est7=0; const tip=[], names=[], qch=[];
    for(const {g,x} of sel){ const nm=itemNome(g.code);
      if(x){ tot+=x.p; if(x.d===30) old++; if(x.d===7) est7++; linhas.push({k:SLN[g.k],nm:`${nm} ${x.t}.${x.e||0}`,c:x.c,p:x.p,d:x.d,id:idOf(g,x.t,x.e),q:x.q,outra:x.outra,cae:x.cae,soCae:x.soCae,tp:x.tp}); tip.push(`${nm} T${x.t}${x.e?"."+x.e:""}${x.q>1?" "+QNAME[x.q]:""}: ${fmt(x.p)} em ${x.c} (${x.d===0?(x.app?"pedido de venda atual, via Albion Overlay":"pedido de venda atual"):"estimativa de "+x.d+" dias"})`+(x.q!==g.q?` — sem ${x.d===0?"pedido de venda":"preço"} em ${QNAME[g.q]}, usei ${QNAME[x.q]}`:"")); if(x.q!==g.q) qch.push([g.k,g.q,x.q]); }
      else { miss++; names.push(nm); tip.push(`${nm}: sem vendas em ${bldOnde()} nos últimos 30 dias`); } }
    for(const id of cons){ const r=pr(id), p=r&&r.p, ii=idInfo(id), cx=cosInfo(id), nm=(cx&&cx.n)||itemNome(ii.c); if(p){ tot+=p; linhas.push({k:"",nm,c:r.c,p,d:r.d,id,q:1,outra:r.outra,cae:r.cae,soCae:r.soCae,tp:r.tp}); } else { miss++; names.push(nm); } tip.push(`${nm}: ${p?fmt(p)+" em "+r.c:"sem preço"}`); }
    /* peça por peça: onde comprar e por quanto (a cidade mais barata quando "Mais barata em cada peça") */
    por.textContent=""; if(linhas.length){ const ul=el("ul",{class:"bld-pl"}); for(const L of linhas){ const li=el("li"); const im=iconImg(L.id,24,L.q||1); const pc=el("span",{class:"bld-pc",text:L.c}); if(L.cae) pc.append(el("span",{class:"bld-cae",text:` · Caerleon ${fmtS(L.cae.p)}`})); if(L.soCae) pc.append(el("span",{class:"bld-cae",text:" (só lá)"}));
      li.append(im,el("span",{class:"bld-pn",text:L.nm}),pc,el("b",{class:"bld-pp",text:fmtS(L.p)})); li.title=`${L.k?L.k+": ":""}${L.nm} em ${L.c}: ${fmt(L.p)} (${L.d===0?"pedido de venda atual":"média de "+L.d+" dias"})`
        +(L.outra?`\nEm ${L.outra.c} sai ${fmt(L.outra.p)}, ${fmt(L.outra.dif)} (${dec(L.outra.pct*100)}%) mais barato. Fica ${BLD_BASE}: a economia não paga o teleporte de volta com a peça${L.outra.tp?` (cerca de ${fmt(L.outra.tp)} pelo peso dela)`:""}.`:"")
        +(!L.outra&&L.tp&&L.c!==BLD_BASE?`\nMais barato que em ${BLD_BASE} mesmo somando o teleporte de volta (cerca de ${fmt(L.tp)} pelo peso).`:"")
        +(L.cae?`\nEm Caerleon sai ${fmt(L.cae.p)} (${dec(L.cae.pct*100)}% mais barato), mas de lá não dá para voltar com a bag por teleporte.`:"")
        +(L.soCae?`\nSó tem em Caerleon: nenhuma cidade da royal tem esta peça agora.`:""); if(L.d) li.classList.add("est"); ul.append(li); } por.append(ul); }
    out.classList.remove("load"); out.textContent=""; out.title=`${fmt(tot)} de prata no total\n`+tip.join("\n");
    if(!tot){ out.textContent="sem preço nesta cidade"; return; }
    out.append(el("b",{text:fmtS(tot),title:out.title+(miss?`\n\nValor incompleto: ${miss} ${miss===1?"item sem preço":"itens sem preço"} em ${bldOnde()} (${names.join(", ")}) ${miss===1?"não entrou":"não entraram"} na soma.`:"")}));
    tags.textContent=""; const SL={w:"Arma",o:"Secundária",h:"Cabeça",a:"Peito",s:"Botas",c:"Capa"};
    for(const [k,from,to] of qch) tags.append(el("span",{class:"bld-chip",title:`Sem preço em ${QNAME[from]} nesta cidade; o custo, o IP, os ícones e o texto copiado usam ${QNAME[to]}`,text:`${SL[k]}: ${QNAME[to]} (sem ${QNAME[from]})`}));
    const wn=[]; if(miss) wn.push(`faltam ${miss} ${miss===1?"item":"itens"} sem preço: ${names.slice(0,3).join(", ")}${names.length>3?"…":""}`); if(est7) wn.push(`${est7} com estimativa de 7 dias`); if(old) wn.push(`${old} com estimativa de 30 dias`);
    if(wn.length) out.append(el("span",{class:"bld-warn",text:wn.join(" · "),title:(miss?`Sem vendas em ${bldOnde()} nos últimos 30 dias: ${names.join(", ")}. O total não inclui.\n`:"")+"Passe o mouse no valor para ver peça por peça."}));
  };
  cs.addEventListener("change",()=>{ BLD_CITY=cs.value; try{ localStorage.setItem("bldCity2",BLD_CITY); }catch(e){} BLD_PANELS.forEach(p=>p._sync()); document.querySelectorAll(".bld-geral").forEach(g=>g._sync&&g._sync()); });
  box._sync=()=>{ cs.value=BLD_CITY; box._upd(); }; BLD_PANELS.add(box);
  const start=()=>{ if(!seen){ seen=true; box._upd(); } };
  if("IntersectionObserver" in window){ const io=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)) start(); }); io.observe(box); } else start();
  cosLoad().then(()=>{ if(seen) box._upd(); });
  return box;
}
function albionBar(b,badge,costValue,opts){
  const bar=el("div",{class:"kx-alb"}); let set=b._set||0, tier=b._tier!=null?b._tier:BLD_TIER, setSel=null; const qf=bQf(b);
  const refresh=()=>{ b._tier=tier; b._badge=badge; if(badge) badge._upd(set,tier,qf); if(b._glance) b._glance(); bQApply(b); if(b._cost) b._cost._upd(); }; b._refresh=refresh;
  const hasAlt=!!(b.w2||[b.o,b.h,b.a,b.s,b.c,b.p,b.f].some(a=>a&&a[1]));
  if(hasAlt){ const sel=el("select",{"aria-label":"Set"}); sel.append(el("option",{value:"0",text:"Set 1 (recomendado)"}),el("option",{value:"1",text:"Set 2 (alternativa)"})); sel.addEventListener("change",()=>{ set=+sel.value; b._set=set; refresh(); if(b._skillsRefresh) b._skillsRefresh(); }); sel.value=String(set); setSel=sel; }
  const tsel=el("select",{"aria-label":"Tier das peças"});
  tsel.append(el("option",{value:"0",text:"Tier original"})); [4,5,6,7,8].forEach(t=>tsel.append(el("option",{value:String(t),text:`T${t} equivalente`}))); tsel.value=String(tier); tsel.title="O tier vale para o IP, o custo, os ícones e o texto copiado ao Albion. Cada peça usa o equivalente mais barato (T8 = 8.0, 7.1, 6.2, 5.3 ou 4.4).";
  tsel.addEventListener("change",()=>{ tier=+tsel.value; b._tier=tier; refresh(); });
  b._setTier=t=>{ tsel.value=String(t); tsel.dispatchEvent(new Event("change")); }; BLD_BARS.add(b);
  if(opts&&opts.qBar){ const ql=el("label",{class:"alb-tier",title:"Qualidade das peças: muda o IP e o texto copiado ao Albion. Bom +20, Excepcional +40, Excelente +60, Obra-prima +100 de IP por peça."}); const qs=qSelect(bQ(b).a,false,"Qualidade das peças"); qs.addEventListener("change",()=>{ bQ(b).a=+qs.value; refresh(); }); ql.append(qs); bar.append(ql); }
  const btn=el("button",{type:"button",class:"bc-more",text:"Copiar para o Albion",title:"Copia o carregamento com o tier escolhido. No jogo: Loadouts > Colar texto (ou Começar da área de transferência)."});
  const msg=el("span",{class:"bld-msg muted small",role:"status"});
  btn.addEventListener("click",async()=>{ if(b._cost){ msg.textContent="Calculando as peças…"; try{ await b._cost._upd(true); }catch(e){} msg.textContent=""; } const t=albionLoadout(b,set,tier,qf); try{ await navigator.clipboard.writeText(t); msg.textContent="Copiado. No jogo, abra Loadouts e use Colar texto."; }catch(e){ const ta=el("textarea",{readonly:"",rows:"4"}); ta.value=t; bar.append(ta); ta.select(); msg.textContent="Copie o texto abaixo e cole em Loadouts no jogo."; } });
  const cp=costPanel(b,()=>({set,tier,qf,badgeUpd:()=>{ if(badge) badge._upd(set,tier,qf); if(b._glance) b._glance(); }}),{tsel,sel:setSel,btn,msg}); b._cost=cp; (opts&&opts.costHost||bar).append(cp);
  refresh(); return bar;
}
function kbPanel(b){
  const box=el("div",{class:"kx"}), set=()=>b._set||0;
  const idsOf=k=>[].concat(k==="w"?[b.w,b.w2].flat():k==="gb"?[b.x&&b.x.gb]:(b[k]||[])).filter(Boolean);
  const curId=k=>{ const a=idsOf(k); if(k==="o"&&/^T\d_2H_/.test(curId("w")||"")) return null; return k==="w"||k==="gb"?a[set()]||a[0]||null:pecaDo(b[k],set())||null; };   /* com 2 mãos no set aberto, não há secundária */
  const sksOf=k=>b._pvSug?(pvSugSkills(b,k,curId(k))||[]):bSkills(b,k==="w"&&set()&&b.w2?"w2":k,set()&&[].concat(b[k]||[])[1]?1:0);   /* peça igual nos dois sets: vale a skill do Set 1 */
  /* peça como ela vale agora (tier equivalente, encanto e qualidade escolhidos), para os números das habilidades */
  const pecaAgora=k=>{ let id=curId(k); if(!id) return null; const cs=b._costSel&&b._costSel[k], ov=bEff(b,k,id,b._tier||0); if(ov) id=ov; else if(cs&&cs.from===id) id=cs.id; else if(b._tier) id=albionEquiv(id,b._tier).id; return {id,q:bQf(b)(k)||1}; };
  const KEYS=["w","o","h","a","s","c","f","p","gb"];

  /* esquerda: quadro de equipamento clicável, como no site de exemplo */
  const L=el("section",{class:"kx-inv"}); L.append(el("h4",{text:"Loadout"}));
  const dyn=el("div",{class:"kx-dyn"}); L.append(dyn);
  const draw=()=>{
    const has=k=>!!curId(k);
    if(!has(b._kxSel)) b._kxSel=has("w")?"w":(KEYS.find(has)||"w");
    dyn.textContent="";
    const board=el("div",{class:"kb-board",role:"group","aria-label":"Equipamento da build"});
    [["gb","w","p"],["h","a","s"],["c","o","f"]].forEach(col=>{
      const cg=el("div",{class:"kb-col"});
      col.forEach(k=>{
        const id=curId(k), two=!id&&k==="o"&&/^T\d_2H_/.test(curId("w")||"");
        const info=id&&idInfo(id);
        const bt=el("button",{type:"button",class:"kb-slot"+(id?" is-equipped":" is-empty")+(two?" is-twohanded":"")+(id&&b._kxSel===k?" is-selected":""),"aria-pressed":String(!!id&&b._kxSel===k)});
        bt.append(el("span",{class:"kb-lab",text:SLOT_N[k]||k}));
        const cell=el("span",{class:"kb-cell"});
        if(id){
          const im=qImg(b,k,id,"nico kb-i"); if(im) cell.append(im);
          const out=idsOf(k).filter(x=>x!==id)[0];
          if(out){ const sw=el("span",{class:"kb-swap",title:"Alternativa: "+itemNome((idInfo(out)||{}).c||"")}); const ai=fullImg(out,"nico kb-swapi"); if(ai) sw.append(ai); cell.append(sw); }
        } else if(two){ const sh=qImg(b,"w",curId("w"),"nico kb-shadow"); if(sh) cell.append(sh); }
        bt.append(cell);
        const ab=el("span",{class:"kb-abil"});
        if(id&&CONS_RE.test((info||{}).c||"")){ const ci=consImg(id,"kb-spi kb-cosi"); if(ci) ab.append(ci); }
        else if(id) sksOf(k).forEach(x=>{ if(x) ab.append(spellImg(x,"kb-spi",()=>pecaAgora(k))); });
        bt.append(ab);
        bt.title=`${SLOT_N[k]||k}: ${info?itemNome(info.c)+(info.t?` · T${info.t}${info.e?"."+info.e:""}`:""):two?"presa pela arma de duas mãos":"vazio"}`;
        if(id) bt.addEventListener("click",()=>{ b._kxSel=k; draw(); }); else bt.disabled=true;
        cg.append(bt);
      });
      board.append(cg);
    });
    dyn.append(board);
    if(b._swap&&!set()){ const sw=swapBox(b); if(sw) dyn.append(sw); }   /* com o Set 2 aberto, o próprio quadro já mostra as peças do swap */
    dyn.append(el("p",{class:"kb-hint muted",text:b._simples?"Toque numa peça para ver as habilidades dela.":"Selecione uma peça para ver as habilidades e as trocas."}));

    /* painel da peça selecionada */
    const k=b._kxSel, pid=curId(k), pi=pid&&idInfo(pid), pick=el("section",{class:"kb-pick"});
    const hb=el("b",{text:pi?itemNome(pi.c):"—"}), hd=el("div",{class:"kb-phead"}); hd.append(el("span",{class:"kx-slotlab",text:(SLOT_N[k]||k).toUpperCase()+" · "}),hb);
    if(pi&&pi.t) hd.append(el("span",{class:"kb-tier",text:`T${pi.t}${pi.e?"."+pi.e:""}`}));
    if(pid&&CONS_RE.test((pi||{}).c||"")) consName(pid,hb);
    pick.append(hd);
    if(pi){
      const row=kxItem(pid,null,b,k); row.classList.add("kb-selitem"); if(!b._simples) pick.append(row);   /* no simples o nome já está no título */
      if(!b._simples){ const qname=el("small",{class:"muted",text:QNAME[bQf(b)(k)]+" (qualidade planejada)"}); pick.append(qname);
      const cmp=el("button",{type:"button",class:"kb-price",text:"Comparar preços"});
      cmp.addEventListener("click",()=>{ const c=box.querySelector(".bld-cost"); if(c) c.scrollIntoView({block:"center",behavior:"smooth"}); });
      pick.append(cmp); }
      const out=idsOf(k).filter(x=>x!==pid);
      if(out.length){ const al=el("div",{class:"kb-alts"}); al.append(el("span",{class:"kx-slotlab",text:"Trocas: "}));
        out.forEach(x=>{ const ii=idInfo(x), im=fullImg(x,"nico kb-alti"); if(im){ im.title=ii?itemNome(ii.c):x; al.append(im); } }); pick.append(al); }
    }
    const sg=skillGrid(sksOf(k),k,!!b._pvSug&&!(pid&&CONS_RE.test((pi||{}).c||"")),()=>pecaAgora(k));
    if(pid&&CONS_RE.test((pi||{}).c||"")){ sg.textContent=""; sg.append(consSkillCell(pid,k)); }
    { const cx=el("div",{class:"forma-dois"}); cx.append(sg); pick.append(cx);
      if(k==="w"&&/SHAPESHIFTER/.test(pid||"")) skLoad().then(()=>{ const f=formaBox(pid,()=>pecaAgora("w")); if(f){ cx.classList.add("tem"); cx.append(f); } }); }
    if(b._pvSug&&(!b._simples||sksOf(k).some(Boolean))) pick.append(el("p",{class:"kb-aviso muted tiny",text:b._simples?"Sugestão: são as skills mais usadas com este item nas builds da comunidade. A luta não informa as skills.":"Sugestão: o killboard não informa as habilidades usadas em cada luta. Estas são as mais usadas com este item nas builds da comunidade e não refletem a build real."}));
    dyn.append(pick);

    /* "todas as peças": atalhos para inspecionar cada item do set */
    const strip=el("div",{class:"kb-strip",role:"group","aria-label":"Peças da build"}); let n=0;
    for(const k2 of KEYS){ const id=curId(k2); if(!id) continue;
      const ii=idInfo(id), bt=el("button",{type:"button","aria-pressed":String(k2===k),title:`${SLOT_N[k2]||k2}: ${ii?itemNome(ii.c):""}`});
      const im=qImg(b,k2,id,"nico kb-stripi"); if(im) bt.append(im);
      bt.addEventListener("click",()=>{ b._kxSel=k2; draw(); }); strip.append(bt); n++;
    }
    if(n&&!b._simples){ const cap=el("span",{class:"kx-slotlab",text:"Todas as peças"}); dyn.append(cap,strip); }
  };
  draw(); b._skillsRefresh=()=>draw(); if(!SKS) skLoad().then(()=>{ if(SKS){ draw(); if(b._glance) b._glance(); } });

  if(b._simples){ box.classList.add("kx-simples"); box.append(L); return box; }

  /* direita: resumo, custo e os ajustes (tier/qualidade/encanto por peça continuam funcionando) */
  const R=el("aside",{class:"kx-side"});
  const gl=el("section",{class:"kb-glance"}); gl.append(el("h4",{text:"Em resumo"}));
  const dl=el("dl",{class:"kb-glist"});
  const add=(k,v)=>{ const row=el("div",{class:"kb-grow"}); row.append(el("dt",{text:k}),el("dd",{text:v})); dl.append(row); return row.querySelector("dd"); };
  const ddEq=add("Equipados","—"), ddIp=add("Item power","—"), ddSk=add("Habilidades","—"), ddAlt=add("Alternativas","—"), ddTier=add("Tier","original");
  gl.append(dl); R.append(gl);
  const glance=()=>{ let eq=0,al=0,ns=0;
    for(const k of KEYS){ const id=curId(k); if(!id) continue; eq++; al+=Math.max(0,idsOf(k).length-1);
      const ii=idInfo(id); if(ii&&CONS_RE.test(ii.c)){ const x=consInfo(id); if(x&&x.txt&&!/^Item comum/.test(x.txt)) ns++; }
      else ns+=sksOf(k).filter(Boolean).length; }
    ddEq.textContent=`${eq} de ${KEYS.length}`; ddSk.textContent=String(ns); ddAlt.textContent=String(al);
    const ip=b._badge&&b._badge.querySelector(".ip-n"); ddIp.textContent=ip&&ip.textContent?`${ip.textContent} IP`:"—";
    ddTier.textContent=b._tier?`T${b._tier} equivalente`:"original";
    if(!COS) cosLoad().then(glance);
  };
  b._glance=glance; glance();
  R.append(el("div",{class:"kx-costhost"}));

  const adj=el("details",{class:"kb-adj"}), ac=el("div",{class:"kb-adjc"}); adj.append(el("summary",{text:"Ajustes de qualidade e encantamento"}));
  const qsl=[], esl=[];
  const qtop=el("div",{class:"kx-qtop"}); { const qa=qPick(bQ(b).a,"Qualidade de todas as peças",q=>{ bQ(b).a=q; bQ(b).p={}; qsl.forEach(([k,x])=>{ x.value=String(q); }); if(b._refresh) b._refresh(); });
    qtop.append(el("span",{class:"kx-qt",text:"Qualidade (todas)"}),qa,el("small",{class:"muted",text:"Aplica a todas. Para mudar só uma, use as bolinhas dela abaixo."})); }
  const etop=el("div",{class:"kx-qtop"}); { const ea=ePick(bEn(b).a,"Encantamento de todas as peças",e=>{ bEn(b).a=e; bEn(b).p={}; esl.forEach(([k,x])=>{ x.value=String(e); }); if(b._refresh) b._refresh(); });
    etop.append(el("span",{class:"kx-qt",text:"Encantamento (todas)"}),ea,el("small",{class:"muted",text:"Auto = o do tier. Com T8, .2 vira T6.2; sem tier, mantém o original."})); }
  ac.append(qtop,etop);
  const hd=el("div",{class:"kx-cols kx-hd"}); hd.append(el("span",{class:"kx-rec",text:"★ Recomendado"}),el("span",{text:"Alternativa"})); ac.append(hd);
  /* poção e comida não têm qualidade/encantamento: o efeito agora fica no item, não aqui */
  const rows=[["w",[b.w,b.w2].filter(Boolean)],["o",b.o],["h",b.h],["a",b.a],["s",b.s],["c",b.c]];
  rows.forEach(([k,ids])=>{ if(!ids||!ids.some(Boolean)) return;
    if(!ids[0]||(k==="o"&&/^T\d_2H_/.test([b.w].flat()[0]||""))){ if(!ids[1]) return; const r2=el("div",{class:"kx-cols"}); r2.append(el("div"),kxItem(ids[1],null,b,k)); ac.append(r2); return; }   /* peça que só existe no Set 2 */
    const r=el("div",{class:"kx-cols"});
    const first=kxItem(ids[0],null,b,k);
    if("wohasc".includes(k)){ const x=qPick(bQf(b)(k),"Qualidade: "+itemNome((idInfo(ids[0])||{}).c||""),q=>{ bQ(b).p[k]=q; if(b._refresh) b._refresh(); }); qsl.push([k,x]); const ex=ePick(bEnf(b)(k),"Encantamento: "+itemNome((idInfo(ids[0])||{}).c||""),e=>{ bEn(b).p[k]=e; if(b._refresh) b._refresh(); }); esl.push([k,ex]); const tx=first.querySelector(".kx-tx"); const pk=el("div",{class:"kx-pk"}); pk.append(x,ex); (tx||first).append(pk); }
    r.append(first); r.append(ids[1]?kxItem(ids[1],null,b,k):el("div")); ac.append(r); });
  adj.append(ac); R.append(adj); box.append(L,R);

  if(b.x&&Object.keys(b.x).length){ const X=el("section",{class:"kx-x"}); X.append(el("h4",{text:"Extras"})); const xg=el("div",{class:"kx-xg"});
    [["t","Ferramenta"],["gh","Chapéu de coleta"],["ga","Traje de coleta"],["gs","Botas de coleta"],["gk","Mochila de coleta"],["gb","Bolsa"],["m","Montaria"]].forEach(([k,lab])=>{ const id=b.x[k]; if(!id) return; const i=idInfo(id); if(!i) return; const it=el("div",{class:"kx-xi"}); const im=fullImg(id,"nico kx-i"); if(im) it.append(im); const tx=el("div",{class:"kx-tx"}); const nb=el("b",{text:itemNome(i.c),title:`T${i.t}${i.e?"."+i.e:""}`}); tx.append(el("small",{class:"muted",text:lab}),nb); it.append(tx); xg.append(it);
      need("catalog").then(c=>{ const bare=id.replace(/@\d$/,""); const r=c.i.find(z=>z[0]===bare)||c.i.find(z=>z[0].endsWith("_"+i.c)); if(r){ const n=(LANG==="en"?r[6]:r[5])||r[6]; if(n) nb.textContent=n; } }).catch(()=>{}); });
    X.append(xg); box.append(X); }
  return box;
}
/* favoritos das builds e do PvP: mesma estrela e o mesmo "Só favoritos" do resto do site */
function gbFavCtl(){ if(typeof FAV==="undefined") return; const row=document.querySelector("#p-builds .bsortrow"); if(row){ const l=FAV.only("builds",row); if(l) l.hidden=false; } }
function gbFavStar(b,tab){
  if(typeof FAV==="undefined"||!b||!b.id) return null;
  const st=FAV.star(tab,b.id);
  st.addEventListener("click",()=>{ if(FAV.on(tab)) (tab==="pvp"?renderPvp:renderBuilds)(); });
  return st;
}
/* card fechado clicável em Builds, PvP e Nossas builds: abre em qualquer ponto,
   menos nos controles internos (estrela, voto, copiar, selects...) */
function gbCardClick(card,open){
  if(card.dataset.gbClick) return;
  card.dataset.gbClick="1"; card.tabIndex=0;
  card.addEventListener("click",e=>{ if(e.target.closest("button,a,select,input,label,textarea,[contenteditable]")) return; open(); });
  card.addEventListener("keydown",e=>{ if(e.target!==card) return; if(e.key==="Enter"||e.key===" "){ e.preventDefault(); open(); } });
}
/* cartão fechado comum às abas de build: arma grande e peças em miniatura */
function gbShow(b,wi){
  const show=el("div",{class:"bc-show"}); show.append(wi||el("span",{class:"btile"}));
  const kit=el("ul",{class:"bc-kit","aria-label":"Resto do equipamento"});
  for(const k of ["h","a","s","c","p","f"]){ const id=((b[k]||[])[0]); if(!id) continue; const im=qImg(b,k,id,"nico bki");
    const info=idInfo(id); if(im){ im.title=`${SLOT_N[k]||k}: ${itemNome(info.c)}${info.t?` · T${info.t}${info.e?"."+info.e:""}`:""}`; const li=el("li"); li.append(im); kit.append(li); } }
  show.append(kit); return show;
}
function buildCard(b,opts={}){
  const open=bOpen===b.id, oldTier=IMG_TIER; IMG_TIER=opts.tier||0;
  b._qi=[];
  const {card,top,mid,meta,right:rt,act,more:btn}=cardShell("",open,()=>{ bOpen=open?null:b.id; renderBuilds(); });
  top.append(gbShow(b,qImg(b,"w",b.w,"nico zbig")));
  mid.append(el("h4",{text:b.t||b.nome}));
  const wn=el("div",{class:"bc-wname"}); wn.append(el("span",{class:"bc-wlabel",text:b.nome||codeName(b.wc||"")}),el("span",{class:"bc-activity",text:contName(b.k)})); mid.append(wn);
  (opts.tags||[]).forEach(t=>meta.append(el("span",{class:"tag",text:t})));
  { const t=gbSpecTag(b); if(t) meta.append(t); }
  const gaps=gbGaps(b); if(gaps.length) meta.append(el("span",{class:"tag bad",text:`Sem spec em ${gaps.join(" e ")}`}));
  (b.tg||[]).slice(0,3).forEach(t=>meta.append(el("span",{class:"tag mute",text:t})));
  const by=el("p",{class:"bc-by"}); by.append(el("span",{text:b.au?`por ${b.au}`:""}),(b.au?" · ":"")+`${b.pop} votos`);
  mid.append(meta,by); top.append(mid);
  const ib=albionBadge(b); const fav=opts.fav===false?null:gbFavStar(b,"builds"); if(fav) rt.append(fav); if(rt.children.length) top.append(rt); card.append(top);
  card.append(gbStrip(b));
  act.append(albionBar(b,ib,"g:"+b.id,{costHost:card}),ib); card.append(act);
  if(!open){ b._skillsRefresh=null; b._glance=null; gbCardClick(card,()=>{ bOpen=b.id; renderBuilds(); }); }
  if(open){ const kx=kbPanel(b); card.append(kx);
    /* o custo, que antes ficava solto no card, agora entra no painel lateral */
    const cp=card.querySelector(".bld-cost"), host=kx.querySelector(".kx-costhost");
    if(cp&&host) host.append(cp);
  }
  IMG_TIER=oldTier; return card;
}
const CONT_EXTRA = {COLETA:"Coleta"};   // tipos de conteúdo que só existem nas Nossas builds
/* tipos das Nossas builds/composições: os mesmos botões do painel de builds do bot (bp:<chave>) */
const NB_TIPOS = [["fixa","Fixa"],["dg","Dg de grupo"],["small","Small"],["zvz","ZvZ"],["gank","Gank"],["cacada","Caçada"],["bau","Baú dourado"]];
NB_TIPOS.forEach(([k,n])=>{ CONT_EXTRA[k]=n; });
const contName = k => { const c=(GBC||[]).find(x=>x.k===k); return c?c.nome:(CONT_EXTRA[k]||k); };
let GBC = null;
function renderBuilds(){
  const sec=$("p-builds"), vw=$("bView");
  /* em Nossas, a vista da comunidade (switches, filtros e cards) não pode aparecer de novo */
  const nos=typeof window.nbOrigem==="function"&&window.nbOrigem()==="nos";
  if(vw){ segButtons(vw,[["build","Builds"],["comp","Composições"]],bView,k=>{ if(k!==bView){ cOpen=null; bOpen=null; } bView=k; renderBuilds(); }); }
  const cb=$("bComps"); if(cb) cb.hidden=nos||bView!=="comp";
  /* os filtros de conteúdo/arma continuam visíveis nas duas vistas; só a lista de builds sai */
  const bl=$("bList"); if(bl) bl.hidden=nos||bView==="comp";
  for(const q of [".cols"]){ const x=sec&&sec.querySelector(q); if(x) x.hidden=nos||bView==="comp"; }
  const barraGeral=BLD_GERAIS.get("bList"); if(barraGeral&&(nos||bView==="comp")) barraGeral.hidden=true;
  const rf=$("bRefresh"); if(rf) rf.hidden=nos||bView==="comp";
  if(nos) return;
  if(!COMPS&&!renderBuilds._l){ renderBuilds._l=1;
    Promise.all([need("comps").catch(()=>null),need("comps-grind").catch(()=>null)]).then(([a,b])=>{
      const antigo=(a&&Array.isArray(a.comps))?a.comps:[], novo=(b&&Array.isArray(b.comps))?b.comps:[];
      COMPS={comps:[...antigo,...novo],atualizado:(b&&b.atualizado)||(a&&a.atualizado)||""}; renderBuilds(); }); }
  if(bView==="comp"){ renderCompsList(); return; }
  if(typeof bldBarraGeral==="function") bldBarraGeral();
  gbFavCtl();
  const host=$("bList"); if(!host) return; host.textContent="";
  if(!GB&&!renderBuilds._g){ renderBuilds._g=1; need("builds-grind").then(d=>{ GB=d.builds; GBC=d.conteudos; GB_DATE=d.atualizado; gbPrep(); renderBuilds(); }).catch(()=>{ $("bCount").textContent="As builds ainda não foram carregadas."; }); }
  if(!GB) { const g=BLD_GERAIS.get("bList"); if(g) g.hidden=true; host.append(el("p",{class:"empty",text:"Carregando as builds…"})); return; }
  gbPrep();
  const only=$("bOnlyMine").checked;
  const cc=$("bCont"); cc.textContent="";
  // conteúdo: seleção múltipla compacta (eram 29 fichas em 2 a 3 linhas)
  msel(cc,{label:"",all:`Todos (${GB.length} mais votadas)`,opts:GBC.map(c=>({k:c.k,t:c.nome,n:fmt(c.total)})),sel:bCont,onChange:s=>{ bCont=s; bLine=[]; bOpen=null; renderBuilds(); }});
  let list=GB.filter(b=>(!bCont.length||bCont.includes(b.k))&&(!only||gbOk(b)));
  const favOn=typeof FAV!=="undefined"&&FAV.on("builds"); if(favOn) list=list.filter(b=>FAV.has("builds",b.id));
  const present=new Set(list.map(b=>b.l));
  const grid=$("bWeapons"); grid.textContent="";
  // arma: seleção múltipla com ícone e nome (eram 18 ícones sem nome)
  msel(grid,{label:"",all:"Todas",opts:armaOpts(list,armasDe,bLine),sel:bLine,onChange:s=>{ bLine=s; bOpen=null; renderBuilds(); }});
  if(bLine.length) list=list.filter(b=>armaBate(bLine,armasDe(b)));
  if(bSort==="nome") list=list.slice().sort((a,b)=>a.nome.localeCompare(b.nome,"pt"));
  else if(bSort==="spec") list=list.slice().sort((a,b)=>(gbSoma(b)-gbSoma(a))||(gbSpec(b)-gbSpec(a))||(b.pop-a.pop));
  else list=list.slice().sort((a,b)=>b.pop-a.pop);
  $("bCount").textContent=list.length?`${list.length} ${list.length===1?"build":"builds"} · dados de ${(GB_DATE||"").split("-").reverse().join("/")}`:"";
  if(!list.length){ const g=BLD_GERAIS.get("bList"); if(g) g.hidden=true; host.append(el("p",{class:"empty",text:favOn?"Nenhuma build favorita nesta seleção. Desmarque “Só favoritos” para ver todas.":only?`Nenhuma build deste conteúdo usa uma linha de arma em que você tenha média ${SPEC_MED} por arma (por exemplo 600 de 960). Desmarque o filtro para ver todas.`:"Nenhuma build nesta seleção."})); return; }
  const pg=pgSlice("bList",list,[bCont.join(","),bLine.join(","),only,bSort,favOn].join("|"),renderBuilds);
  for(const b of pg.items) host.append(buildCard(b));
  /* a barra geral (tier/cidade para todas) só entra na build que está detalhada */
  const gb=BLD_GERAIS.get("bList");
  if(gb){
    const aberto=host.querySelector(".bcard.open");
    if(aberto){ gb.hidden=false; const ref=Array.from(aberto.children).find(c=>c.classList.contains("kx")); aberto.insertBefore(gb,ref||null); }
    else gb.hidden=true;
  }
  host.append(pg.bar);
}
let GB_DATE = "";

/* ================= barra geral de custo (Builds e PVP): tier e cidade valem para todos os cartões.
   Antes cada cartão repetia a sua barra (20 a 30 cópias por página); agora ela só aparece dentro do cartão aberto, para mudar só aquela build. ================= */
const BLD_GERAIS=new Map();
function bldBarraGeral(){
  for(const id of ["bList","pvList"]){ const host=$(id); if(!host) continue;
    /* a barra pode estar temporariamente dentro do cartão aberto: traga de volta antes de a lista ser limpa */
    const ant=BLD_GERAIS.get(id); if(ant&&ant.isConnected){ if(ant.nextElementSibling!==host) host.before(ant); continue; }
    const box=el("div",{class:"bld-geral",role:"group","aria-label":"Custo das builds"});
    box.append(el("span",{class:"bld-gt",text:"Custo das builds em"}));
    const ts=el("div",{class:"seg",role:"group","aria-label":"Tier das peças"});
    const opts=[[0,"Tier original"],[4,"T4"],[5,"T5"],[6,"T6"],[7,"T7"],[8,"T8"]];
    const sync=()=>{ ts.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(+x.dataset.t===BLD_TIER))); cs.value=BLD_CITY; };
    opts.forEach(([t,tx])=>{ const x=el("button",{type:"button",text:tx,title:t?`Cada peça vira o equivalente mais barato de T${t} (T8 = 8.0, 7.1, 6.2, 5.3 ou 4.4)`:"Peças no tier da build"}); x.dataset.t=t;
      x.addEventListener("click",()=>{ BLD_TIER=t; try{ localStorage.setItem("bldTier",String(t)); }catch(e){} BLD_BARS.forEach(b=>{ if(b._setTier) b._setTier(t); }); document.querySelectorAll(".bld-geral").forEach(g=>g._sync()); }); ts.append(x); });
    const cs=el("select",{"aria-label":"Cidade de compra"}); cs.append(el("option",{value:"best",text:"Mais barata (base Lymhurst)"})); SHOP_LOCS.forEach(c=>cs.append(el("option",{value:c,text:c})));
    cs.addEventListener("change",()=>{ BLD_CITY=cs.value; try{ localStorage.setItem("bldCity2",BLD_CITY); }catch(e){} BLD_PANELS.forEach(p=>p._sync()); document.querySelectorAll(".bld-geral").forEach(g=>g._sync()); });
    const lc=el("label",{class:"bld-gc"}); lc.append("Cidade",cs);
    box.append(ts,lc,el("span",{class:"muted small",text:"Para mudar só uma build, abra o cartão dela."})); box._sync=sync; sync(); BLD_GERAIS.set(id,box); host.before(box); }
}
