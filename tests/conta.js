/* Conta: quem está logado, onde, uma sessão por lugar, e a ficha que acompanha o login, com um banco de mentira.
   Uso: python3 -m http.server 8766 (na raiz do site) e, em outro terminal, node tests/conta.js */
const { chromium } = require("playwright"), { simular } = require("./simular.js");
const BASE = process.env.SITE || "http://127.0.0.1:8766/", esp = ms => new Promise(f => setTimeout(f, ms));
const falhas = [], ok = [], conf = (n, c, i) => { (c ? ok : falhas).push(n + (c ? "" : " → " + JSON.stringify(i))); };
const PC = "Chrome no Windows", CEL = "Chrome no Android", F = (nome, n) => ({ v: 3, nome, armas: { espada: n }, armaduras: {}, coleta: {}, refino: {}, craft: {}, cozinha: { m: 0, s: {} }, alquimia: { m: 0, s: {} }, sp: { "c:espada": { m: n, s: { X: n } } }, atualizado: Date.now() - 36e5 });
/* o banco: fichas por conta e sessões por token; o token é "conta#sessão" */
function banco() { const B = { ficha: {}, ses: [], pedidos: [], fora: false };
  B.entra = (conta, aparelho, tipo = "site") => { const id = conta + "#" + (B.ses.length + 1); B.ses = B.ses.filter(s => !(s.conta === conta && s.tipo === tipo)); B.ses.push({ id, conta, tipo, aparelho, desde: new Date(Date.now() - 60e3).toISOString() }); return id; };
  B.rota = r => { const q = r.request(), f = q.url().split("/rpc/")[1], a = JSON.parse(q.postData() || "{}"), t = (q.headers().authorization || "").replace("Bearer ", ""), conta = t.includes("#") ? t.split("#")[0] : "", s = B.ses.find(x => x.id === t); let j = [];
    B.pedidos.push([f, a, conta]);
    if (f === "login_status") { const n = B.ses.find(x => x.conta === conta && x.tipo === "site"); j = !conta ? { ativo: true, logado: false } : !s ? { ativo: true, logado: false, encerrada: true, onde: n && n.aparelho, desde: n && n.desde } : { ativo: true, logado: true, status: "liberado", email: conta, nome: "Nome" }; }
    if (f === "minhas_sessoes") j = B.ses.filter(x => x.conta === conta).map(x => ({ id: x.id, tipo: x.tipo, aparelho: x.aparelho, pc: x.tipo === "overlay" ? "PC-CASA" : null, desde: x.desde, uso: x.desde, esta: x.id === t }));
    if (f === "sessao_encerrar") { B.ses = B.ses.filter(x => !(x.id === a.p_id && x.conta === conta)); j = true; }
    if (/^ficha_/.test(f)) { if (B.fora || !s) return r.fulfill({ status: 500, json: {} }); const g = B.ficha[conta];
      if (f === "ficha_ler") j = g ? { rev: g.rev, dados: g.dados, atualizado: new Date().toISOString() } : { rev: 0 };
      else if (g && g.rev !== a.p_rev) j = { ok: false, rev: g.rev, dados: g.dados }; else { B.ficha[conta] = { rev: g ? g.rev + 1 : 1, dados: a.p_dados }; j = { ok: true, rev: B.ficha[conta].rev }; } }
    r.fulfill({ json: j }); }; return B; }
(async () => { const b = await chromium.launch();
  const abre = async (B, tk, { ficha, cel, url = "#ficha", mais = {} } = {}) => { const c = await b.newContext(cel ? { viewport: { width: 386, height: 760 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 1000 } }), p = await c.newPage();
    p.erros = []; p.auth = []; p.on("pageerror", e => p.erros.push(e.message)); await simular(p); await p.route("**/rest/v1/rpc/**", B.rota); await p.route("**/auth/v1/**", r => { p.auth.push(r.request().url().split("/auth/v1/")[1]); r.fulfill({ json: {} }); }); await p.route("http://127.0.0.1:47832/**", r => r.abort());
    await p.addInitScript(([tk, ficha, mais]) => { if (sessionStorage.getItem("ja")) return; sessionStorage.setItem("ja", "1"); if (tk) localStorage.setItem("fumaca:sessao", JSON.stringify({ access: tk, refresh: "r", exp: Date.now() / 1000 + 3600 })); if (ficha) localStorage.setItem("ficha", JSON.stringify(ficha)); for (const k in mais) localStorage.setItem(k, mais[k]); }, [tk, ficha, mais]);
    await p.goto(BASE + url); await esp(2500); return p; };
  const est = p => p.evaluate(() => ({ nome: PF.nome, espada: PF.armas.espada, topo: document.getElementById("whoConta").textContent, who: document.getElementById("who").textContent, linha: document.getElementById("pfConta").textContent, escolha: !document.getElementById("pfEscolha").hidden, reg: store.get("ficha:conta"), tela: (document.getElementById("lg-titulo") || {}).textContent }));
  const muda = (p, n) => p.evaluate(n => { PF.armas.espada = n; spEnsure("c:espada").m = n; saveProfile(); }, n);

  const fichas = async () => { const B = banco(), A = "ana@x.com", t1 = B.entra(A, PC), p = await abre(B, t1, { ficha: F("Oleran", 50) }); let e = await est(p);
    conf("a ficha que já estava no navegador sobe para a conta, inteira", (B.ficha[A] || {}).rev === 1 && B.ficha[A].dados.nome === "Oleran" && B.ficha[A].dados.sp["c:espada"].s.X === 50 && e.nome === "Oleran", [B.ficha, e]);
    conf("o topo mostra a conta e a ficha", e.topo === "ana" && /Oleran/.test(e.who), e); conf("Minha ficha diz a conta e que está salva nela", /ana@x\.com/.test(e.linha) && /salva na conta/.test(e.linha), e.linha);
    await muda(p, 77); await esp(3300); conf("editar salva na conta", B.ficha[A].rev === 2 && B.ficha[A].dados.armas.espada === 77, B.ficha[A]);
    const n = B.pedidos.filter(x => x[0] === "ficha_gravar").length; await p.reload(); await esp(2500); conf("abrir de novo não grava nada", B.pedidos.filter(x => x[0] === "ficha_gravar").length === n, n);
    B.ficha[A] = { rev: 3, dados: F("Oleran", 90) }; await p.reload(); await esp(2500); e = await est(p); conf("mudou em outro aparelho: este recebe", e.espada === 90 && !e.escolha, e);
    B.ficha[A] = { rev: 4, dados: F("Oleran", 95) }; await muda(p, 60); await esp(3300); e = await est(p); conf("mudou nos dois: pergunta, sem apagar nenhuma", e.escolha && e.espada === 60 && B.ficha[A].dados.armas.espada === 95, e);
    await p.evaluate(() => [...document.querySelectorAll("#pfEscolha button")].find(x => /deste navegador/.test(x.textContent)).click()); await esp(500); e = await est(p); conf("escolher a deste navegador grava na conta", !e.escolha && B.ficha[A].dados.armas.espada === 60 && B.pedidos.pop()[1].p_troca === true, [e, B.ficha[A]]);
    B.fora = true; await muda(p, 61); await esp(3300); e = await est(p); conf("sem resposta da conta: fica salva aqui e avisa", /sobe depois/.test(e.linha) && e.espada === 61, e.linha);
    B.fora = false; await p.evaluate(() => [...document.querySelectorAll("#pfConta button")].find(x => /Tentar/.test(x.textContent)).click()); await esp(700); conf("e sobe quando volta", B.ficha[A].dados.armas.espada === 61, B.ficha[A]);
    const c2 = await p.context().newPage(); await simular(c2); await c2.route("**/rest/v1/rpc/**", B.rota); await c2.goto(BASE + "#ficha"); await esp(2500); await muda(c2, 33); await esp(3300); e = await est(p); conf("duas abas: a outra acompanha e não grava a velha por cima", e.espada === 33 && B.ficha[A].dados.armas.espada === 33, [e, B.ficha[A]]);
    await c2.evaluate(() => document.getElementById("pfClear").click()); await esp(3300); conf("limpar a ficha limpa na conta também", B.ficha[A].dados.nome === "" && B.pedidos.filter(x => x[0] === "ficha_gravar").pop()[1].p_troca === true, B.ficha[A]);
    conf("ficha: sem erro de script", !p.erros.length, p.erros); await p.context().close(); };

  const primeira = async () => { const B = banco(), A = "ana@x.com"; B.ficha[A] = { rev: 5, dados: F("Oleran", 80) };
    let p = await abre(B, B.entra(A, CEL), { cel: true }), e = await est(p); conf("aparelho novo, sem ficha: vem a da conta", e.nome === "Oleran" && e.espada === 80 && !e.escolha, e);
    conf("celular: nada passa da largura", await p.evaluate(() => document.documentElement.scrollWidth <= 386)); await p.context().close();
    p = await abre(B, B.entra(A, PC), { ficha: F("Outro", 10) }); e = await est(p); conf("primeira vez com fichas diferentes: pergunta", e.escolha && e.nome === "Outro" && B.ficha[A].rev === 5, e);
    await p.evaluate(() => [...document.querySelectorAll("#pfEscolha button")].find(x => /da conta/.test(x.textContent)).click()); await esp(500); e = await est(p); conf("usar a da conta guarda a daqui", e.nome === "Oleran" && JSON.parse(await p.evaluate(() => store.get("ficha:antes"))).nome === "Outro", e); await p.context().close();
    /* outra pessoa no mesmo navegador */
    const M = "bia@x.com", reg = JSON.stringify({ conta: A, rev: 5, marca: "outra" }); p = await abre(B, B.entra(M, PC), { ficha: F("Oleran", 80), mais: { "ficha:conta": reg } }); e = await est(p);
    conf("a ficha de outra conta não sobe sozinha para esta", !B.ficha[M] && /de outra conta/.test(e.linha), [B.ficha[M], e.linha]); await p.context().close();
    p = await abre(banco(), "", { ficha: F("Oleran", 12) }); e = await est(p); conf("sem login a ficha do navegador não muda", (await p.evaluate(() => JSON.parse(store.get("ficha")).armas.espada)) === 12, e); await p.context().close(); };

  const sessao = async () => { const B = banco(), A = "ana@x.com", t1 = B.entra(A, PC); B.entra(A, "Albion Overlay", "overlay"); const p = await abre(B, t1, { ficha: F("Oleran", 50), url: "" });
    await p.click("#contaBtn"); await esp(600); let d = await p.evaluate(() => { const d = document.querySelector("dialog.conta-dlg"); return { open: d.open, t: d.textContent, enc: d.querySelectorAll("[data-enc]").length }; });
    conf("a janela diz a conta, o navegador e o PC do overlay", d.open && /ana@x\.com/.test(d.t) && /Chrome no Windows.*este aqui/.test(d.t) && /PC-CASA/.test(d.t) && d.enc === 1, d); conf("sem IP", !/\d+\.\d+\.\d+\.\d+/.test(d.t), d.t);
    await p.click("[data-enc]"); await esp(200); conf("sair de lá pede confirmação", B.ses.length === 2 && /Confirmar/.test(await p.textContent("[data-enc]"))); await p.click("[data-enc]"); await esp(500);
    conf("e tira só o overlay", B.ses.length === 1 && B.ses[0].id === t1 && /Sem login agora/.test(await p.textContent("dialog.conta-dlg")), B.ses); await p.keyboard.press("Escape"); await esp(200); conf("Esc fecha", await p.evaluate(() => !document.querySelector("dialog.conta-dlg")));
    B.entra(A, CEL); await p.evaluate(() => FumacaLogin.checar()); await esp(400); const e = await est(p), tx = await p.textContent("#lg-tela");
    conf("entrou no celular: este navegador avisa onde", e.tela === "Sua conta entrou em outro lugar" && /Chrome no Android/.test(tx) && /ana@x\.com/.test(tx), tx); conf("a ficha do navegador continua guardada", await p.evaluate(() => JSON.parse(store.get("ficha")).nome === "Oleran"));
    await p.click("[data-a=ir-entrar]"); conf("e dá para entrar aqui de novo", !!(await p.$("#lg-tela form[data-f=entrar]"))); conf("sessão: sem erro de script", !p.erros.length, p.erros); await p.context().close();
    const q = await abre(B, B.entra(A, PC), { url: "" }); const novo = B.entra(A, PC); await q.evaluate(tk => { localStorage.setItem("fumaca:sessao", JSON.stringify({ access: tk, refresh: "r", exp: Date.now() / 1000 + 3600 })); return FumacaLogin.checar(); }, novo); await esp(500);
    conf("entrar de novo por outra aba do mesmo navegador não tranca esta", !(await q.$("#lg-tela")) && await q.evaluate(() => FumacaLogin.estado().logado)); await q.click("#contaBtn"); await esp(300);
    const sair = () => q.evaluate(() => [...document.querySelectorAll("dialog.conta-dlg button")].find(x => /sair/i.test(x.textContent) && !x.dataset.enc).click()); await sair(); await esp(100); await sair(); await esp(1200); conf("sair do site não derruba o overlay", q.auth.some(x => /^logout\?scope=local/.test(x)), q.auth); await q.context().close(); };

  const pagina = async () => { const B = banco(), A = "ana@x.com", t = B.entra(A, PC); B.entra(A, "", "overlay"); const p = await abre(B, t, { url: "conta.html" }).catch(e => { throw e; }); const tx = await p.textContent("#lg-tela"); conf("a página da conta também mostra onde ela está", /PC-CASA/.test(tx) && /este aqui/.test(tx), tx); await p.context().close(); };
  const NM = ["fichas", "primeira vez", "sessão", "página da conta"]; await Promise.all([fichas(), primeira(), sessao(), pagina()].map((x, i) => x.catch(e => falhas.push(NM[i] + " parou: " + e.message.slice(0, 300)))));
  await b.close(); ok.forEach(x => console.log("ok   " + x)); falhas.forEach(x => console.log("FALHA " + x)); console.log(`\n${ok.length} testes da conta passaram${falhas.length ? ", " + falhas.length + " falharam" : ""}.`); process.exit(falhas.length ? 1 : 0);
})();
