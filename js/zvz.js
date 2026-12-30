/* ================= aba Build ZvZ: o que as lutas grandes recentes (API oficial do Albion, 120+ jogadores) estão usando ================= */
let ZVZ = null, zAli = "", zView = "build", zRole = "healer", zArma = null, zOpen = null, zCompRole = "";
const ZROLE = [["tank","Tanks"],["healer","Curandeiros"],["support","Suportes"],["range","Ranged"],["melee","Melee"],["battlemount","Montaria de batalha"]];
const ZSLOT = [["cabeca","Elmo"],["peito","Peito"],["botas","Botas"],["capa","Capa"],["off","Secundária"],["pocao","Poção"],["comida","Comida"]];
function zimg(code,t,e,cls,q=1){
  const im=el("img",{class:cls||"nico",alt:"",width:"28",height:"28",loading:"lazy",decoding:"async"}); im.referrerPolicy="no-referrer";
  let ids; const mk=()=>{ ids=[`T${t}_${code}${e?"@"+e:""}`]; if(e) ids.push(`T${t}_${code}`); }; mk();
  let i=0; const set=()=>iconSrc(im,ids[i],()=>{ if(++i<ids.length) set(); else icoSem(im); },q); set(); im._q=nq=>{ if(nq===q) return; q=nq; i=0; im.classList.remove("nico-off"); set(); };
  /* troca o tier/encanto do ícone (ex.: ao escolher "T6 equivalente") */
  im._id=(nt,ne)=>{ if(nt===t&&ne===e) return; t=nt; e=ne; mk(); i=0; im.classList.remove("nico-off"); set(); }; return im;
}
const zNome = c => { buildIdx(); return codeName(c); };
const zPct = (n,t) => t?Math.round(n*1000/t)/10:0;
function zFonte(){ return ZVZ.papeis; }
function zDados(){ if(!zAli) return ZVZ.papeis; const a=ZVZ.aliancas.find(x=>x.nome===zAli); return a?a.papeis:ZVZ.papeis; }
const ROLE_Z = r => (ZROLE.find(x=>x[0]===r)||[0,r])[1].toLowerCase();
const ZROLE_N = r => (ZROLE.find(x=>x[0]===r)||[0,r])[1];
const zIdOf = x => x?`T${x.t}_${x.c}${x.e?"@"+x.e:""}`:"";
/* cada conjunto visto nas lutas (arma + secundária, elmo, peito, botas, capa, poção e comida) vira uma build
   no mesmo formato da aba Builds */
function zSetObj(w,v,i,tot,role){
  const one=x=>{ const id=zIdOf(x); return id?[id]:[]; };
  const b={id:`zvz:${w}:${i}`,wc:w,w:`T${v.arma.t}_${w}${v.arma.e?"@"+v.arma.e:""}`,o:one(v.off),h:one(v.cabeca),a:one(v.peito),s:one(v.botas),c:one(v.capa),p:one(v.pocao),f:one(v.comida),
    n:v.n,ipLuta:v.ip,v,i,tot,role,pop:v.n,tg:[]};
  buildIdx(); b.nome=codeName(w); b.t=b.nome; b.l=(W2LINE&&W2LINE[w])||""; return b;
}
function zFavStar(b){ if(typeof FAV==="undefined") return null; const st=FAV.star("zvz",b.id); st.addEventListener("click",()=>{ if(FAV.on("zvz")) renderZvz(); }); return st; }
/* no ZvZ o cartão é só a build: peças, habilidades e copiar. Tier, cidade, custo, IP e overcharge saíram a pedido (30/12) */
function zCopiar(b){
  const bt=el("button",{type:"button",class:"bc-more",text:"Copiar para o Albion",title:"No jogo: Loadouts > Colar texto."}), cx=el("div",{class:"zv-copia"}), msg=el("span",{class:"muted small",role:"status"}); cx.append(bt,msg);
  bt.addEventListener("click",async()=>{ const t=albionLoadout(b,0,0); cx.querySelectorAll("textarea").forEach(x=>x.remove());
    try{ await navigator.clipboard.writeText(t); msg.textContent="Copiado. No jogo, abra Loadouts e use Colar texto."; }
    catch(e){ const ta=el("textarea",{readonly:"",rows:"4","aria-label":"Texto da build"}); ta.value=t; cx.append(ta); ta.select(); msg.textContent="Copie o texto abaixo e cole em Loadouts no jogo."; } });
  return cx;
}
function zSetCard(b){
  b._qi=[]; b._pvSug=true; b._simples=true; const open=zOpen===b.id;
  const {card,top,mid,meta,right:rt,act}=cardShell("",open,()=>{ zOpen=open?null:b.id; renderZvz(); });
  top.append(gbShow(b,qImg(b,"w",b.w,"nico zbig")));
  const h4=el("h4"); h4.append(el("span",{text:b.t})); mid.append(h4);
  meta.append(el("span",{class:"tag",text:`${b.n} ${b.n===1?"jogador usou":"jogadores usaram"}`})); mid.append(meta); top.append(mid);
  const fav=zFavStar(b); if(fav) rt.append(fav); if(rt.children.length) top.append(rt); card.append(top);
  act.prepend(zCopiar(b)); card.append(act);
  if(!open) gbCardClick(card,()=>{ zOpen=b.id; renderZvz(); }); else card.append(kbPanel(b));
  return card;
}
/* cartão de arma por função (como antes); aberto, mostra as builds dessa arma no formato da aba Builds */
function zArmaCard(w,n,total,role,vit){
  const info=ZVZ.armas[w]||null, vs=(info&&info.variantes)||[], aberta=zArma===w;
  const card=el("article",{class:"zcard"+(aberta?" open":"")}); const top=el("div",{class:"zc-top"});
  top.append(zimg(w,vs[0]?vs[0].arma.t:8,vs[0]?vs[0].arma.e:0,"nico zbig"));
  const mid=el("div",{class:"zc-mid"}); mid.append(el("strong",{text:zNome(w)}),el("span",{class:"muted small",text:`${n} ${n===1?"jogador":"jogadores"} · ${zPct(n,total).toLocaleString("pt-BR")}% de ${ROLE_Z(role)}${vit?` · ${vit} em quem venceu`:""}`}));
  const bar=el("div",{class:"zbar"}); bar.append(el("i",{style:`width:${Math.min(100,zPct(n,total)*2.2)}%`})); mid.append(bar); top.append(mid);
  if(vs.length){ const bt=el("button",{type:"button",class:"bc-more bc-tog","aria-expanded":String(aberta),text:aberta?"Recolher ▴":`Ver ${vs.length} ${vs.length===1?"build":"builds"} ▾`});
    const tog=()=>{ zArma=aberta?null:w; zOpen=null; renderZvz(); if(!aberta) requestAnimationFrame(()=>{ const c=document.querySelector("#zList .zcard.open"); if(c) c.scrollIntoView({block:"start",behavior:"smooth"}); }); };
    bt.addEventListener("click",tog); top.append(bt);
    if(!aberta){ card.tabIndex=0; card.addEventListener("click",e=>{ if(!e.target.closest("button,a,select,input,label")) tog(); }); card.addEventListener("keydown",e=>{ if(e.target===card&&(e.key==="Enter"||e.key===" ")){ e.preventDefault(); tog(); } }); } }
  card.append(top);
  if(!vs.length) card.append(el("p",{class:"muted small",text:"Sem build completa nas mortes recentes."}));
  if(aberta&&vs.length){ card.append(el("p",{class:"muted small zc-sub",text:`${vs.length} ${vs.length===1?"conjunto visto":"conjuntos vistos"} em ${info.mortes} mortes e abates analisados, do mais usado para o menos usado.`}));
    const grid=el("div",{class:"blist zc-builds"}); vs.forEach((v,i)=>grid.append(zSetCard(zSetObj(w,v,i,vs.length,role)))); card.append(grid); }
  return card;
}
/* ===== Composições: como cada grupo divide os jogadores por função e quais armas usa em cada uma ===== */
function zIrPara(role,w,ali){ zView="build"; zAli=ali||""; const sel=$("zAli"); if(sel) sel.value=zAli; zRole=role; zArma=w; zOpen=null;
  renderZvz(); requestAnimationFrame(()=>{ const c=document.querySelector("#zList .zcard.open"); if(c) c.scrollIntoView({block:"start",behavior:"smooth"}); }); }
function zCompCard(titulo,tags,papeis,ali,nota){
  const card=el("article",{class:"pv-cc zv-cc"}); const t=el("div",{class:"zv-cc-h"});
  const tt=el("div",{class:"pv-cc-tt"}); tt.append(el("h4",{text:titulo})); t.append(tt);
  const mt=el("div",{class:"bc-meta"}); tags.forEach(([x,cls])=>mt.append(el("span",{class:"tag"+(cls?" "+cls:""),text:x}))); t.append(mt); card.append(t);
  if(nota) card.append(el("p",{class:"muted small zv-cc-n",text:nota}));
  const tot=ZROLE.reduce((a,[k])=>a+((papeis[k]||{}).total||0),0), grid=el("div",{class:"zv-roles"});
  for(const [k,n] of ZROLE){ const r=papeis[k]; if(!r||!r.total) continue; if(zCompRole&&zCompRole!==k) continue;
    const box=el("section",{class:"zv-role"}); const hd=el("div",{class:"zv-rh"}); hd.append(el("b",{text:n}),el("span",{text:zPct(r.total,tot).toLocaleString("pt-BR")+"%"})); box.append(hd);
    const bar=el("div",{class:"zv-rbar"}); bar.append(el("i",{style:`width:${Math.min(100,zPct(r.total,tot))}%`})); box.append(bar,el("small",{class:"muted",text:`${r.total} ${r.total===1?"jogador":"jogadores"}`}));
    const ws=el("div",{class:"zv-ws"});
    for(const [w,q] of r.armas.slice(0,5)){ const bt=el("button",{type:"button",class:"zv-w",title:`${zNome(w)}: ${q} de ${r.total} ${n.toLowerCase()}. Clique para ver a build.`});
      const v0=((ZVZ.armas[w]||{}).variantes||[])[0]; bt.append(zimg(w,v0?v0.arma.t:8,v0?v0.arma.e:0,"nico"),el("span",{text:zNome(w)}),el("small",{text:zPct(q,r.total).toLocaleString("pt-BR")+"%"}));
      bt.addEventListener("click",()=>zIrPara(k,w,ali)); ws.append(bt); }
    box.append(ws); grid.append(box); }
  if(!grid.children.length) grid.append(el("p",{class:"empty",text:"Sem jogadores destas funções neste grupo."}));
  card.append(grid); return card;
}
function zComps(host){
  const j=ZVZ.janela, lst=[];
  if(!zAli){ lst.push(zCompCard("Todas as lutas",[[`${j.jogadores} jogadores`],[`${j.batalhas} batalhas`,"mute"]],ZVZ.papeis,"","A média de todas as alianças nas lutas lidas."));
    if(ZVZ.vencedores) lst.push(zCompCard("Quem venceu as lutas",[["alianças vencedoras","good"]],ZVZ.vencedores,"","Só as alianças que ganharam cada luta.")); }
  for(const a of ZVZ.aliancas){ if(zAli&&a.nome!==zAli) continue;
    const kd=a.d?Math.round(a.k*100/a.d)/100:a.k;
    lst.push(zCompCard(a.nome,[[`${a.jogadores} jogadores`],[`${a.batalhas} ${a.batalhas===1?"batalha":"batalhas"}`,"mute"],[`${a.k} abates · ${a.d} mortes`,"mute"],[`K/D ${kd.toLocaleString("pt-BR")}`,kd>=1?"good":"bad"]].concat(a.ip?[[`IP ${a.ip}`,"mute"]]:[]),a.papeis,a.nome)); }
  $("zCount").textContent=`${lst.length} ${lst.length===1?"composição":"composições"} · clique numa arma para abrir a build dela`;
  lst.forEach(c=>host.append(c));
}
function renderZvz(){
  const host=$("zList"); if(!host) return;
  if(typeof pvSkLoad==="function"&&!PVSK&&!PVSK_P){ pvSkLoad().then(()=>renderZvz()); return; }   /* habilidades sugeridas por item, as mesmas do PVP */
  if(!ZVZ){ if(!renderZvz._l){ renderZvz._l=1; need("zvz").then(d=>{ ZVZ=d; renderZvz(); }).catch(()=>{ $("zNote").textContent="Os dados do ZvZ ainda não foram gerados. Eles aparecem depois da primeira atualização automática."; }); } return; }
  const j=ZVZ.janela, d=zDados();
  $("zNote").textContent=`Fonte: ${ZVZ.fonte}. ${j.batalhas} batalhas · ${j.jogadores} jogadores · ${j.mortes} mortes lidas. Atualizado em ${new Date(ZVZ.atualizado).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"})}.`;
  avisoParado("zParado",$("zFilters"),ZVZ.atualizado,40,"lutas novas");
  segButtons($("zView"),[["build","Builds"],["comp","Composições"]],zView,k=>{ zView=k; zOpen=null; renderZvz(); });
  const rs=$("zRoles");
  if(zView==="comp") segButtons(rs,[["","Todas"]].concat(ZROLE.filter(([k])=>(d[k]||{}).total).map(([k,n])=>[k,`${n} (${d[k].total})`])),zCompRole,k=>{ zCompRole=k; renderZvz(); });
  else { if(!(d[zRole]||{}).total){ const f=ZROLE.find(([k])=>(d[k]||{}).total); if(f) zRole=f[0]; }
    segButtons(rs,ZROLE.filter(([k])=>(d[k]||{}).total||k===zRole).map(([k,n])=>[k,`${n} (${(d[k]||{}).total||0})`]),zRole,k=>{ zRole=k; zArma=null; zOpen=null; renderZvz(); }); }
  const sel=$("zAli"); if(!sel._ok){ sel._ok=1; sel.append(el("option",{value:"",text:"Todas as alianças"})); ZVZ.aliancas.forEach(a=>sel.append(el("option",{value:a.nome,text:`${a.nome} (${a.jogadores} jogadores${a.ip?", IP "+a.ip:""})`}))); sel.addEventListener("change",()=>{ zAli=sel.value; zArma=null; zOpen=null; renderZvz(); }); }
  host.textContent="";
  if(zView==="comp"){ zComps(host); return; }
  const r=d[zRole];
  if(!r||!r.armas.length){ $("zCount").textContent=""; host.append(el("p",{class:"empty",text:"Sem dados para esta função."})); return; }
  const vm=new Map((((!zAli&&ZVZ.vencedores)||{})[zRole]||{armas:[]}).armas.map(([w,n])=>[w,n]));
  $("zCount").textContent=`${r.armas.length} ${r.armas.length===1?"arma":"armas"} de ${ROLE_Z(zRole)} · ${r.total} jogadores${zAli?` da aliança ${zAli}`:""} · clique numa arma para ver as builds`;
  for(const [w,n] of r.armas) host.append(zArmaCard(w,n,r.total,zRole,vm.get(w)));
  const v=(ZVZ.vencedores||{})[zRole];
  if(v&&v.armas.length&&!zAli){ const b=el("div",{class:"block"}); b.append(el("h3",{class:"orn",text:"Mais usadas pelas alianças que ganharam a luta"})); const row=el("div",{class:"zwin"});
    for(const [w,n] of v.armas.slice(0,8)){ const t=el("button",{type:"button",class:"btile zv-wbt",title:"Ver as builds desta arma"}); t.append(zimg(w,8,0,"nico zi")); t.append(el("span",{class:"bt-n",text:zNome(w)}),el("span",{class:"bt-s",text:`${n}× (${zPct(n,v.total)}%)`}));
      t.addEventListener("click",()=>zIrPara(zRole,w,"")); row.append(t); }
    b.append(row); host.append(b); }
}
