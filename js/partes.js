/* ================= partes do site carregadas por aba =================
   O index.html traz só o que toda página usa. O código de cada aba entra na primeira vez que a aba abre (js/main.js, showTab)
   ou um instante antes, quando o mouse ou o dedo encosta no item do menu.
   Os arquivos continuam sendo scripts comuns, no mesmo espaço global: aqui só muda QUANDO eles entram.
   - Arquivo novo que só uma aba usa: ponha o nome em PARTES_ORDEM e na aba dele em PARTES_ABA, sem <script> no index.html.
   - Quem está no index.html e chama algo daqui confere antes com typeof, ou espera pede(...). tests/partes.js confere isso. */
const PARTES_ORDEM=["builds","nossas","ip","zvz","pvp","tour","avalon","portais","rede","oficina","patch","plano","pesca","transporte","rotacao","menucraft","ajuda","voz"];
const PARTES_COMBATE=["builds","nossas","ip","zvz","pvp"];
const PARTES_ABA={
  "t-craft":["oficina"],"t-refino":["oficina"],"t-mk":["oficina"],"t-mercado":["oficina"],"t-cozinha":["oficina"],"t-encantar":["oficina"],"t-fazenda":["oficina"],
  "t-pesca":["oficina","pesca"],"t-plano":["oficina","plano"],"t-transp":["oficina","transporte"],"t-rot":["oficina","rotacao"],
  "t-builds":PARTES_COMBATE,"t-zvz":PARTES_COMBATE,"t-pvp":PARTES_COMBATE,"t-matchup":[...PARTES_COMBATE,"patch"],"t-patch":["builds","patch"],"t-trab":["builds"],
  "t-avalon":["builds","zvz","avalon"],"t-portais":["portais"],"t-rede":["rede"],"t-live":["voz"],"t-perguntar":["ajuda"],"t-bug":["ajuda"]};
const PARTE_P={}, PARTE_OK=new Set(), PARTES_T0=Date.now();
/* Página aberta há muito tempo e site já publicado de novo: código novo com página velha pode não combinar. Nesse caso recarrega na mesma aba,
   menos com a pessoa numa sala de voz, para não derrubar a conversa. */
let PARTES_V=null;
function partesVersao(){ if(Date.now()-PARTES_T0<9*60e3) return Promise.resolve(); if(PARTES_V) return PARTES_V;
  PARTES_V=fetch("versao.txt?"+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.text():"").then(t=>{ const minha=document.documentElement.dataset.v; if(!/^[0-9a-f]{8}\s*$/.test(t)||t.trim()===minha||(window.vzEstado&&vzEstado().dentro)) return;
    let aba=""; try{ aba=sessionStorage.getItem("tab")||""; }catch(e){} if(aba) try{ history.replaceState(null,"","#"+aba.slice(2)); }catch(e){} location.reload(); return new Promise(()=>{}); }).catch(()=>{});
  setTimeout(()=>{ PARTES_V=null; },60e3); return PARTES_V; }
function parteCarrega(n){ return PARTE_P[n]||(PARTE_P[n]=new Promise((ok,no)=>{ const s=document.createElement("script"); s.async=false; s.src="js/"+n+".js?v="+(document.documentElement.dataset.v||"1");
  s.onload=()=>{ PARTE_OK.add(n); ok(); }; s.onerror=()=>{ delete PARTE_P[n]; s.remove(); no(new Error("js/"+n)); }; document.body.append(s); })); }
/* pede("oficina","builds"): promessa que termina quando todas entraram; a ordem de execução é sempre a de PARTES_ORDEM */
function pede(...nomes){ const l=PARTES_ORDEM.filter(n=>nomes.includes(n)&&!PARTE_OK.has(n)); if(!l.length) return Promise.resolve();
  return (l.every(n=>PARTE_P[n])?Promise.resolve():partesVersao()).then(()=>Promise.all(l.map(parteCarrega))).then(()=>{}); }
const partesFaltam=id=>(PARTES_ABA[id]||[]).some(n=>!PARTE_OK.has(n));
/* mouse, teclado ou dedo no item do menu: já começa a baixar */
{ const nv=document.querySelector("nav.tabs"); let tm=0; const vem=ev=>{ const b=ev.target.closest&&ev.target.closest("[role=tab]"); clearTimeout(tm); if(!b) return;
    const g=b.dataset.rep, id=g==="combate"?"t-builds":g?"":b.id; if(id&&partesFaltam(id)) tm=setTimeout(()=>pede(...PARTES_ABA[id]).catch(()=>{}),ev.type==="pointerover"&&ev.pointerType!=="touch"?90:0); };
  if(nv) ["pointerover","pointerdown","focusin"].forEach(t=>nv.addEventListener(t,vem,{passive:true})); }
