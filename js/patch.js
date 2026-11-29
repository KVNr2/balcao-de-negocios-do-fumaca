/* ================= aba Patch: notas oficiais do Albion no formato do albionzvz.com =================
   Dados: data/patches.json, escrito a partir das notas oficiais de patch do fórum do Albion
   (forum.albiononline.com, categoria Patch Notes, e o Log de alterações em albiononline.com/changelog). */
let PATCHES=null, PT_FILTRO="todos", PT_REV=null;
const PT_DATA=s=>{ const d=new Date(s+"T12:00:00Z"); return isNaN(d)?s:d.toLocaleDateString("pt-BR",{timeZone:"UTC",day:"2-digit",month:"long",year:"numeric"}); };
function ptNum(s){ const m=/-?\d+(?:[.,]\d+)?/.exec(String(s||"").replace(/\s/g,"")); return m?parseFloat(m[0].replace(",",".")):null; }
function ptPct(de,para){ const a=ptNum(de), b=ptNum(para); if(a==null||b==null||a===0) return null; const p=(b-a)/Math.abs(a)*100; if(Math.abs(p)<0.05) return null;
  const r=Math.abs(p)>=100?Math.round(p):Math.round(p*10)/10; return (r>0?"+":"−")+String(Math.abs(r)).replace(".",",")+"%"; }
/* Os patch notes podem chegar em inglês (bots) ou em português (edição automática). gearKey() só lê GEAR.n, em inglês;
   por isso montamos o caminho inverso com GEAR.p e nome-ptbr.json antes de desistir do ícone. */
const PT_NORM=s=>String(s||"").trim().replace(/\s+/g," ").toLocaleLowerCase("pt-BR");
/* grupos de armas: aceita o nome em português ou inglês, no singular ou no plural (o texto dos patch notes mistura os dois) */
const PT_GRUPOS={
  "machados":"2H_AXE","machado":"2H_AXE","axes":"2H_AXE","axe":"2H_AXE",
  "cajados de gelo":"MAIN_FROSTSTAFF","cajado de gelo":"MAIN_FROSTSTAFF","frost staffs":"MAIN_FROSTSTAFF","frost staff":"MAIN_FROSTSTAFF",
  "cajados sagrados":"MAIN_HOLYSTAFF","cajado sagrado":"MAIN_HOLYSTAFF","holy staffs":"MAIN_HOLYSTAFF","holy staff":"MAIN_HOLYSTAFF",
  "nature staffs":"MAIN_NATURESTAFF","nature staff":"MAIN_NATURESTAFF",
  "bordões":"2H_QUARTERSTAFF","bordão":"2H_QUARTERSTAFF","quarterstaffs":"2H_QUARTERSTAFF","quarterstaff":"2H_QUARTERSTAFF",
  "luvas de guerra":"2H_KNUCKLES_SET1","luva de guerra":"2H_KNUCKLES_SET1","war gloves":"2H_KNUCKLES_SET1","war glove":"2H_KNUCKLES_SET1",
  "armaduras de tecido":"ARMOR_CLOTH_SET3","armadura de tecido":"ARMOR_CLOTH_SET3","cloth armors":"ARMOR_CLOTH_SET3","cloth armor":"ARMOR_CLOTH_SET3"
};
const PT_SING=s=>String(s||"").trim().split(/\s+/).map(w=>w.length>3&&w.endsWith("s")?w.slice(0,-1):w).join(" ");
function ptReverso(){ if(PT_REV) return PT_REV; PT_REV=new Map();
  const add=(nome,valor)=>{ const k=PT_NORM(nome); if(k&&valor&&!PT_REV.has(k)) PT_REV.set(k,valor); };
  for(const [chave,nome] of Object.entries((GEAR&&GEAR.p)||{})) add(nome,chave);
  for(const [en,pt] of Object.entries((PT_NOMES&&PT_NOMES.i)||{})) add(pt,en);
  return PT_REV; }
function ptChaveItem(it){ const nome=String(it.item||"").trim(); if(!nome) return null;
  const rev=ptReverso().get(PT_NORM(nome)), chave=rev&&((GEAR&&GEAR.n&&GEAR.n[rev])||rev); if(chave) return chave;
  try{ const k=typeof gearKey==="function"?gearKey(nome):null; if(k) return k; }catch(e){}
  const norm=PT_NORM(nome), sing=PT_SING(norm);
  if(PT_GRUPOS[norm]) return PT_GRUPOS[norm];
  if(PT_GRUPOS[sing]) return PT_GRUPOS[sing];
  const m=nome.match(/^(?:todos os|todas as|all)\s+(.+)$/i);
  if(m){ const g=PT_NORM(m[1]); return PT_GRUPOS[g]||PT_GRUPOS[PT_SING(g)]||null; }
  return null; }
function ptIcone(it){ let id=it.ic||null;
  if(id&&!/^T\d/.test(id)) id="T8_"+id;
  if(!id){ try{ const k=ptChaveItem(it); if(k) id=/^T\d/.test(k)?k:"T8_"+k; }catch(e){} }
  if(!id) return null;
  const im=el("img",{class:"pt-ic",alt:"",loading:"lazy",decoding:"async",width:"48",height:"48"});
  iconSrc(im,id,()=>{ im.style.visibility="hidden"; });
  return im; }
/* Ícone das habilidades citadas no patch: o texto traz o nome (PT ou EN) e data/skills.json traz o ID do render.
   PT_NOMES completa os nomes antigos que o dicionário de habilidades não tem mais. */
let PT_SKS=null, PT_SKILLS=null, PT_SKILL_TEXTO=null;
const ptSkillNorm = s => String(s==null?"":s).replace(/\s*\([^)]*\)/g,"").trim().replace(/\s+/g," ").toLocaleLowerCase("pt-BR");
function ptSkillMapa(){
  if(PT_SKILLS) return PT_SKILLS;
  PT_SKILLS=new Map();
  const add=(nome,id)=>{ const k=ptSkillNorm(nome); if(!k||!/^[A-Z][A-Z0-9_]{2,}$/.test(id||"")) return;
    if(!PT_SKILLS.has(k)) PT_SKILLS.set(k,{id,nome:String(nome).trim()}); };
  for(const [id,v] of Object.entries((PT_SKS&&PT_SKS.s)||{})){ add(v&&v[0],id); add(v&&v[2],id); }
  for(const [en,pt] of Object.entries((PT_NOMES&&PT_NOMES.h)||{})){ const achado=PT_SKILLS.get(ptSkillNorm(en)); if(achado) add(pt,achado.id); }
  return PT_SKILLS;
}
function ptSkillId(nome){ const v=ptSkillMapa().get(ptSkillNorm(nome)); return v&&v.id||null; }
function ptSkillImg(id){ if(!id||typeof spellImg!=="function") return null; const im=spellImg(id,"pt-sk"); if(im) im.dataset.skill=id; return im; }
/* Cola o ícone no nome dentro de um texto. extras são as habs do cartão (entram mesmo sendo curtas, como
   "Turbilhão"); no resto só entram nomes com espaço ou bem específicos, para não confundir palavras comuns
   ("investida", "impacto"...) com habilidade. */
function ptTextoSkills(txt,extras){
  const frag=document.createDocumentFragment(), texto=String(txt==null?"":txt);
  if(!texto){ return frag; }
  if(!PT_SKILL_TEXTO){
    const vistos=new Set(), lista=[];
    for(const v of ptSkillMapa().values()){ const k=ptSkillNorm(v.nome); if(k.length<5) continue;
      if(!v.nome.includes(" ")&&k.length<12) continue; if(vistos.has(k)) continue; vistos.add(k); lista.push(v); }
    lista.sort((a,b)=>b.nome.length-a.nome.length); PT_SKILL_TEXTO=lista;
  }
  const mapa=new Map(); for(const v of PT_SKILL_TEXTO) mapa.set(ptSkillNorm(v.nome),v);
  for(const nome of (extras||[])){ const id=ptSkillId(nome), k=ptSkillNorm(nome); if(id&&k) mapa.set(k,{nome:String(nome).trim(),id}); }
  const nomes=[...mapa.values()].sort((a,b)=>b.nome.length-a.nome.length);
  if(!nomes.length){ frag.append(document.createTextNode(texto)); return frag; }
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const re=new RegExp("(^|[^\\p{L}\\p{N}])("+nomes.map(v=>esc(v.nome)).join("|")+")(?=$|[^\\p{L}\\p{N}])","gu");
  let last=0,m; const usados=new Set();
  while((m=re.exec(texto))){
    const ini=m.index+m[1].length, fim=ini+m[2].length;
    if(ini>last) frag.append(document.createTextNode(texto.slice(last,ini)));
    const id=mapa.get(ptSkillNorm(m[2]));
    if(id&&!usados.has(id.id)){ usados.add(id.id); const ic=ptSkillImg(id.id); if(ic) frag.append(ic); }
    frag.append(document.createTextNode(m[2])); last=fim; re.lastIndex=fim;
  }
  if(last<texto.length) frag.append(document.createTextNode(texto.slice(last)));
  return frag;
}
let PT_NOMES=null; /* data/nomes-ptbr.json: nomes oficiais do jogo (i: itens, h: habilidades), inglês → português */

/* dicionários sob demanda: o Patch e a Matchups usam os mesmos (need caches o download) */
async function ptGaranteDados(){
  if(!PT_NOMES||!PT_SKS){
    const [n,s]=await Promise.all([PT_NOMES?Promise.resolve():need("nomes-ptbr"),PT_SKS?Promise.resolve():need("skills")]);
    if(!PT_NOMES) PT_NOMES=n;
    if(!PT_SKS) PT_SKS=s;
  }
  return {nomes:PT_NOMES,skills:PT_SKS};
}
function ptUm(n){ n=(n||"").trim(); if(!n) return n; const d=PT_NOMES&&PT_NOMES.i; if(d&&d[n]) return d[n];
  const m=n.match(/^(?:Todos os|Todas as|All)\s+(.+?)s?$/); if(m&&d&&d[m[1]]) return "Todos os "+d[m[1]];
  try{ const k=GEAR&&typeof gearKey==="function"?gearKey(n):null; if(k&&GEAR.p&&GEAR.p[k]) return GEAR.p[k]; }catch(e){} return n; }
function ptTrad(txt){ return (txt||"").split(/( e | and |, | \/ )/).map((t,i)=>i%2?t:ptUm(t)).join(""); }
function ptNome(it){ return it.nome||ptTrad(it.item); }
function ptHab(it){ const h=it.hab||""; if(!h||it.hab_pt) return it.hab_pt||h; const m=h.match(/^(.*?)(\s*\([^)]*\))?$/), b=(m&&m[1]||h).trim(), x=m&&m[2]||"", d=PT_NOMES&&PT_NOMES.h; return d&&d[b]?d[b]+x:h; }
const ptEl=(tag,props,kids)=>el(tag,props,...(kids||[]));
const PT_TIPO={buff:"Buff",nerf:"Nerf",mudou:"Mudou"};
function ptLinha(l,extras){ const row=el("div",{class:"pt-row"}); row.append(el("span",{class:"pt-r"},ptTextoSkills(l.r,extras)));
  const v=el("span",{class:"pt-v"});
  if(l.texto){ v.append(el("span",{class:"pt-tx"},ptTextoSkills(l.texto,extras))); }
  else { v.append(el("span",{class:"pt-de",text:l.de}),el("span",{class:"pt-seta",text:"→"}),el("b",{class:"pt-para",text:l.para})); const p=ptPct(l.de,l.para); if(p) v.append(el("small",{class:"pt-pct "+(p[0]==="+"?"up":"dn"),text:p})); }
  row.append(v); return row; }
function ptCard(it,idx,cat){ const c=el("article",{class:"pt-card "+it.tipo,id:`pt-${idx}`}); c.dataset.tipo=it.tipo;
  const h=el("header",{class:"pt-ch"}); const ic=ptIcone(it); if(ic) h.append(ic);
  const t=el("div",{class:"pt-ct"}); if(cat) t.append(el("small",{class:"pt-kick",text:cat}));
  const hab=el("small",{class:"pt-hab"}), nomeHab=ptHab(it), idHab=ptSkillId(it.hab)||ptSkillId(nomeHab), icHab=idHab&&ptSkillImg(idHab);
  if(icHab) hab.append(icHab); hab.append(document.createTextNode(nomeHab));
  t.append(el("b",{text:ptNome(it)}),hab); h.append(t,el("span",{class:"pt-badge "+it.tipo,text:PT_TIPO[it.tipo]||it.tipo,title:it.auto?"Classificação automática: pode errar":""})); c.append(h);
  (it.linhas||[]).forEach(l=>c.append(ptLinha(l,[it.hab,nomeHab])));
  if(it.nota) c.append(ptEl("p",{class:"pt-nota"},[el("b",{text:it.auto?"Nota dos devs (original) ":"Nota dos devs "}),ptTextoSkills(it.nota,[it.hab,nomeHab])]));
  return c; }
function ptCompacto(a){ const w=el("div",{class:"pt-comp"});
  if(a.idioma==="en") w.append(el("p",{class:"small muted",text:"Texto original em inglês, lido automaticamente do fórum oficial."}));
  (a.balance||[]).forEach(g=>{ const ul=el("ul",{class:"pt-sim"}); g.itens.forEach(it=>{ const li=el("li"); li.append(el("span",{class:"pt-badge "+it.tipo,text:PT_TIPO[it.tipo]||it.tipo}));
    const tx=el("span"); tx.append(document.createTextNode(ptNome(it)));
    if(it.hab){ const nomeHab=ptHab(it), id=ptSkillId(it.hab)||ptSkillId(nomeHab); tx.append(document.createTextNode(" (")); const ic=id&&ptSkillImg(id); if(ic) tx.append(ic); tx.append(document.createTextNode(nomeHab+")")); }
    tx.append(document.createTextNode(": "));
    (it.linhas||[]).forEach((l,j)=>{ if(j) tx.append(document.createTextNode("; ")); tx.append(ptTextoSkills(l.r)); if(l.texto!=null) tx.append(document.createTextNode(l.texto?": "+l.texto:"")); else tx.append(document.createTextNode(`: ${l.de} → ${l.para}`)); });
    li.append(tx); ul.append(li); }); w.append(el("h4",{class:"pt-gh",text:g.cat}),ul); });
  (a.secoes||[]).forEach(s=>{ w.append(el("h4",{class:"pt-gh",text:s.titulo})); const ul=el("ul",{class:"pt-sim"}); (s.itens||[]).forEach(([s1,tx])=>{ const li=el("li"); li.append(el("span",{class:"pt-s",text:s1,"aria-hidden":"true"}),el("span",{},ptTextoSkills(tx))); ul.append(li); }); w.append(ul); });
  (a.fixes||[]).forEach(g=>{ w.append(el("h4",{class:"pt-gh",text:"Correções: "+g.grupo})); const ul=el("ul",{class:"pt-sim"}); g.itens.forEach(x=>{ const li=el("li"); if(x.p) li.append(el("span",{class:"pt-plat",text:x.p})); li.append(el("span",{},ptTextoSkills(x.t))); ul.append(li); }); w.append(ul); });
  return w; }
function ptSecao(s){ const b=el("section",{class:"block pt-sec",id:"pt-"+s.id}); b.append(el("h3",{class:"orn",text:s.titulo}));
  if(s.intro) b.append(el("p",{class:"small muted"},ptTextoSkills(s.intro)));
  if(s.tabela){ const t=el("table",{class:"pt-tab"}); const th=el("tr"); s.tabela.cab.forEach(x=>th.append(el("th",{text:x}))); t.append(ptEl("thead",{},[th])); const tb=el("tbody"); s.tabela.linhas.forEach(r=>{ const tr=el("tr"); r.forEach(x=>tr.append(el("td",{text:x}))); tb.append(tr); }); t.append(tb); b.append(ptEl("div",{class:"tbl"},[t])); }
  const ul=el("ul",{class:"pt-sim"}); (s.itens||[]).forEach(([s1,tx])=>{ const li=el("li"); li.append(el("span",{class:"pt-s s"+({"▲":"up","▼":"dn","!":"nw","=":"eq","⇄":"vr"}[s1]||"nw"),text:s1,"aria-hidden":"true"}),el("span",{},ptTextoSkills(tx))); ul.append(li); }); b.append(ul); return b; }
function ptFixes(p){ const b=el("section",{class:"block pt-sec",id:"pt-fixes"}); const n=(p.fixes||[]).reduce((a,g)=>a+g.itens.length,0); b.append(el("h3",{class:"orn",text:`Correções (${n})`}));
  p.fixes.forEach(g=>{ b.append(el("h4",{class:"pt-gh",text:`${g.grupo} (${g.itens.length})`})); const ul=el("ul",{class:"pt-sim"}); g.itens.forEach(x=>{ const li=el("li"); if(x.p) li.append(el("span",{class:"pt-plat",text:x.p})); li.append(el("span",{},ptTextoSkills(x.t))); ul.append(li); }); b.append(ul); }); return b; }
function ptRender(){
  const box=$("patchBox"); if(!box||!PATCHES) return; box.textContent="";
  const [p,...ant]=PATCHES.patches; const bal0=p.balance||[], sec0=p.secoes||[], fix0=p.fixes||[], en=p.idioma==="en"; const todos=[]; bal0.forEach(g=>g.itens.forEach(it=>todos.push(it)));
  const nb=todos.filter(x=>x.tipo==="buff").length, nn=todos.filter(x=>x.tipo==="nerf").length;
  const head=el("div",{class:"pt-head"}); const top=el("div",{class:"pt-top"}); top.append(el("span",{class:"pt-live",text:"No ar"}),el("small",{class:"muted",text:`${p.versao?"Versão "+p.versao+" · ":""}${PT_DATA(p.data)}`})); head.append(top,el("h2",{text:p.titulo}),el("p",{class:"small muted",text:p.resumo}));
  const fonte=el("p",{class:"small pt-fonte"}); fonte.append(document.createTextNode("Fonte: "));
  [["Notas gerais","geral"],["Equilíbrio de combate","combate"],["Log de alterações oficial","oficial"]].filter(([t,k])=>p.links&&p.links[k]).forEach(([t,k],i)=>{ if(i) fonte.append(document.createTextNode(" · ")); fonte.append(el("a",{href:p.links[k],target:"_blank",rel:"noopener",text:t})); });
  head.append(fonte);
  if(en) head.append(el("p",{class:"small pt-aviso",text:"Este patch foi lido automaticamente do fórum oficial e está no texto original, em inglês, ainda sem tradução. A classificação em buff ou nerf é um palpite automático (pelo sentido dos números) e pode errar: confira nos valores."}));
  const chips=el("div",{class:"pt-chips"}); const ch=(t,cls,alvo)=>{ const b=el("button",{type:"button",class:"pt-chip "+cls,text:t}); b.addEventListener("click",()=>{ if(alvo==="buff"||alvo==="nerf"){ PT_FILTRO=alvo; ptRender(); const e=$("pt-bal"); if(e) e.scrollIntoView({behavior:"smooth",block:"start"}); } else { const e=$(alvo); if(e) e.scrollIntoView({behavior:"smooth",block:"start"}); } }); chips.append(b); };
  if(todos.length){ ch(`${nb} buffs`,"buff","buff"); ch(`${nn} nerfs`,"nerf","nerf"); } if(sec0.length) ch(`${sec0.length} atualizações de conteúdo`,"cont","pt-"+sec0[0].id); if(fix0.length) ch(`Correções`,"fix","pt-fixes");
  head.append(chips); box.append(head);
  /* sua arma foi atingida? */
  const gl=el("section",{class:"block pt-glance",id:"pt-glance"}); if(todos.length){ gl.append(el("h3",{class:"orn",text:"Sua arma foi mexida?"}),el("p",{class:"small muted",text:"Itens com mudança neste patch. Toque num item para ver os números."}));
  [["buff","Buffs",nb],["nerf","Nerfs",nn]].forEach(([tp,tt,n])=>{ const g=el("div",{class:"pt-gl "+tp}); g.append(el("h4",{class:"pt-gh",text:`${tt} (${n})`})); const w=el("div",{class:"pt-icons"});
    todos.forEach((it,i)=>{ if(it.tipo!==tp) return; const a=el("button",{type:"button",class:"pt-mini",title:ptNome(it)}); const ic=ptIcone(it); if(ic) a.append(ic); a.append(el("span",{text:ptNome(it)})); a.addEventListener("click",()=>{ PT_FILTRO="todos"; ptRender(); const e=$(`pt-${i}`); if(e){ e.scrollIntoView({behavior:"smooth",block:"center"}); e.classList.add("pt-flash"); } }); w.append(a); }); g.append(w); gl.append(g); }); box.append(gl); }
  /* equilíbrio de combate */
  const bal=el("section",{class:"block",id:"pt-bal"}); if(todos.length){ bal.append(el("h3",{class:"orn",text:`Equilíbrio de combate (${todos.length})`}));
  const seg=el("div",{class:"seg sm",role:"group","aria-label":"Filtro"}); [["todos",`Todos ${todos.length}`],["buff",`Buffs ${nb}`],["nerf",`Nerfs ${nn}`]].forEach(([k,t])=>{ const b=el("button",{type:"button","aria-pressed":String(PT_FILTRO===k),text:t}); b.addEventListener("click",()=>{ PT_FILTRO=k; ptRender(); const e=$("pt-bal"); if(e) e.scrollIntoView({block:"start"}); }); seg.append(b); }); bal.append(seg);
  const gd=el("div",{class:"pt-grid"}); let i=0;
  bal0.forEach(g=>{ const itens=g.itens.map(it=>[it,i++]).filter(([it])=>PT_FILTRO==="todos"||it.tipo===PT_FILTRO); if(!itens.length) return; itens.forEach(([it,ix])=>gd.append(ptCard(it,ix,g.cat))); });
  bal.append(gd); box.append(bal); }
  sec0.forEach(s=>box.append(ptSecao(s))); if(fix0.length) box.append(ptFixes(p));
  /* patches anteriores */
  const an=el("section",{class:"block",id:"pt-ant"}); an.append(el("h3",{class:"orn",text:"Patches anteriores"}));
  ant.forEach(a=>{ const d=el("details",{class:"pt-ant-i"}); const s=el("summary"); s.append(el("b",{text:a.titulo}),el("small",{class:"muted",text:PT_DATA(a.data)}),el("span",{class:"small",text:a.resumo})); d.append(s);
    if(a.anterior){ const t=el("table",{class:"bm2t lst"}); const tb=el("tbody"); a.anterior.forEach(([k,v])=>tb.append(ptEl("tr",{class:"bm-row"},[el("td",{text:k}),el("td",{text:v})]))); t.append(tb); d.append(ptEl("div",{class:"tbl bm2 patchl"},[t])); }
    else d.append(ptCompacto(a));
    an.append(d); });
  box.append(an);
  box.append(ptEl("p",{class:"small muted pt-rodape"},[document.createTextNode("Notas oficiais do Albion Online (forum.albiononline.com), atualizadas automaticamente uma vez por dia; os patches traduzidos foram resumidos à mão. Os percentuais de variação são calculados pelo site a partir dos valores “era → agora”. A classificação em buff ou nerf é leitura nossa. Conteúdo não afiliado à Sandbox Interactive.")]));
}
async function renderPatch(){
  const box=$("patchBox"); if(!box) return;
  if(!PATCHES){ box.textContent="Carregando as notas de patch…"; try{ const [pj]=await Promise.all([need("patches"),ptGaranteDados(),(GEAR?Promise.resolve():need("gear").then(g=>{ GEAR=g; }).catch(()=>{}))]); PATCHES=pj; }catch(e){ box.textContent="Não consegui carregar as notas de patch agora."; return; } }
  ptRender();
}
