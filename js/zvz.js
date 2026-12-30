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
/* ===== Overcharge e qualidade, lidos do IP médio que os jogadores tinham na luta =====
   Teto = IP médio que esse conjunto (arma, secundária, elmo, peito, botas, capa) alcança com a ficha cheia (maestria e todas as specs no máximo) em qualidade Normal.
   A maioria dos jogadores não é cheia em tudo; então IP até o teto é compatível com Normal. Overcharge do Albion: até +100 de IP com todas as peças. Acima do teto: até +20 qualidade Boa e/ou pouco overcharge; até +100 provável overcharge; acima de +100 overcharge completo mais qualidade melhor (em ZvZ Excelente/Obra-prima são raras pelo custo). */
const zTeto=(w,v)=>{ const zid=x=>x?`T${x.t}_${x.c}${x.e?"@"+x.e:""}`:""; const two=/^2H_/.test(w);
  const ids=[`T${v.arma.t}_${w}${v.arma.e?"@"+v.arma.e:""}`,zid(v.off),zid(v.cabeca),zid(v.peito),zid(v.botas),zid(v.capa)]; let sum=0;
  for(let i=0;i<ids.length;i++){ if(!ids[i]) continue; const r=ipItemFull(ids[i]); if(!r) return null; sum+=r.ip*(i===0&&two?2:1); }
  return Math.round(sum/6); };
const zQmin=x=>x<=20?"Bom":x<=40?"Excepcional":x<=60?"Excelente":"Obra-prima";
function zLeitura(w,v){ if(!v.ip) return null; let teto; try{ teto=zTeto(w,v); }catch(e){ return null; } if(!teto) return null;
  const exc=v.ip-teto, pouco=v.n<3?` (amostra pequena: ${v.n} ${v.n===1?"jogador":"jogadores"})`:"", cards=[];
  const mx=" acima do máximo possível em Normal ("+teto+")";
  if(exc<=0) cards.push(["ok","Compatível com qualidade Normal","IP "+(-exc)+" abaixo do máximo possível ("+teto+" com spec cheia, qualidade Normal). Sem sinal de overcharge nem de qualidade melhor."+pouco]);
  else if(exc<=20) cards.push(["both","Pouco overcharge e/ou qualidade Boa","IP "+exc+mx+". Pode ser um pouco de overcharge e/ou peças de qualidade Boa (+20), as opções mais baratas."+pouco]);
  else if(exc<=100) cards.push(["over","Overcharge provável","IP "+exc+mx+": "+(exc>=90?"quase todo o":"parte do")+" overcharge possível (até +100 com todas as peças). Qualidade Excepcional ou melhor também explicaria, mas custa bem mais, então o overcharge é o mais provável."+pouco]);
  else cards.push(["both","Overcharge e qualidade melhor","IP "+exc+mx+": passa do overcharge completo (+100), então provavelmente havia também qualidade melhor, de "+zQmin(exc-100)+" na média."+pouco]);
  return {teto,cards}; }
function zVariante(w,v,idx){
  const box=el("div",{class:"zvar"}); const row=el("div",{class:"zgear"});
  const mk=(code,t,e,tt)=>{ const w_=el("div",{class:"zg",title:zNome(code)+(e?"."+e:"")}); w_.append(zimg(code,t,e,"nico zi")); w_.append(el("span",{class:"zg-t",text:`${t}.${e||0}`})); return w_; };
  row.append(mk(w,v.arma.t,v.arma.e));
  for(const [k] of ZSLOT){ if(v[k]) row.append(mk(v[k].c,v[k].t,v[k].e)); }
  const zb=zBuild(w,v), vbadge=albionBadge(zb); vbadge.classList.add("ip-in"); row.append(vbadge); box.append(row,albionBar(zb,vbadge,`z:${w}:${idx}`,{qBar:true}),el("p",{class:"muted small",text:`${v.n} ${v.n===1?"jogador usou":"jogadores usaram"} este conjunto de elmo, peito e botas `}));
  const lei=zLeitura(w,v); if(lei){ const obs=el("div",{class:"zobs"}); obs.append(el("div",{class:"zobs-ip",title:"IP médio dos jogadores que usaram este conjunto, lido da luta"},el("small",{text:"IP médio na luta"}),el("b",{text:String(v.ip)})),el("div",{class:"zobs-ip zobs-max",title:"IP médio que esse conjunto alcança com a ficha cheia (maestria e specs no máximo) em qualidade Normal"},el("small",{text:"Máx. spec cheia"}),el("b",{text:String(lei.teto)}))); lei.cards.forEach(([k,t,d])=>{ const c=el("div",{class:"zobs-c "+k}); c.append(el("b",{text:t}),el("span",{text:d})); obs.append(c); }); box.append(obs); }
  return box;
}
const zBuild=(w,v)=>{ const zid=x=>x?`T${x.t}_${x.c}${x.e?"@"+x.e:""}`:"";
  return {o:v.off?[zid(v.off)]:[],t:zNome(w),w:`T${v.arma.t}_${w}${v.arma.e?"@"+v.arma.e:""}`,h:[zid(v.cabeca)],a:[zid(v.peito)],s:[zid(v.botas)],c:[zid(v.capa)],p:[zid(v.pocao)],f:[zid(v.comida)]}; };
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
function zSetCard(b){
  b._qi=[]; b._pvSug=true; const open=zOpen===b.id;
  const {card,top,mid,meta,right:rt,act}=cardShell("",open,()=>{ zOpen=open?null:b.id; renderZvz(); });
  top.append(gbShow(b,qImg(b,"w",b.w,"nico zbig")));
  const h4=el("h4"); h4.append(el("span",{text:b.t})); mid.append(h4);
  const wn=el("div",{class:"bc-wname"}); wn.append(el("span",{class:"bc-wlabel",text:`Conjunto ${b.i+1} de ${b.tot}`}),el("span",{class:"bc-activity",text:zAli?`ZvZ · ${zAli}`:"ZvZ"})); mid.append(wn);
  meta.append(el("span",{class:"tag",text:`${b.n} ${b.n===1?"jogador usou":"jogadores usaram"}`}));
  if(b.ipLuta) meta.append(el("span",{class:"tag mute",title:"IP médio que os jogadores tinham na luta com este conjunto",text:`IP na luta ${b.ipLuta}`}));
  { const t=gbSpecTag(b); if(t) meta.append(t); }
  const gaps=gbGaps(b); if(gaps.length) meta.append(el("span",{class:"tag bad",text:`Sem spec em ${gaps.join(" e ")}`}));
  mid.append(meta); top.append(mid);
  const fav=zFavStar(b); if(fav) rt.append(fav); if(rt.children.length) top.append(rt); card.append(top);
  card.append(gbStrip(b));
  const ib=albionBadge(b); act.append(albionBar(b,ib,"zv:"+b.id,{costHost:card}),ib); card.append(act);
  if(!open) gbCardClick(card,()=>{ zOpen=b.id; renderZvz(); });
  if(open){ const kx=kbPanel(b); card.append(kx);
    const cp=card.querySelector(".bld-cost"), host=kx.querySelector(".kx-costhost"); if(cp&&host) host.append(cp);
    qMoveTop(card);
    const lei=zLeitura(b.wc,b.v); if(lei){ const obs=el("div",{class:"zobs"}); obs.append(el("div",{class:"zobs-ip",title:"IP médio dos jogadores que usaram este conjunto, lido da luta"},el("small",{text:"IP médio na luta"}),el("b",{text:String(b.ipLuta)})),el("div",{class:"zobs-ip zobs-max",title:"IP médio que esse conjunto alcança com a ficha cheia (maestria e specs no máximo) em qualidade Normal"},el("small",{text:"Máx. spec cheia"}),el("b",{text:String(lei.teto)})));
      lei.cards.forEach(([k,t,d])=>{ const c=el("div",{class:"zobs-c "+k}); c.append(el("b",{text:t}),el("span",{text:d})); obs.append(c); }); card.append(obs); } }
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
  if(typeof bldBarraGeral==="function") bldBarraGeral();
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
  const zr=$("zRefresh"); if(zr) zr.hidden=zView!=="build";
  const gbz=BLD_GERAIS.get("zList"); if(gbz) gbz.hidden=zView==="comp";   /* custo não vale para a vista de composições */
  host.textContent="";
  if(zView==="comp"){ zComps(host); return; }
  const r=d[zRole];
  if(!r||!r.armas.length){ $("zCount").textContent=""; host.append(el("p",{class:"empty",text:"Sem dados para esta função."})); return; }
  const vm=new Map((((!zAli&&ZVZ.vencedores)||{})[zRole]||{armas:[]}).armas.map(([w,n])=>[w,n]));
  $("zCount").textContent=`${r.armas.length} ${r.armas.length===1?"arma":"armas"} de ${ROLE_Z(zRole)} · ${r.total} jogadores${zAli?` da aliança ${zAli}`:""} · clique numa arma para ver as builds`;
  for(const [w,n] of r.armas) host.append(zArmaCard(w,n,r.total,zRole,vm.get(w)));
  const gb=BLD_GERAIS.get("zList"); if(gb){ const aberto=host.querySelector(".bcard.open"); if(aberto){ gb.hidden=false; const ref=Array.from(aberto.children).find(c=>c.classList.contains("kx")); aberto.insertBefore(gb,ref||null); } else gb.hidden=true; }
  const v=(ZVZ.vencedores||{})[zRole];
  if(v&&v.armas.length&&!zAli){ const b=el("div",{class:"block"}); b.append(el("h3",{class:"orn",text:"Mais usadas pelas alianças que ganharam a luta"})); const row=el("div",{class:"zwin"});
    for(const [w,n] of v.armas.slice(0,8)){ const t=el("button",{type:"button",class:"btile zv-wbt",title:"Ver as builds desta arma"}); t.append(zimg(w,8,0,"nico zi")); t.append(el("span",{class:"bt-n",text:zNome(w)}),el("span",{class:"bt-s",text:`${n}× (${zPct(n,v.total)}%)`}));
      t.addEventListener("click",()=>zIrPara(zRole,w,"")); row.append(t); }
    b.append(row); host.append(b); }
}
