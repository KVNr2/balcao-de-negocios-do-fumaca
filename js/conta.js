/* ================= conta: quem está logado, onde, e a ficha que acompanha o login =================
   - O botão do topo mostra a conta em uso e abre "Sua conta": e-mail, onde ela está logada (site e overlay) e o botão de sair.
     No overlay não há topo: a mesma janela abre pela linha da conta em Minha ficha.
   - A ficha fica no navegador, como sempre, e também na conta (ficha_ler / ficha_gravar no banco, só a própria e só com a conta liberada).
     "ficha:conta" guarda qual conta e qual versão este navegador já acertou; com isso dá para saber quem mudou desde então:
       só a conta mudou        -> vale a da conta
       só este navegador mudou -> sobe a daqui
       os dois mudaram, ou é a primeira vez e são diferentes -> a pessoa escolhe; nada é apagado sem ela escolher */
const contaDe=e=>String(e||"").split("@")[0];
const CONTA_L=()=>window.FumacaLogin&&FumacaLogin.estado();
const contaOk=()=>{ const e=CONTA_L(); return !!(e&&e.logado&&e.status==="liberado"); };

/* ---------- a ficha na conta ---------- */
/* forma comparável: sem hora, sem contas derivadas (lv, n, tier) e sem zeros; assim abrir a página não parece uma mudança */
function fichaIgual(p){ const lim=(v,k)=>{ if(v===null||v===undefined||v===0||v===""||v===false) return undefined;
    if(typeof v!=="object") return v; const r={}; let n=0;
    for(const c of Object.keys(v).sort()){ if(c==="lv"||c==="atualizado"||(k==="coleta"&&(c==="tier"||c==="n")&&v.s)) continue; if(!k&&(c==="v"||c==="armaduras")) continue;
      const x=lim(v[c],k==="coleta"||c==="coleta"?"coleta":c); if(x!==undefined){ r[c]=x; n++; } }
    return n?r:undefined; };
  return JSON.stringify(lim(p,"")||{}); }
const fichaMarca=p=>{ let h=5381; const t=fichaIgual(p); for(let i=0;i<t.length;i++) h=((h*33)^t.charCodeAt(i))>>>0; return h.toString(36)+"."+t.length; };
const fcReg=()=>{ try{ return JSON.parse(store.get("ficha:conta")||"null")||null; }catch(e){ return null; } };
const fcGrava=(rev,p,em)=>{ store.set("ficha:conta",JSON.stringify({conta:CONTA_L().email,rev,marca:fichaMarca(p),em:em||new Date().toISOString()})); };
/* a deste navegador vem sempre do que está gravado: outra aba pode ter mudado depois desta abrir */
const fcLocal=()=>{ try{ const s=store.get("ficha"); return s?Object.assign(EMPTY(),migrate(JSON.parse(s))):null; }catch(e){ return null; } };
let fcSt="", fcT=0, fcAndando=null, fcDeNovo=false, fcEscolhendo=false, fcFeito=0;
const fcVazia=p=>!p||fichaIgual(p)==="{}", fcExemplo=p=>!!p&&fichaMarca(p)===fichaMarca(OLERAN());

function fcAplica(d,rev,em){ PF=Object.assign(EMPTY(),migrate(JSON.parse(JSON.stringify(d)))); PF.v=3; IS_EXAMPLE=false; deriveLv();
  if(!d.atualizado) PF.atualizado=Date.now(); store.set("ficha",JSON.stringify(PF)); fcGrava(rev,PF,em);
  renderProfile(); renderWho(); recompute(); if(typeof fichaLembrete==="function") ["p-craft","p-refino"].forEach(x=>fichaLembrete(x));
  if(ponteInit) ponteEmpurrar(); }
async function fcSobe(p,rev,troca){ const r=await FumacaLogin.rpc("ficha_gravar",{p_dados:p,p_rev:rev,p_troca:!!troca});
  if(r&&r.ok){ fcGrava(r.rev,p); return "ok"; }
  if(r&&r.dados&&fichaIgual(r.dados)===fichaIgual(p)){ fcGrava(r.rev,p,r.atualizado); return "ok"; }
  return r&&r.dados?fcPergunta(p,r):"erro"; }
const fcResumo=p=>{ const v=[]; const anda=o=>{ for(const k in o){ const x=o[k]; if(x&&typeof x==="object") anda(x); else if(typeof x==="number"&&x>0&&!["lv","v","tier","n","atualizado"].includes(k)) v.push(x); } };
  anda({armas:p.armas,coleta:p.coleta,refino:p.refino,craft:p.craft,cozinha:p.cozinha,alquimia:p.alquimia,sp:p.sp});
  return `${p.nome||"sem nome"}, ${v.length} ${v.length===1?"nível preenchido":"níveis preenchidos"}, soma ${v.reduce((a,b)=>a+b,0)}`; };
/* as duas fichas são diferentes e cada uma tem coisa que a outra não tem: a pessoa escolhe */
function fcPergunta(p,r){ const bx=$("pfEscolha"); fcEscolhendo=true; bx.hidden=false; bx.textContent="";
  const deOutra=(fcReg()||{}).conta&&fcReg().conta!==CONTA_L().email;
  bx.append(el("b",{text:"Qual ficha vale para a sua conta?"}),el("p",{text:deOutra?"A ficha deste navegador é de outra conta. A que você não escolher continua guardada.":"A ficha deste navegador é diferente da que está na conta. A que você não escolher continua guardada."}));
  const g=el("div",{class:"pf-duas"}), op=(tit,d,quando,txt,f)=>{ const c=el("div",{class:"pf-op"}), b=el("button",{type:"button",class:"btn",text:txt}); c.append(el("b",{text:tit}),el("span",{text:fcResumo(d)}),el("small",{class:"muted",text:quando||""}),b);
    b.addEventListener("click",async()=>{ g.querySelectorAll("button").forEach(x=>x.disabled=true); try{ await f(); fcEscolhendo=false; bx.hidden=true; fcSt=""; }catch(e){ fcSt="erro"; g.querySelectorAll("button").forEach(x=>x.disabled=false); } fcMostra(); }); return c; };
  const qd=t=>t?"Mudou "+FumacaLogin.quandoFoi(t):"";
  g.append(op("Na conta",r.dados,qd(r.dados.atualizado||r.atualizado),"Usar a da conta",async()=>{ store.set("ficha:antes",JSON.stringify(p)); fcAplica(r.dados,r.rev,r.atualizado); }),
    op("Neste navegador",p,qd(p.atualizado),"Usar a deste navegador",async()=>{ const x=await FumacaLogin.rpc("ficha_gravar",{p_dados:p,p_rev:r.rev,p_troca:true}); if(!x||!x.ok) throw 0; fcGrava(x.rev,p); }));
  bx.append(g); if($("p-ficha").hidden) toast("Escolha qual ficha usar em Minha ficha"); return "escolha"; }

async function fcAcerta(){
  if(!contaOk()||fcEscolhendo) return; const foco=document.activeElement; if(foco&&foco.tagName==="INPUT"&&$("p-ficha").contains(foco)&&!fcAcerta._editou){ return; }
  const eu=CONTA_L().email, r=await FumacaLogin.rpc("ficha_ler"); if(!r||typeof r.rev!=="number") throw new Error("ficha");
  if(!contaOk()||CONTA_L().email!==eu) return;   /* trocou de conta enquanto o banco respondia */
  const p=fcLocal(), reg=fcReg(), minha=!!reg&&reg.conta===eu, mudou=!!p&&(!reg||reg.marca!==fichaMarca(p)), tem=!fcVazia(p)&&!fcExemplo(p); fcFeito=Date.now(); fcSt="";
  if(!r.rev){ if(!tem) return;
    if(reg&&!minha){ fcSt="outra"; return; }   /* a ficha daqui é de outra conta: não sobe sozinha para esta */
    fcSt=await fcSobe(p,0); return; }
  if(p&&fichaIgual(p)===fichaIgual(r.dados)){ fcGrava(r.rev,p,r.atualizado); return; }
  if(minha){
    if(!mudou||fcExemplo(p)&&!fcAcerta._editou) return fcAplica(r.dados,r.rev,r.atualizado);
    if(fcExemplo(p)){ fcSt="exemplo"; return; }
    if(reg.rev===r.rev){ fcSt=await fcSobe(p,r.rev,fcVazia(p)); return; }
    fcSt=fcPergunta(p,r); return; }
  if(!tem||(reg&&!mudou)) return fcAplica(r.dados,r.rev,r.atualizado);   /* aqui não havia ficha, ou era a de outra conta, já guardada nela */
  fcSt=fcPergunta(p,r); }
/* junta as chamadas: uma de cada vez, e mais uma se algo mudou no meio */
function fcRoda(){ if(fcAndando){ fcDeNovo=true; return fcAndando; }
  fcAndando=fcAcerta().catch(()=>{ fcSt="erro"; }).then(()=>{ fcAndando=null; fcAcerta._editou=false; fcMostra(); if(fcDeNovo){ fcDeNovo=false; return fcRoda(); } }); return fcAndando; }
function fichaConta(editou){ if(!contaOk()) return; if(editou) fcAcerta._editou=true; clearTimeout(fcT); fcT=setTimeout(fcRoda,editou?2500:50); if(editou) fcMostra(true); }
fichaConta.ligada=()=>contaOk()&&!!(fcReg()&&fcReg().conta===CONTA_L().email);

/* ---------- linha da conta em Minha ficha ---------- */
function fcMostra(salvando){ const bx=$("pfConta"), e=CONTA_L(); if(!bx) return; bx.textContent=""; if(!e||!e.logado){ bx.hidden=true; return; } bx.hidden=false;
  const reg=fcReg(), minha=reg&&reg.conta===e.email, tx=el("span",{class:"pf-ctx"}); tx.append("Logado como ",el("b",{text:e.email}),". ");
  tx.append(e.status!=="liberado"?"A ficha fica só neste aparelho até a conta ser liberada."
    :salvando?"Salvando na conta…"
    :fcSt==="erro"?"Não consegui falar com a conta agora. A ficha está salva neste aparelho e sobe depois."
    :fcSt==="escolha"||fcEscolhendo?"Escolha abaixo qual ficha vale."
    :fcSt==="outra"?"A ficha deste aparelho é de outra conta."
    :fcSt==="exemplo"?"A ficha de exemplo não vai para a conta."
    :minha?`Ficha salva na conta ${FumacaLogin.quandoFoi(reg.em)}. Ela aparece onde você entrar com este login.`
    :"Quando você preencher a ficha, ela fica salva na conta.");
  bx.append(tx); const bs=el("span",{class:"pf-cbt"});
  if(fcSt==="outra"){ const b=el("button",{type:"button",class:"bc-more",text:"Usar nesta conta"}); b.addEventListener("click",()=>{ store.del("ficha:conta"); fcSt=""; fichaConta(); }); bs.append(b); }
  if(fcSt==="erro"){ const b=el("button",{type:"button",class:"bc-more",text:"Tentar de novo"}); b.addEventListener("click",()=>{ fcMostra(true); fcRoda(); }); bs.append(b); }
  const v=el("button",{type:"button",class:"bc-more",text:"Ver a conta"}); v.addEventListener("click",contaAbre); bs.append(v); bx.append(bs); }

/* ---------- topo e janela "Sua conta" ---------- */
let contaDlg=null;
function contaTopo(){ const e=CONTA_L(), b=$("whoConta"), bt=$("contaBtn"), on=!!(e&&e.logado); b.hidden=!on; b.textContent=on?contaDe(e.email):"";
  bt.title=on?`Logado como ${e.email}`:"Abrir Minha ficha"; if(on) bt.setAttribute("aria-haspopup","dialog"); else bt.removeAttribute("aria-haspopup"); }
function contaAbre(){ const e=CONTA_L(); if(!e||!e.logado) return showTab("t-ficha");
  if(contaDlg) contaDlg.remove(); const d=contaDlg=el("dialog",{class:"dlg conta-dlg","aria-labelledby":"contaTit"}), ov=FumacaLogin.noOverlay;
  const hd=el("div",{class:"conta-hd"}), x=el("button",{type:"button",class:"bc-more",text:"Fechar"}); x.addEventListener("click",()=>d.close());
  const id=el("div"); id.append(el("small",{class:"muted",text:ov?"Logado no overlay como":"Logado no site como"}),el("h3",{id:"contaTit",text:e.email}),el("small",{class:"muted",text:e.status==="liberado"?(e.admin?"Administrador":"Acesso liberado"):"Esperando liberação"})); hd.append(id,x);
  const onde=el("div",{class:"conta-onde"}); onde.append(el("p",{class:"muted",text:"Vendo onde a conta está logada…"}));
  const fi=el("p",{class:"conta-fi"}), reg=fcReg(); fi.append(el("b",{text:$("who").textContent}),reg&&reg.conta===e.email?` (salva na conta ${FumacaLogin.quandoFoi(reg.em)})`:""); 
  const bs=el("div",{class:"btnrow"}), bf=el("button",{type:"button",class:"btn ghost",text:"Minha ficha"}); bf.addEventListener("click",()=>{ d.close(); showTab("t-ficha"); }); bs.append(bf);
  if(!ov) bs.append(el("a",{class:"btn ghost",href:"conta.html",text:"Trocar a senha"}));
  if(!ov||FumacaLogin.paginaOverlay){ const s=el("button",{type:"button",class:"btn ghost",text:ov?"Sair do overlay":"Sair do site"}); let sim=0;
    s.addEventListener("click",()=>{ if(!sim){ sim=1; s.textContent="Confirmar: sair"; setTimeout(()=>{ sim=0; s.textContent=ov?"Sair do overlay":"Sair do site"; },5000); return; }
      if(ov) fetch("/login/sair",{method:"POST"}).then(()=>window.parent.location.reload()).catch(()=>{}); else FumacaLogin.sair(); }); bs.append(s); }
  d.append(hd,onde,el("p",{class:"muted small conta-regra",text:"Cada conta fica em um lugar no site e em um PC no overlay. Entrar em outro navegador encerra o login anterior do site."}),fi,bs);
  d.addEventListener("close",()=>d.remove()); d.addEventListener("click",ev=>{ if(ev.target===d) d.close(); }); document.body.append(d); d.showModal(); FumacaLogin.sessoesEm(onde); }
$("contaBtn").addEventListener("click",contaAbre);

if(window.FumacaLogin){ let antes=null;
  const mudou=()=>{ contaTopo(); const e=CONTA_L(), k=e.logado?e.email+"|"+e.status:""; if(k!==antes){ antes=k; fcEscolhendo=false; $("pfEscolha").hidden=true; fcSt=""; fcMostra(); if(contaOk()) fichaConta(); } };
  FumacaLogin.aoMudar(mudou); mudou();
  /* voltou para a aba: confere se a ficha mudou em outro aparelho */
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden&&Date.now()-fcFeito>30e3) fichaConta(); });
  /* outra aba deste navegador (ou outra página do overlay) mudou a ficha: esta acompanha, sem gravar por cima */
  window.addEventListener("storage",ev=>{ if(ev.key!=="ficha"||!ev.newValue) return; const f=document.activeElement; if(f&&f.tagName==="INPUT"&&$("p-ficha").contains(f)) return;
    const n=fcLocal(); if(!n||fichaIgual(n)===fichaIgual(PF)) return; PF=n; PF.v=3; IS_EXAMPLE=false; deriveLv(); renderProfile(); renderWho(); recompute(); fcMostra(); });
}
