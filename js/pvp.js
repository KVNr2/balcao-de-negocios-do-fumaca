/* ================= aba PVP: o que os jogadores que mais lutam usam em cada conteúdo (Américas, Europa e Ásia) ================= */
let PVP = null, pvC = "hg2", pvV = "build", pvT = 0, pvSort = "wilson", pvOpen = null, pvR = new Set();
/* o killboard traz os itens, mas não as habilidades usadas: cada skill do PvP é apenas uma sugestão
   calculada por ITEM (a mais usada nas builds da comunidade), nunca um dado da luta. */
let PVSK = null, PVSK_P = null;
const pvSkLoad = () => PVSK_P || (PVSK_P = need("pvp-skills").then(d => { PVSK = d.itens; return d; }).catch(() => null));
const pvSkCode = id => (id || "").replace(/^T\d_/, "").replace(/@\d$/, "");
function pvSugSkills(b, k, id){
  if (!PVSK || !["w", "h", "a", "s"].includes(k)) return null;
  id = id || (k === "w" ? b.w : (b[k] || [])[0]); if (!id) return null;
  const linha = PVSK[pvSkCode(id)] || (k === "w" && armaE(id) ? [] : null); if (!linha) return null;
  const arr = (k === "w" ? [0, 1, 2, 3].map(i => linha[i]) : linha).slice(0, k === "w" ? 4 : 2).map(x => x && x[0] || null);
  if (k === "w" && armaE(id)) arr[2] = armaE(id);   /* o E é fixo da arma, não é sugestão */
  return arr.some(Boolean) ? arr : null;
}
/* função da arma (tank, healer, support, range, melee): vem de PVP.roles, gerado junto com os dados */
const PV_ROLES = [["tank","Tanks"],["healer","Curandeiros"],["support","Suportes"],["range","Ranged"],["melee","Melee"]];
const pvRole = w => (PVP&&PVP.roles&&PVP.roles[w])||"";
const pvRoleNome = r => (PV_ROLES.find(x=>x[0]===r)||[0,r])[1];
/* funções agora são multisseleção: pvR é um Set e todas as contagens/ índices usam a mesma leitura */
const pvRolesTxt = () => [...pvR].map(pvRoleNome).join(", ");
const pvRkey = () => [...pvR].sort().join(",");
const pvTemFuncao = w => !pvR.size || pvR.has(pvRole(w));
const pvTemFuncoes = ws => !pvR.size || ws.some(w => pvR.has(pvRole(w)));
const PV_CONT = [["hg","Hellgate"],["corrompida","Corrompidas"],["solo","Solo (mundo aberto e Brumas)"],["depths","Profundezas"],["al","Terras Antigas"]];
const pvGr = k => (k==="hg2"||k==="hg5")?"hg":k==="slayer"?"corrompida":k, pvChs = k => k==="hg"?["hg2","hg5"]:k==="corrompida"?["corrompida","slayer"]:[k];
/* conteúdo usa o mesmo dropbox das Builds; o PvP mostra um conteúdo por vez, então a escolha é única */
const pvCsel = new Set(["hg2"]); let pvCtrava = false;
const pvContSync = () => { const cs=$("pvCont"); if(!cs||!cs._msel||pvCtrava) return;
  pvCtrava=true; if(pvCsel.size!==1||[...pvCsel][0]!==pvGr(pvC)){ pvCsel.clear(); pvCsel.add(pvGr(pvC)); cs._msel.paint(); } pvCtrava=false; };
const PV_TAM = t => t===1?"Solo":`Grupo de ${t}`;
const pvWilson = (v,n) => { if(!n) return 0; const z=1.64, p=v/n, d=1+z*z/n; return (p+z*z/(2*n)-z*Math.sqrt((p*(1-p)+z*z/(4*n))/n))/d; };
const pvKey = k => { const [w,o]=k.split("|"); return {w,o}; };
/* Nível (S a C): ordena pelo limite inferior de Wilson (a mesma conta da lista de builds), então pouca luta não sobe por sorte e muita luta quase não muda.
   Nas armas o winrate usado é o "campo" (pvp.json, 6º campo): o winrate contra as outras armas, cada confronto pesado pelo uso do oponente. Sem campo, vale o winrate cru.
   Precisa de pelo menos PV_MIN lutas por item e de pelo menos PV_MINLISTA itens com dados; menos que isso, ninguém recebe nível. Corte por posição: S 20%, A 30%, B 30%, C 20%. */
const PV_MIN=10, PV_MINLISTA=8;
const pvAdj=a=>a.campo!=null?a.campo/100*a.n:a.v, pvScore=a=>pvWilson(pvAdj(a),a.n);
function pvTiers(L,mini=PV_MIN){ const e=L.filter(a=>a.n>=mini).sort((a,b)=>pvScore(b)-pvScore(a)), m=new Map(); if(e.length<PV_MINLISTA) return m; e.forEach((a,i)=>{ const p=(i+.5)/e.length; m.set(a.id,p<=.2?"S":p<=.5?"A":p<=.8?"B":"C"); }); return m; }
let pvArmV="quadro",pvArmM="arma",pvArmO="usos",pvArmOpen=false,pvArmAll=false;
const pvTier=(v,n)=>{ if(n<5) return "?"; const w=(v+3)/(n+6); return w>=0.58?"S":w>=0.52?"A":w>=0.46?"B":"C"; };
const pvNome = k => { const {w,o}=pvKey(k); buildIdx(); return codeName(w)+(o?" + "+codeName(o):""); };
/* o Set 2 só aparece quando muda o item em si, não o tier nem o encantamento */
const pvBase=t=>(t||"").replace(/^T\d_/,"").replace(/@\d$/,"");
function pvSemTier(b){
  for(const s of ["o","h","a","s","c","p","f"]){ const a=b[s]; if(!Array.isArray(a)||a.length<2) continue; const p=pvBase(a[0]); const r=[a[0],...a.slice(1).filter(x=>x&&pvBase(x)!==p)]; b[s]=r.slice(0,2); }
  if(b.w2&&pvBase(b.w2)===pvBase(Array.isArray(b.w)?b.w[0]:b.w)) delete b.w2;
}
function pvPrep(b){ if(b.nome) return; buildIdx(); b.nome=codeName(b.wc); b.l=(W2LINE&&W2LINE[b.wc])||""; b.t=b.nome; b.pop=0; b.tg=[]; if(b.o&&!Array.isArray(b.o)) b.o=[b.o]; pvSemTier(b); }
/* builds fortes/fracas: só o ícone da arma (com o %); ao clicar mostra o nome, as lutas e deixa abrir aquela build */
function pvRel(titulo,dica,lista,cls,b,d){
  const bx=el("div",{class:"pv-rel "+cls}); bx.append(el("h4",{text:titulo}),el("p",{class:"tiny muted",text:dica}));
  if(!lista.length){ bx.append(el("p",{class:"small muted",text:"Sem amostra suficiente (mínimo de 3 lutas contra cada build)."})); return bx; }
  const row=el("div",{class:"pv-ic"}), det=el("div",{class:"pv-det"}); det.hidden=true; const pre=b.id.split(":")[0]; let ativo=null;
  for(const [k,p,n] of lista){ const {w}=pvKey(k); const bt=el("button",{type:"button",class:"pv-i","aria-pressed":"false",title:`${pvNome(k)}: ${p}% em ${n} lutas`}); bt.append(itemImg(w,[4,5,6,7,8,3]),el("small",{text:p+"%"}));
    bt.addEventListener("click",()=>{ if(ativo===bt){ det.hidden=true; bt.setAttribute("aria-pressed","false"); ativo=null; return; } if(ativo) ativo.setAttribute("aria-pressed","false"); ativo=bt; bt.setAttribute("aria-pressed","true"); det.hidden=false; det.textContent="";
      det.append(el("b",{text:pvNome(k)}),el("span",{text:` · ${p}% das lutas entre as duas, em ${n} lutas`}));
      const alvo=d.builds.find(x=>x.id===pre+":"+k); if(alvo){ const ab=el("button",{type:"button",class:"btn mn-craft",text:"Abrir essa build"}); ab.addEventListener("click",()=>{ pvOpen=alvo.id; renderPvp(); }); det.append(ab); } });
    row.append(bt); }
  bx.append(row,det); return bx;
}
function pvStats(b,d){
  const box=el("div",{class:"pv-stats"});
  const tot=Math.max(1,b.n), pv=100*b.v/tot;
  const hd=el("div",{class:"pv-head"}); const big=el("div",{class:"pv-big"}); big.append(el("b",{text:b.wr.toLocaleString("pt-BR")+"%"}),el("small",{text:"winrate"}));
  const bar=el("div",{class:"pv-bar",title:`${b.v} vitórias · ${b.d} derrotas`}); bar.append(el("i",{class:"w",style:`width:${pv}%`}),el("i",{class:"l",style:`width:${100-pv}%`}));
  const lg=el("div",{class:"pv-lg"}); lg.append(el("span",{class:"w",text:`${b.v} vitórias`}),el("span",{class:"l",text:`${b.d} derrotas`}));
  const mid=el("div",{class:"pv-hm"}); mid.append(bar,lg); hd.append(big,mid); box.append(hd);
  const resumo=el("div",{class:"pv-sum"});
  [["Lutas",b.n],["Jogadores",b.jog],["IP médio em luta",b.ip||"?"]].forEach(([k,v])=>resumo.append(el("div",{class:"pv-st"},el("b",{text:String(v)}),el("small",{text:k}))));
  hd.append(resumo);
  const two=el("div",{class:"pv-two"});
  two.append(pvRel("Fortes contra esta build","Builds que mais vencem esta. Clique no ícone.",b.counter||[],"bad",b,d),pvRel("Fracas contra esta build","Builds que esta vence com mais frequência. Clique no ícone.",b.fraco||[],"good",b,d)); box.append(two);
  if((b.parc||[]).length){ const bx=el("div",{class:"pv-rel"}); bx.append(el("h4",{text:"Joga junto"}),el("p",{class:"tiny muted",text:"Builds que estavam no mesmo grupo nas vitórias."})); const row=el("div",{class:"pv-ic"}); for(const [k,g] of b.parc){ const bt=el("span",{class:"pv-i",title:`${pvNome(k)}: ${g} vitórias juntos`}); bt.append(itemImg(pvKey(k).w,[4,5,6,7,8,3]),el("small",{text:`${g}×`})); row.append(bt); } bx.append(row); box.append(bx); }
  return box;
}
/* favoritos do PvP: mesma estrela e o mesmo filtro "Só favoritos" do resto do site */
function pvFavCtl(){ if(typeof FAV==="undefined") return; const row=document.querySelector("#p-pvp .bsortrow"); if(row) FAV.only("pvp",row); }
const pvFavOn=()=>typeof FAV!=="undefined"&&FAV.on("pvp");
function pvCard(b,d){
  pvPrep(b); b._qi=[]; b._pvSug=true; const open=pvOpen===b.id;
  const {card,top,mid,meta,right:rt,act}=cardShell("",open,()=>{ pvOpen=open?null:b.id; renderPvp(); });
  top.append(gbShow(b,qImg(b,"w",b.w,"nico zbig")));
  const h4=el("h4"); h4.append(el("span",{text:b.t})); mid.append(h4);
  meta.append(el("span",{class:"tag",text:`${b.v}V · ${b.d}D`}),el("span",{class:"tag mute",text:`${b.jog} ${b.jog===1?"jogador":"jogadores"}`}));
  { const t=gbSpecTag(b); if(t) meta.append(t); }
  const gaps=gbGaps(b); if(gaps.length) meta.append(el("span",{class:"tag bad",text:`Sem spec em ${gaps.join(" e ")}`}));
  mid.append(meta); top.append(mid);
  const ib=albionBadge(b);
  const wr=el("div",{class:"pv-wc",title:`${b.v} vitórias e ${b.d} derrotas. Winrate = vitórias ÷ lutas.`}); wr.append(el("b",{text:b.wr.toLocaleString("pt-BR")+"%"}),el("small",{text:`winrate em ${b.n} ${b.n===1?"luta":"lutas"}`}));
  h4.append(wr); const fav=gbFavStar(b,"pvp"); if(fav) rt.append(fav); if(rt.children.length) top.append(rt); card.append(top); card.append(gbStrip(b));
  act.append(albionBar(b,ib,"pv:"+b.id,{costHost:card}),ib); card.append(act);
  if(!open) gbCardClick(card,()=>{ pvOpen=b.id; renderPvp(); });
  if(open){ const kx=kbPanel(b); card.append(kx,pvStats(b,d));
    /* igual à aba Builds: tier, set e cidade ficam no painel lateral, ao lado de "Em resumo" */
    const cp=card.querySelector(".bld-cost"), host=kx.querySelector(".kx-costhost");
    if(cp&&host) host.append(cp);
    qMoveTop(card); }
  return card;
}
function pvTiersComp(L){ return pvTiers(L); }
function pvComp(x,nv){
  const open=pvOpen===x.id; const card=el("article",{class:"pv-cc"+(open?" open":"")});
  const top=el("div",{class:"pv-cc-t"});
  const ic=el("div",{class:"pv-cc-w"}); x.ws.forEach((w,i)=>{ const f=el("figure",{class:"pv-wi"}); const im=itemImg(w,[8,7,6,5,4]); if(im){ im.classList.add("pv-ai"); f.append(im); } f.append(el("figcaption",{text:codeName(w)}),el("small",{class:"muted",text:x.m[i]&&x.m[i].ip?`IP ${x.m[i].ip}`:""})); ic.append(f); }); top.append(ic);
  const mid=el("div",{class:"pv-cc-m"}); const tt=el("div",{class:"pv-cc-tt"});
  if(nv) tt.append(el("span",{class:"pv-tier t"+nv,title:"Nível entre as composições desta lista, pelo limite inferior do winrate (poucas lutas valem menos)",text:nv}));
  tt.append(el("h4",{text:x.ws.map(codeName).join(" + ")})); const fav=gbFavStar(x,"pvp"); if(fav) tt.append(fav); mid.append(tt);
  const mt=el("div",{class:"bc-meta"}); mt.append(el("span",{class:"tag",text:`${x.v}V · ${x.d}D`}),el("span",{class:"tag mute",text:`${x.n} ${x.n===1?"luta":"lutas"}`}),el("span",{class:"tag mute",text:`IP médio ${x.ip}`})); if(x.n<PV_MIN) mt.append(el("span",{class:"tag bad",title:"Poucas lutas: o winrate ainda não é confiável",text:"amostra pequena"})); mid.append(mt); top.append(mid);
  const gp=el("div",{class:"pv-cc-g",title:"Peças mais usadas de cada jogador (abra para ver tudo)"}); x.m.forEach(m=>{ const g=el("div",{class:"pv-cc-gi"}); for(const s of ["o","h","a","s","c"]){ const id=Array.isArray(m[s])?m[s][0]:m[s]; const im=id?fullImg(id,"nico bi-s"):null; if(im) g.append(im); } if(g.children.length) gp.append(g); }); if(gp.children.length) top.append(gp);
  const wc=el("div",{class:"pv-cc-r",title:`${x.v} vitórias e ${x.d} derrotas, contando a luta inteira.`}); const big=el("div",{class:"pv-cc-wr"}); big.append(el("b",{text:x.wr.toLocaleString("pt-BR")+"%"}),el("small",{text:"winrate"}));
  const barra=el("div",{class:"pv-cc-bar"}); barra.append(el("span",{class:x.wr>=50?"up":"dn",style:`width:${Math.max(3,Math.min(100,x.wr))}%`})); wc.append(big,barra); top.append(wc);
  const btn=el("button",{type:"button",class:"bc-more bc-tog","aria-expanded":String(open),text:open?"Recolher ▴":"Ver detalhes ▾"}); btn.addEventListener("click",()=>{ pvOpen=open?null:x.id; renderPvp(); }); top.append(btn);
  card.append(top);
  if(!open) gbCardClick(card,()=>{ pvOpen=x.id; renderPvp(); });
  if(open){ const lst=el("div",{class:"pv-cmp"}); x.m.forEach((m,i)=>{
      const wcd=(m.k||"").split("|")[0]; const b={id:x.id+":"+i,wc:wcd,w:m.w,w2:m.w2,o:m.o,h:m.h,a:m.a,s:m.s,c:m.c,p:m.p,f:m.f,ip:m.ip,n:x.n,v:x.v,d:x.d,wr:x.wr,jog:1}; pvPrep(b); b._qi=[];
      const row=el("div",{class:"pv-cm"}); const hd=el("div",{class:"pv-cm-h"}); const wi=qImg(b,"w",b.w,"nico zbig"); if(wi) hd.append(wi); const nm=el("div"); nm.append(el("b",{text:b.nome}),el("br"),el("small",{class:"muted",text:`Jogador ${i+1} de ${x.m.length}`})); hd.append(nm);
      const st=gbStrip(b); const ib=albionBadge(b); ib.classList.add("pv-cm-ip"); const bar=el("div",{class:"bc-act pv-cm-a"}); bar.append(albionBar(b,ib,"pvc:"+b.id,{costHost:row}));
      row.append(hd,st,ib,bar); lst.append(row); });
    card.append(lst); }
  return card;
}
function pvJog(p,d){
  const r=el("div",{class:"pv-pl"}); const l=el("div",{class:"pv-pl-n"}); l.append(el("b",{text:p.nome}),el("small",{class:"muted",text:(p.guild||"sem guilda")+(p.xp!=null?` · fama de PvP: ${fmtS(p.xp*1e6)}`:"")})); r.append(l);
  const s=el("div",{class:"pv-pl-s"}); s.append(el("b",{text:p.wr.toLocaleString("pt-BR")+"%",title:"winrate"}),el("small",{text:`${p.v} ${p.v===1?"kill":"kills"} · ${p.d} ${p.d===1?"morte":"mortes"} · ${p.n} lutas`}),el("small",{text:p.ip?`IP ${p.ip}`:""})); r.append(s);
  const bs=el("div",{class:"pv-pb"});
  for(const [k,q,g] of p.b){ const {w,o}=pvKey(k); let src=g&&Object.keys(g).length?g:null, tip=false;
    if(!src){ const ref=(d.builds||[]).find(x=>x.id.endsWith(":"+k)); if(ref){ src=ref; tip=true; } }
    const bb={id:"pj:"+p.nome+k,wc:w,w:(src&&src.w&&(Array.isArray(src.w)?src.w[0]:src.w))||"",o:src&&src.o,h:src&&src.h,a:src&&src.a,s:src&&src.s,c:src&&src.c,p:src&&src.p,f:src&&src.f,ip:p.ip}; if(bb.o&&!Array.isArray(bb.o)) bb.o=[bb.o]; bb.nome=codeName(w); bb._qi=[];
    const ln=el("div",{class:"pv-bl"}); const hd=el("div",{class:"pv-bn"}); const wi=bb.w?qImg(bb,"w",bb.w,"nico zbig"):null; hd.append(wi||tile(w,"",""));
    const nm=el("div",{class:"pv-bt"}); nm.append(el("b",{text:pvNome(k)}),el("small",{class:"muted",text:`${q} ${q===1?"luta":"lutas"} com esta build`+(tip?" · peças mais usadas nesta build":"")})); hd.append(nm); ln.append(hd);
    if(src){ try{ ln.append(gbStrip(bb)); }catch(e){} } bs.append(ln); }
  r.append(bs); return r;
}
const pvGrupo = (id,show) => { const x=$(id), g=x&&x.closest(".filter-row"); if(g) g.hidden=!show; };
function renderPvp(){ if(typeof bldBarraGeral==="function") bldBarraGeral();
  if(!PVSK&&!PVSK_P){ pvSkLoad().then(()=>renderPvp()); return; }   /* as sugestões por item vêm antes de desenhar os cards */
  pvFavCtl();
  const host=$("pvList"); if(!host) return;
  if(!PVP){ if(!renderPvp._l){ renderPvp._l=1; need("pvp").then(d=>{ PVP=d; renderPvp(); }).catch(()=>{ $("pvNote").textContent="Os dados do PVP ainda não foram gerados. Eles aparecem depois da primeira atualização automática."; }); } return; }
  const j=PVP.janela; $("pvNote").textContent=`${fmtTxt(PVP.fonte)}. ${fmt(Object.values(PVP.conteudos).reduce((a,c)=>a+c.builds.length,0))} builds, vindas de ${fmt(j.eventos)} mortes dos últimos ${j.dias} dias${j.por_servidor?` (${[["us","Américas"],["eu","Europa"],["sgp","Ásia"]].filter(([k])=>j.por_servidor[k]).map(([k,n])=>`${n} ${fmt(j.por_servidor[k])}`).join(" · ")})`:""} · atualizado em ${new Date(PVP.atualizado).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"})}.`;
  avisoParado("pvParado",$("pvFilters"),PVP.atualizado,30,"mortes novas");
  const cs=$("pvCont");
  const contOpts=PV_CONT.map(([k,n])=>{ const tot=Object.keys(PVP.conteudos).filter(x=>pvChs(k).includes(x.split(":")[0])).reduce((a,x)=>a+(PVP.conteudos[x].nb??PVP.conteudos[x].builds.length),0);
    return {k,t:k==="al"?`${n} (em construção)`:`${n} (${tot} ${tot===1?"build":"builds"})`,n:tot}; });
  if(!cs._msel) mselCore(cs,{label:"",all:"Escolha o conteúdo",unit:"conteúdos",opts:contOpts,shared:pvCsel,immediate:true,onChange:()=>{
    if(pvCtrava) return;
    if(pvCsel.size!==1){ const k=pvCsel.size?[...pvCsel].pop():"hg2"; pvCtrava=true; cs._msel.muda([k]); pvCtrava=false; }
    pvC=pvChs([...pvCsel][0])[0]; pvT=0; pvOpen=null; renderPvp(); }});
  else cs._msel.setOpts(contOpts);
  pvContSync();
  const tams=Object.keys(PVP.conteudos).filter(x=>pvChs(pvGr(pvC)).includes(x.split(":")[0])).map(x=>({c:x.split(":")[0],t:+x.split(":")[1]})).sort((a,b)=>a.t-b.t);
  if(!tams.some(x=>x.c===pvC&&x.t===pvT)){ const u=tams.filter(x=>x.c===pvC).pop()||tams[tams.length-1]; if(u){ pvC=u.c; pvT=u.t; } else pvT=0; }
  if(pvGr(pvC)==="al"){
    ["pvTam","pvView","pvRole","pvSortW","pvJSortW","pvRefresh","pvCount"].forEach(id=>pvGrupo(id,false));
    for(const i of ["pvTam","pvView","pvRole","pvSortW","pvJSortW","pvRefresh"]){ const x=$(i); if(x) x.hidden=true; }
    $("pvCount").textContent=""; host.textContent=""; host.append(el("p",{class:"empty",text:"Terras Antigas ainda está em construção. Nenhuma fonte separa essas mortes das de outros conteúdos, então preferimos não mostrar builds sem classificação confiável. Quando houver um jeito seguro de identificar, a aba volta."})); return;
  }
  ["pvTam","pvView","pvSortW","pvRefresh","pvCount"].forEach(id=>pvGrupo(id,true));
  $("pvTam").hidden=false; $("pvView").hidden=false;
  const ts=$("pvTam"); segButtons(ts,tams.map(x=>[`${x.c}:${x.t}`,x.c==="corrompida"?"Stalker":x.c==="slayer"?"Slayer (experimental)":PV_TAM(x.t)]),`${pvC}:${pvT}`,v=>{ const [c,t]=v.split(":"); pvC=c; pvT=+t; pvOpen=null; renderPvp(); });
  const vs=$("pvView"); const dc0=PVP.conteudos[`${pvC}:${pvT}`], temComp=["hg2","hg5","depths"].includes(pvC)&&!!dc0&&pvT>1; if(pvV==="comp"&&!temComp) pvV="build";
  segButtons(vs,temComp?[["build","Builds"],["comp","Composições"],["jog","Jogadores"]]:[["build","Builds"],["jog","Jogadores"]],pvV,k=>{ pvV=k; pvOpen=null; renderPvp(); });
  const rs=$("pvRole"), mostrarFuncoes=pvV!=="jog"&&!!PVP.roles;
  pvGrupo("pvRole",mostrarFuncoes); if(rs) rs.hidden=!mostrarFuncoes;
  if(rs&&mostrarFuncoes){
    const dR=PVP.conteudos[`${pvC}:${pvT}`];
    const cntR=r=>dR?(pvV==="comp"?(dR.comps||[]).filter(x=>x.ws.some(w=>pvRole(w)===r)).length:dR.builds.filter(b=>pvRole(b.wc)===r).length):0;
    const funcoes=PV_ROLES.map(([r,n])=>({k:r,t:n,n:cntR(r)})).filter(x=>x.n||pvR.has(x.k));
    if(!rs._msel) mselCore(rs,{all:"Todas as funções",unit:"funções",opts:funcoes,shared:pvR,immediate:true,onChange:()=>{ pvOpen=null; renderPvp(); }});
    else rs._msel.setOpts(funcoes);
  }
  $("pvSortW").hidden=pvV!=="build"; $("pvJSortW").hidden=pvV!=="jog"; $("pvRefresh").hidden=pvV!=="build";
  host.textContent=""; const d=PVP.conteudos[`${pvC}:${pvT}`];
  if(!d){ host.append(el("p",{class:"empty",text:"Sem amostra suficiente neste conteúdo e tamanho de grupo."})); return; }
  if(pvV==="jog"){
    let l=d.jogadores.slice(), js=$("pvJSort").value||"kills";
    l.sort(js==="wilson"?(a,b)=>pvWilson(b.v,b.n)-pvWilson(a.v,a.n):js==="n"?(a,b)=>b.n-a.n||b.v-a.v:(a,b)=>b.v-a.v||b.wr-a.wr);
    $("pvCount").textContent=`${l.length} jogadores com 5 lutas ou mais${PVP.janela.fama_min?`, todos com ${PVP.janela.fama_min} mi de fama de PvP ou mais`:""}`;
    const pg=pgSlice("pvJ",l,[pvC,pvT,pvV,js].join("|"),renderPvp); pg.items.forEach(p=>host.append(pvJog(p,d))); host.append(pg.bar); return;
  }
  if(pvV==="comp"){
    pvTierBox(host,d);
    if(!(d.comps&&d.comps.length)){ $("pvCount").textContent="Nenhuma composição com grupo completo ainda"; host.append(el("p",{class:"empty",text:"Ainda não há lutas suficientes com o grupo inteiro identificado (todos os jogadores e armas). Conforme o acervo cresce, as composições aparecem aqui."})); return; }
    const fav=pvFavOn();
    $("pvCount").textContent=`${d.comps.filter(x=>pvTemFuncoes(x.ws)&&(!fav||FAV.has("pvp",x.id))).length} composições${pvR.size?` com ${pvRolesTxt().toLowerCase()}`:""}, só grupos completos${pvC==="hg5"?" (no 5v5 aparecem também as com 1 ou 2 lutas, marcadas como amostra pequena)":" com 3 lutas ou mais"}`;
    const L=d.comps.filter(x=>pvTemFuncoes(x.ws)&&(!fav||FAV.has("pvp",x.id))).sort((a,b)=>b.n-a.n||b.wr-a.wr); const trc=pvTiersComp(L); if(!L.length){ $("pvCount").textContent=fav?"Nenhuma composição favorita nesta seleção. Desmarque “Só favoritos” para ver todas.":`Nenhuma composição${pvR.size?` com ${pvRolesTxt().toLowerCase()}`:""}`; return; } const pg=pgSlice("pvC",L,[pvC,pvT,pvV,pvRkey(),fav].join("|"),renderPvp); pg.items.forEach(x=>host.append(pvComp(x,trc.get(x.id)||""))); host.append(pg.bar); return;
  }
  pvTierBox(host,d);
  const fav=pvFavOn(); let l=d.builds.filter(b=>pvTemFuncao(b.wc)&&(!fav||FAV.has("pvp",b.id))); pvSort=$("pvSort").value||pvSort;
  if(pvSort==="wilson") l.sort((a,b)=>pvWilson(b.v,b.n+0)-pvWilson(a.v,a.n)); else if(pvSort==="wr") l.sort((a,b)=>b.wr-a.wr||b.n-a.n); else if(pvSort==="spec"){ l.forEach(pvPrep); l.sort((a,b)=>(gbSoma(b)-gbSoma(a))||(gbSpec(b)-gbSpec(a))||(b.n-a.n)); } else l.sort((a,b)=>b.n-a.n);
  $("pvCount").textContent=`${l.length} builds${pvR.size?` de ${pvRolesTxt().toLowerCase()}`:""} com 4 lutas ou mais · ${fmt(d.eventos)} mortes${PVP.janela.fama_min?` de jogadores com ${PVP.janela.fama_min} mi de fama de PvP ou mais`:""}`;
  if(!l.length){ host.append(el("p",{class:"empty",text:fav?"Nenhuma build favorita neste conteúdo. Desmarque “Só favoritos” para ver todas.":pvR.size?`Nenhuma build destas funções (${pvRolesTxt().toLowerCase()}) neste conteúdo e tamanho de grupo.`:"Nenhuma build neste conteúdo e tamanho de grupo."})); return; }
  const pg=pgSlice("pvB",l,[pvC,pvT,pvV,pvSort,pvRkey(),fav].join("|"),renderPvp); pg.items.forEach(b=>host.append(pvCard(b,d))); host.append(pg.bar);
}
function pvTierBox(host,d){
  if((d.armas&&d.armas.length)||(d.comps&&d.comps.length)){ const bx=el("details",{class:"pv-arm"}); if(pvArmOpen) bx.open=true; bx.addEventListener("toggle",()=>{ pvArmOpen=bx.open; });
    const temC=!!(d.comps&&d.comps.length); if(pvArmM==="comp"&&!temC) pvArmM="arma"; if(pvArmM==="arma"&&!(d.armas&&d.armas.length)) pvArmM="comp";
    const sm=el("summary",{class:"pv-arm-t"}); sm.append(el("h4",{text:pvArmM==="comp"?"Tier list de composições":"Tier list de armas"}),el("small",{class:"muted",text:"Níveis S a C por winrate e lutas"})); bx.append(sm);
    const hd=el("div",{class:"pv-arm-h"});
    const mini=PV_MIN;
    let L=(pvArmM==="comp"?d.comps.map(x=>({id:x.id,ws:x.ws,n:x.n,v:x.v,wr:x.wr})):d.armas.map(a=>({id:a[0],ws:[a[0]],n:a[1],v:a[2],wr:a[5]==null?a[4]:a[5],cru:a[4],campo:a[5]==null?null:a[5]})));
    if(pvR.size) L=L.filter(it=>pvTemFuncoes(it.ws));   // com funções escolhidas, os níveis comparam só os itens delas
    if(!L.length){ bx.append(hd,el("p",{class:"empty",text:pvR.size?"Nenhum item destas funções na tier list.":"Nenhum item na tier list."})); host.append(bx); return; }
    const tr=pvTiers(L,mini), semNivel=!tr.size;
    if(temC&&d.armas&&d.armas.length){ const sg0=el("div",{class:"pv-arm-s",role:"group","aria-label":"Tipo de tier list"}); [["arma","Por arma"],["comp","Por composição"]].forEach(([k,n])=>{ const bt=el("button",{type:"button",class:"pv-chip"+(pvArmM===k?" on":""),text:n}); bt.onclick=()=>{ pvArmM=k; pvArmAll=false; pvArmOpen=true; renderPvp(); }; sg0.append(bt); }); hd.append(sg0); }
    const sgv=el("div",{class:"pv-arm-s",role:"group","aria-label":"Forma de exibir"}); [["quadro","Quadro de tiers"],["tabela","Tabela"]].forEach(([k,n])=>{ const bt=el("button",{type:"button",class:"pv-chip"+(pvArmV===k?" on":""),text:n}); bt.onclick=()=>{ pvArmV=k; pvArmOpen=true; renderPvp(); }; sgv.append(bt); }); hd.append(sgv);
    const sg=el("div",{class:"pv-arm-s",role:"group","aria-label":"Ordenar"}); const ord={usos:pvArmM==="comp"?"Mais lutas":"Mais usadas",wr:"Maior winrate",nivel:"Melhor nível"};
    Object.keys(ord).forEach(k=>{ const bt=el("button",{type:"button",class:"pv-chip"+(pvArmO===k?" on":""),text:ord[k]}); bt.onclick=()=>{ pvArmO=k; pvArmOpen=true; renderPvp(); }; sg.append(bt); }); hd.append(sg);
    const mt=pvArmM==="comp"?"Cada linha é um grupo com as mesmas armas (só vale com o grupo completo). Vitória é da luta inteira.":"Conta quem matou, quem ajudou (dano ou cura) e os colegas de grupo que estavam na luta, mesmo sem dano. Variações de tier e encantamento contam como a mesma arma.";
    bx.append(hd,el("small",{class:"muted",text:`${mt} ${pvR.size?`Só ${pvRolesTxt().toLowerCase()}: os níveis comparam os itens ${pvR.size===1?"dessa função":"dessas funções"} entre si. `:""}Nível compara os itens desta lista pelo limite inferior do winrate (a conta cautelosa: poucas lutas valem menos, muitas lutas quase não mudam o resultado)${pvArmM==="comp"?"":""}. O winrate das armas é o medido contra as outras armas da lista (cada confronto pesa pelo uso do oponente), o que corrige o inflado de lutas em grupo; com poucos dados vale o winrate simples. S = 20% melhores, A = próximos 30%, B = 30% seguintes, C = restante. Com menos de ${mini} ${pvArmM==="comp"?"lutas":"usos"} o item fica sem nível${semNivel?"; nesta lista ainda há poucos itens com dados para dar nível a algum":""}.`}));
    const ro={S:0,A:1,B:2,C:3}; if(pvArmO==="wr") L.sort((a,b)=>b.wr-a.wr||b.n-a.n); else if(pvArmO==="nivel") L.sort((a,b)=>(ro[tr.get(a.id)]??9)-(ro[tr.get(b.id)]??9)||pvScore(b)-pvScore(a)); else L.sort((a,b)=>b.n-a.n);
    if(pvArmV==="quadro"){
      const board=el("div",{class:"pv-board"});
      for(const nvl of ["S","A","B","C","?"]){ const its=L.filter(it=>(tr.get(it.id)||"?")===nvl); if(!its.length) continue;
        const row=el("div",{class:"pv-bt-row"}); const lb=el("div",{class:"pv-bt-l"}); lb.append(el("span",{class:"pv-tier big t"+nvl,text:nvl}),el("small",{class:"muted",text:nvl==="?"?(semNivel?"poucos dados":`menos de ${mini} ${pvArmM==="comp"?"lutas":"usos"}`):`${its.length}`})); row.append(lb);
        const gr=el("div",{class:"pv-bt-g"}); its.forEach(it=>{ const c=el("div",{class:"pv-tc",title:it.ws.map(codeName).join(" + ")+`: ${it.wr.toLocaleString("pt-BR")}% em ${it.n} ${pvArmM==="comp"?"lutas":"usos"}${it.campo!=null?` (contra o campo; winrate cru: ${it.cru.toLocaleString("pt-BR")}%)`:""}`}); const ics=el("span",{class:"pv-ics"}); it.ws.forEach(w=>{ const im=itemImg(w,[8,7,6,5,4]); if(im){ im.classList.add("pv-ai"); ics.append(im); } }); c.append(ics);
          const tx=el("div",{class:"pv-tc-t"}); tx.append(el("b",{text:it.ws.map(codeName).join(" + ")})); const ln=el("small",{}); ln.append(el("span",{class:"pv-tc-w "+(it.wr>=50?"up":"dn"),text:it.wr.toLocaleString("pt-BR")+"%"}),document.createTextNode(` · ${it.n} ${pvArmM==="comp"?"lutas":"usos"}`)); tx.append(ln); c.append(tx); gr.append(c); });
        row.append(gr); board.append(row); }
      bx.append(board); host.append(bx); }
    else{
    const mx=Math.max(...L.map(a=>a.n)); const tb=el("table",{class:"pv-armt"+(pvArmM==="comp"?" comp":"")}); const th=tb.createTHead().insertRow(); ["#",pvArmM==="comp"?"Composição":"Arma","Nível","Winrate",pvArmM==="comp"?"Lutas":"Usos"].forEach(t=>th.append(el("th",{text:t})));
    const bd=tb.createTBody(); L.slice(0,pvArmAll?L.length:15).forEach((it,i)=>{ const r=bd.insertRow(); r.insertCell().textContent=i+1; const c1=r.insertCell(); const aw=el("div",{class:"pv-an"}); c1.append(aw);
      const ic=el("span",{class:"pv-ics"}); it.ws.forEach(w=>{ const im=itemImg(w,[8,7,6,5,4]); if(im){ im.classList.add("pv-ai"); ic.append(im); } }); aw.append(ic); aw.append(el("b",{text:it.ws.map(codeName).join(" + ")}));
      const nv=tr.get(it.id)||"?"; r.insertCell().append(el("span",{class:"pv-tier t"+nv,title:nv==="?"?"Poucos usos para dar um nível":"Posição entre os itens da lista, pelo limite inferior do winrate",text:nv}));
      const cw=r.insertCell(); cw.className="pv-wc"; if(it.campo!=null) cw.title=`Contra o campo; winrate cru: ${it.cru.toLocaleString("pt-BR")}%`; cw.append(el("span",{class:"pv-wrb"+(it.wr>=50?" up":" dn"),style:`width:${Math.min(100,Math.max(4,it.wr))}%`}),el("span",{class:"pv-wrn",text:it.wr.toLocaleString("pt-BR")+"%"}));
      const c3=r.insertCell(); c3.className="pv-us"; c3.append(el("span",{class:"pv-bar",style:`width:${Math.max(4,Math.round(it.n/mx*100))}%`}),el("span",{class:"pv-un",text:String(it.n)})); });
    const wp=el("div",{class:"pv-armw"}); wp.append(tb); bx.append(wp); if(L.length>15){ const mb=el("button",{type:"button",class:"pv-chip pv-mais",text:pvArmAll?"Mostrar só as 15 primeiras":`Mostrar todas (${L.length})`}); mb.onclick=()=>{ pvArmAll=!pvArmAll; pvArmOpen=true; renderPvp(); }; bx.append(mb); }
    host.append(bx); } }
}
{ const s=$("pvSort"); if(s) s.addEventListener("change",()=>{ pvSort=s.value; renderPvp(); }); const sj=$("pvJSort"); if(sj) sj.addEventListener("change",renderPvp);
  const r=$("pvRefresh"); if(r) r.addEventListener("click",async()=>{ if(r.disabled) return; r.disabled=true; const old=r.textContent; r.textContent="Atualizando…"; FORCE=true;
    try{ await Promise.all([...BLD_PANELS].filter(p=>p.isConnected).map(p=>p._upd(true))); r.textContent="Atualizado "+new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); }
    catch(e){ r.textContent="Não consegui atualizar"; }
    finally{ FORCE=false; setTimeout(()=>{ r.disabled=false; if(r.textContent!=="Atualizando…") r.textContent=old; },4000); } }); }
