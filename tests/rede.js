/* Testes da página Rede: ligações de exemplo (inventadas, tests/rede-exemplo.json) e login simulado; nada sai para a internet.
   Uso: python3 -m http.server 8766 (na raiz do site) e, em outro terminal, node tests/rede.js
   FOTOS=pasta guarda uma foto de cada tela. */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const BASE = process.env.SITE || "http://127.0.0.1:8766/", FOTOS = process.env.FOTOS || "";
const falhas = [], ok = [];
const conf = (nome, cond, info) => { (cond ? ok : falhas).push(nome + (cond ? "" : " → " + JSON.stringify(info))); };
const EX = JSON.parse(fs.readFileSync(path.join(__dirname, "rede-exemplo.json"), "utf8"));
const linhas = () => EX.flatMap(([a, b, min, fonte]) => [[a, b], [b, a]].map(([de, para]) => ({ de, para, de_x: null, de_y: null, fonte,
  fecha_em: min == null ? null : new Date(Date.now() + min * 6e4).toISOString(), visto_em: new Date(Date.now() - 36e5).toISOString() })));
const LIB = { ativo: true, logado: true, status: "liberado", admin: false, email: "teste@exemplo.com", nome: "Teste" };

async function pagina(b, conta, op = {}) {
  const c = await b.newContext({ viewport: { width: op.w || 1440, height: op.h || 900 }, hasTouch: !!op.toque, isMobile: !!op.toque, deviceScaleFactor: op.toque ? 2 : 1 });
  const p = await c.newPage(), x = { p, c, erros: [], pedidos: 0, auth: [], conta, falha: 0, semLogin: !!op.semLogin };
  p.on("pageerror", e => x.erros.push(e.message));
  await p.route(/^https:\/\//, r => /fonts\.(googleapis|gstatic)\.com/.test(r.request().url()) && FOTOS ? r.continue() : r.abort());
  await p.route("**/api/v2/stats/**", r => r.fulfill({ json: [] }));
  await p.route("**/rest/v1/**", r => r.fulfill({ json: [] }));
  await p.route("**/rest/v1/rpc/login_status", r => x.semLogin ? r.abort() : r.fulfill({ json: x.conta }));
  await p.route("**/rest/v1/rpc/avalon_conexoes", r => { x.pedidos++; x.auth.push(r.request().headers().authorization || "");
    return x.falha ? r.fulfill({ status: x.falha, json: {} }) : r.fulfill({ json: op.vazia ? [] : linhas() }); });
  if (conta.logado) await p.addInitScript(() => localStorage.setItem("fumaca:sessao", JSON.stringify({ access: "a.b.c", refresh: "r", exp: 4e9 })));
  if (op.antes) await p.addInitScript(op.antes);
  await p.goto(BASE + (op.hash == null ? "#rede" : op.hash));
  return x;
}
const pronta = p => p.waitForFunction(() => document.querySelectorAll("#rdSvg .rd-n").length > 0, null, { timeout: 60000 });
const foto = async (p, nome, so) => { if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); await (so ? p.locator(so) : p).screenshot({ path: path.join(FOTOS, nome + ".jpg"), type: "jpeg", quality: 82 }); } };
const vb = p => p.evaluate(() => document.getElementById("rdSvg").getAttribute("viewBox").split(" ").map(Number));

(async () => {
  const b = await chromium.launch();

  /* 1. conta liberada: a rede aparece, com nome, tempo e caminho a pé */
  { const x = await pagina(b, LIB), p = x.p; await pronta(p); await p.waitForTimeout(1500); await foto(p, "1-computador");
    const r = await p.evaluate(() => { const q = s => document.querySelectorAll("#rdSvg " + s).length, sv = document.getElementById("rdSvg").getBoundingClientRect(), pe = document.querySelector(".rd-leg").getBoundingClientRect();
      return { nos: q(".rd-n"), pe: q("path.rd-e.tr"), tempos: q(".rd-p"), tracejada: q(".rd-p.cz"), vermelha: q(".rd-p.vm"), ho: q("image"), st: document.getElementById("rdSt").textContent, vz: document.getElementById("rdVz").hidden,
        semNome: [...document.querySelectorAll("#rdSvg .rd-l")].filter(t => /^(TNL-)?\d+$/.test(t.firstChild.textContent)).length, larg: document.documentElement.scrollWidth <= innerWidth, h: sv.height, fim: pe.bottom,
        titulo: document.getElementById("phTitle").textContent, guarda: !!localStorage.getItem("rede:pos") }; });
    conf("conta liberada vê a rede com tempos e caminho a pé", r.nos > 40 && r.pe > 10 && r.tempos === EX.length && r.tracejada === 1 && r.vermelha > 0 && r.ho === 1 && !r.semNome && r.vz && r.larg && /\d+ mapas, \d+ ligações abertas/.test(r.st) && r.titulo === "Rede" && r.guarda, r);
    conf("o pedido vai com o token da pessoa", x.auth.length && x.auth.every(a => a === "Bearer a.b.c"), x.auth);
    /* nomes: nenhum em cima do outro */
    const bate = await p.evaluate(() => { const l = [...document.querySelectorAll("#rdSvg .rd-l")].filter(t => getComputedStyle(t).display !== "none").map(t => t.getBoundingClientRect()); let n = 0;
      l.forEach((a, i) => l.slice(i + 1).forEach(c => { if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 3 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 5) n++; })); return n; });
    conf("nomes não ficam um em cima do outro", bate <= 1, bate);
    /* zoom, arrastar, procurar, centralizar */
    const v0 = await vb(p), longe = async n => { for (let i = 0; i < n; i++) await p.click("#rdMenos"); }; await longe(2); await p.waitForTimeout(300); await foto(p, "2-computador-tudo", "#rdCorpo"); await longe(3); const v1 = await vb(p);
    conf("afastar aumenta a vista", v1[2] > v0[2] * 4, [v0, v1]);
    const bx = await p.locator("#rdSvg").boundingBox(); await p.mouse.move(bx.x + 300, bx.y + 200); await p.mouse.down(); await p.mouse.move(bx.x + 420, bx.y + 260, { steps: 5 }); await p.mouse.up(); const v2 = await vb(p);
    conf("arrastar anda pela rede", v2[0] < v1[0] && v2[1] < v1[1] && Math.abs(v2[2] - v1[2]) < 1, [v1, v2]);
    await p.mouse.wheel(0, -300); await p.waitForTimeout(100); const v3 = await vb(p); conf("a roda do mouse aproxima", v3[2] < v2[2], [v2, v3]);
    await p.fill("#rdBusca", "399"); await p.waitForTimeout(300); const bu = await p.evaluate(() => [document.getElementById("rdAch").textContent, document.querySelectorAll("#rdSvg .acha").length]); await foto(p, "3-procurar");
    conf("procurar pelo número acha e marca o mapa", bu[0] === "1 mapa" && bu[1] === 1, bu);
    await p.fill("#rdBusca", ""); await p.click("#rdCentro"); const v4 = await vb(p); conf("Centralizar volta à vista de abrir", Math.abs(v4[2] - v0[2]) < 2, [v0, v4]);
    /* segurar um mapa muda ele de lugar, e fica guardado depois de recarregar */
    const k = await p.evaluate(() => { const s = document.getElementById("rdSvg").getBoundingClientRect(); for (const n of document.querySelectorAll("#rdSvg .rd-n")) { const c = n.querySelector(".rd-ns").getBoundingClientRect(), x = c.x + c.width / 2, y = c.y + c.height / 2;
      if (x > s.x + 120 && x < s.right - 200 && y > s.y + 120 && y < s.bottom - 160 && y < innerHeight - 160 && document.elementFromPoint(x, y).closest(".rd-n") === n) return { k: n.dataset.k, x, y }; } });
    const pos = () => p.evaluate(k => JSON.parse(localStorage.getItem("rede:pos")).p[k], k.k); const a0 = await pos();
    await p.mouse.move(k.x, k.y); await p.mouse.down(); await p.waitForTimeout(550); await p.mouse.move(k.x + 60, k.y + 40, { steps: 4 }); await p.mouse.up(); const a1 = await pos();
    conf("segurar um mapa muda ele de lugar", Math.hypot(a1.x - a0.x, a1.y - a0.y) > 30, [a0, a1]);
    await p.reload(); await pronta(p); const a2 = await pos(); conf("o lugar escolhido fica guardado", Math.hypot(a2.x - a1.x, a2.y - a1.y) < 1, [a1, a2]);
    /* a conta perde o acesso com a página aberta: some da tela e do navegador */
    x.conta = { ...LIB, ativo: false, logado: false, status: "" }; await p.evaluate(() => FumacaLogin.checar()); await p.waitForTimeout(300);
    const s = await p.evaluate(() => ({ svg: document.getElementById("rdSvg").innerHTML, ls: localStorage.getItem("rede:pos"), vz: document.getElementById("rdVz").textContent })); conf("sem a conta, o desenho e o que ficou guardado somem", !s.svg && !s.ls && /Entre com a sua conta/.test(s.vz), s);
    conf("Rede sem erro de script", !x.erros.length, x.erros); await x.c.close(); }

  /* 2. quem não pode ver: o site nem pede as ligações */
  for (const [nome, conta, txt] of [["sem login, com o portão do site desligado", { ativo: false, logado: false, status: "", admin: false }, "Entre com a sua conta"],
    ["sem login", { ativo: true, logado: false, status: "", admin: false }, ""], ["conta esperando liberação", { ...LIB, status: "pendente" }, "não foi liberada"], ["conta bloqueada", { ...LIB, status: "bloqueado" }, "sem acesso"]]) {
    const x = await pagina(b, conta, { antes: () => localStorage.setItem("rede:pos", '{"v":2,"p":{"TNL-001":{"x":1,"y":1}},"l":{}}') }); await x.p.waitForTimeout(2500);
    const r = await x.p.evaluate(() => ({ nos: document.querySelectorAll("#rdSvg .rd-n").length, vz: (document.getElementById("rdVz") || {}).textContent || "", ls: localStorage.getItem("rede:pos"), portao: !!document.getElementById("lg-tela") }));
    conf(nome + ": não pede nem mostra a rede", !x.pedidos && !r.nos && !r.ls && r.vz.includes(txt) && r.portao === conta.ativo && !x.erros.length, { ...r, pedidos: x.pedidos, erros: x.erros }); await x.c.close(); }

  /* 3. banco fora do ar e rede vazia */
  { const x = await pagina(b, LIB, { hash: "#avalon" }); x.falha = 500; await x.p.waitForTimeout(1500); conf("sem abrir a Rede, nada é pedido", !x.pedidos, x.pedidos);
    await x.p.click("#t-rede"); await x.p.waitForFunction(() => /erro 500/.test(document.getElementById("rdSt")?.textContent || "")); x.falha = 0; await x.p.evaluate(() => document.getElementById("t-avalon").click()); await x.p.waitForTimeout(10500); await x.p.click("#t-rede"); await pronta(x.p);
    conf("erro do banco vira aviso e a rede volta depois", !x.erros.length, x.erros); await x.c.close(); }
  { const x = await pagina(b, LIB, { vazia: true }); await x.p.waitForFunction(() => /Nenhuma ligação/.test(document.getElementById("rdSt")?.textContent || "")); conf("rede vazia explica como ela se enche", await x.p.evaluate(() => /Albion Overlay/.test(document.getElementById("rdVz").textContent) && !document.getElementById("rdVz").hidden), 0); await x.c.close(); }

  { const x = await pagina(b, LIB, { hash: "#avalon", semLogin: true, antes: () => { if (!localStorage.getItem("rede:pos")) localStorage.setItem("rede:pos", '{"v":2,"p":{"TNL-001":{"x":1,"y":1}},"l":{}}'); } }); await x.p.waitForTimeout(800); await x.p.click("#t-rede");
    await x.p.waitForFunction(() => /sem resposta/.test(document.getElementById("rdSt")?.textContent || "")); const g = await x.p.evaluate(() => !!localStorage.getItem("rede:pos")); conf("login sem resposta não apaga o desenho guardado", g && !x.pedidos, [g, x.pedidos]); await x.c.close(); }

  /* 4. celular: cabe na tela, dois dedos aproximam */
  { const x = await pagina(b, LIB, { w: 390, h: 844, toque: true }), p = x.p; await pronta(p); await p.waitForTimeout(1500);
    await p.evaluate(() => document.getElementById("rdBox").scrollIntoView({ block: "center" })); await p.waitForTimeout(400); await foto(p, "4-celular");
    const larg = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); conf("cabe na largura do celular", larg[0] <= larg[1], larg);
    const cdp = await x.c.newCDPSession(p), bx = await p.locator("#rdSvg").boundingBox(), cx = bx.x + bx.width / 2, cy = bx.y + bx.height / 2, v0 = await vb(p);
    const t = (type, d) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: d == null ? [] : [{ x: cx - d, y: cy, id: 0 }, { x: cx + d, y: cy, id: 1 }] });
    await t("touchStart", 30); for (let d = 40; d <= 120; d += 10) await t("touchMove", d); await t("touchEnd"); await p.waitForTimeout(200); const v1 = await vb(p);
    conf("dois dedos aproximam no meio do gesto", v1[2] < v0[2] * .5 && Math.abs((v1[0] + v1[2] / 2) - (v0[0] + v0[2] / 2)) < v0[2] * .1, [v0, v1]); await foto(p, "5-celular-perto");
    conf("Rede no celular sem erro de script", !x.erros.length, x.erros); await x.c.close(); }

  await b.close();
  console.log(ok.map(x => "ok   " + x).join("\n")); if (falhas.length) { console.log(falhas.map(x => "FALHOU " + x).join("\n")); process.exit(1); }
  console.log(`\n${ok.length} testes da Rede passaram.`);
})().catch(e => { console.log(ok.map(x => "ok   " + x).join("\n")); console.log(falhas.map(x => "FALHOU " + x).join("\n")); console.error(e); process.exit(1); });
