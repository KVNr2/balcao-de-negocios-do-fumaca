/* ================= Builds: "Builds da comunidade" x "Nossas builds" (pasta builds/) ================= */
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
let nbLine=[], NB_REPO=null, NB_ALL=[], nbOpen=null, nbCont=[], nbSort="votos", nbSrc="com", nbView="build", nbBackComp=null, nbSubVaga=null, nbSubBuild=null;
/* Builds consulta a origem para n├úo repetir a vista da comunidade dentro de Nossas */
window.nbOrigem = () => nbSrc;
try{ nbView=store.get("nb:view")==="comp"?"comp":"build"; }catch(e){}
const NB_EXTRAS=[["gb","Bolsa"],["m","Montaria"]];
const NB_SLOTS=[["w","Arma"],["o","Secund├íria"],["h","Elmo"],["a","Peito"],["s","Botas"],["c","Capa"],["p","Po├º├úo"],["f","Comida"]];
function nbMine(){ try{ return JSON.parse(store.get("nb:mine")||"[]"); }catch(e){ return []; } }
function nbSaveMine(a){ try{ store.set("nb:mine",JSON.stringify(a)); }catch(e){} }
function nbVotes(){ try{ return new Set(JSON.parse(store.get("nb:votes")||"[]")); }catch(e){ return new Set(); } }
let NB_CFG=null, NB_CLOUD=false;
const nbVoter=()=>{ let v=""; try{ v=store.get("nb:voter"); if(!v){ v=(crypto.randomUUID?crypto.randomUUID():String(Math.random()).slice(2)+Date.now()); store.set("nb:voter",v); } }catch(e){} return v||"anon"; };
/* ├¡cones de linha (mesma espessura e tamanho em qualquer fonte/sistema) */
const NB_ICO={cima:"M12 19V5M6 11l6-6 6 6",baixo:"M12 5v14M6 13l6 6 6-6",seta:"M6 9l6 6 6-6",
  lixo:"M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"};
const nbIco=n=>{ const s=document.createElementNS("http://www.w3.org/2000/svg","svg"); s.setAttribute("viewBox","0 0 24 24"); s.setAttribute("aria-hidden","true"); s.setAttribute("class","nb-ico nb-ico-"+n);
  const p=document.createElementNS("http://www.w3.org/2000/svg","path"); p.setAttribute("d",NB_ICO[n]||""); s.append(p); return s; };
const nbApi=(path,o={})=>fetch(NB_CFG.url.replace(/\/$/,"")+"/rest/v1/"+path,{...o,headers:{apikey:NB_CFG.key,Authorization:"Bearer "+NB_CFG.key,"Content-Type":"application/json",...(o.headers||{})}});

/* nbApiAuth: usa o token do usu├írio logado (via FumacaLogin) para chamadas autenticadas */
async function nbApiAuth(path,o={}){
  const token=await window.FumacaLogin?.token?.();
  if(!token) throw new Error("Usu├írio n├úo logado");
  return fetch(NB_CFG.url.replace(/\/$/,"")+"/rest/v1/"+path,{...o,headers:{apikey:NB_CFG.key,Authorization:"Bearer "+token,"Content-Type":"application/json",...(o.headers||{})}});
}
function nbVote(id){ const v=nbVotes(); v.has(id)?v.delete(id):v.add(id); try{ store.set("nb:votes",JSON.stringify([...v])); }catch(e){} }
/* composi├º├úo = um grupo de builds publicadas como uma entrada s├│. Vive na mesma tabela das builds (data.tipo = "comp"). */
const nbIsComp = b => !!b && (b.tipo==="comp" || (!b.w && Array.isArray(b.p) && Array.isArray(b.o)));

/* user_id do usu├írio logado (vem do FumacaLogin) - retorna UUID */
function nbUserId(){ try{ const e=window.FumacaLogin?.estado(); return e?.logado ? e.id : null; }catch(e){ return null; } }
/* Composi├º├úo em vagas: cada vaga ├® 1 jogador e tem de 1 a NB_OPC_MAX builds como op├º├úo (a primeira ├® a padr├úo).
   Formato novo: c.v=[{f:"Healer",e:"­ƒÆÜ",g:"p"|"o",b:[build,...]}]. As antigas (s├│ c.p/c.o) viram uma vaga por build. */
const NB_OPC_MAX=4;
const NB_FUNCS=[["­ƒøí´©Å","Tank",/MACE|HAMMER|QUARTERSTAFF|_SWORD_?KEEPER|ROCKSTAFF/],["­ƒÆÜ","Healer",/HOLYSTAFF|NATURESTAFF/],["­ƒ¬ä","Suporte",/ARCANESTAFF|CURSEDSTAFF|ENIGMATIC|DIVINE|INFERNOSTAFF_MORGANA/],
  ["ÔÜö´©Å","Melee",/SWORD|AXE|DAGGER|SPEAR|KNUCKLES|SCYTHE|CLAYMORE|HALBERD|GLAIVE|TRIDENT/],["­ƒÅ╣","Ranged",/BOW|CROSSBOW|FROSTSTAFF|FIRESTAFF/],["­ƒÉ┤","Montaria",/MOUNT/]];
const nbVagas = c => { if(!c) return [];
  if(Array.isArray(c.v)&&c.v.length) return c.v.map(v=>({f:String(v.f||""),e:String(v.e||""),g:v.g==="o"?"o":"p",n:Math.max(1,Math.min(10,Math.round(+v.n)||1)),b:(v.b||[]).filter(Boolean)})).filter(v=>v.b.length);
  return [...((c.p||[]).map(m=>({g:"p",m}))),...((c.o||[]).map(m=>({g:"o",m})))].map(({g,m})=>({f:"",e:"",g,n:1,b:[m]})); };
const nbJog = vs => vs.reduce((t,v)=>t+(v.n||1),0);
const nbMembers = c => nbVagas(c).flatMap(v=>v.b);
const nbVagaNome = v => v.f||((nbResolve(v.b[0])||{}).t)||"Vaga";
/* fun├º├úo sugerida pela arma da build (para ordenar o cat├ílogo e preencher emoji) */
const nbFuncDe = b => { const wc=String(b&&b.wc||""); const f=NB_FUNCS.find(([,,re])=>re.test(wc)); return f?f[1]:""; };
const nbResolve = m => { const id=typeof m==="string"?m:m&&m.id; return (NB_ALL||[]).find(b=>b.id===id&&!nbIsComp(b))||(typeof m==="object"?m:null); };
function nbPrepBuild(b){
  if(!b||nbIsComp(b)) return;
  if(!b.wc&&b.w) b.wc=b.w.replace(/^T\d_/,"").replace(/@\d$/,"");
  /* loadouts importados antes podem trazer as pe├ºas como texto; o resto do site espera listas */
  for(const sl of ["o","h","a","s","c","p","f"]) if(typeof b[sl]==="string") b[sl]=b[sl]?[b[sl]]:[];
  if(b.wc&&!b.l&&typeof W2LINE!=="undefined"&&W2LINE) b.l=W2LINE[b.wc]||"";
  if(b.w2&&!b.wc2) b.wc2=b.w2.replace(/^T\d_/,"").replace(/@\d$/,"");
  if(!b.nome) b.nome=b.t||codeName(b.wc||"");
}
function nbPrepAll(){
  try{ buildIdx(); }catch(e){}
  /* uma build com formato errado sai da lista sozinha; antes derrubava a lista inteira */
  NB_ALL=(NB_ALL||[]).filter(b=>{ try{ nbPrepBuild(b); if(nbIsComp(b)) nbMembers(b).forEach(nbPrepBuild); nbConts(b); return !!b&&!!b.id; }catch(e){ console.warn("build com formato errado, ignorada:",b&&b.id); return false; } });
}
function nbConts(b){
  if(nbIsComp(b)) return [...new Set([...(b.ks||[]),...nbMembers(b).flatMap(m=>nbConts(nbResolve(m))).filter(Boolean)])];
  return (b.ks&&b.ks.length)?b.ks:[b.k||""];
}
const nbCompIntervalo = c => { const vs=nbVagas(c); const np=nbJog(vs.filter(v=>v.g==="p")), nt=nbJog(vs);
  const min=Array.isArray(c.v)&&c.v.length?Math.max(1,np):Math.max(1,+c.min||1), max=Array.isArray(c.v)&&c.v.length?Math.max(min,nt):Math.max(min,+c.max||min);
  return min===max?`${min} ${min===1?"jogador":"jogadores"}`:`${min} a ${max} jogadores`; };
/* armas de uma entrada, para o filtro: a build conta pelo Set 1 e pelo Set 2; a composi├º├úo, pelas builds de dentro */
const nbArmas = b => nbIsComp(b)?nbMembers(b).flatMap(m=>{ const x=nbResolve(m); return x?armasDe(x):[]; }):armasDe(b);
async function nbLoad(){
  if(NB_REPO) return;
  NB_REPO=[]; try{ NB_CFG=await need("nuvem"); NB_CLOUD=!!(NB_CFG.url&&NB_CFG.key); }catch(e){ NB_CLOUD=false; }
  if(NB_CLOUD){
    try{
      const [rv,rm,rmAll]=await Promise.all([
        nbApi("rpc/nb_totais",{method:"POST",body:"{}"}),
        nbApiAuth("rpc/nb_meus_votos",{method:"POST",body:JSON.stringify({p_voter:nbVoter()})}),
        nbApi("rpc/nb_listar",{method:"POST",body:"{}"})  // todas as builds (leitura p├║blica)
      ]);
      const rb=await nbApi("rpc/nb_listar",{method:"POST",body:"{}"}); // usa o mesmo RPC para buscar builds
      if(!rb.ok) throw 0;
      const bs=await rb.json(), tot={};
      (rv.ok?await rv.json():[]).forEach(x=>tot[x.build_id]=x.n);
      const mine=rm.ok?(await rm.json()).map(x=>typeof x==="string"?x:x.nb_meus_votos||x.build_id):[];
      try{ store.set("nb:votes",JSON.stringify(mine)); }catch(e){}
      const rmAllData=rmAll.ok?await rmAll.json():[];
      const meusIds=new Set(rmAllData.filter(x=>x.user_id===nbUserId()).map(x=>x.id));
      NB_REPO=bs.map(x=>({...x.data,id:x.id,user_id:x.user_id,votos:tot[x.id]||0,cloud:true,meu:meusIds.has(x.id)}));
      nbRefreshAll(); return;
    }catch(e){ NB_CLOUD=false; NB_REPO=[]; }
  }
  try{ const r=await fetch(`builds/index.json?v=${VER}`); const idx=r.ok?await r.json():[];
    const all=await Promise.all(idx.map(f=>fetch(`builds/${f}?v=${VER}`).then(x=>x.ok?x.json():null).catch(()=>null)));
    NB_REPO=all.filter(b=>b&&b.id&&(b.w||nbIsComp(b))).map(b=>({...b,repo:true})); }catch(e){}
  nbRefreshAll();
}
function nbRefreshAll(){ NB_ALL=[...(NB_REPO||[]),...nbMine().filter(m=>!(NB_REPO||[]).some(r=>r.id===m.id)).map(b=>({...b,local:true}))]; nbPrepAll(); window.NB_ALL=NB_ALL; }
nbRefreshAll();
const nbVotesOf=b=>b.cloud?(+b.votos||0):(+b.votos||0)+(nbVotes().has(b.id)?1:0);

function nbVoteBtn(b){
  const voted=nbVotes().has(b.id), vb=el("button",{type:"button",class:"nb-vote"+(voted?" on":""),"aria-pressed":String(voted),title:voted?"Tirar meu voto":"Votar nesta "+(nbIsComp(b)?"composi├º├úo":"build")});
  vb.append(el("span",{class:"nb-arrow",text:"Ôû▓"}),el("b",{text:String(nbVotesOf(b))}),el("small",{text:"votos"}));
  vb.addEventListener("click",async()=>{ const had=nbVotes().has(b.id); nbVote(b.id);
    if(b.cloud){ b.votos=Math.max(0,(+b.votos||0)+(had?-1:1)); nbRender(); try{ /* o c├│digo de quem votou ├® segredo: votar e tirar voto s├│ pelas fun├º├Áes do banco (24/11) */
      await nbApiAuth(had?"rpc/nb_tirar_voto":"rpc/nb_votar",{method:"POST",body:JSON.stringify({p_build:b.id,p_voter:nbVoter()})}); }catch(e){} }
    else nbRender(); });
  return vb;
}
/* ---- edi├º├úo do que j├í foi publicado ----
   Com login no site: o usu├írio autenticado ├® o dono. O banco guarda user_id na build.
   Editar/Apagar = RPCs nb_editar_usuario / nb_apagar_usuario que conferem o user_id. */
const NB_PLACA=/^PASSIVE_PLATEARMOR_/;   // passiva pr├│pria da armadura de placa (3┬¬ habilidade do peito)
const nbPodeEditar=b=>!!(NB_CLOUD&&b&&b.cloud&&b.id&&b.user_id===nbUserId());
/* cria build nova (RPC nb_criar) ou edita existente (RPC nb_editar_usuario); devolve true/false */
async function nbEnviar(id,data,editar){
  if(editar){
    const r=await nbApiAuth("rpc/nb_editar_usuario",{method:"POST",body:JSON.stringify({p_id:id,p_data:data})});
    return r.ok&&(await r.json())===true;
  }
  const r=await nbApiAuth("rpc/nb_criar",{method:"POST",body:JSON.stringify({p_data:data})});
  if(!r.ok) return false;
  const novoId=await r.json(); data.id=novoId; return true;
}
/* apaga build do usu├írio logado */
async function nbApagar(id){
  const r=await nbApiAuth("rpc/nb_apagar_usuario",{method:"POST",body:JSON.stringify({p_id:id})});
  return r.ok&&(await r.json())===true;
}
/* build publicada -> dados iniciais do formul├írio de build (Set 1 / Set 2, skills, qualidade, extras) */
/* habilidades salvas da arma -> posi├º├úo certa (Q, W, E, passiva), mesmo quando alguma ficou sem escolher */
const nbSkArma=(id,l)=>{ const o=SKS&&SKS.i[semTier(id)]; if(!o) return [...l]; const p=[]; l.forEach((v,i)=>{ const k=o.findIndex(x=>x.includes(v)); p[k<0?i:k]=v; }); return p; };
function nbPreDeBuild(b){
  if(!b) return {edit:null,t:"",sel:{},sel2:{},sk1:{},sk2:{},q:{},ks:[],tg:[],desc:""};
  const sel={}, sel2={}, sk1={}, sk2={}, arr=v=>Array.isArray(v)?v:(v?[v]:[]);
  /* aceita tanto b.w (topo) quanto b.sel.w (formato do formul├írio de teste) */
  const get=(obj,key)=>obj[key]??obj.sel?.[key];
  for(const [x] of NB_SLOTS){ if(x==="w"){ if(get(b,"w")) sel.w=get(b,"w"); if(get(b,"w2")) sel2.w=get(b,"w2"); continue; } const a=arr(get(b,x));
    if(a[0]) sel[x]=a[0]; if(a[1]) sel2[x]=a[1]; }
  for(const [x] of NB_EXTRAS){ const v=b.x?.[x]??get(b,x); if(v) sel[x]=v; }
  const s=b.sk||{}; if(Array.isArray(s.w)) sk1.w=nbSkArma(get(b,"w"),s.w); if(Array.isArray(s.w2)) sk2.w=nbSkArma(get(b,"w2"),s.w2);
  /* cada habilidade volta para a posi├º├úo certa pelo tipo: ativa, passiva comum, passiva de placa */
  const posicoes=l=>{ const p=[]; for(const v of arr(l)){ if(!v) continue; const i=NB_PLACA.test(v)?2:/^PASSIVE_/.test(v)?1:0; if(!p[i]) p[i]=v; } return p; };
  for(const x of ["h","a","s"]){ const l=s[x]; if(!Array.isArray(l)) continue; const lists=l.map(arr); if(lists[0]) sk1[x]=posicoes(lists[0]); if(lists[1]) sk2[x]=posicoes(lists[1]); }
  return {edit:b,t:b.t||"",sel,sel2,sk1,sk2,q:{...(b.q||{})},ks:nbConts(b).filter(Boolean),tg:[...(b.tg||[])],desc:b.desc||""};
}
async function nbPublicar(b,bt){
  bt.disabled=true; bt.textContent="PublicandoÔÇª";
  try{ const o=JSON.parse(nbJson(b)); delete o.id;
    if(!(await nbEnviar(b.id,o,false))) throw 0; nbSaveMine(nbMine().filter(x=>x.id!==b.id)); NB_REPO=null; await nbLoad(); nbRender(); }
  catch(e){ bt.disabled=false; bt.textContent="Falhou, tentar de novo"; }
}
function nbAcoesLocais(b,act){
  if(!b.local) return;
  const nome=nbIsComp(b)?"composi├º├úo":"build";
  const dl=el("button",{type:"button",class:"bc-more",text:"Baixar arquivo"}); dl.addEventListener("click",()=>nbExport(b));
  const cp=el("button",{type:"button",class:"bc-more",text:"Copiar c├│digo"}); cp.addEventListener("click",()=>{ navigator.clipboard&&navigator.clipboard.writeText(nbJson(b)); cp.textContent="Copiado"; setTimeout(()=>cp.textContent="Copiar c├│digo",1500); });
  if(NB_CLOUD && b.meu){
    const rm=el("button",{type:"button",class:"bc-more nb-del",text:"Apagar"}); rm.addEventListener("click",async()=>{ if(!confirm(`Apagar esta ${nome}?`)) return; if(await nbApagar(b.id)){ NB_REPO=null; await nbLoad(); nbRender(); } }); act.append(rm);
  } else if(!NB_CLOUD) {
    const rm=el("button",{type:"button",class:"bc-more nb-del",text:"Apagar"}); rm.addEventListener("click",()=>{ if(!confirm(`Apagar esta ${nome} do seu navegador?`)) return; nbSaveMine(nbMine().filter(x=>x.id!==b.id)); nbRefreshAll(); nbRender(); });
    act.append(dl,cp,rm);
  }
  if(NB_CLOUD && !b.meu){ const pb=el("button",{type:"button",class:"bc-more nb-new",text:"Publicar para todos"}); pb.addEventListener("click",()=>nbPublicar(b,pb)); act.prepend(pb); }
}
function nbCard(b){
  const open=nbOpen===b.id;
  const {card,top,mid,meta,right:rt,act,more:btn}=cardShell("",open,()=>{ nbOpen=open?null:b.id; nbRender(); });
  top.append(gbShow(b,fullImg(b.w,"nico zbig")));
  mid.append(el("h4",{text:b.t}));
  nbConts(b).slice(0,3).forEach(k=>meta.append(el("span",{class:"tag",text:k?contName(k):"Outro"}))); if(nbConts(b).length>3) meta.append(el("span",{class:"tag mute",text:"+"+(nbConts(b).length-3)}));
  const souEu=b.user_id===nbUserId(); const autor=souEu?"Voc├¬":(b.au||"Balc├úo do Fuma├ºa");
  meta.append(el("span",{class:"tag mute"+(souEu?" good":""),text:"por "+esc(autor)}));
  { const t=gbSpecTag(b); if(t) meta.append(t); const gaps=gbGaps(b); if(gaps.length) meta.append(el("span",{class:"tag bad",text:`Sem spec em ${gaps.join(" e ")}`})); }
  if(b.w2){ const s2=armasDe(b)[1], so2=nbLine.length&&!armaBate(nbLine,armasDe(b).slice(0,1)); if(s2!==b.wc) meta.append(el("span",{class:"tag"+(so2?" good":" mute"),title:so2?"A arma do filtro est├í no Set 2 desta build":"Arma da alternativa",text:"Set 2: "+codeName(s2)})); }
  if(b.local) meta.append(el("span",{class:"tag bad",text:"S├│ no seu navegador"}));
  (b.tg||[]).slice(0,3).forEach(t=>meta.append(el("span",{class:"tag mute",text:t}))); mid.append(meta); top.append(mid);
  const ib=albionBadge(b); rt.append(nbVoteBtn(b)); top.append(rt); card.append(top);
  if(b.desc) card.append(el("p",{class:"nb-desc small",text:b.desc}));
  card.append(gbStrip(b));
  act.append(albionBar(b,ib,"n:"+b.id,{costHost:card}));
  if(nbBackComp&&nbOpen===b.id){ const vb=el("button",{type:"button",class:"bc-more",text:"ÔåÉ Voltar para a composi├º├úo"}); vb.addEventListener("click",nbVoltarComp); act.append(vb); }
  nbAcoesLocais(b,act);
  if(nbPodeEditar(b)){ const ed=el("button",{type:"button",class:"bc-more",text:"Editar",title:"Voc├¬ ├® o autor desta build"}); ed.addEventListener("click",e=>{ e.stopPropagation(); nbForm(nbPreDeBuild(b)); }); act.append(ed); }
  act.append(ib);
  card.append(act); if(!open) gbCardClick(card,()=>{ nbOpen=b.id; nbRender(); });
  if(open){ card.append(kbPanel(b)); qMoveTop(card); } return card;
}
/* ---------- composi├º├Áes em "Nossas builds" ---------- */
function nbCompTexto(c){
  const nm=m=>{ const b=nbResolve(m); return b?(b.t||b.nome||""):"(build que saiu da lista)"; };
  const linha=(v,i)=>`${i+1}. ${v.e?v.e+" ":""}${nbVagaNome(v)}${v.n>1?` ├ù${v.n}`:""}: ${nm(v.b[0])}${v.b.length>1?` (ou ${v.b.slice(1).map(nm).join(" / ")})`:""}`;
  const vs=nbVagas(c), p=vs.filter(v=>v.g==="p"), o=vs.filter(v=>v.g==="o");
  let t=`${c.t} (${nbCompIntervalo(c)})\nPrincipais:\n${p.map(linha).join("\n")||"(nenhuma ainda)"}`;
  if(o.length) t+=`\nOpcionais, se tiver mais gente:\n${o.map((v,i)=>linha(v,p.length+i)).join("\n")}`;
  return t;
}
function nbVerBuild(m,voltar){
  const b=nbResolve(m); if(!b||!b.id) return;
  nbView="build"; nbBackComp=voltar||null; try{ store.set("nb:view",nbView); }catch(e){}
  nbCont=[]; nbLine=[]; nbOpen=b.id; nbRender();
  setTimeout(()=>{ const c=document.querySelector("#nbBox .bcard.open"); if(c) c.scrollIntoView({behavior:"smooth",block:"start"}); },60);
}
function nbVoltarComp(){
  const id=nbBackComp; nbBackComp=null; nbView="comp"; try{ store.set("nb:view",nbView); }catch(e){}
  nbCont=[]; nbLine=[]; nbOpen=id; nbRender();
}
function nbAbrirBuild(m,c){
  const b=nbResolve(m), bt=el("button",{type:"button",class:"bc-more",text:"Ver build sozinha"});
  bt.disabled=!b||!b.id; bt.title=b&&b.id?"Abrir esta build na lista de builds":"Esta build n├úo est├í mais na lista";
  bt.addEventListener("click",()=>nbVerBuild(m,c&&c.id)); return bt;
}
/* ├¡cone da vaga no padr├úo das composi├º├Áes da comunidade: arma da build padr├úo; com op├º├Áes, ├¡cone empilhado e selo */
function nbVagaTile(v){
  const b0=nbResolve(v.b[0])||{}; const sub=[v.n>1?`├ù${v.n}`:"",v.b.length>1?`${v.b.length} op├º├Áes`:""].filter(Boolean).join(" ┬À ");
  const t=tile(b0.wc||b0.w||"",`${v.e?v.e+" ":""}${nbVagaNome(v)}`,sub,false,[8]);
  if(v.b.length>1){ t.classList.add("nb-stack"); t.title=v.b.map(m=>(nbResolve(m)||{}).t||"").join(" ┬À "); }
  return t;
}
/* card de build dentro da composi├º├úo: o detalhe abre aqui mesmo, sem sair da vis├úo Composi├º├Áes */
function nbBuildMini(m,c,tags,vaga,voltar){
  const b=nbResolve(m); const {card,top,mid,meta,act}=cardShell("nb-cp-b",false,null,"article","bcard",true);
  if(!b){ mid.append(el("h4",{text:vaga||"Build que saiu da lista"})); top.append(mid); act.textContent=""; return card; }
  top.append(gbShow(b,fullImg(b.w,"nico zbig")));
  /* dentro da composi├º├úo o t├¡tulo ├® a vaga ("1. ­ƒøí´©Å Tank"); o nome da build aparece uma vez s├│, em .bc-wname */
  if(vaga){ mid.append(el("h4",{text:vaga})); }
  else mid.append(el("h4",{text:b.t||b.nome||""}));
  const wn=el("div",{class:"bc-wname"}); wn.append(el("span",{class:"bc-wlabel",text:b.nome||codeName(b.wc||"")}),el("span",{class:"bc-activity",text:contName(b.k)})); mid.append(wn);
  (tags||[]).forEach(t=>meta.append(el("span",{class:"tag"+(t==="Padr├úo"?" nb-pad":""),text:t})));
  meta.append(el("span",{class:"tag mute",text:"por "+(b.au||"Balc├úo do Fuma├ºa")})); mid.append(meta); top.append(mid);
  card.append(gbStrip(b));
  act.textContent=""; const ver=el("button",{type:"button",class:"bc-more bc-tog",text:"Ver detalhes Ôû¥"}); act.append(ver); card.append(act);
  /* mant├®m nbView="comp": o detalhe entra no pr├│prio card da composi├º├úo, com trilha para voltar */
  const abrir=()=>{ nbSubBuild={c:c&&c.id,m,i:voltar}; nbSubVaga=null; nbRender();
    setTimeout(()=>{ const d=document.querySelector("#nbBox .bcard.nb-comp.open"); if(d) d.scrollIntoView({behavior:"smooth",block:"start"}); },60); };
  ver.addEventListener("click",e=>{ e.stopPropagation(); abrir(); }); gbCardClick(card,abrir);
  return card;
}
/* card de uma vaga com v├írias op├º├Áes: abre a "composi├º├úo dentro da composi├º├úo" */
function nbGrupoCard(v,i,c){
  const {card,top,mid,meta,act}=cardShell("nb-cp-grupo",false,null,"article","bcard",true);
  const pilha=el("div",{class:"nb-pilha"}); v.b.slice(0,NB_OPC_MAX).forEach(m=>{ const b=nbResolve(m); const im=b&&b.w?fullImg(b.w,"nico"):el("span",{class:"btile"}); pilha.append(im); });
  top.append(pilha); mid.append(el("h4",{text:`${i+1}. ${v.e?v.e+" ":""}${nbVagaNome(v)}${v.n>1?` ├ù${v.n}`:""}`}));
  meta.append(el("span",{class:"tag",text:`${v.b.length} op├º├Áes`}),el("span",{class:"tag mute",text:v.n>1?`${v.n} jogadores`:"1 jogador"})); mid.append(meta);
  mid.append(el("small",{class:"muted",text:v.b.map(m=>(nbResolve(m)||{}).t||"").filter(Boolean).join(" ┬À ")})); top.append(mid);
  act.textContent=""; const bt=el("button",{type:"button",class:"bc-more bc-tog",text:"Ver as op├º├Áes ÔåÆ"}); act.append(bt); card.append(act);
  const abrir=()=>{ nbSubVaga={c:c.id,i}; nbRender(); setTimeout(()=>{ const d=document.querySelector("#nbBox .bcard.nb-comp.open"); if(d) d.scrollIntoView({behavior:"smooth",block:"start"}); },60); };
  bt.addEventListener("click",e=>{ e.stopPropagation(); abrir(); }); card.tabIndex=0; card.title="Ver as builds desta vaga";
  card.addEventListener("click",abrir); card.addEventListener("keydown",e=>{ if(e.target===card&&(e.key==="Enter"||e.key===" ")){ e.preventDefault(); abrir(); } });
  return card;
}
function nbCompCard(c){
  const open=nbOpen===c.id;
  const {card,top,mid,meta,right:rt,act,more:btn}=cardShell("nb-comp",open,()=>{ nbOpen=open?null:c.id; nbSubVaga=null; nbSubBuild=null; nbRender(); });
  const vs=nbVagas(c);
  /* sem ├¡cone de capa: a arma da 1┬¬ vaga parecia uma build solta repetida; as vagas abaixo j├í mostram tudo */
  card.classList.add("nb-sem-capa");
  mid.append(el("h4",{text:c.t}));
  nbConts(c).slice(0,3).forEach(k=>meta.append(el("span",{class:"tag",text:k?contName(k):"Outro"})));
  if(nbConts(c).length>3) meta.append(el("span",{class:"tag mute",text:"+"+(nbConts(c).length-3)}));
  const nOpc=vs.filter(v=>v.b.length>1).length;
  meta.append(el("span",{class:"tag",text:nbCompIntervalo(c)}),el("span",{class:"tag mute",text:`${vs.length} ${vs.length===1?"vaga":"vagas"}`}));
  if(nOpc) meta.append(el("span",{class:"tag mute",text:`${nOpc} com op├º├Áes`}));
  const souEu=c.user_id===nbUserId(); const autor=souEu?"Voc├¬":(c.au||"Balc├úo do Fuma├ºa");
  meta.append(el("span",{class:"tag mute"+(souEu?" good":""),text:"por "+esc(autor)}));
  if(c.local) meta.append(el("span",{class:"tag bad",text:"S├│ no seu navegador"}));
  (c.tg||[]).slice(0,3).forEach(t=>meta.append(el("span",{class:"tag mute",text:t}))); mid.append(meta); top.append(mid);
  rt.append(nbVoteBtn(c)); top.append(rt); card.append(top);
  if(c.desc) card.append(el("p",{class:"nb-desc small",text:c.desc}));
  /* resumo: uma miniatura por vaga, como na composi├º├úo da comunidade */
  const row=el("div",{class:"cc-row nb-cp-row"}); vs.slice(0,8).forEach(v=>row.append(nbVagaTile(v)));
  if(vs.length>8) row.append(el("span",{class:"cc-more",text:`+${vs.length-8}`})); card.append(row);
  const cp=el("button",{type:"button",class:"bc-more",text:"Copiar para a party"});
  cp.addEventListener("click",async e=>{ e.stopPropagation(); try{ await navigator.clipboard.writeText(nbCompTexto(c)); cp.textContent="Copiado"; }catch(er){ cp.textContent="N├úo deu para copiar"; } setTimeout(()=>cp.textContent="Copiar para a party",1800); });
  act.append(cp);
  if(!open) gbCardClick(card,()=>{ nbOpen=c.id; nbSubVaga=null; nbSubBuild=null; nbRender(); });
  if((c.local&&!NB_CLOUD)||nbPodeEditar(c)){ const ed=el("button",{type:"button",class:"bc-more",text:"Editar",title:c.cloud?"Voc├¬ publicou esta composi├º├úo neste navegador":"Voc├¬ ├® o autor desta composi├º├úo"}); ed.addEventListener("click",e=>{ e.stopPropagation(); nbFormComp(c); }); act.append(ed); }
  nbAcoesLocais(c,act); card.append(act);
  if(open){ const det=el("div",{class:"nb-cp-det"});
    const subB=nbSubBuild&&nbSubBuild.c===c.id?nbResolve(nbSubBuild.m):null;
    const sub=nbSubVaga&&nbSubVaga.c===c.id?vs[nbSubVaga.i]:null;
    if(subB){
      /* detalhe da build dentro da composi├º├úo: mesma navega├º├úo da comunidade, sem trocar de aba */
      const head=el("div",{class:"nb-cp-trilha"}); const back=el("button",{type:"button",class:"cc-back",text:`ÔåÉ ${c.t}`});
      back.addEventListener("click",e=>{ e.stopPropagation();
        nbSubVaga=+nbSubBuild.i===nbSubBuild.i?{c:c.id,i:nbSubBuild.i}:null; nbSubBuild=null; nbRender();
        setTimeout(()=>{ const d=document.querySelector("#nbBox .bcard.nb-comp.open"); if(d) d.scrollIntoView({behavior:"smooth",block:"start"}); },60); });
      head.append(back,el("span",{class:"muted",text:"/"}),el("b",{text:subB.t||subB.nome||"Detalhes da build"}));
      det.append(head,el("p",{class:"small muted",text:"Detalhes da build sem sair da composi├º├úo."}),kbPanel(subB));
    } else if(sub){
      /* composi├º├úo dentro da composi├º├úo: as op├º├Áes de uma vaga, com o caminho de volta */
      const head=el("div",{class:"nb-cp-trilha"}); const back=el("button",{type:"button",class:"cc-back",text:`ÔåÉ ${c.t}`});
      back.addEventListener("click",e=>{ e.stopPropagation(); nbSubVaga=null; nbRender(); });
      head.append(back,el("span",{class:"muted",text:"/"}),el("b",{text:`${sub.e?sub.e+" ":""}${nbVagaNome(sub)}`}));
      det.append(head,el("p",{class:"small muted",text:`${sub.b.length} op├º├Áes para ${sub.n>1?sub.n+" jogadores":"1 jogador"}. A primeira ├® a padr├úo; qualquer uma serve.`}));
      const l=el("div",{class:"blist ccd-list"}); sub.b.forEach((m,j)=>l.append(nbBuildMini(m,c,[j?"Alternativa":"Padr├úo"],null,j))); det.append(l);
    } else {
      const grupo=(tit,lista,ini,dica)=>{ if(!lista.length) return; const s=el("section",{class:"nb-cp-gr"}); s.append(el("h5",{text:tit}),el("small",{class:"muted",text:dica}));
        const l=el("div",{class:"blist ccd-list"}); lista.forEach((v,k)=>{ const i=ini+k;
          l.append(v.b.length>1?nbGrupoCard(v,i,c):nbBuildMini(v.b[0],c,[v.n>1?`${v.n} jogadores`:"1 jogador"],`${i+1}. ${v.e?v.e+" ":""}${nbVagaNome(v)}${v.n>1?` ├ù${v.n}`:""}`)); });
        s.append(l); det.append(s); };
      const p=vs.filter(v=>v.g==="p"), o=vs.filter(v=>v.g==="o");
      grupo("Principais",p,0,`Com ${nbJog(p)} ${nbJog(p)===1?"jogador":"jogadores"}, v├úo estas.`);
      grupo("Opcionais",o,p.length,"Entram na ordem, conforme chega mais gente.");
    }
    card.append(det); }
  return card;
}
function nbExport(b){ const a=el("a",{href:URL.createObjectURL(new Blob([nbJson(b)],{type:"application/json"})),download:b.id+".json"}); document.body.append(a); a.click(); a.remove();
  alert("Arquivo baixado. Para publicar: coloque-o na pasta builds/ do site e acrescente o nome em builds/index.json (veja builds/LEIA-ME.md)."); }

/* importar do Albion: l├¬ o texto "Copiar como texto" do Loadouts (JSON com equipment) e devolve o que o formul├írio usa */
/* texto fixo do pr├│prio site com negrito/teclas (nunca recebe dado de fora) */
const nbRich=(tag,cls,h)=>{ const e=el(tag,cls?{class:cls}:{}); e.innerHTML=h; return e; };
function nbParseAlbion(txt){
  let o; try{ o=JSON.parse(String(txt||"").trim()); }catch(e){ return null; }
  if(!o||typeof o!=="object"||!Array.isArray(o.equipment)||!o.equipment.length) return null;
  const sel={}, q={}; let ok=0;
  for(const e of o.equipment){ const id=e&&e.item, m=/^T\d+_(.+?)(?:@\d)?$/.exec(id||""); if(!m) continue; const c=m[1]; let k=null;
    if(/^(MAIN|2H)_/.test(c)) k="w"; else if(/^OFF_/.test(c)) k="o"; else if(/^HEAD_/.test(c)) k="h"; else if(/^ARMOR_/.test(c)) k="a"; else if(/^SHOES_/.test(c)) k="s"; else if(/^CAPEITEM|^BACKPACK|_BACKPACK_/.test(c)) k="c";
    else if(/^BAG/.test(c)) k="gb"; else if(/^MOUNT_/.test(c)) k="m"; else if(/^POTION_/.test(c)) k="p"; else if(/^MEAL_/.test(c)) k="f";
    if(k&&!sel[k]){ sel[k]=id; ok++; const qq=Math.round(+e.quality); if("wohasc".includes(k)&&qq>=2&&qq<=5) (q[k]=qq); } }
  if(!ok||!sel.w) return null;
  if(/^T\d+_2H_/.test(sel.w)){ delete sel.o; delete q.o; }
  return {t:String(o.name||"").trim().slice(0,80),sel,q};
}
async function nbImportAlbion(bar){
  const host=bar.parentNode; host.querySelectorAll(".nb-warn,.nb-imp").forEach(x=>x.remove());
  const anc=host.querySelector(".nb-how")||bar; const warn=el("div",{class:"nb-warn",role:"alert"}); anc.after(warn);
  const falha=(msg)=>{ warn.textContent=""; warn.append(el("b",{text:msg}),el("span",{text:" No jogo, abra Loadouts, clique em \"Copiar como texto\" e depois clique em \"Importar do Albion\" de novo."})); };
  const painel=()=>{ warn.remove(); const p=el("section",{class:"nb-imp","aria-label":"Importar do Albion"});
    p.append(el("h4",{text:"Importar do Albion"}),
      nbRich("ol","","<li>No jogo, abra <b>Loadouts</b> e escolha o loadout.</li><li>Clique em <b>Copiar como texto</b>.</li><li>Cole o texto na caixa abaixo (<kbd>Ctrl</kbd>+<kbd>V</kbd>). A importa├º├úo come├ºa sozinha.</li>"));
    const ta=el("textarea",{rows:"4",placeholder:"Cole aqui o texto copiado do Loadouts do Albion","aria-label":"Texto do Loadouts do Albion"}); const msg=el("p",{class:"nb-imp-msg",role:"status"});
    const go=()=>{ const r=nbParseAlbion(ta.value); if(r) nbForm(r); else if(ta.value.trim()){ msg.textContent="Esse texto n├úo ├® uma build do Albion. Confira se copiou com \"Copiar como texto\" no Loadouts."; msg.className="nb-imp-msg bad"; } };
    ta.addEventListener("paste",()=>setTimeout(go,0));
    const ok=el("button",{type:"button",class:"bc-more nb-new",text:"Importar"}); ok.addEventListener("click",go);
    const no=el("button",{type:"button",class:"bc-more",text:"Cancelar"}); no.addEventListener("click",()=>p.remove());
    const row=el("div",{class:"nb-imp-act"}); row.append(ok,no); p.append(ta,msg,row); anc.after(p); ta.focus(); };
  let txt=""; try{ txt=await navigator.clipboard.readText(); }catch(e){ return painel(); }
  if(!txt.trim()) return falha("A ├írea de transfer├¬ncia est├í vazia.");
  const p=nbParseAlbion(txt); if(!p) return falha("O texto copiado n├úo ├® uma build do Albion.");
  warn.remove(); nbForm(p);
}
function nbRender(){
  /* precisa de ip.js e zvz.js: em js/partes.js, nossas.js vem depois deles */
  if(document.readyState==="loading"){ document.addEventListener("DOMContentLoaded",()=>{ if(nbSrc==="nos") nbRender(); },{once:true}); return; }
  const box=$("nbBox"); if(!box) return; 
  if(!nbRender._l){ nbRender._l=1; nbLoad().then(()=>nbRender()); catLoad().then(()=>nbRender()); return; }
  box.textContent=""; nbRefreshAll();
  const bar=el("div",{class:"nb-bar"});
  const view=el("div",{class:"seg nb-src nb-view",role:"group","aria-label":"O que mostrar"});
  segButtons(view,[["build","Builds"],["comp","Composi├º├Áes"]],nbView,v=>{ nbView=v; nbBackComp=null; try{ store.set("nb:view",v); }catch(e){} nbCont=[]; nbLine=[]; nbOpen=null; nbSubVaga=null; nbSubBuild=null; nbRender(); });
  const mk=el("button",{type:"button",class:"bc-more"+(nbView==="build"?" nb-new":""),text:"+ Criar build"}); mk.addEventListener("click",()=>{ nbBackComp=null; nbForm(); });
  const mc=el("button",{type:"button",class:"bc-more"+(nbView==="comp"?" nb-new":""),text:"+ Criar composi├º├úo"}); mc.addEventListener("click",()=>{ nbBackComp=null; nbFormComp(); });
  const sort=el("select",{"aria-label":"Ordem"}); [["votos","Mais votadas"],["novas","Mais novas"]].forEach(([v,t])=>sort.append(el("option",{value:v,text:t}))); sort.value=nbSort; sort.addEventListener("change",()=>{ nbSort=sort.value; nbRender(); });
  const cnt=el("span",{class:"muted small",id:"nbCount"});
  bar.append(el("span",{class:"nb-ver",text:"Ver"}),view,mk,mc);
  if(nbView==="build"){ const alb=el("button",{type:"button",class:"bc-more",text:"Importar do Albion",title:"L├¬ o texto copiado do Loadouts do Albion e abre a cria├º├úo da build j├í preenchida"}); alb.addEventListener("click",()=>nbImportAlbion(bar)); bar.append(alb); }
  box.append(bar);
  if(nbView==="build") box.append(nbRich("p","muted small nb-how","<b>Importar uma build do Albion:</b> no jogo, abra <b>Loadouts</b>, escolha o loadout e clique em <b>Copiar como texto</b>. Volte aqui, clique em <b>Importar do Albion</b>, d├¬ um nome, escolha o conte├║do e salve."));
  nbPrepAll();
  const base=NB_ALL.filter(b=>(nbView==="comp")===nbIsComp(b));
  const used=new Map(); base.forEach(b=>nbConts(b).forEach(k=>used.set(k,(used.get(k)||0)+1)));
  const cc=el("div"); msel(cc,{label:"Conte├║do",all:`Todos (${base.length})`,opts:[...used.keys()].map(k=>({k,t:k?contName(k):"Outro",n:used.get(k)})),sel:nbCont,onChange:x=>{ nbCont=x; nbLine=[]; nbOpen=null; nbRender(); }}); if(base.length){ const rc=el("div",{class:"row-ctl"}); rc.append(cc); box.append(rc); }
  const wg=el("div",{class:"bweapons",role:"group","aria-label":"Filtrar por arma"}); const inCont=base.filter(b=>!nbCont.length||nbConts(b).some(k=>nbCont.includes(k)));
  {
    msel(wg,{label:"Arma",all:"Todas",opts:armaOpts(inCont,nbArmas,nbLine),sel:nbLine,onChange:x=>{ nbLine=x; nbOpen=null; nbRender(); }}); }
  if(base.length){ const bf=el("div",{class:"bfilters"}), sr=el("div",{class:"bsortrow"}), lb=el("label",{class:"f"}); lb.append("Ordem",sort); sr.append(lb,cnt); bf.append(wg,sr); box.append(bf); }
  const ord=a=>a.slice().sort((x,y)=>nbSort==="novas"?String(y.data||"").localeCompare(String(x.data||"")):(nbVotesOf(y)-nbVotesOf(x)));
  const flt=a=>a.filter(b=>(!nbCont.length||nbConts(b).some(k=>nbCont.includes(k)))&&armaBate(nbLine,nbArmas(b)));
  const sec=(title,sub,list,empty)=>{ const s=el("section",{class:"nb-sec"}); s.append(el("h3",{class:"orn",text:title}),el("p",{class:"muted small",text:sub})); const l=el("div",{class:"blist"}); if(!list.length) l.append(el("p",{class:"empty",text:empty})); const pg=pgSlice("nb:"+nbView+":"+title,list,[nbCont,nbLine,nbSort].join("|"),nbRender); pg.items.forEach(b=>l.append(nbIsComp(b)?nbCompCard(b):nbCard(b))); s.append(l,pg.bar); box.append(s); };
  const publicadas=flt(base.filter(b=>b.repo||b.cloud)), minhas=flt(base.filter(b=>b.local));
  if(nbView==="build"){
    sec("Nossas builds",(NB_CLOUD?"Builds publicadas por todos que usam o site. Seu voto conta para todo mundo, um por navegador.":"Escolhidas pelo Balc├úo do Fuma├ºa. A contagem de votos vem do arquivo da build; o seu voto soma +1 s├│ para voc├¬."),ord(publicadas),NB_REPO?(base.length?"Nenhuma build nesta sele├º├úo. Troque o conte├║do ou a arma acima.":"Ainda n├úo h├í builds publicadas. Seja o primeiro: clique em \"+ Criar build\" ou em \"Importar do Albion\"."):"CarregandoÔÇª");
    if(minhas.length) sec("Suas builds",(NB_CLOUD?"Salvas s├│ neste navegador porque a publica├º├úo falhou. Clique em Publicar para todos.":"Salvas s├│ neste navegador. Baixe o arquivo e envie para a pasta builds/ do site para publicar."),ord(minhas),"");
  } else {
    sec("Nossas composi├º├Áes",(NB_CLOUD?"Composi├º├Áes publicadas por todos que usam o site. Abra uma para ver as builds de dentro e votar na composi├º├úo.":"Composi├º├Áes escolhidas pelo Balc├úo do Fuma├ºa. Abra uma para ver as builds de dentro."),ord(publicadas),NB_REPO?(base.length?"Nenhuma composi├º├úo nesta sele├º├úo. Troque o conte├║do ou a arma acima.":"Ainda n├úo h├í composi├º├Áes publicadas. Clique em \"+ Criar composi├º├úo\" para juntar v├írias builds numa entrada s├│."):"CarregandoÔÇª");
    if(minhas.length) sec("Suas composi├º├Áes",(NB_CLOUD?"Salvas s├│ neste navegador porque a publica├º├úo falhou. Clique em Publicar para todos.":"Salvas s├│ neste navegador. Baixe o arquivo e envie para a pasta builds/ do site para publicar."),ord(minhas),"");
  }
  const n=flt(base).length; cnt.textContent=n?`${n} ${n===1?(nbView==="comp"?"composi├º├úo":"build"):(nbView==="comp"?"composi├º├Áes":"builds")}`:"";
}
const nbId=t=>(t||"build").toLowerCase().normalize("NFD").replace(/[╠Ç-═»]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)+"-"+Math.random().toString(36).slice(2,6);

/* ---------- formul├írio de cria├º├úo ---------- */
let NB_CAT=null, NB_REFRESH=null, NB_IDS=null;
const NB_FILTER={ t:r=>r[1]==="gathering"&&/_TOOL_/.test(r[0]), gh:r=>r[1]==="gathering"&&/_HEAD_GATHERER_/.test(r[0]), ga:r=>r[1]==="gathering"&&/_ARMOR_GATHERER_/.test(r[0]), gs:r=>r[1]==="gathering"&&/_SHOES_GATHERER_/.test(r[0]), gk:r=>r[1]==="gathering"&&/_BACKPACK_GATHERER_/.test(r[0]), gb:r=>r[1]==="bags", m:r=>r[1]==="mounts",
  /* itens de coleta entram nas pe├ºas a que pertencem: ferramenta = arma, chap├®u/traje/botas = elmo/peito/botas, mochila = capa */
  w:r=>r[1]==="weapons"||(r[1]==="gathering"&&/_TOOL_/.test(r[0])), o:r=>r[1]==="offhands", h:r=>r[1]==="head"||(r[1]==="gathering"&&/_HEAD_GATHERER_/.test(r[0])), a:r=>r[1]==="armors"||(r[1]==="gathering"&&/_ARMOR_GATHERER_/.test(r[0])), s:r=>r[1]==="shoes"||(r[1]==="gathering"&&/_SHOES_GATHERER_/.test(r[0])), c:r=>(r[1]==="capes"&&r[2]!=="other")||(r[1]==="gathering"&&/_BACKPACK_GATHERER_/.test(r[0])), p:r=>r[1]==="consumables"&&r[2]==="potions", f:r=>(r[1]==="consumables"&&r[2]==="food")||(r[1]==="crafting"&&r[2]==="fish") };
async function nbForm(pre){ if(!nbSrc||nbSrc!=="nos") return;
  /* tela pr├│pria dentro da aba, com bot├úo para voltar ├á lista */
  const host=$("nbBox"); host.textContent=""; const dlg={close:()=>{ nbRender(); const a=$("p-builds"); if(a) a.scrollIntoView({block:"start"}); }};
  const body=el("div",{class:"nb-form"}); host.append(body);
  const back=el("button",{type:"button",class:"bc-more nb-back",text:"ÔåÉ Voltar para as builds"}); back.addEventListener("click",()=>dlg.close());
  const editando=!!(pre&&pre.edit);
  body.append(back,el("h3",{class:"orn",text:editando?"Editar build":"Criar build"})); window.scrollTo({top:0,behavior:"smooth"});
  if(!NB_CAT){ body.append(el("p",{class:"muted small",text:"Abrindo o cat├ílogo de itensÔÇª"})); try{ NB_CAT=await need("catalog"); await catLoad(); }catch(e){ body.textContent="N├úo consegui abrir o cat├ílogo."; return; } body.lastChild.remove(); }
  let curPick=null; const SETS=[{sel:{},sk:{}},{sel:{},sk:{}}]; let cs=0, sel=SETS[0].sel; const fld=(lab,node)=>{ const l=el("label",{class:"nb-f"}); l.append(el("span",{text:lab}),node); return l; };
  if(pre) Object.assign(SETS[0].sel,pre.sel);
  if(pre&&pre.sel2) Object.assign(SETS[1].sel,pre.sel2);
  if(pre&&pre.sk1) Object.assign(SETS[0].sk,pre.sk1);
  if(pre&&pre.sk2) Object.assign(SETS[1].sk,pre.sk2);
  const uid=nbUserId(), uname=window.FumacaLogin?.estado()?.nome||uid; const nome=el("input",{type:"text",maxlength:"80",placeholder:"Ex.: Lamina Aclarada para Fame Farm"}); if(pre&&pre.t) nome.value=pre.t;
  /* conte├║do: v├írias op├º├Áes; caracter├¡sticas: etiquetas que aparecem no cart├úo */
  /* caixa de sele├º├úo m├║ltipla (estilo SelectCheckboxMenu): bot├úo com resumo, painel com marcar todos, filtro e lista de caixas */
  const msel=(opts,{max,ph,ini})=>{ const st=new Set((ini||[]).filter(v=>opts.some(o=>o[0]===v)).slice(0,max||99)), box=el("div",{class:"ms"}), tr=el("button",{type:"button",class:"ms-tr","aria-haspopup":"listbox","aria-expanded":"false"}), val=el("span",{class:"ms-val"}); tr.append(val,el("span",{class:"ms-ar",text:"Ôû¥","aria-hidden":"true"}));
    const pn=el("div",{class:"ms-pn",hidden:true}), hd=el("div",{class:"ms-hd"}), all=el("input",{type:"checkbox","aria-label":"Selecionar todos",title:"Selecionar todos"}), q=el("input",{type:"search",placeholder:"FiltrarÔÇª","aria-label":"Filtrar"}), x=el("button",{type:"button",class:"ms-x","aria-label":"Fechar",text:"Ô£ò"}), ul=el("div",{class:"ms-ul",role:"listbox"});
    if(max) all.hidden=true; hd.append(all,q,x); pn.append(hd,ul); box.append(tr,pn);
    const lab=v=>(opts.find(o=>o[0]===v)||[0,v])[1];
    const paint=()=>{ val.textContent=""; if(!st.size) val.append(el("span",{class:"ms-ph",text:ph})); else { [...st].slice(0,3).forEach(v=>val.append(el("span",{class:"ms-chip",text:lab(v)}))); if(st.size>3) val.append(el("span",{class:"ms-chip mute",text:"+"+(st.size-3)})); } all.checked=st.size===opts.length&&opts.length>0; };
    const vis=()=>{ const f=q.value.trim().toLowerCase(); return opts.filter(o=>!f||o[1].toLowerCase().includes(f)); };
    const list=()=>{ ul.textContent=""; vis().forEach(([v,t])=>{ const row=el("label",{class:"ms-it"}), cb=el("input",{type:"checkbox"}); cb.checked=st.has(v); cb.disabled=!st.has(v)&&!!max&&st.size>=max; cb.addEventListener("change",()=>{ if(cb.checked) st.add(v); else st.delete(v); paint(); list(); }); row.append(cb,el("span",{text:t})); ul.append(row); }); if(!ul.children.length) ul.append(el("p",{class:"muted small ms-no",text:"Nada encontrado."})); if(max) ul.append(el("p",{class:"muted small ms-no",text:`${st.size} de ${max} no m├íximo`})); };
    all.addEventListener("change",()=>{ vis().forEach(([v])=>{ if(all.checked) st.add(v); else st.delete(v); }); paint(); list(); });
    q.addEventListener("input",list);
    const open=o=>{ pn.hidden=!o; tr.setAttribute("aria-expanded",String(o)); if(o){ q.value=""; list(); q.focus({preventScroll:true}); } };
    tr.addEventListener("click",()=>open(pn.hidden)); x.addEventListener("click",()=>{ open(false); tr.focus(); });
    document.addEventListener("click",ev=>{ if(!box.isConnected||pn.hidden||box.contains(ev.target)) return; open(false); });
    box.addEventListener("keydown",ev=>{ if(ev.key==="Escape"&&!pn.hidden){ ev.stopPropagation(); open(false); tr.focus(); } });
    paint(); return {st,box}; };
  const K=msel(NB_TIPOS,{ph:"Selecione um ou mais tipos (os mesmos do bot da guilda)ÔÇª",ini:pre&&pre.ks}), T=msel(["PvE","PvP","Solo","Grupo","Fame Farm","Tank","Healer","DPS","Suporte","Mobilidade"].map(x=>[x,x]),{max:6,ph:"Selecione at├® 6 caracter├¡sticasÔÇª",ini:pre&&pre.tg});
  const ds=el("textarea",{rows:"3",maxlength:"400",placeholder:"Como jogar, rota├º├úo, observa├º├ÁesÔÇª"}); if(pre&&pre.desc) ds.value=pre.desc;
  const g1=el("div",{class:"nb-g"}); g1.append(fld("Nome da build",nome)); body.append(g1);
  if(uid){ const av=el("div",{class:"nb-g"}); av.append(el("span",{class:"muted small",text:"Publicado por: "+esc(uname)})); body.append(av); }
  { const l1=el("div",{class:"nb-f nb-wide"}); l1.append(el("span",{text:"Tipo (escolha um ou mais)"}),K.box); const l2=el("div",{class:"nb-f nb-wide"}); l2.append(el("span",{text:"Caracter├¡sticas (opcional, aparecem como etiquetas no cart├úo)"}),T.box); body.append(l1,l2); } body.append(fld("Descri├º├úo",ds));
  body.append(el("h4",{text:"Pe├ºas e habilidades"}),el("p",{class:"muted small",text:"Clique em uma casa para escolher a pe├ºa e as habilidades dela. No Set 2 voc├¬ monta uma alternativa, trocando a arma e as pe├ºas que quiser."}));
  let SKD={i:{},s:{}}; try{ SKD=await skLoad()||SKD; }catch(e){}
  let sk=SETS[0].sk; const setBar=el("div",{class:"seg nb-sets",role:"group","aria-label":"Set"}); const wrap=el("div",{class:"nb-vg"}); const grid=el("div",{class:"kx-g nb-kg"}); const pick=el("div",{class:"nb-pick"}); const exBox=el("div",{class:"nb-ex"}); wrap.append(grid); const qBox=el("section",{class:"nb-q"}); const QS={}; if(pre&&pre.q) Object.assign(QS,pre.q); body.append(setBar,wrap,qBox,exBox,pick);
  const code=id=>String(id||"").replace(/^T\d+_/,"").replace(/@\d$/,"");
  /* todas as habilidades que a pe├ºa realmente tem no jogo (data/skills.json, gerado do ao-bin-dumps) */
  /* armadura de placa tem 3 habilidades no jogo: a ativa, a passiva comum e a passiva pr├│pria de placa
     (Instinto Protetor / Esmagamento de Esp├¡rito), que vira um grupo separado */
  const spellOpts=(s,id)=>{ const o=(SKD.i||{})[code(id)]; if(!o) return [];
    if(s==="a"&&(o[1]||[]).some(v=>NB_PLACA.test(v))) return [o[0]||[],o[1].filter(v=>!NB_PLACA.test(v)),o[1].filter(v=>NB_PLACA.test(v))];
    return o; };
  const nSk=s=>s==="w"?4:(s==="a"&&spellOpts(s,sel[s]).length>2?3:2);
  const POS={w:["Q","W","E","Passiva"]}; const posLab=(s,i)=>s==="w"?POS.w[i]:(i===2?"Passiva de placa":i?"Passiva":"Habilidade");
  const D2=/^T\d+_2H_/, armaDo=i=>SETS[i].sel.w||SETS[0].sel.w||"", is2h=(i=cs)=>D2.test(armaDo(i));   // sem arma pr├│pria, o Set 2 usa a do Set 1
  const pecaDe=s=>s==="o"?(!is2h(0)&&SETS[0].sel.o)||(!is2h(1)&&SETS[1].sel.o)||"":SETS[0].sel[s]||SETS[1].sel[s]||"";   // pe├ºa que aparece em qualidade e encantamento
  const drawSets=()=>{ segButtons(setBar,SETS.map((st,i)=>{ const n=Object.keys(st.sel).length; if(i===0) return [0,`Set 1 (recomendado)${n?" ┬À "+n:""}`]; return [1,`Set 2`,`Alternativa${n?" ┬À "+n:""}`]; }),cs,i=>{ cs=i; sel=SETS[i].sel; sk=SETS[i].sk; curPick=null; pick.textContent=""; draw(); drawSets(); });
    if(cs===1) setBar.append(el("span",{class:"muted small nb-sethint",text:"As pe├ºas apagadas s├úo as do Set 1. Toque em qualquer uma para trocar."})); };
  const draw=()=>{ grid.textContent=""; [null,"h","c","w","a","o","p","s","f"].forEach(s=>{ if(s==="o"&&is2h()){ const off=el("button",{type:"button",class:"kx-c nb-cell nb-off",disabled:true,title:"Arma de 2 m├úos ocupa a secund├íria"}); off.append(el("span",{class:"nb-plus",text:"Ôøö"}),el("small",{text:"Arma de 2 m├úos"})); grid.append(off); return; } const lab=s&&NB_SLOTS.find(x=>x[0]===s)[1];
      /* Set 2 sem pe├ºa pr├│pria: mostra a do Set 1 apagada; tocar escolhe outra */
      const w1=s&&cs===1&&!sel[s]&&!(s==="o"&&is2h(0))&&SETS[0].sel[s];
      if(w1){ const tr=el("button",{type:"button",class:"kx-c nb-cell nb-trocar",title:"Trocar no Set 2: "+lab.toLowerCase()}), im=fullImg(w1,"nico kx-big"); if(im) tr.append(im);
        const l=(SETS[0].sk[s]||[]).filter(Boolean), auto=!!CONS_LAB[s]&&CONS_RE.test((idInfo(w1)||{}).c||"");
        if(l.length||auto){ const ov=el("div",{class:"kx-ov"+(s==="w"?" kx-left":"")}); if(auto){ const bdg=consImg(w1,"kx-sm nb-consi"); if(bdg) ov.append(bdg); } else l.forEach(v=>ov.append(spellImg(v,"kx-sm"))); tr.append(ov); }
        tr.append(el("span",{class:"nb-lk",text:"Trocar"})); tr.addEventListener("click",()=>openPick(s,lab)); grid.append(tr); return; }
      const cell=el("button",{type:"button",class:"kx-c nb-cell"+(s?"":" vazio")+(s&&!sel[s]?" nb-add":"")}); if(!s){ grid.append(cell); cell.disabled=true; return; }
      cell.title=lab;
      if(sel[s]){ const im=fullImg(sel[s],"nico kx-big"); if(im) cell.append(im);
        const auto=!!CONS_LAB[s]&&CONS_RE.test((idInfo(sel[s])||{}).c||"");
        if(auto){ const ov=el("div",{class:"kx-ov"}), bdg=consImg(sel[s],"kx-sm nb-consi"); if(bdg){ ov.append(bdg); cell.append(ov); } }
        else if(["w","h","a","s"].includes(s)&&spellOpts(s,sel[s]).some(x=>x.length)){ const n=nSk(s), ov=el("div",{class:"kx-ov"+(s==="w"?" kx-left":"")}); for(let i=0;i<n;i++){ const v=(SETS[cs].sk[s]||[])[i]; if(v) ov.append(spellImg(v,"kx-sm")); else ov.append(el("span",{class:"nb-spph",text:"+",title:posLab(s,i)})); } cell.append(ov); } }
      else cell.append(el("span",{class:"nb-plus",text:"+"}),el("small",{text:lab}));
      if(sel[s]){ const volta=cs===1&&!!SETS[0].sel[s]&&!(s==="o"&&is2h(0)), rt=volta?"Voltar para a pe├ºa do Set 1":"Remover "+lab.toLowerCase(), x=el("span",{class:"nb-x",role:"button",tabindex:"0",title:rt,"aria-label":rt,text:"Ô£ò"});
        const rm=ev=>{ ev.stopPropagation(); ev.preventDefault(); delete sel[s]; delete SETS[cs].sk[s]; if(curPick&&curPick[0]===s){ curPick=null; pick.textContent=""; } draw(); };
        x.addEventListener("click",rm); x.addEventListener("keydown",ev=>{ if(ev.key==="Enter"||ev.key===" ") rm(ev); }); cell.append(x); }
      cell.addEventListener("click",()=>openPick(s,lab)); grid.append(cell); }); drawSets(); drawEx(); drawQ(); };
  /* qualidade de cada pe├ºa de equipamento (vale para os dois sets); "todas" aplica a todas de uma vez */
  const drawQ=()=>{ qBox.textContent=""; const idQ=pecaDe, ks=["w","o","h","a","s","c"].filter(idQ); if(!ks.length) return;
    qBox.append(el("h4",{text:"Qualidade e encantamento das pe├ºas"}),el("p",{class:"muted small",text:"Qualidade (quadradinhos, cor da borda): Normal por padr├úo; muda o IP e o que vai ao Albion ao copiar. Encantamento (bolinhas .0 a .4): troca o encanto da pe├ºa escolhida."}));
    if(!NB_IDS&&NB_CAT) NB_IDS=new Set(NB_CAT.i.map(r=>r[0]));
    const enOf=k=>(idInfo(idQ(k))||{e:0}).e, hasEn=(k,e)=>{ const m=idInfo(idQ(k)); return !!m&&(!NB_IDS||NB_IDS.has(`T${m.t}_${m.c}${e?"@"+e:""}`)); };
    const setEn=(k,e)=>{ if(!hasEn(k,e)) return false; SETS.forEach(st=>{ const m=idInfo(st.sel[k]); if(m) st.sel[k]=`T${m.t}_${m.c}${e?"@"+e:""}`; }); return true; };
    const offUnavail=(g,ks)=>{ [...g.querySelectorAll(".ep-d")].forEach((bt,e)=>{ if(!ks.some(k=>hasEn(k,e))){ bt.disabled=true; bt.title="Sem esse encantamento nesta pe├ºa"; } }); };
    const all0=el("div",{class:"nb-qr nb-qa"}); const eAll=ePick(ks.every(k=>enOf(k)===enOf(ks[0]))?enOf(ks[0]):-1,"Encantamento de todas as pe├ºas",e=>{ if(e<0) e=0; ks.forEach(k=>setEn(k,e)); draw(); });
    offUnavail(eAll,ks); all0.append(el("b",{text:"Encantamento de todas"}),eAll); qBox.append(all0);
    const rows=[]; const all=el("div",{class:"nb-qr nb-qa"}); const apick=qPick(ks.every(k=>(QS[k]||1)===(QS[ks[0]]||1))?(QS[ks[0]]||1):1,"Qualidade de todas as pe├ºas",q=>{ ks.forEach(k=>{ QS[k]=q; }); rows.forEach(([k,x])=>{ x.value=String(q); }); });
    all.append(el("b",{text:"Todas as pe├ºas"}),apick); qBox.append(all);
    ks.forEach(k=>{ const id=idQ(k), i=idInfo(id)||{c:""}; const r=el("div",{class:"nb-qr"}); const im=fullImg(id,"nico nb-qi",QS[k]||1); const x=qPick(QS[k]||1,"Qualidade: "+itemNome(i.c),q=>{ QS[k]=q; if(im&&im._q) im._q(q); }); rows.push([k,x]); const ex=ePick(enOf(k),"Encantamento: "+itemNome(i.c),e=>{ if(e<0) e=0; setEn(k,e); draw(); }); offUnavail(ex,[k]); if(im) r.append(im); r.append(el("span",{class:"nb-qn",text:itemNome(i.c)}),x,ex); qBox.append(r); }); };
  /* coleta e extras: ferramenta, set de coleta, bolsa e montaria (iguais nos dois sets; edite no Set 1) */
  const drawEx=()=>{ exBox.textContent=""; exBox.append(el("h4",{text:"Extras"}),el("p",{class:"muted small",text:cs===1?"Iguais ao Set 1.":"Bolsa e montaria. S├úo as mesmas nos dois sets."}));
    const row=el("div",{class:"nb-exg"}); NB_EXTRAS.forEach(([x,lab])=>{ const id=SETS[0].sel[x]; const c=el("button",{type:"button",class:"nb-xc"+(id?" on":"")+(cs===1?" nb-lock2":""),title:lab,disabled:cs===1});
      if(id){ const im=fullImg(id,"nico nb-xi"); if(im) c.append(im); const cn=el("small",{text:itemNome(idInfo(id).c)}); c.append(cn); if(NB_CAT){ const bare=id.replace(/@\d$/,""); const r=NB_CAT.i.find(z=>z[0]===bare)||NB_CAT.i.find(z=>z[0].endsWith("_"+idInfo(id).c)); if(r) cn.textContent=(LANG==="en"?r[6]:r[5])||r[6]||cn.textContent; } if(cs!==1){ const rx=el("span",{class:"nb-x nb-x2",role:"button",tabindex:"0",title:"Remover "+lab.toLowerCase(),"aria-label":"Remover "+lab.toLowerCase(),text:"Ô£ò"}); const rm=ev=>{ ev.stopPropagation(); ev.preventDefault(); delete SETS[0].sel[x]; if(curPick&&curPick[0]===x){ curPick=null; pick.textContent=""; } draw(); }; rx.addEventListener("click",rm); rx.addEventListener("keydown",ev=>{ if(ev.key==="Enter"||ev.key===" ") rm(ev); }); c.append(rx); } }
      else c.append(el("span",{class:"nb-plus",text:"+"}),el("small",{text:lab}));
      c.addEventListener("click",()=>openPick(x,lab)); row.append(c); }); exBox.append(row); };
  const openPick=(s,lab)=>{ curPick=[s,lab]; pick.textContent=""; if(matchMedia("(max-width:1100px)").matches) pick.scrollIntoView({block:"nearest",behavior:"smooth"}); const q=el("input",{type:"search",placeholder:`Buscar ${lab.toLowerCase()}ÔÇª`}), t=el("select",{"aria-label":"Tier"}), e=el("select",{"aria-label":"Encantamento"}), res=el("div",{class:"nb-res"}), spk=el("div",{class:"nb-sk"});
    (["p","f"].includes(s)?[1,2,3,4,5,6,7,8]:[2,3,4,5,6,7,8]).forEach(n=>t.append(el("option",{value:n,text:"T"+n}))); t.value="8"; (["p","f"].includes(s)?[0,1,2,3]:[0,1,2,3,4]).forEach(n=>e.append(el("option",{value:n,text:n?"."+n:"sem encanto"})));
    const head=el("div",{class:"nb-ph"}); head.append(el("b",{text:lab}),q,t,e); if(sel[s]){ const cl=el("button",{type:"button",class:"bc-more",text:"Remover pe├ºa"}); cl.addEventListener("click",()=>{ delete sel[s]; delete SETS[cs].sk[s]; pick.textContent=""; draw(); }); head.append(cl); }
    const ok=el("button",{type:"button",class:"bc-more",text:"Fechar"}); ok.addEventListener("click",()=>{ pick.textContent=""; }); head.append(ok); pick.append(head,res,spk);
    const drawSk=()=>{ spk.textContent=""; if(!sel[s]) return;
      /* po├º├úo, comida e capa: o efeito vem junto com o item e n├úo ├® escolhido */
      if(CONS_LAB[s]&&CONS_RE.test((idInfo(sel[s])||{}).c||"")){
        const auto=el("div",{class:"nb-autosk"});
        auto.append(el("b",{class:"small",text:`Habilidade autom├ítica da ${CONS_LAB[s].toLowerCase()} (n├úo d├í para trocar)`}));
        const card=el("div",{class:"nb-skcard"}), ic=el("span",{class:"nb-skic"}), bdg=consImg(sel[s],"kx-sm nb-consi"); if(bdg) ic.append(bdg);
        const tx=el("span",{class:"nb-sktx"}), nm=el("b",{}), ds=el("small",{}); tx.append(nm,ds); card.append(ic,tx); auto.append(card); spk.append(auto);
        const id=sel[s]; consInfoWait(id,x=>{ if(curPick&&curPick[0]===s&&sel[s]===id){ nm.textContent=x.partes[0]?x.partes[0].split("\n")[0]:x.nome; ds.textContent=x.txt||"Sem habilidade neste item."; } });
        return; }
      if(!["w","h","a","s"].includes(s)) return; const o=spellOpts(s,sel[s]); if(!o.some(x=>x.length)){ if(!/GATHERER|_TOOL_/.test(sel[s])) spk.append(el("p",{class:"muted small",text:"N├úo tenho a lista de habilidades desta pe├ºa."})); return; }
      const cols=el("div",{class:"forma-dois"}), esc=el("div",{class:"forma-esc"}); esc.append(el("b",{class:"small",text:"Escolha as habilidades"})); cols.append(esc); spk.append(cols); const fx=s==="w"&&formaBox(sel[s]); if(fx){ cols.classList.add("tem"); cols.append(fx); }
      // Auto-selecionar E skill da arma ANTES de renderizar (fora do loop)
      if(s==="w"){
        const eSkillOpts = o[2]; // ├¡ndice 2 = E skill
        if(eSkillOpts && eSkillOpts.length>0){
          SETS[cs].sk[s]=SETS[cs].sk[s]||[]; 
          if(!SETS[cs].sk[s][2]){ // s├│ auto-seleciona se ainda n├úo tiver nada
            SETS[cs].sk[s][2] = eSkillOpts[0];
          }
        }
      }
      o.forEach((list,i)=>{ if(!list.length) return; const grp=el("div",{class:"nb-skg"}); grp.append(el("h5",{class:"nb-skl",text:posLab(s,i)+(s==="w"&&i<3?" (habilidade "+(i+1)+")":"")}));
        const cards=el("div",{class:"nb-skc"}); list.forEach(v=>{ const inf=(SKD.s||{})[v]||[]; const nome=spellName(v), desc=spellDesc(v);
          const isESkill = s==="w" && i===2; // E skill da arma (├¡ndice 2)
          const b=el("button",{type:"button",class:"nb-skcard"+((SETS[cs].sk[s]||[])[i]===v?" on":""),"aria-pressed":String((SETS[cs].sk[s]||[])[i]===v), disabled: isESkill}); 
          const ic=el("span",{class:"nb-skic"}); ic.append(spellImg(v,"kx-sm"));
          const tx=el("span",{class:"nb-sktx"}); tx.append(el("b",{text:nome}),el("small",{text:desc}));
          b.append(ic,tx); 
          if(!isESkill){ // E skill travada: n├úo permite clicar
            b.addEventListener("click",()=>{ SETS[cs].sk[s]=SETS[cs].sk[s]||[]; SETS[cs].sk[s][i]=SETS[cs].sk[s][i]===v?undefined:v; draw(); drawSk(); });
          } else {
            b.title = "Habilidade E da arma (travada)";
            b.setAttribute("aria-label", "Habilidade E da arma (travada)");
          }
          cards.append(b); });
        grp.append(cards); esc.append(grp); }); };
    drawSk();
    const rows=NB_CAT.i.filter(r=>NB_FILTER[s](r)&&/^T\d_/.test(r[0])); const by=new Map(); for(const r of rows){ const c=r[0].replace(/^T\d+_/,""), key=(s==="p"||s==="f")?r[0]:c; if(!by.has(key)) by.set(key,{c,nome:LANG==="en"?r[6]:r[5],en:r[6],pt:r[5],tiers:new Set(),ench:0,sub:r[1]==="gathering"?"gather":r[2],mat:(/^(cloth|leather|plate)_/.exec(r[2])||[])[1]||(r[1]==="gathering"?"gather":"")}); const o=by.get(key); o.tiers.add(r[3]); if(r[4]) o.ench=1; }
    const list=[...by.values()].filter(o=>o.pt&&o.en).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));
    let mat=""; const matBar=el("div",{class:"seg nb-mat",role:"group","aria-label":"Material"});
    const drawMat=()=>segButtons(matBar,[["","Todos"],["cloth","Tecido"],["leather","Couro"],["plate","Placa"],["gather","Coleta"]],mat,k=>{ mat=k; drawMat(); show(); });
    if(["h","a","s"].includes(s)){ drawMat(); pick.insertBefore(matBar,res); }
    let sub=""; const subs=[...new Set(list.map(o=>o.sub))].filter(Boolean); const sn=x=>x==="gather"?"Coleta":typeof subName==="function"?subName(x):x.replace(/_/g," ");
    if(!["h","a","s"].includes(s)&&subs.length>1){ const ss=el("select",{"aria-label":"Tipo",class:"nb-sub"}); ss.append(el("option",{value:"",text:"Todos os tipos"})); subs.sort((a,b)=>sn(a).localeCompare(sn(b),"pt-BR")).forEach(x=>ss.append(el("option",{value:x,text:sn(x)}))); ss.addEventListener("change",()=>{ sub=ss.value; show(); }); head.append(ss); }
    const cnt=el("p",{class:"muted small nb-cnt"}); pick.insertBefore(cnt,res);
    const show=()=>{ res.textContent=""; const f=q.value.trim().toLowerCase(); const out=list.filter(o=>o.tiers.has(+t.value)&&(!mat||o.mat===mat)&&(!sub||o.sub===sub)&&(!f||o.pt.toLowerCase().includes(f)||o.en.toLowerCase().includes(f)||o.c.toLowerCase().includes(f)));
      cnt.textContent=`${out.length} ${out.length===1?"item":"itens"}`;
      if(!out.length) res.append(el("p",{class:"muted small",text:"Nada encontrado neste tier. Troque o tier ou o filtro."}));
      out.forEach(o=>{ const b=el("button",{type:"button",class:"nb-it"}); const tt=Math.max(...[...o.tiers].filter(n=>n<=+t.value),...[...o.tiers].slice(0,1)); b.append(fullImg(`T${tt}_${o.c}${o.ench&&+e.value?"@"+e.value:""}`,"nico nb-ri")||"",el("span",{text:o.nome}));
        b.addEventListener("click",()=>{ const ts=[...o.tiers].sort((a,b)=>a-b); const tier=ts.includes(+t.value)?+t.value:ts[ts.length-1]; const en=o.ench?+e.value:0; const nid=`T${tier}_${o.c}${en?"@"+en:""}`; if(!sel[s]||code(sel[s])!==o.c) delete SETS[cs].sk[s]; sel[s]=nid; if(s==="w"&&D2.test(nid)) SETS.forEach((st,i)=>{ if(is2h(i)){ delete st.sel.o; delete st.sk.o; } }); draw(); drawSk(); head.querySelector("b").textContent=lab; }); res.append(b); }); };
    [q,t,e].forEach(n=>n.addEventListener("input",show)); show(); q.focus({preventScroll:true}); };
  draw(); drawSets(); NB_REFRESH=()=>{ draw(); if(curPick) openPick(curPick[0],curPick[1]); };
  const err=el("p",{class:"nb-err small",hidden:true}), save=el("button",{type:"button",class:"bc-more nb-new",text:editando?"Salvar altera├º├Áes":"Salvar build"});
  save.addEventListener("click",()=>{ if(!nome.value.trim()||!SETS[0].sel.w){ err.hidden=false; err.textContent="D├¬ um nome ├á build e escolha pelo menos a arma."; return; }
    const autor=uname||"Visitante";
    const b={id:editando?pre.edit.id:nbId(nome.value),t:nome.value.trim(),au:autor,ks:[...K.st],k:[...K.st][0]||"",tg:[...T.st],desc:ds.value.trim(),data:new Date().toISOString().slice(0,10),votos:editando?(+pre.edit.votos||0):0};
    /* Set 1 = recomendado, Set 2 = alternativa (pe├ºas, e habilidades de arma/elmo/peito/botas) */
    const S1=SETS[0], S2=SETS[1], K2={};
    for(const [x] of NB_SLOTS){ if(x==="w"){ b.w=S1.sel.w; if(S2.sel.w) b.w2=S2.sel.w; continue; }
      const p1=x==="o"&&is2h(0)?"":S1.sel[x]||"", p2=x==="o"&&is2h(1)?"":S2.sel[x]||""; if(p2) b[x]=[p1,p2]; else if(p1) b[x]=[p1]; }
    const skl=(st,x)=>{ const l=st.sk[x]||[], n=x==="w"?4:3; if(!st.sel[x]||!l.some(Boolean)) return null; const a=Array.from({length:n},(_,i)=>l[i]||"").filter(Boolean); return a; };
    for(const x of ["w","h","a","s"]){ if(x==="w"){ const a=skl(S1,"w"), a2=skl(S2,"w"); if(a) K2.w=a; if(a2) K2.w2=a2; } else { const a=(S2.sel[x]?[S1,S2]:[S1]).map(st=>skl(st,x)||[]); if(a.some(l=>l.length)) K2[x]=a; } }
    if(Object.keys(K2).length) b.sk=K2;
    { const Q={}; for(const k in QS) if(pecaDe(k)&&QS[k]>1) Q[k]=QS[k]; if(Object.keys(Q).length) b.q=Q; }
    { const X={}; for(const [x] of NB_EXTRAS) if(S1.sel[x]) X[x]=S1.sel[x]; if(Object.keys(X).length) b.x=X; }
    try{ store.set("nbAuthor",autor); }catch(e){} const fim=()=>{ nbOpen=b.id; nbRender(); setTimeout(()=>{ const c=document.querySelector("#nbBox .bcard.open"); if(c) c.scrollIntoView({block:"center",behavior:"smooth"}); },100); };
    if(NB_CLOUD){ save.disabled=true; save.textContent=editando?"SalvandoÔÇª":"PublicandoÔÇª"; const o={...b}; delete o.id; delete o.votos;
      if(editando){ nbEnviar(b.id,o,true).then(async ok=>{ if(!ok) throw 0; NB_REPO=null; await nbLoad(); fim(); }).catch(()=>{ err.hidden=false; err.textContent="N├úo consegui salvar a edi├º├úo agora. Tente de novo em instantes."; save.disabled=false; save.textContent="Salvar altera├º├Áes"; }); return; }
      nbEnviar(b.id,o,false).then(async ok=>{ if(!ok) throw 0; NB_REPO=null; await nbLoad(); fim(); }).catch(()=>{ const a=nbMine(); a.unshift(b); nbSaveMine(a); err.hidden=false; err.textContent="N├úo consegui publicar agora; a build ficou salva s├│ no seu navegador. Use \"Publicar para todos\" depois."; save.disabled=false; save.textContent="Salvar build"; nbRender(); }); return; }
    const a=nbMine(); a.unshift(b); nbSaveMine(a); fim(); });
  const cancel=el("button",{type:"button",class:"bc-more",text:"Cancelar"}); cancel.addEventListener("click",()=>dlg.close());
  body.append(err,el("div",{class:"nb-act nb-btns"}),save,cancel);
  /* duas colunas: montagem ├á esquerda, escolha de pe├ºa e habilidades ├á direita */
  { const lay=el("div",{class:"nb-lay"}), Lc=el("div",{class:"nb-L"}), Rc=el("aside",{class:"nb-R","aria-label":"Escolher pe├ºa e habilidades"});
    [...body.children].forEach(c=>{ if(c===back||c.tagName==="H3") return; (c===pick?Rc:Lc).append(c); }); lay.append(Lc,Rc); body.append(lay); }
}

/* ---------- formul├írio de composi├º├úo ---------- */
function nbMultiCheck(opts,ph){
  const st=new Set(), box=el("div",{class:"ms"}), tr=el("button",{type:"button",class:"ms-tr","aria-haspopup":"listbox","aria-expanded":"false"}), val=el("span",{class:"ms-val"});
  tr.append(val,el("span",{class:"ms-ar",text:"Ôû¥","aria-hidden":"true"}));
  const pn=el("div",{class:"ms-pn",hidden:true}), hd=el("div",{class:"ms-hd"}), all=el("input",{type:"checkbox","aria-label":"Selecionar todos",title:"Selecionar todos"}), q=el("input",{type:"search",placeholder:"FiltrarÔÇª","aria-label":"Filtrar"}), x=el("button",{type:"button",class:"ms-x","aria-label":"Fechar",text:"Ô£ò"}), ul=el("div",{class:"ms-ul",role:"listbox"});
  hd.append(all,q,x); pn.append(hd,ul); box.append(tr,pn);
  const lab=v=>(opts.find(o=>o[0]===v)||[0,v])[1];
  const paint=()=>{ val.textContent=""; if(!st.size) val.append(el("span",{class:"ms-ph",text:ph})); else { [...st].slice(0,3).forEach(v=>val.append(el("span",{class:"ms-chip",text:lab(v)}))); if(st.size>3) val.append(el("span",{class:"ms-chip mute",text:"+"+(st.size-3)})); } all.checked=st.size===opts.length&&opts.length>0; };
  const list=()=>{ ul.textContent=""; const f=q.value.trim().toLowerCase(); const vis=opts.filter(o=>!f||o[1].toLowerCase().includes(f)); vis.forEach(([v,t])=>{ const row=el("label",{class:"ms-it"}), cb=el("input",{type:"checkbox"}); cb.checked=st.has(v); cb.addEventListener("change",()=>{ if(cb.checked) st.add(v); else st.delete(v); paint(); list(); }); row.append(cb,el("span",{text:t})); ul.append(row); }); if(!ul.children.length) ul.append(el("p",{class:"muted small ms-no",text:"Nada encontrado."})); };
  all.addEventListener("change",()=>{ opts.forEach(([v])=>{ if(all.checked) st.add(v); else st.delete(v); }); paint(); list(); });
  q.addEventListener("input",list);
  const open=o=>{ pn.hidden=!o; tr.setAttribute("aria-expanded",String(o)); if(o){ q.value=""; list(); q.focus({preventScroll:true}); } };
  tr.addEventListener("click",()=>open(pn.hidden)); x.addEventListener("click",()=>{ open(false); tr.focus(); });
  document.addEventListener("click",ev=>{ if(!box.isConnected||pn.hidden||box.contains(ev.target)) return; open(false); });
  box.addEventListener("keydown",ev=>{ if(ev.key==="Escape"&&!pn.hidden){ ev.stopPropagation(); open(false); tr.focus(); } });
  paint(); return {st,box};
}
const nbSnapBuild=b=>{ const o={}; for(const k of ["id","t","au","k","ks","tg","desc","data","w","w2","o","h","a","s","c","p","f","q","sk","x","wc","l","nome"]) if(b[k]!=null) o[k]=b[k]; return o; };
async function nbFormComp(pre){
  if(!nbSrc||nbSrc!=="nos") return;
  const host=$("nbBox"); host.textContent=""; const dlg={close:()=>{ nbView="comp"; try{ store.set("nb:view",nbView); }catch(e){} nbRender(); const a=$("p-builds"); if(a) a.scrollIntoView({block:"start"}); }};
  const body=el("div",{class:"nb-form nb-cp-form"}); host.append(body);
  const back=el("button",{type:"button",class:"bc-more nb-back",text:"ÔåÉ Voltar para as composi├º├Áes"}); back.addEventListener("click",()=>dlg.close());
  body.append(back,el("h3",{class:"orn",text:pre?"Editar composi├º├úo":"Criar composi├º├úo"}),
    nbRich("p","muted small","Monte a composi├º├úo por <b>vagas</b>: cada vaga ├® <b>1 jogador</b>. Uma vaga pode ter at├® "+NB_OPC_MAX+" builds como op├º├úo (ex.: Healer com Nature, Sagrado ou Elevado) e continua ocupando 1 vaga. A primeira op├º├úo ├® a padr├úo."));
  window.scrollTo({top:0,behavior:"smooth"}); catLoad().catch(()=>{});
  const fld=(lab,node)=>{ const l=el("label",{class:"nb-f"}); l.append(el("span",{text:lab}),node); return l; };
  if(!GBC){ const espera=el("p",{class:"muted small",text:"Abrindo a lista de conte├║dosÔÇª"}); body.append(espera);
    try{ const d=await need("builds-grind"); GBC=d.conteudos||[]; }catch(e){} finally{ espera.remove(); } }
  const uid=nbUserId(), uname=window.FumacaLogin?.estado()?.nome||uid; const nome=el("input",{type:"text",maxlength:"80",placeholder:"Ex.: Comp de Brumas 5v5"});
  if(pre) nome.value=pre.t||"";
  const K=nbMultiCheck(NB_TIPOS,"Selecione um ou mais tipos (os mesmos do bot da guilda)ÔÇª");
  if(pre) (pre.ks||[pre.k||""]).forEach(k=>K.st.add(k));
  const ds=el("textarea",{rows:"3",maxlength:"400",placeholder:"Como jogar, rota├º├úo, observa├º├ÁesÔÇª"}); if(pre&&pre.desc) ds.value=pre.desc;
  const g1=el("div",{class:"nb-g"}); g1.append(fld("Nome da composi├º├úo",nome));
  if(uid){ const av=el("div",{class:"nb-g"}); av.append(el("span",{class:"muted small",text:"Publicado por: "+esc(uname)})); body.append(av); }
  const lk=el("div",{class:"nb-f nb-wide"}); lk.append(el("span",{text:"Tipo (escolha um ou mais)"}),K.box);
  body.append(g1,lk,fld("Descri├º├úo",ds));

  /* ---- estado: vagas, cada uma com 1..NB_OPC_MAX builds ---- */
  const snap=m=>{ const b=nbResolve(m); return b?nbSnapBuild(b):null; };
  const vagas=(pre?nbVagas(pre):[]).map(v=>({f:v.f||nbVagaNome(v),e:v.e||"",g:v.g,n:v.n||1,b:v.b.map(snap).filter(Boolean)})).filter(v=>v.b.length);
  let ativa=vagas.length?0:-1;
  const novaVaga=(f,e)=>{ vagas.push({f:f||"",e:e||"",g:"p",n:1,b:[]}); ativa=vagas.length-1; desenhar(); setTimeout(()=>{ const i=body.querySelector(".nb-vg.on .nb-vg-nome"); if(i&&!f) i.focus(); },30); };

  const resumo=el("div",{class:"nb-vg-resumo",role:"status"});
  const atalhos=el("div",{class:"nb-vg-atalhos",role:"group","aria-label":"Adicionar vaga"});
  NB_FUNCS.forEach(([e,f])=>{ const bt=el("button",{type:"button",class:"bc-more",text:`+ ${e} ${f}`}); bt.addEventListener("click",()=>novaVaga(f,e)); atalhos.append(bt); });
  { const bt=el("button",{type:"button",class:"bc-more",text:"+ Vaga em branco"}); bt.addEventListener("click",()=>novaVaga("","")); atalhos.append(bt); }
  const listaVagas=el("div",{class:"nb-vg-lista"});
  const q=el("input",{type:"search",placeholder:"Buscar build por nome, arma ou autorÔÇª","aria-label":"Buscar build"});
  const aviso=el("p",{class:"muted small nb-vg-alvo"}), catalogo=el("div",{class:"nb-cp-list"});
  const alvos=NB_ALL.filter(b=>!nbIsComp(b)).slice().sort((a,b)=>String(a.t||"").localeCompare(String(b.t||""),"pt"));

  const colV=el("section",{class:"nb-vg-col"}); colV.append(el("h4",{text:"Vagas"}),resumo,atalhos,listaVagas);
  const colC=el("section",{class:"nb-vg-col nb-vg-cat"}); colC.append(el("h4",{text:"Cat├ílogo de builds"}),aviso,q,catalogo);
  const grade=el("div",{class:"nb-vg-grade"}); grade.append(colV,colC); body.append(grade);

  const chip=(v,vi,b,bi)=>{ const c=el("span",{class:"nb-chip"+(bi===0?" pad":""),title:bi===0?"Op├º├úo padr├úo":"Clique na estrela para tornar padr├úo"});
    const im=b.w?fullImg(b.w,"nico"):null; if(im) c.append(im); c.append(el("span",{text:b.t||b.nome||""}));
    if(bi===0) c.append(el("em",{text:"padr├úo"}));
    else { const st=el("button",{type:"button",class:"nb-chip-bt",text:"Ôÿà","aria-label":`Tornar ${b.t} a op├º├úo padr├úo`}); st.addEventListener("click",e=>{ e.stopPropagation(); v.b.unshift(...v.b.splice(bi,1)); desenhar(); }); c.append(st); }
    const rm=el("button",{type:"button",class:"nb-chip-bt",text:"├ù","aria-label":`Tirar ${b.t} desta vaga`}); rm.addEventListener("click",e=>{ e.stopPropagation(); v.b.splice(bi,1); desenhar(); }); c.append(rm);
    return c; };
  const desenharVagas=()=>{ listaVagas.textContent="";
    if(!vagas.length) listaVagas.append(el("p",{class:"muted small nb-vg-vazio",text:"Comece por um atalho acima (ex.: + ­ƒÆÜ Healer) ou clique em ÔÇ£+ Nova vagaÔÇØ numa build do cat├ílogo."}));
    vagas.forEach((v,vi)=>{ const cd=el("div",{class:"nb-vg"+(vi===ativa?" on":"")+(v.g==="o"?" opc":""),tabIndex:0,"aria-label":`Vaga ${vi+1}`});
      cd.addEventListener("click",()=>{ if(ativa!==vi){ ativa=vi; desenhar(); } });
      const cab=el("div",{class:"nb-vg-cab"});
      /* seletor de emoji pr├│prio: o <select> nativo cortava o emoji com a seta do sistema */
      const em=el("div",{class:"nb-emo"});
      const emBt=el("button",{type:"button",class:"nb-vg-emoji","aria-label":"Emoji da fun├º├úo","aria-haspopup":"true","aria-expanded":"false",title:"Emoji da fun├º├úo"});
      emBt.append(el("span",{class:"nb-emo-v",text:v.e||"ÔÇö"}),nbIco("seta"));
      const pop=el("div",{class:"nb-emo-pop",role:"menu",hidden:true});
      [["","ÔÇö","Sem emoji"],...NB_FUNCS.map(([e,f])=>[e,e,f]),["­ƒùí´©Å","­ƒùí´©Å","Assassino"],["­ƒÄ»","­ƒÄ»","Caller"],["­ƒææ","­ƒææ","L├¡der"]].forEach(([vl,t,f])=>{
        const o=el("button",{type:"button",class:"nb-emo-op"+(vl===v.e?" on":""),role:"menuitem",title:f,"aria-label":f,text:t});
        o.addEventListener("click",e=>{ e.stopPropagation(); v.e=vl; const fx=NB_FUNCS.find(x=>x[0]===vl); if(fx&&!v.f.trim()){ v.f=fx[1]; } desenhar(); });
        pop.append(o); });
      emBt.addEventListener("click",e=>{ e.stopPropagation(); const abrir=pop.hidden; document.querySelectorAll(".nb-emo-pop").forEach(p=>{ p.hidden=true; p.previousSibling&&p.previousSibling.setAttribute("aria-expanded","false"); }); pop.hidden=!abrir; emBt.setAttribute("aria-expanded",String(abrir)); });
      em.append(emBt,pop);
      if(!window.__nbEmoFecha){ window.__nbEmoFecha=true; document.addEventListener("click",()=>document.querySelectorAll(".nb-emo-pop").forEach(p=>{ p.hidden=true; })); document.addEventListener("keydown",e=>{ if(e.key==="Escape") document.querySelectorAll(".nb-emo-pop").forEach(p=>{ p.hidden=true; }); }); }
      const nm=el("input",{type:"text",class:"nb-vg-nome",maxlength:"30",placeholder:"Nome da fun├º├úo",value:v.f,"aria-label":"Nome da fun├º├úo"});
      nm.addEventListener("input",()=>{ v.f=nm.value; desenharResumo(); desenharCatalogo(); });
      const tipo=el("div",{class:"seg nb-vg-tipo",role:"group","aria-label":"Principal ou opcional"});
      segButtons(tipo,[["p","Principal"],["o","Opcional"]],v.g,x=>{ v.g=x; desenhar(); });
      const ac=el("div",{class:"nb-vg-ac"});
      const mv=(d,t,lab)=>{ const bt=el("button",{type:"button",class:"nb-chip-bt nb-ic-bt",title:lab,"aria-label":lab}); bt.append(nbIco(t)); bt.disabled=vi+d<0||vi+d>=vagas.length; bt.addEventListener("click",e=>{ e.stopPropagation(); const [x]=vagas.splice(vi,1); vagas.splice(vi+d,0,x); ativa=vi+d; desenhar(); }); return bt; };
      /* quantos jogadores usam esta vaga (ex.: 2 Ranged) ÔÇö evita repetir a mesma vaga */
      const qtd=el("div",{class:"nb-vg-qtd",title:"Jogadores nesta vaga"}); const menos=el("button",{type:"button",class:"nb-chip-bt",text:"ÔêÆ","aria-label":"Menos um jogador"}), mais=el("button",{type:"button",class:"nb-chip-bt",text:"+","aria-label":"Mais um jogador"});
      menos.disabled=v.n<=1; mais.disabled=v.n>=10;
      menos.addEventListener("click",e=>{ e.stopPropagation(); v.n=Math.max(1,v.n-1); desenhar(); }); mais.addEventListener("click",e=>{ e.stopPropagation(); v.n=Math.min(10,v.n+1); desenhar(); });
      qtd.append(menos,el("b",{text:`├ù${v.n}`}),mais);
      const del=el("button",{type:"button",class:"nb-chip-bt nb-ic-bt nb-del",title:"Remover vaga","aria-label":"Remover vaga"}); del.append(nbIco("lixo")); del.addEventListener("click",e=>{ e.stopPropagation(); vagas.splice(vi,1); ativa=Math.min(ativa,vagas.length-1); desenhar(); });
      ac.append(mv(-1,"cima","Subir vaga"),mv(1,"baixo","Descer vaga"),del);
      cab.append(el("span",{class:"cj-n",text:String(vi+1)}),em,nm,qtd,tipo,ac); cd.append(cab);
      const chips=el("div",{class:"nb-vg-chips"}); v.b.forEach((b,bi)=>chips.append(chip(v,vi,b,bi)));
      if(!v.b.length) chips.append(el("span",{class:"muted small",text:vi===ativa?"Adicione builds pelo cat├ílogo ÔåÆ":"Sem build ainda"}));
      else if(v.b.length<NB_OPC_MAX&&vi===ativa) chips.append(el("span",{class:"muted small",text:`Pode somar at├® ${NB_OPC_MAX-v.b.length} ${NB_OPC_MAX-v.b.length===1?"op├º├úo":"op├º├Áes"}`}));
      cd.append(chips); listaVagas.append(cd); }); };
  const desenharResumo=()=>{ const np=nbJog(vagas.filter(v=>v.g==="p")), nt=nbJog(vagas), no=nt-np, op=vagas.filter(v=>v.b.length>1).length;
    resumo.textContent=""; resumo.append(el("span",{class:"tag",text:`Principais ${np}`}),el("span",{class:"tag mute",text:`Opcionais ${no}`}),el("span",{class:"tag",text:np===nt?`${np} ${np===1?"jogador":"jogadores"}`:`${np} a ${nt} jogadores`}));
    if(op) resumo.append(el("span",{class:"tag mute",text:`${op} ${op===1?"vaga":"vagas"} com op├º├Áes`})); };
  const desenharCatalogo=()=>{ catalogo.textContent=""; const v=vagas[ativa];
    aviso.textContent=v?`Adicionando na vaga ${ativa+1}: ${v.e?v.e+" ":""}${v.f||"sem nome"}${v.b.length>=NB_OPC_MAX?" (cheia: "+NB_OPC_MAX+" op├º├Áes)":""}`:"Nenhuma vaga selecionada: cada build escolhida vira uma vaga nova.";
    const f=q.value.trim().toLowerCase(); const alvoF=v?(NB_FUNCS.find(x=>x[1]===v.f)||[])[1]||"":"";
    const out=alvos.filter(b=>!f||[b.t,b.au,b.wc&&codeName(b.wc)].some(x=>String(x||"").toLowerCase().includes(f)))
      .map(b=>({b,sug:!!alvoF&&nbFuncDe(b)===alvoF})).sort((x,y)=>y.sug-x.sug);
    if(!out.length) catalogo.append(el("p",{class:"muted small",text:"Nenhuma build com esse nome."}));
    out.forEach(({b,sug})=>{ const naVaga=!!v&&v.b.some(x=>x.id===b.id), usos=vagas.filter(x=>x.b.some(y=>y.id===b.id)).length;
      const row=el("div",{class:"nb-cp-it"+(naVaga?" on":"")}); const im=b.w?fullImg(b.w,"nico"):null; row.append(im||el("span"));
      const tx=el("div",{class:"nb-cp-tx"}); tx.append(el("b",{text:b.t||b.nome||""}),el("small",{class:"muted",text:[b.wc&&codeName(b.wc),contName(b.k),sug?"sugerida para "+alvoF:"",usos?`em ${usos} ${usos===1?"vaga":"vagas"}`:""].filter(Boolean).join(" ┬À ")})); row.append(tx);
      const add=el("button",{type:"button",class:"bc-more"+(naVaga?" on":""),text:!v?"+ Nova vaga":naVaga?"Na vaga":"+ Adicionar"});
      add.disabled=!!v&&(naVaga||v.b.length>=NB_OPC_MAX);
      add.addEventListener("click",()=>{ if(!v){ const fn=nbFuncDe(b), fx=NB_FUNCS.find(x=>x[1]===fn); vagas.push({f:fn||"",e:fx?fx[0]:"",g:"p",n:1,b:[nbSnapBuild(b)]}); ativa=vagas.length-1; }
        else v.b.push(nbSnapBuild(b)); desenhar(); });
      const nova=el("button",{type:"button",class:"bc-more",text:"Vaga nova",title:"Criar outra vaga s├│ com esta build"});
      nova.addEventListener("click",()=>{ const fn=nbFuncDe(b), fx=NB_FUNCS.find(x=>x[1]===fn); vagas.push({f:fn||"",e:fx?fx[0]:"",g:"p",n:1,b:[nbSnapBuild(b)]}); ativa=vagas.length-1; desenhar(); });
      row.append(add); if(v) row.append(nova); catalogo.append(row); }); };
  const desenhar=()=>{ desenharResumo(); desenharVagas(); desenharCatalogo(); };
  q.addEventListener("input",desenharCatalogo);
  desenhar();

  const err=el("p",{class:"nb-err small",hidden:true}), save=el("button",{type:"button",class:"bc-more nb-new",text:pre?"Salvar altera├º├Áes":"Salvar composi├º├úo"});
  save.addEventListener("click",()=>{ const falha=t=>{ err.hidden=false; err.textContent=t; err.scrollIntoView({block:"center",behavior:"smooth"}); };
    const prontas=vagas.filter(v=>v.b.length);
    if(!nome.value.trim()) return falha("D├¬ um nome ├á composi├º├úo.");
    if(!prontas.length) return falha("Crie pelo menos uma vaga com uma build.");
    if(prontas.length<vagas.length) return falha("H├í vaga sem build: adicione uma build ou remova a vaga.");
    if(!prontas.some(v=>v.g==="p")) return falha("Marque pelo menos uma vaga como principal.");
    const ord=[...prontas.filter(v=>v.g==="p"),...prontas.filter(v=>v.g==="o")];
    const v=ord.map(x=>({f:(x.f||"").trim()||(x.b[0].t||""),e:x.e||"",g:x.g,n:x.n||1,b:x.b.slice(0,NB_OPC_MAX)}));
    const min=nbJog(v.filter(x=>x.g==="p")), max=nbJog(v);
    const autor=uname||"Visitante";
    const c={...(pre||{}),tipo:"comp",id:pre&&pre.id||nbId(nome.value),t:nome.value.trim(),au:autor,ks:[...K.st],k:[...K.st][0]||"",desc:ds.value.trim(),data:new Date().toISOString().slice(0,10),votos:pre&&pre.votos||0,min,max,v,
      /* p/o: a op├º├úo padr├úo de cada vaga, para leitores antigos contarem os jogadores certo */
      p:v.filter(x=>x.g==="p").flatMap(x=>Array(x.n).fill(x.b[0])),o:v.filter(x=>x.g==="o").flatMap(x=>Array(x.n).fill(x.b[0]))};
    delete c.local; delete c.repo; delete c.cloud; delete c._qs; delete c._qi; delete c._refresh;
    try{ store.set("nbAuthor",autor); }catch(e){}
    const fim=()=>{ nbView="comp"; nbSubVaga=null; nbSubBuild=null; try{ store.set("nb:view",nbView); }catch(e){} nbOpen=c.id; nbRender(); setTimeout(()=>{ const card=document.querySelector("#nbBox .bcard.open"); if(card) card.scrollIntoView({behavior:"smooth",block:"center"}); },100); };
    const editarPublicada=!!(pre&&pre.cloud&&nbPodeEditar(pre));
    if(NB_CLOUD){ save.disabled=true; save.textContent=editarPublicada?"SalvandoÔÇª":"PublicandoÔÇª"; const o2={...c}; delete o2.id; delete o2.votos;
      if(editarPublicada){ nbEnviar(c.id,o2,true).then(async ok=>{ if(!ok) throw 0; NB_REPO=null; await nbLoad(); fim(); }).catch(()=>{ err.hidden=false; err.textContent="N├úo consegui salvar a edi├º├úo agora. Tente de novo em instantes."; save.disabled=false; save.textContent="Salvar altera├º├Áes"; }); return; }
      nbEnviar(c.id,o2,false).then(async ok=>{ if(!ok) throw 0; NB_REPO=null; await nbLoad(); fim(); }).catch(()=>{ const a=nbMine().filter(x=>x.id!==c.id); a.unshift(c); nbSaveMine(a); err.hidden=false; err.textContent="N├úo consegui publicar agora; a composi├º├úo ficou salva s├│ no seu navegador. Use \"Publicar para todos\" depois."; save.disabled=false; save.textContent=pre?"Salvar altera├º├Áes":"Salvar composi├º├úo"; }); return; }
    const a=nbMine().filter(x=>x.id!==c.id); a.unshift(c); nbSaveMine(a); fim(); });
  const cancel=el("button",{type:"button",class:"bc-more",text:"Cancelar"}); cancel.addEventListener("click",()=>dlg.close());
  const acts=el("div",{class:"nb-act nb-cp-act"}); acts.append(save,cancel); body.append(err,acts);
}

/* ---------- troca entre comunidade e nossas ---------- */
/* de onde v├¬m as builds: quem escolhe ├® a fileira do alto (js/main.js, BQ). #bSrc fica fora da tela e guarda o estado. */
function nbInit(){
  const p=$("p-builds"); if(!p||p._nb) return; p._nb=1;
  const seg=el("div",{class:"seg nb-src",id:"bSrc",role:"group","aria-label":"Origem dos equipamentos"}); const box=el("div",{id:"nbBox",hidden:true});
  const first=p.querySelector("details.more:has(.aside)")||p.querySelector(".aside"); first.after(seg);   // js/guia.js recolhe os textos longos em "Mais detalhes": a troca fica fora dele
   seg.after(box);
  const hide=[...p.querySelectorAll(".b-filters,.filter-row.ver,.row-ctl,.bfilters,#bComps,#bList,.cols")];
  const set=v=>{ const troca=nbSrc!==v; nbSrc=v; try{ store.set("bSrc",v); }catch(e){}
    segButtons(seg,[["com","Pela comunidade"],["nos","Nossas"]],v,set);
    hide.forEach(h=>h.hidden=v==="nos"); box.hidden=v!=="nos"; first.hidden=v==="nos";
    if(v==="nos") nbRender();
    if(troca&&typeof renderBuilds==="function") renderBuilds(); if(typeof bqPinta==="function") bqPinta(); };
  set((()=>{ try{ return store.get("bSrc")==="nos"?"nos":"com"; }catch(e){ return "com"; } })());
}
/* Aguarda guia.js criar .aside antes de inicializar (evita race condition) */
function nbInitDeferred(){
  const p=$("p-builds");
  if(!p) return setTimeout(nbInitDeferred, 50);
  const aside=p.querySelector(".aside");
  if(!aside) return setTimeout(nbInitDeferred, 50);
  nbInit();
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", nbInitDeferred);
else nbInitDeferred();

document.querySelectorAll("[data-lang]").forEach(b=>b.addEventListener("click",()=>setTimeout(()=>{ if(NB_REFRESH&&document.querySelector("#nbBox .nb-form")) NB_REFRESH(); else if(nbSrc==="nos"&&!$("nbBox").hidden) nbRender(); },0)));
/ /   f o r c e   r e b u i l d   1 2 / 3 0 / 2 0 2 6   1 4 : 0 2 : 3 5  
 