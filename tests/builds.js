/* Builds: metamorfo com as habilidades da forma, arma diferente no Set 2, filtro por arma em dois níveis, ZvZ simples e aviso de dados parados.
   Uso: python3 -m http.server 8766 (na raiz do site) e, em outro terminal, node tests/builds.js */
const { chromium } = require("playwright"), { simular } = require("./simular.js");
const BASE = process.env.SITE || "http://127.0.0.1:8766/", esp = ms => new Promise(f => setTimeout(f, ms));
const falhas = [], ok = [], conf = (n, c, i) => { (c ? ok : falhas).push(n + (c ? "" : " → " + JSON.stringify(i))); };
(async () => {
  const b = await chromium.launch();
  const abre = async (hash, cel, zvz) => { const c = await b.newContext(cel ? { viewport: { width: 386, height: 760 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 1000 } }), p = await c.newPage();
    p.erros = []; p.on("pageerror", e => p.erros.push(e.message)); await simular(p);
    if (zvz) await p.route("**/data/zvz.json*", async r => { const d = JSON.parse(require("fs").readFileSync(__dirname + "/../data/zvz.json", "utf8")); d.atualizado = new Date(Date.now() - zvz * 36e5).toISOString().slice(0, 16) + "Z"; r.fulfill({ json: d }); });
    await p.goto(BASE + "#" + hash); await esp(2800); return p; };

  const nossas = async () => { const p = await abre("builds");
    await p.evaluate(() => { nbSaveMine([]); [...document.querySelectorAll("#subTabs button")].find(x => /Nossas/.test(x.textContent)).click(); }); await esp(900);
    await p.evaluate(() => nbForm({ t: "Teste", sel: { w: "T8_2H_SHAPESHIFTER_SET3", h: "T8_HEAD_LEATHER_SET1", a: "T8_ARMOR_CLOTH_SET1", s: "T8_SHOES_PLATE_SET1" } })); await esp(1300);
    const casa = t => p.evaluate(t => { const x = [...document.querySelectorAll(".nb-kg .nb-cell")].find(e => e.title === t && !e.disabled); if (x) x.click(); return !!x; }, t);
    await casa("Arma"); await esp(500);
    const f = await p.evaluate(() => ({ g: [...document.querySelectorAll(".forma-esc .nb-skg")].map(x => x.querySelectorAll("button").length), fx: [...document.querySelectorAll(".nb-pick .forma-fx summary b")].map(x => x.textContent), t: (document.querySelector(".nb-pick .forma-t") || {}).textContent, bt: document.querySelectorAll(".forma-fx button").length }));
    conf("metamorfo: habilidades de escolha aparecem", f.g.length === 4 && f.g[0] > 1 && f.g[1] > 1 && f.g[3] > 1, f);
    conf("metamorfo: ao lado, as quatro fixas da forma, sem escolha", f.fx.length === 4 && /Urso/.test(f.t) && f.bt === 0, f);
    const formas = await p.evaluate(() => Object.keys(SKS.i).filter(k => /SHAPESHIFTER/.test(k)).map(k => [k, (SKS.t[k] || []).filter(x => SKS.s[x]).length, formaNome("T8_" + k)]));
    conf("as 8 armas metamorfas têm a forma completa", formas.length === 8 && formas.every(x => x[1] === 4 && x[2]), formas);
    for (let i = 0; i < 4; i++) await p.evaluate(i => document.querySelectorAll(".forma-esc .nb-skg")[i].querySelector("button").click(), i);
    await p.evaluate(() => document.querySelectorAll(".nb-sets button")[1].click()); await esp(200);
    const cel = []; for (const w of [360, 390, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await esp(150); cel.push(await p.evaluate(() => { const q = document.querySelector(".nb-vg").getBoundingClientRect().right; return Math.max(...[...document.querySelectorAll(".nb-kg .nb-cell,.nb-kg .nb-x")].map(x => x.getBoundingClientRect().right)) - q; })); }
    conf("criar build: as casas e o X de remover ficam dentro do quadro", cel.every(x => x <= -4), cel);
    if (!await p.evaluate(() => SET2_ARMA)) { conf("Set 2: arma igual à do Set 1 enquanto a troca não é liberada", !(await casa("Escolher outra arma para o Set 2"))); conf("Nossas sem erro de script", !p.erros.length, p.erros); return p.context().close(); }
    conf("Set 2: secundária travada enquanto a arma é de 2 mãos", !(await casa("Secundária")));
    await casa("Escolher outra arma para o Set 2"); await esp(300);
    await p.evaluate(() => { const q = document.querySelector(".nb-pick input[type=search]"); q.value = "MAIN_SWORD"; q.dispatchEvent(new Event("input")); document.querySelector(".nb-res .nb-it").click(); }); await esp(300);
    await p.evaluate(() => document.querySelector(".forma-esc .nb-skg button").click());
    conf("Set 2: com arma de 1 mão a secundária abre", await casa("Secundária")); await esp(300);
    await p.evaluate(() => document.querySelectorAll(".nb-res .nb-it")[2].click()); await esp(200);
    await p.evaluate(() => { NB_CLOUD = false; [...document.querySelectorAll(".nb-form button")].find(x => /Salvar build/.test(x.textContent)).click(); }); await esp(1300);
    const s = await p.evaluate(() => { const b = nbMine()[0], v = NB_ALL.find(x => x.id === b.id), r = nbPreDeBuild(v), it = n => JSON.parse(albionLoadout(v, n, 0)).equipment.map(e => e.item.slice(3)); return { w: b.w, w2: b.w2, o: b.o, sk: b.sk, l1: it(0), l2: it(1), r }; });
    conf("salva a arma, a secundária e as habilidades do Set 2", s.w2 === "T8_MAIN_SWORD" && s.o.length === 1 && s.sk.w.length === 4 && s.sk.w2.length === 1, s);
    conf("copiar para o Albion: cada set leva a sua arma, e a secundária só no Set 2", s.l1[0] === "2H_SHAPESHIFTER_SET3" && !s.l1.some(x => /^OFF/.test(x)) && s.l2[0] === "MAIN_SWORD" && s.l2.some(x => /^OFF/.test(x)), [s.l1, s.l2]);
    conf("editar devolve cada peça ao seu set", s.r.sel2.w === "T8_MAIN_SWORD" && !!s.r.sel2.o && !s.r.sel.o && s.r.sk1.w.length === 4 && s.r.sk2.w.length === 1, s.r);
    const pn = () => p.evaluate(() => ({ arma: (document.querySelector("#nbBox .bcard.open .kb-slot.is-equipped .kb-lab") || {}).textContent, t: [...document.querySelectorAll("#nbBox .bcard.open .kb-slot.is-equipped")].map(x => x.title).join("|"), forma: !!document.querySelector("#nbBox .bcard.open .forma-fx") }));
    const p1 = await pn(); await p.evaluate(() => [...document.querySelectorAll("#nbBox .bcard.open .bld-seg button")].find(x => x.textContent === "Set 2").click()); await esp(400); const p2 = await pn();
    conf("build aberta: trocar para o Set 2 troca a arma, a secundária e as habilidades", /Primitivo/.test(p1.t) && p1.forma && !/secundária/.test(p1.t) && /Espada Larga/.test(p2.t) && /secundária/.test(p2.t) && !p2.forma, [p1, p2]);
    const fl = await p.evaluate(() => { nbOpen = null; const r = {}; for (const f of ["espada", "MAIN_SWORD", "2H_CLAYMORE", "metamorfo", "2H_SHAPESHIFTER_SET3", "2H_SHAPESHIFTER_SET1"]) { nbLine = [f]; nbRender(); r[f] = document.querySelectorAll("#nbBox .bcard").length; } nbLine = []; nbRender(); return r; });
    conf("filtro: acha a build pela arma do Set 1 e do Set 2, por família e por arma", JSON.stringify(Object.values(fl)) === "[1,1,0,1,1,0]", fl);
    conf("Nossas sem erro de script", !p.erros.length, p.erros); await p.context().close(); };

  const filtro = async () => { const p = await abre("builds"); if (!await p.evaluate(() => SET2_ARMA)) { conf("filtro por família funciona", await p.evaluate(() => { bLine = ["espada"]; renderBuilds(); const l = GB.filter(b => armaBate(bLine, armasDe(b))); return l.length > 0 && l.every(b => b.l === "espada") && document.querySelectorAll("#bList .bcard").length > 0; }) && !p.erros.length, p.erros); return p.context().close(); } const r = await p.evaluate(async () => { const esp = ms => new Promise(f => setTimeout(f, ms)), h = document.getElementById("bWeapons"); for (let i = 0; i < 60 && !h.querySelector(".msel-g"); i++) await esp(100);
      const o = {}; h.querySelector(".msel-b").click(); const g = [...h.querySelectorAll(".msel-g")].find(x => x.querySelectorAll(".msel-gs input").length > 3), fam = g.querySelector(".msel-gt input"), subs = [...g.querySelectorAll(".msel-gs input")];
      o.fechada = g.querySelector(".msel-gs").hidden; g.querySelector(".msel-gb").click(); o.abriu = !g.querySelector(".msel-gs").hidden;
      fam.click(); o.familia = subs.every(x => x.checked) && h.value; subs[0].click(); o.menosUma = !subs[0].checked && subs.slice(1).every(x => x.checked) && !fam.checked && fam.indeterminate; subs[0].click(); o.volta = h.value === o.familia;
      fam.click(); o.limpo = h.value === ""; subs[1].click(); const cod = h.value; h.querySelector(".msel-f .btn").click(); await esp(300); o.uma = bLine.join(); o.so = [...document.querySelectorAll("#bList .bcard")].length > 0 && GB.filter(b => armaBate(bLine, armasDe(b))).every(b => b.wc === cod);
      const h2 = document.getElementById("bWeapons"); h2.querySelector(".msel-b").click(); const q = h2.querySelector(".msel-q"); q.value = "queda santa"; q.dispatchEvent(new Event("input")); o.busca = [...h2.querySelectorAll(".msel-gs:not([hidden]) .msel-o:not([hidden]) .msel-t")].map(x => x.textContent).join(); return o; });
    conf("filtro em dois níveis: família marca todas, tirar uma deixa as outras, e volta", r.fechada && r.abriu && !!r.familia && r.menosUma && r.volta && r.limpo, r);
    conf("filtro: uma arma só mostra só ela", !!r.uma && !/,/.test(r.uma) && r.so, r); conf("filtro: a busca acha a arma dentro da família", /^Queda Santa$/i.test(r.busca), r.busca);
    conf("Da comunidade sem erro de script", !p.erros.length, p.erros); await p.context().close(); };

  const zvz = async () => { const p = await abre("zvz", true, 200); await p.evaluate(() => document.querySelector("#zList .bc-tog").click()); await esp(500); await p.evaluate(() => document.querySelector("#zList .zc-builds .bcard .bc-tog").click()); await esp(900);
    const r = await p.evaluate(() => { const c = document.querySelector("#zList .bcard.open"), t = c.innerText; return { aviso: (document.getElementById("zParado") || {}).textContent, copiar: /Copiar para o Albion/.test(t), pecas: c.querySelectorAll(".kb-slot.is-equipped").length, skills: c.querySelectorAll(".kx-sk-i").length, sobra: /overcharge|Cidade|Qualidade|Item power|IP médio/i.test(t) || !!c.querySelector(".bld-cost,.ip-badge,.kx-side") || !!document.querySelector("#p-zvz .bld-geral"), larg: document.documentElement.scrollWidth, fora: [...document.querySelectorAll("#p-zvz *")].filter(x => { const r = x.getBoundingClientRect(); return r.width && r.right > 387; }).length }; });
    conf("ZvZ: a build aberta tem só peças, habilidades e copiar", r.copiar && r.pecas > 5 && r.skills > 0 && !r.sobra, r); conf("ZvZ: avisa quando os dados estão parados", /há 8 dias/.test(r.aviso || ""), r.aviso);
    conf("ZvZ no celular não passa da largura da tela", r.larg <= 386 && !r.fora, r); conf("ZvZ sem erro de script", !p.erros.length, p.erros); await p.context().close();
    const n = await abre("zvz", false, 3); conf("ZvZ em dia não mostra aviso", await n.evaluate(() => !!document.querySelector("#zList .zcard") && !document.getElementById("zParado"))); await n.context().close(); };

  const pvp = async () => { const p = await abre("pvp", true); await p.evaluate(() => document.querySelector("#pvList .bcard .bc-tog").click()); await esp(1500); const l = await p.evaluate(() => document.documentElement.scrollWidth); conf("PvP no celular não passa da largura da tela", l <= 386, l); await p.context().close(); };
  await Promise.all([nossas(), filtro(), zvz(), pvp()].map((x, i) => x.catch(e => falhas.push(["Nossas", "filtro", "ZvZ", "PvP"][i] + " parou: " + e.message))));
  await b.close(); ok.forEach(x => console.log("ok   " + x)); falhas.forEach(x => console.log("FALHA " + x)); console.log(`\n${ok.length} testes de builds passaram${falhas.length ? ", " + falhas.length + " falharam" : ""}.`); process.exit(falhas.length ? 1 : 0);
})();
