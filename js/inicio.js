/* ================= Início =================
   A porta de entrada: busca de página (Ctrl + K em qualquer lugar), o melhor do dia (a mesma conta de Para você), o que está
   acontecendo agora (salas de voz e portais da Estrada), as páginas por assunto e as últimas novidades.
   Não faz conta própria de preço: copia o resultado que Para você já calculou.
   Armazenamento local: ini:recentes (últimas páginas abertas). */
(function(){
  "use strict";
  const $i=id=>document.getElementById(id), raiz=$i("ini"); if(!raiz) return;
  const ler=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)); return v==null?d:v; }catch(e){ return d; } }, gravar=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const no=document.documentElement.classList, noOverlay=no.contains("em-overlay");
  const nomeDe=id=>{ const b=$i(id), t=b&&b.querySelector(".tl"); return t?t.textContent:""; };
  const icone=(id,cls)=>{ const s=document.querySelector("#"+id+" svg.ic"); if(!s) return ""; const c=s.cloneNode(true); c.setAttribute("class",cls||"ini-ic"); return c; };
  const oculta=id=>{ const b=$i(id); return !b||b.style.display==="none"; };

  /* assunto: [título, frase, ícone, páginas] */
  const PORTAS=[
    ["Fabricar","O que dá lucro para produzir hoje","t-craft",["t-craft","t-refino","t-cozinha","t-encantar","t-rot"]],
    ["Comprar e vender","Onde está barato e onde paga mais","t-mk",["t-mk","t-mercado","t-transp","t-compras"]],
    ["Viajar pela Estrada","Portais abertos, mapas e lembretes","t-rede",["t-rede","t-avalon","t-portais"]],
    ["Lutar","Builds, matchups e o patch do jogo","t-builds",["t-builds","t-zvz","t-pvp","t-matchup","t-patch"]],
    ["Coletar e cuidar da ilha","Mapas, pesca, plantação e trabalhadores","t-fazenda",["t-mapas","t-pesca","t-fazenda","t-trab"]],
    ["Planejar o dia","Sua ficha, seu plano e a prata por hora","t-plano",["t-voce","t-plano","t-ficha","t-prata"]],
    ["Jogar com o grupo","Salas de voz com chat e transmissão","t-live",["t-live"]],
    ["Tirar dúvida","Pergunte sobre o jogo ou relate um problema","t-perguntar",["t-perguntar","t-bug","t-versao","t-fontes"]]];
  /* outras palavras que levam à página (sem acento) */
  const PALAVRAS={"t-voce":"hoje resumo foco recomendacao","t-plano":"foco dinheiro lucro diario","t-ficha":"spec destiny board personagem overlay baixar programa","t-mapas":"coleta recurso minerio fibra madeira pedra pelego hotspot","t-perguntar":"duvida ajuda ia chat","t-refino":"barra tecido couro tabua bloco metal","t-craft":"fabricar receita arma armadura oficina","t-rot":"semana visita cidades","t-encantar":"runa alma reliquia","t-cozinha":"comida pocao torta guisado","t-fazenda":"plantacao erva animal cenoura abobora lote","t-pesca":"peixe vara isca","t-trab":"diario felicidade","t-mk":"preco item cidade flip","t-mercado":"caerleon black market","t-transp":"rota montaria carga coracao faccao","t-compras":"materiais marcar","t-prata":"ganho hora farmar dinheiro","t-avalon":"roads mapa hideout bau dungeon","t-rede":"roads portal ligacao caminho","t-portais":"ancient terras ancestrais lembrete aviso","t-builds":"set equipamento comp composicao","t-zvz":"guerra alianca","t-pvp":"hellgate corrompida bruma winrate meta tier list","t-matchup":"contra counter luta","t-live":"voz sala chat tela transmitir filme discord falar","t-patch":"buff nerf atualizacao","t-versao":"novidades atualizacao","t-fontes":"dados origem","t-bug":"erro problema relatar"};
  const semAcento=s=>String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
  const ir=id=>{ fechaPaleta(); showTab(id); if(innerWidth<=900) scrollTo({top:0}); };

  /* ---- busca ---- */
  function acha(q,tudo){ q=semAcento(q).trim(); const todas=[...document.querySelectorAll("nav.tabs [role=tab]")].filter(b=>b.id!=="t-inicio"&&!b.dataset.rep&&!oculta(b.id)).map(b=>b.id);
    if(!q) return tudo?todas:[]; const ps=q.split(/\s+/);
    return todas.map(id=>{ const n=semAcento(nomeDe(id)), g=semAcento((typeof GUIA!=="undefined"&&GUIA[$i(id).getAttribute("aria-controls")])||""), k=PALAVRAS[id]||""; let v=0;
      for(const p of ps){ const x=n.startsWith(p)?8:n.includes(p)?5:(" "+k).includes(" "+p)?4:p.length>2&&g.includes(p)?1:0; if(!x&&p.length>2) return [id,0]; v+=x; } return [id,v]; }).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,7).map(x=>x[0]); }
  function busca(form,inp,ul,aoIr){ let sel=0, ids=[];
    const li=(id,tit,sub,ic,fn,i)=>{ const l=document.createElement("li"); l.id=ul.id+i; l.setAttribute("role","option"); l.setAttribute("aria-selected",String(i===sel)); if(ic) l.append(ic); const t=document.createElement("span"), b=document.createElement("b"), s=document.createElement("small"); b.textContent=tit; s.textContent=sub; t.append(b,s); l.append(t); l.addEventListener("mousedown",e=>{ e.preventDefault(); fn(); }); return l; };
    const faz=()=>{ const q=inp.value.trim(); ul.textContent=""; ids=acha(q,form.id!=="iniBusca").map(id=>[()=>{ inp.value=""; faz(); aoIr&&aoIr(); ir(id); },id]); if(q.length>1) ids.push([()=>{ inp.value=""; faz(); aoIr&&aoIr(); ir("t-mk"); const f=$i("mkFind"); if(f){ f.value=q; f.dispatchEvent(new Event("input",{bubbles:true})); f.focus(); } },null,q]);
      sel=Math.min(sel,Math.max(0,ids.length-1));
      ids.forEach(([fn,id,qq],i)=>ul.append(id?li(id,nomeDe(id),GUIA[$i(id).getAttribute("aria-controls")]||"",icone(id),fn,i):li(id,"Procurar “"+qq+"” no Mercado","Preço do item em cada cidade",icone("t-mk"),fn,i)));
      ul.hidden=!ids.length; inp.setAttribute("aria-expanded",String(!!ids.length)); inp.setAttribute("aria-activedescendant",ids.length?ul.id+sel:""); };
    inp.addEventListener("input",()=>{ sel=0; faz(); }); inp.addEventListener("focus",faz); inp.addEventListener("blur",()=>setTimeout(()=>{ if(form.id==="iniBusca"){ ul.hidden=true; inp.setAttribute("aria-expanded","false"); } },120));
    inp.addEventListener("keydown",e=>{ if(e.key==="ArrowDown"||e.key==="ArrowUp"){ if(!ids.length) return; e.preventDefault(); sel=(sel+(e.key==="ArrowDown"?1:-1)+ids.length)%ids.length; faz(); const o=ul.children[sel]; if(o) o.scrollIntoView({block:"nearest"}); } else if(e.key==="Escape"&&inp.value){ e.stopPropagation(); inp.value=""; faz(); } });
    form.addEventListener("submit",e=>{ e.preventDefault(); if(ids[sel]) ids[sel][0](); }); }
  busca($i("iniBusca"),$i("iniQ"),$i("iniRes"));

  let pal=null;
  function fechaPaleta(){ if(pal&&pal.open) pal.close(); }
  function abrePaleta(sempre){ if(window.Tour&&Tour.aberto()) return;
    if(!$i("p-inicio").hidden&&sempre!==true){ $i("iniQ").focus(); $i("iniQ").select(); scrollTo({top:0}); return; }
    if(!pal){ pal=document.createElement("dialog"); pal.className="ini-pal"; pal.setAttribute("aria-label","Procurar uma página");
      pal.innerHTML='<form class="ini-busca" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="text" autocomplete="off" spellcheck="false" placeholder="Ir para…" aria-label="Procurar uma página ou um item" role="combobox" aria-expanded="false" aria-controls="palRes" aria-autocomplete="list"><kbd aria-hidden="true">Esc</kbd><ul class="ini-res" id="palRes" role="listbox" aria-label="Resultados" hidden></ul></form>';
      document.body.append(pal); busca(pal.querySelector("form"),pal.querySelector("input"),pal.querySelector("ul"),()=>pal.close()); pal.addEventListener("click",e=>{ if(e.target===pal) pal.close(); }); }
    pal.showModal(); const i=pal.querySelector("input"); i.value=""; i.dispatchEvent(new Event("input")); i.focus(); }
  { const b=$i("navBusca"); if(b) b.addEventListener("click",()=>abrePaleta(true)); }
  if(!noOverlay) document.addEventListener("keydown",e=>{ if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==="k"){ e.preventDefault(); abrePaleta(); } });

  /* ---- páginas por assunto ---- */
  function portas(){ const box=$i("iniPortas"); box.textContent=""; const g=document.createElement("div"); g.className="ini-gr"; box.append(g);
    for(const [tit,sub,ic,ids] of PORTAS){ const vis=ids.filter(i=>!oculta(i)); if(!vis.length) continue; const c=document.createElement("article"); c.className="ini-porta";
      const p=document.createElement("button"); p.type="button"; p.className="ini-porta-h"; p.append(icone(ic,"ini-pic")); const t=document.createElement("span"), b=document.createElement("b"), s=document.createElement("small"); b.textContent=tit; s.textContent=sub; t.append(b,s); p.append(t); p.addEventListener("click",()=>ir(vis[0])); c.append(p);
      if(vis.length>1){ const l=document.createElement("div"); l.className="ini-links"; for(const id of vis){ const a=document.createElement("button"); a.type="button"; a.textContent=nomeDe(id); a.addEventListener("click",()=>ir(id)); l.append(a); } c.append(l); }
      g.append(c); } }

  /* ---- o melhor do dia: espelho de Para você ---- */
  function dia(){ const box=$i("iniDia"), a=$i("heroAnswer"), led=document.querySelector("#p-voce .ledger"); if(!a) return; box.textContent="";
    const k=document.createElement("span"); k.className="ini-k"; k.textContent=typeof IS_EXAMPLE!=="undefined"&&IS_EXAMPLE?"Mercadoria do dia, com a ficha de exemplo":"Mercadoria do dia";
    const p=document.createElement("p"); p.className="ini-frase"; p.append(...[...a.cloneNode(true).childNodes]);
    const ps=document.createElement("div"); ps.className="ini-bts"; const v=document.createElement("button"); v.type="button"; v.className="btn"; v.textContent="Ver o resumo do dia"; v.addEventListener("click",()=>ir("t-voce")); const m=document.createElement("button"); m.type="button"; m.className="btn ghost"; m.textContent="Montar meu plano"; m.addEventListener("click",()=>ir("t-plano")); ps.append(v,m);
    const tx=document.createElement("div"); tx.append(k,p,ps); box.append(tx); if(led){ const l=led.cloneNode(true); l.querySelectorAll("[id]").forEach(x=>x.removeAttribute("id")); box.append(l); } }
  { let tm; const alvo=document.querySelector("#p-voce .deal"); if(alvo) new MutationObserver(()=>{ clearTimeout(tm); tm=setTimeout(dia,60); }).observe(alvo,{childList:true,subtree:true,characterData:true}); }

  /* ---- acontecendo agora ---- */
  function caixa(box,ic,tit,txt,bt,fn,corpo){ box.textContent=""; const h=document.createElement("div"); h.className="ini-cxh"; const b=document.createElement("b"); b.textContent=tit; h.append(icone(ic),b); box.append(h); if(corpo) box.append(corpo); const p=document.createElement("p"); p.textContent=txt; if(txt) box.append(p); const a=document.createElement("button"); a.type="button"; a.className="linkbtn"; a.textContent=bt; a.addEventListener("click",fn); box.append(a); }
  function salas(){ const box=$i("iniSalas"); if(oculta("t-live")){ box.hidden=true; return; } box.hidden=false;
    const pinta=r=>{ const l=(Array.isArray(r)?r:[]).filter(c=>(c.gente||[]).length), n=l.reduce((a,c)=>a+c.gente.length,0); if(!l.length){ caixa(box,"t-live","Salas de voz","Ninguém nas salas agora.","Abrir uma sala",()=>ir("t-live")); return; }
      const ul=document.createElement("ul"); ul.className="ini-salas"; l.slice(0,3).forEach(c=>{ const li=document.createElement("li"), b=document.createElement("b"), s=document.createElement("span"); b.textContent=c.sala; s.textContent=c.gente.map(g=>g.nome).join(", "); li.append(b,s); if(c.gente.some(g=>g.tela)){ const t=document.createElement("em"); t.className="dz-live"; t.textContent="AO VIVO"; li.append(t); } ul.append(li); });
      caixa(box,"t-live","Salas de voz",n===1?"1 pessoa conversando.":n+" pessoas conversando.","Entrar numa sala",()=>ir("t-live"),ul); };
    if(!box.firstChild) caixa(box,"t-live","Salas de voz","Procurando salas abertas…","Abrir a Live",()=>ir("t-live"));
    if(window.FumacaLogin) FumacaLogin.rpc("voz_canais",{}).then(pinta).catch(()=>caixa(box,"t-live","Salas de voz","Não consegui ver as salas agora.","Abrir a Live",()=>ir("t-live"))); }
  function rede(){ const box=$i("iniRede"), L=window.FumacaLogin; if(!box.firstChild) caixa(box,"t-rede","Portais da Estrada","Procurando portais abertos…","Abrir a Rede",()=>ir("t-rede"));
    if(!L) return; const e=L.estado(); if(!(e.logado&&e.status==="liberado")){ caixa(box,"t-rede","Portais da Estrada","Só para conta liberada.","Abrir a Rede",()=>ir("t-rede")); return; }
    L.rpc("avalon_conexoes",{p_mapa:null}).then(r=>{ const ag=Date.now(), v={}; (Array.isArray(r)?r:[]).forEach(c=>{ const f=Date.parse(c.fecha_em||""); if(!(f>ag)) return; const k=[c.de,c.para].sort().join("|"); if(!v[k]||f>v[k]) v[k]=f; });
      const fs=Object.values(v).sort((a,b)=>a-b), h=ms=>{ const m=Math.round(ms/60000); return m>=60?Math.floor(m/60)+" h "+(m%60)+" min":m+" min"; };
      caixa(box,"t-rede","Portais da Estrada",fs.length?(fs.length===1?"1 portal aberto. Fecha em ":fs.length+" portais abertos. O próximo fecha em ")+h(fs[0]-ag)+".":"Nenhum portal com tempo gravado agora.","Ver a Rede",()=>ir("t-rede")); })
      .catch(()=>caixa(box,"t-rede","Portais da Estrada","Não consegui buscar os portais agora.","Abrir a Rede",()=>ir("t-rede"))); }

  /* ---- páginas recentes ---- */
  function recentes(){ const box=$i("iniRec"), l=ler("ini:recentes",[]).filter(id=>$i(id)&&!oculta(id)).slice(0,4); box.textContent=""; box.hidden=!l.length; if(!l.length) return; const s=document.createElement("span"); s.textContent="Você usou há pouco"; box.append(s); l.forEach(id=>{ const b=document.createElement("button"); b.type="button"; b.append(icone(id),nomeDe(id)); b.addEventListener("click",()=>ir(id)); box.append(b); }); }
  document.addEventListener("pagina",e=>{ const id=e.detail; if(id==="t-inicio"||id==="t-admin") return; gravar("ini:recentes",[id,...ler("ini:recentes",[]).filter(x=>x!==id)].slice(0,6)); });

  /* ---- novidades: as três últimas ---- */
  let novOk=false;
  function novidades(){ if(novOk) return; novOk=true; fetch("novidades.json",{cache:"no-cache"}).then(r=>r.json()).then(j=>{ const l=(j.itens||[]).slice().sort((a,b)=>String(b.t).localeCompare(String(a.t))).slice(0,3), box=$i("iniNov"); if(!l.length) return; box.textContent=""; const h=document.createElement("div"); h.className="ini-nh"; const t=document.createElement("h2"); t.className="has-ic"; t.textContent="Novidades"; const m=document.createElement("button"); m.type="button"; m.className="linkbtn"; m.textContent="Ver todas"; m.addEventListener("click",()=>ir("t-versao")); h.append(t,m); box.append(h); const ul=document.createElement("ul"); l.forEach(x=>{ const li=document.createElement("li"), b=document.createElement("b"), s=document.createElement("small"); b.textContent=x.titulo; s.textContent=new Date(x.t).toLocaleDateString("pt-BR",{day:"2-digit",month:"long"}); li.append(b,s); ul.append(li); }); box.append(ul); box.hidden=false; }).catch(()=>{ novOk=false; }); }

  /* as novidades ficam no fim da página: só são baixadas quando a pessoa chega perto */
  function quandoPerto(){ const box=$i("iniNov"); if(novOk) return; box.hidden=false; if(!window.IntersectionObserver) return novidades(); if(quandoPerto.o) return;
    quandoPerto.o=new IntersectionObserver(l=>{ if(l.some(x=>x.isIntersecting)){ quandoPerto.o.disconnect(); quandoPerto.o=null; novidades(); } },{rootMargin:"300px"}); quandoPerto.o.observe(box); }

  let tick=0, vez=0;
  const vivo=()=>!document.hidden&&!$i("p-inicio").hidden;
  window.renderInicio=function(){ no.remove("fora-ini"); dia(); recentes(); portas(); salas(); rede(); quandoPerto(); clearInterval(tick); tick=setInterval(()=>{ if(vivo()){ salas(); if(vez++%2) rede(); } },30000); };
  if(window.FumacaLogin) FumacaLogin.aoMudar(()=>{ if(vivo()) rede(); });
  /* primeira pintura, antes de os preços chegarem: o que não depende de dados já aparece no lugar certo */
  if(!no.contains("fora-ini")){ recentes(); portas(); dia(); caixa($i("iniSalas"),"t-live","Salas de voz","Procurando salas abertas…","Abrir a Live",()=>ir("t-live")); caixa($i("iniRede"),"t-rede","Portais da Estrada","Procurando portais abertos…","Abrir a Rede",()=>ir("t-rede")); }
  { const m=$i("marca"); if(m) m.addEventListener("click",e=>{ e.preventDefault(); ir("t-inicio"); }); }
})();
