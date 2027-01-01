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
    const f = await p.evaluate(() => ({ g: [0, 1, 2, 3].map(i => document.querySelectorAll(`.forma-esc .nb-skg[data-i="${i}"] .nb-skcard`).length), fx: [...document.querySelectorAll(".nb-pick .forma-fx summary b")].map(x => x.textContent), t: (document.querySelector(".nb-pick .forma-t") || {}).textContent, bt: document.querySelectorAll(".forma-fx button").length }));
    conf("metamorfo: habilidades de escolha aparecem", f.g.length === 4 && f.g[0] > 1 && f.g[1] > 1 && f.g[3] > 1, f);
    conf("metamorfo: ao lado, as quatro fixas da forma, sem escolha", f.fx.length === 4 && /Urso/.test(f.t) && f.bt === 0, f);
    const formas = await p.evaluate(() => Object.keys(SKS.i).filter(k => /SHAPESHIFTER/.test(k)).map(k => [k, (SKS.t[k] || []).filter(x => SKS.s[x]).length, formaNome("T8_" + k)]));
    conf("as 8 armas metamorfas têm a forma completa", formas.length === 8 && formas.every(x => x[1] === 4 && x[2]), formas);
    for (let i = 0; i < 4; i++) await p.evaluate(i => (document.querySelector(`.forma-esc .nb-skg[data-i="${i}"] button`) || document.body).click(), i);
    await p.evaluate(() => document.querySelectorAll(".nb-sets button")[1].click()); await esp(200);
    const cel = []; for (const w of [360, 390, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await esp(150); cel.push(await p.evaluate(() => { const q = document.querySelector(".nb-vg").getBoundingClientRect().right; return Math.max(...[...document.querySelectorAll(".nb-kg .nb-cell,.nb-kg .nb-x")].map(x => x.getBoundingClientRect().right)) - q; })); }
    conf("criar build: as casas e o X de remover ficam dentro do quadro", cel.every(x => x <= -4), cel);
    conf("Set 2: secundária travada enquanto a arma é de 2 mãos", !(await casa("Secundária")));
    await casa("Trocar no Set 2: arma"); await esp(300);
    await p.evaluate(() => { const q = document.querySelector(".nb-pick input[type=search]"); q.value = "MAIN_SWORD"; q.dispatchEvent(new Event("input")); document.querySelector(".nb-res .nb-it").click(); }); await esp(300);
    await p.evaluate(() => document.querySelector(".forma-esc .nb-skg[data-i=\"0\"] button").click());
    conf("Set 2: com arma de 1 mão a secundária abre", await casa("Secundária")); await esp(300);
    await p.evaluate(() => document.querySelectorAll(".nb-res .nb-it")[2].click()); await esp(200);
    await casa("Trocar no Set 2: elmo"); await esp(300); await p.evaluate(() => { const q = document.querySelector(".nb-pick input[type=search]"); q.value = "HEAD_PLATE_SET1"; q.dispatchEvent(new Event("input")); document.querySelector(".nb-res .nb-it").click(); document.querySelectorAll(".forma-esc .nb-skg button")[0].click(); }); await esp(200);
    await casa("Capa"); await esp(300); await p.evaluate(() => document.querySelector(".nb-res .nb-it").click()); await esp(200);
    await casa("Trocar no Set 2: botas"); await esp(300); await p.evaluate(() => document.querySelectorAll(".nb-res .nb-it")[4].click()); await esp(200); await p.evaluate(() => [...document.querySelectorAll(".nb-kg .nb-x")].find(x => /Voltar/.test(x.title) && /botas|Botas/i.test(x.parentNode.title)).click()); await esp(200);
    conf("Set 2: nenhuma casa com cadeado, e o X volta para a peça do Set 1", await p.evaluate(() => !document.querySelector(".nb-kg .nb-lock") && [...document.querySelectorAll(".nb-trocar")].map(x => x.title).sort().join("|") === "Trocar no Set 2: botas|Trocar no Set 2: peito"), await p.evaluate(() => [...document.querySelectorAll(".nb-trocar")].map(x => x.title)));
    await p.evaluate(() => { NB_CLOUD = false; [...document.querySelectorAll(".nb-form button")].find(x => /Salvar build/.test(x.textContent)).click(); }); await esp(1300);
    const s = await p.evaluate(() => { const b = nbMine()[0], v = NB_ALL.find(x => x.id === b.id), r = nbPreDeBuild(v), it = n => JSON.parse(albionLoadout(v, n, 0)).equipment.map(e => e.item.slice(3)); return { w: b.w, w2: b.w2, o: b.o, h: b.h, c: b.c, s: b.s, sk: b.sk, l1: it(0), l2: it(1), r }; });
    conf("salva a arma, a secundária e as habilidades do Set 2", s.w2 === "T8_MAIN_SWORD" && s.o[0] === "" && /^T8_OFF/.test(s.o[1]) && s.sk.w.length === 4 && s.sk.w2.join() === "HEROICSTRIKE2,MIGHTYBLOW", s);   /* o E da arma entra sozinho */
    conf("salva as outras peças trocadas, e a capa só do Set 2 não aparece no Set 1", s.h.length === 2 && /PLATE_SET1/.test(s.h[1]) && s.sk.h.length === 2 && s.sk.h[1].length === 1 && s.c[0] === "" && !!s.c[1] && s.s.length === 1 && /LEATHER/.test(s.l1.join()) && !/HEAD_PLATE|CAPE/.test(s.l1.join()) && /HEAD_PLATE/.test(s.l2.join()) && /CAPE/.test(s.l2.join()) && /SHOES_PLATE_SET1/.test(s.l2.join()), s);
    conf("copiar para o Albion: cada set leva a sua arma, e a secundária só no Set 2", s.l1[0] === "2H_SHAPESHIFTER_SET3" && !s.l1.some(x => /^OFF/.test(x)) && s.l2[0] === "MAIN_SWORD" && s.l2.some(x => /^OFF/.test(x)), [s.l1, s.l2]);
    conf("editar devolve cada peça ao seu set", s.r.sel2.w === "T8_MAIN_SWORD" && !!s.r.sel2.o && !s.r.sel.o && s.r.sk1.w.length === 4 && s.r.sk2.w.filter(Boolean).join() === "HEROICSTRIKE2,MIGHTYBLOW" && /PLATE_SET1/.test(s.r.sel2.h) && !s.r.sel.c && !!s.r.sel2.c && !s.r.sel2.s, s.r);
    const pn = () => p.evaluate(() => ({ arma: (document.querySelector("#nbBox .bcard.open .kb-slot.is-equipped .kb-lab") || {}).textContent, t: [...document.querySelectorAll("#nbBox .bcard.open .kb-slot.is-equipped")].map(x => x.title).join("|"), forma: !!document.querySelector("#nbBox .bcard.open .forma-fx") }));
    const p1 = await pn(); await p.evaluate(() => [...document.querySelectorAll("#nbBox .bcard.open .bld-seg button")].find(x => x.textContent === "Set 2").click()); await esp(400); const p2 = await pn();
    conf("build aberta: trocar para o Set 2 troca a arma, a secundária e as habilidades", /Primitivo/.test(p1.t) && p1.forma && !/secundária/.test(p1.t) && /Espada Larga/.test(p2.t) && /secundária/.test(p2.t) && !p2.forma, [p1, p2]);
    const fl = await p.evaluate(() => { nbOpen = null; const r = {}; for (const f of ["espada", "MAIN_SWORD", "2H_CLAYMORE", "metamorfo", "2H_SHAPESHIFTER_SET3", "2H_SHAPESHIFTER_SET1"]) { nbLine = [f]; nbRender(); r[f] = document.querySelectorAll("#nbBox .bcard").length; } nbLine = []; nbRender(); return r; });
    conf("filtro: acha a build pela arma do Set 1 e do Set 2, por família e por arma", JSON.stringify(Object.values(fl)) === "[1,1,0,1,1,0]", fl);
    conf("Nossas sem erro de script", !p.erros.length, p.erros); await p.context().close(); };

  /* autoria pelo login: o banco de mentira faz o papel das funções nb_* (as de verdade são testadas em supabase/testes/nb_brechas.sql) */
  const posse = async () => { const p = await abre("builds"), chave = "k".repeat(48), W = { w: "T8_MAIN_SWORD", h: ["T8_HEAD_LEATHER_SET1"] }, visto = [];
    const bd = [{ id: "minha", data: { ...W, t: "Minha", au: "Eu" }, meu: true }, { id: "alheia", data: { ...W, t: "Alheia", au: "Zé & Cia" }, meu: false }, { id: "velha", data: { ...W, t: "Velha", au: "Antigo" }, meu: false },
      { id: "comp", data: { tipo: "comp", t: "Comp", au: "Eu", k: "", min: 1, max: 1, v: [{ f: "DPS", e: "", g: "p", n: 1, b: [{ ...W, t: "x", id: "minha" }] }], p: [], o: [] }, meu: true }];
    await p.route("**/rest/v1/rpc/**", r => { const f = r.request().url().split("/rpc/")[1], a = JSON.parse(r.request().postData() || "{}"); visto.push([f, a]); let j = [];
      if (f === "login_status") j = { ativo: true, logado: true, status: "liberado", email: "eu@x.com", nome: "Eu" }; if (f === "nb_listar") j = bd; if (f === "nb_nome_autor") j = "Meu Nick"; if (f === "nb_criar") { j = "novo-1"; bd.unshift({ id: j, data: { ...a.p_data, au: "Meu Nick" }, meu: true }); }
      if (f === "nb_assumir") { const l = bd.filter(x => a.p_chaves[x.id] === chave); l.forEach(x => x.meu = true); j = l.length; }
      if (f === "nb_editar_usuario") { const b = bd.find(x => x.id === a.p_id && x.meu); if (b) b.data = a.p_data; j = !!b; }
      if (f === "nb_apagar_usuario") { const i = bd.findIndex(x => x.id === a.p_id && x.meu); if (i >= 0) bd.splice(i, 1); j = i >= 0; }
      r.fulfill({ json: j }); });
    p.on("dialog", d => d.accept());
    await p.evaluate(() => FumacaLogin.checar()); await p.evaluate(([k]) => { store.set("nb:chaves", JSON.stringify({ velha: k, sumiu: k })); nbSaveMine([{ id: "rascunho", t: "Rascunho", w: "T8_MAIN_SWORD" }]); [...document.querySelectorAll("#subTabs button")].find(x => /Nossas/.test(x.textContent)).click(); }, [chave]); await esp(1500);
    const ver = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll("#nbBox .bcard")].map(c => [c.querySelector("h4").textContent, { por: ([...c.querySelectorAll(".tag")].find(x => /^por /.test(x.textContent)) || {}).textContent, bt: [...c.querySelectorAll("button")].map(x => x.textContent).filter(x => /^(Editar|Apagar|Publicar para todos)$/.test(x)).sort().join() }])));
    const v = await ver(); const as = visto.filter(x => x[0] === "nb_assumir");
    conf("Nossas: só a build da conta tem Editar e Apagar", v.Minha.bt === "Apagar,Editar" && v.Minha.por === "por você" && v.Alheia.bt === "" && v.Alheia.por === "por Zé & Cia", v);
    conf("Nossas: a build antiga com chave neste navegador passa para a conta", v.Velha.bt === "Apagar,Editar" && as.length === 1 && JSON.stringify(as[0][1].p_chaves) === JSON.stringify({ velha: chave }), [v, as]);
    conf("Nossas: a que está só no navegador dá para publicar e apagar", v.Rascunho && v.Rascunho.bt === "Apagar,Publicar para todos", v);
    await p.evaluate(() => nbForm({ t: "Nova", sel: { w: "T8_MAIN_SWORD" } })); await esp(900);
    const au = await p.evaluate(() => document.querySelector(".nb-form .nb-autor").textContent); await p.evaluate(() => [...document.querySelectorAll(".nb-form button")].find(x => /Salvar build/.test(x.textContent)).click()); await esp(900);
    const ab = await p.evaluate(() => [nbOpen, !!document.querySelector("#nbBox .bcard.open")]);
    conf("Nossas: publicar abre a build nova, e o nome vem da conta", au === "Vai aparecer como: Meu Nick" && ab[0] === "novo-1" && ab[1], [au, ab]);
    visto.length = 0; await p.evaluate(() => { nbOpen = null; nbRender(); const c = [...document.querySelectorAll("#nbBox .bcard")].find(x => x.querySelector("h4").textContent === "Rascunho"); [...c.querySelectorAll("button")].find(x => x.textContent === "Publicar para todos").click(); }); await esp(900);
    const pb = (visto.find(x => x[0] === "nb_criar") || [])[1]; conf("Nossas: a que está só no navegador é publicada, sai do navegador e não leva campo da tela", !!pb && pb.p_data.t === "Rascunho" && !["id", "local", "votos", "wc", "nome", "meu"].some(k => k in pb.p_data) && !Object.keys(pb.p_data).some(k => k[0] === "_") && await p.evaluate(() => nbMine().length) === 0, pb);
    await p.evaluate(() => nbForm()); await esp(700); const av = await p.evaluate(async () => { const esp = m => new Promise(f => setTimeout(f, m)), e = () => !document.querySelector(".nb-form .nb-err").hidden, r = []; [...document.querySelectorAll(".nb-form button")].find(x => /Salvar build/.test(x.textContent)).click(); r.push(e());
      const n = document.querySelector(".nb-form input[type=text]"); n.value = "Com nome"; n.dispatchEvent(new Event("input", { bubbles: true })); r.push(e()); [...document.querySelectorAll(".nb-kg .nb-cell")].find(x => x.title === "Arma").click(); await esp(200); document.querySelector(".nb-res .nb-it").click(); r.push(e()); return r; });
    conf("criar build: o aviso de nome e arma some quando os dois estão lá", av.join() === "true,true,false", av);
    await p.evaluate(() => { const c = NB_ALL.find(x => x.id === "comp"); nbFormComp(c); }); await esp(900); await p.evaluate(() => [...document.querySelectorAll("button")].find(x => /Salvar alterações/.test(x.textContent)).click()); await esp(700);
    const ed = (visto.find(x => x[0] === "nb_editar_usuario") || [])[1]; conf("Nossas: editar não grava dados da conta dentro da build", !!ed && ed.p_id === "comp" && !["meu", "user_id", "cloud", "id", "votos"].some(k => k in ed.p_data), ed);
    await p.evaluate(() => { nbView = "build"; nbOpen = null; nbRender(); const c = [...document.querySelectorAll("#nbBox .bcard")].find(x => x.querySelector("h4").textContent === "Minha"); [...c.querySelectorAll("button")].find(x => x.textContent === "Apagar").click(); }); await esp(700);
    conf("Nossas: apagar tira só a escolhida", !bd.some(x => x.id === "minha") && bd.some(x => x.id === "velha") && !(await ver()).Minha, bd.map(x => x.id)); conf("Nossas com login sem erro de script", !p.erros.length, p.erros); await p.context().close(); };

  const filtro = async () => { const p = await abre("builds"); const r = await p.evaluate(async () => { const esp = ms => new Promise(f => setTimeout(f, ms)), h = document.getElementById("bWeapons"); for (let i = 0; i < 60 && !h.querySelector(".msel-g"); i++) await esp(100);
      const o = {}; h.querySelector(".msel-b").click(); const g = [...h.querySelectorAll(".msel-g")].find(x => x.querySelectorAll(".msel-gs input").length > 3), fam = g.querySelector(".msel-gt input"), subs = [...g.querySelectorAll(".msel-gs input")];
      o.fechada = g.querySelector(".msel-gs").hidden; g.querySelector(".msel-gb").click(); o.abriu = !g.querySelector(".msel-gs").hidden;
      fam.click(); o.familia = subs.every(x => x.checked) && h.value; subs[0].click(); o.menosUma = !subs[0].checked && subs.slice(1).every(x => x.checked) && !fam.checked && fam.indeterminate; subs[0].click(); o.volta = h.value === o.familia;
      fam.click(); o.limpo = h.value === ""; subs[1].click(); const cod = h.value; h.querySelector(".msel-f .btn").click(); await esp(300); o.uma = bLine.join(); o.so = [...document.querySelectorAll("#bList .bcard")].length > 0 && GB.filter(b => armaBate(bLine, armasDe(b))).every(b => b.wc === cod);
      const h2 = document.getElementById("bWeapons"); h2.querySelector(".msel-b").click(); const q = h2.querySelector(".msel-q"); q.value = "queda santa"; q.dispatchEvent(new Event("input")); o.busca = [...h2.querySelectorAll(".msel-gs:not([hidden]) .msel-o:not([hidden]) .msel-t")].map(x => x.textContent).join(); return o; });
    conf("filtro em dois níveis: família marca todas, tirar uma deixa as outras, e volta", r.fechada && r.abriu && !!r.familia && r.menosUma && r.volta && r.limpo, r);
    conf("filtro: uma arma só mostra só ela", !!r.uma && !/,/.test(r.uma) && r.so, r); conf("filtro: a busca acha a arma dentro da família", /^Queda Santa$/i.test(r.busca), r.busca);
    conf("Da comunidade sem erro de script", !p.erros.length, p.erros); await p.context().close(); };

  /* Pedro 30/12: pesquisar a arma e clicar no resultado fechava o filtro sem aplicar (o change do campo de busca subia para o host). */
  const filtroBusca = async () => { const p = await abre("builds"); const h = p.locator("#bWeapons");
    for (let i = 0; i < 60 && !(await h.locator(".msel-g").count()); i++) await esp(100);
    await h.locator(".msel-b").click(); await esp(200);
    await h.locator(".msel-q").fill("sussurrante"); await esp(350);
    const vis = await p.evaluate(() => [...document.querySelectorAll("#bWeapons .msel-o")].filter(x => x.getClientRects().length && !x.closest("[hidden]")).map(x => x.textContent.trim()));
    await h.locator(".msel-o", { hasText: "Sussurrante" }).click(); await esp(300);
    await h.locator(".msel-f .btn").click(); await esp(600);
    const r = await p.evaluate(() => ({ linha: bLine.slice(), valor: document.getElementById("bWeapons").value, resumo: document.querySelector("#bWeapons .msel-v").textContent, cards: document.querySelectorAll("#bList .bcard").length, esperado: GB.filter(b => armaBate(bLine, armasDe(b))).length, aberto: !document.querySelector("#bWeapons .msel-p").hidden }));
    conf("filtro: pesquisar e clicar no resultado aplica a arma", vis.some(x => /Sussurrante/.test(x)) && r.linha.length === 1 && r.linha[0] === "2H_LONGBOW_UNDEAD" && r.valor === r.linha[0] && /^Arco Sussurrante/.test(r.resumo) && !r.aberto && r.cards > 0 && r.cards === r.esperado, { vis, r });
    conf("filtro com busca sem erro de script", !p.erros.length, p.erros); await p.context().close(); };

  const zvz = async () => { const p = await abre("zvz", true, 200); await p.evaluate(() => document.querySelector("#zList .bc-tog").click()); await esp(500); await p.evaluate(() => document.querySelector("#zList .zc-builds .bcard .bc-tog").click()); await esp(900);
    const r = await p.evaluate(() => { const c = document.querySelector("#zList .bcard.open"), t = c.innerText; return { aviso: (document.getElementById("zParado") || {}).textContent, copiar: /Copiar para o Albion/.test(t), pecas: c.querySelectorAll(".kb-slot.is-equipped").length, skills: c.querySelectorAll(".kx-sk-i").length, sobra: /overcharge|Cidade|Qualidade|Item power|IP médio/i.test(t) || !!c.querySelector(".bld-cost,.ip-badge,.kx-side") || !!document.querySelector("#p-zvz .bld-geral"), larg: document.documentElement.scrollWidth, fora: [...document.querySelectorAll("#p-zvz *")].filter(x => { const r = x.getBoundingClientRect(); return r.width && r.right > 387; }).length }; });
    conf("ZvZ: a build aberta tem só peças, habilidades e copiar", r.copiar && r.pecas > 5 && r.skills > 0 && !r.sobra, r); conf("ZvZ: avisa quando os dados estão parados", /há 8 dias/.test(r.aviso || ""), r.aviso);
    conf("ZvZ no celular não passa da largura da tela", r.larg <= 386 && !r.fora, r); conf("ZvZ sem erro de script", !p.erros.length, p.erros); await p.context().close();
    const n = await abre("zvz", false, 3); conf("ZvZ em dia não mostra aviso", await n.evaluate(() => !!document.querySelector("#zList .zcard") && !document.getElementById("zParado"))); await n.context().close(); };

  /* o E é fixo de cada arma: vem marcado ao importar, escolher, trocar no Set 2 e nas builds salvas sem ele */
  const eSempre = async () => { const p = await abre("builds"), ico = q => p.evaluate(q => [...document.querySelectorAll(q)].map(x => (x.getAttribute("src") || "").split("/").pop().replace(".png", "")), q);
    await p.evaluate(() => { nbSaveMine([{ id: "velha", t: "Velha", w: "T8_MAIN_SWORD", w2: "T8_2H_BOW", h: ["T8_HEAD_LEATHER_SET1"] }]); [...document.querySelectorAll("#subTabs button")].find(x => /Nossas/.test(x.textContent)).click(); }); await esp(900);
    await p.evaluate(() => skLoad()); const E = await p.evaluate(() => ({ esp: armaE("T8_MAIN_SWORD"), arco: armaE("T8_2H_BOW"), todas: Object.keys(SKS.i).filter(k => /^(MAIN|2H)_/.test(k) && !/_TOOL_/.test(k)).every(k => armaE("T8_" + k)) }));
    const ds = await p.evaluate(() => { const F = (s, id, ip) => { const c = skConta(idInfo(id).c, ip); return SKS.s[s][1].replace(/\{(\w)([\d.]+)\}/g, (_, k, b) => c[k](+b).toFixed(k === "t" || k === "m" ? 2 : 0)); };
      return { ruins: Object.keys(SKS.s).filter(k => ["en", "pt"].some(() => /…|\.\.\.|None|[${}[\]?]{1}\w*\}|[${}]|(^|[^\w])-\d|0,\d+ da sua Energia|(Acima|Abaixo|abaixo) de 0,|\d{4,}%/.test(spellDesc(k)))), n: Object.keys(SKS.s).length,
        /* valores conferidos em outra fonte (allthingsalbion.com), com a peça no IP indicado */
        certos: [["DEADLYSHOT", "T8_2H_BOW", 1100, /causando 252 de dano.*\n.*em 9 por 5 s/], ["SWORD_SPIN", "T4_MAIN_SWORD", 700, /causando 96 de dano/], ["SWORD_SPIN", "T8_MAIN_SWORD", 1100, /causando 132 de dano/], ["CONCUSSIVEBLOW_MULTI_1", "T8_2H_QUARTERSTAFF", 1100, /causando 281 de dano[^]*por 2.31/],
          ["PULSINGHEAL", "T8_MAIN_HOLYSTAFF", 1100, /restaurando 189 de Vida[^]*321 de dano[^]*482 de dano[^]*12.58/], ["DEFENSIVESLAM", "T8_MAIN_MACE", 1100, /causando 172 de dano[^]*dano em 43 /], ["ENERGYSHIELD2", "T8_HEAD_CLOTH_SET1", 1100, /Armadura em 105 [^]*Mágica em 28 [^]*42 de Energia/], ["EMERGENCY_SHIELD", "T8_HEAD_CLOTH_HELL", 1100, /788 \| 526/],
          ["FLAMESHIELD", "T4_ARMOR_LEATHER_SET1", 700, /dano em 61 /], ["FLAMESHIELD", "T8_ARMOR_LEATHER_SET1", 1599, /dano em 80 /], ["PASSIVE_MAXLOAD_SHOES", "T8_SHOES_CLOTH_SET1", 1100, /em 59 kgs/]].filter(([s, id, ip, re]) => !re.test(F(s, id, ip))).map(x => x[0] + " " + F(x[0], x[1], x[2])) }; });
    conf("descrições das habilidades sem marca nem buraco", !ds.ruins.length && ds.n > 500, ds.ruins); conf("números das habilidades batem com os da outra fonte", !ds.certos.length, ds.certos);
    const tv = await p.evaluate(async () => { const esp = m => new Promise(f => setTimeout(f, m)); await nbForm(); await esp(500); [...document.querySelectorAll(".nb-kg .nb-cell")].find(e => e.title === "Arma").click(); const q = document.querySelector(".nb-pick input[type=search]"); q.value = "2H_BOW"; q.dispatchEvent(new Event("input")); document.querySelector(".nb-res .nb-it").click(); await esp(200);
      const le = () => { const c = [...document.querySelectorAll(".nb-skcard")].find(x => /Tiro Letal/.test(x.textContent)); return [/causando (\d+)/.exec(c.textContent)[1], /IP (\d+)/.exec(document.querySelector(".nb-base").textContent)[1]].join(" "); }, tier = n => [...document.querySelectorAll(".nb-tvt button")].find(x => x.textContent.trim() === "T" + n).click();
      const r = [le()]; tier(4); r.push(le()); document.querySelectorAll(".nb-tv .ep-d")[2].click(); r.push(le()); const qp = document.querySelector(".nb-qa .qp button:last-of-type"); qp.click(); r.push(le()); return r; });
    conf("o dano da habilidade muda com o tier, o encanto e a qualidade da peça", tv.join() === "252 1100,178 700,212 900,231 1000", tv);
    const fi = await p.evaluate(() => { const ex = IS_EXAMPLE, a = skIP("T8_2H_BOW", 1); IS_EXAMPLE = false; const b = skIP("T8_2H_BOW", 1); IS_EXAMPLE = ex; return [ex, a.ip, a.ficha, b.ip > 1100, b.ficha === b.ip - 1100]; });
    conf("sem ficha própria os valores saem sem especialização; com ela, somam o bônus", JSON.stringify(fi) === "[true,1100,0,true,true]", fi);
    const en = await p.evaluate(() => { const s = () => [...document.querySelectorAll(".nb-ph select")].slice(0, 2).map(x => x.value).join("."), a = s(); [...document.querySelectorAll(".nb-qr")].find(x => /Arco/.test(x.textContent)).querySelectorAll(".ep-d")[3].click(); const b = s(); document.querySelector(".nb-res .nb-it").click(); return [a, b, (document.querySelector('.nb-kg .nb-cell[title="Arma"] img') || {}).src]; });
    conf("encanto trocado no quadro da esquerda vale também para a busca de peças", en[0] === "4.2" && en[1] === "4.3" && /T4_2H_BOW@3/.test(en[2]), en);
    const sd = await p.evaluate(() => { const q = document.querySelector(".nb-pick input[type=search]"); q.value = "IRONGAUNTLETS_HELL"; q.dispatchEvent(new Event("input")); document.querySelector(".nb-res .nb-it").click(); return [...document.querySelectorAll(".forma-esc .nb-skcard small")].filter(x => !x.textContent.trim()).length + "|" + document.querySelector(".nb-ske small").textContent; });
    conf("habilidade que o jogo não descreve avisa, em vez de ficar em branco", /^0\|O jogo não traz/.test(sd), sd);
    conf("todas as armas têm o seu E", E.todas && E.esp && E.arco, E);
    const v = await p.evaluate(() => { const b = nbMine()[0]; return [bSkills(b, "w"), bSkills(b, "w2")]; }); conf("build salva sem o E mostra o E nos dois sets", v[0][2] === E.esp && v[1][2] === E.arco, v);
    const cs = await p.evaluate(() => { const d = document.createElement("div"); const b = { ...nbMine()[0] }; d.append(kbPanel(b)); return [...d.querySelectorAll(".kb-spi")].length; }); conf("build aberta desenha o E", cs === 1, cs);
    await p.evaluate(() => nbForm(nbParseAlbion(JSON.stringify({ name: "Do jogo", equipment: [{ item: "T8_MAIN_SWORD" }, { item: "T8_HEAD_LEATHER_SET1" }] })))); await esp(1000);
    conf("importar do Albion já marca o E, sem abrir a arma", (await ico(".nb-kg .nb-cell[title=Arma] .kx-sm")).includes(E.esp), await ico(".nb-kg .kx-sm"));
    await p.evaluate(() => document.querySelectorAll(".nb-sets button")[1].click()); await esp(200);
    await p.evaluate(() => document.querySelector('.nb-kg .nb-cell[title="Trocar no Set 2: arma"]').click()); await esp(300);
    await p.evaluate(() => { const q = document.querySelector(".nb-pick input[type=search]"); q.value = "2H_BOW"; q.dispatchEvent(new Event("input")); document.querySelector(".nb-res .nb-it").click(); }); await esp(300);
    const s2 = await p.evaluate(() => ({ on: [0, 1, 2, 3].map(i => document.querySelectorAll(`.forma-esc .nb-skg[data-i="${i}"] .nb-skcard.on`).length), ordem: [...document.querySelectorAll(".forma-esc .nb-skg")].map(x => x.dataset.i + x.querySelector(".nb-skl").textContent[0]).join() }));
    conf("trocar a arma do Set 2 já marca só o E dela, na ordem Q, W, E e passiva", JSON.stringify(s2.on) === "[0,0,1,0]" && s2.ordem === "0Q,1W,2E,3P", s2);
    await p.evaluate(() => { NB_CLOUD = false; [...document.querySelectorAll("#nbBox .nb-new")].pop().click(); }); await esp(500);
    const g = await p.evaluate(() => { const b = nbMine()[0]; return { w: b.w, w2: b.w2, sk: b.sk }; }); conf("salvar guarda o E dos dois sets", g.sk && g.sk.w.includes(E.esp) && g.sk.w2.length === 1 && /BOW/.test(g.w2), g);
    await p.evaluate(() => nbForm(nbPreDeBuild({ id: "velha", t: "Velha", w: "T8_MAIN_SWORD", w2: "T8_2H_BOW" }))); await esp(700);
    conf("editar build antiga sem o E já mostra o E", (await ico(".nb-kg .nb-cell[title=Arma] .kx-sm")).includes(E.esp), await ico(".nb-kg .kx-sm"));
    const sg = await p.evaluate(async () => { await pvSkLoad(); return pvSugSkills({}, "w", "T8_MAIN_SWORD"); }); conf("PvP e ZvZ mostram o E da arma", sg && sg[2] === E.esp, sg);
    conf("E sempre marcado, sem erro de script", !p.erros.length, p.erros); await p.context().close(); };

  /* swap (Set 2) em Nossas: a faixa mostra só o que muda, com as skills; build sem swap fica como era */
  const swap = async () => { for (const cel of [false, true]) { const p = await abre("builds", cel), onde = cel ? "celular" : "computador";
    await p.evaluate(() => { const base = { w: "T8_MAIN_NATURESTAFF_AVALON", o: ["T8_OFF_HORN_KEEPER"], h: ["T8_HEAD_LEATHER_UNDEAD"], ks: ["bau"], sk: { w: ["SOUL_LINK"], h: [["ARMOR_CD_RESET", "PASSIVE_CD_REDUCTION"]] } };
      nbSaveMine([{ ...base, id: "sem", t: "Sem swap" }, { ...base, id: "com", t: "Com swap", w2: "T8_2H_HOLYSTAFF_UNDEAD", sk: { ...base.sk, w2: ["GENEROUSHEAL", "HEALINGBEAM", "CELESTIAL_SPHERE", "PASSIVE_HOLY_ASCENDED"] } },
        { ...base, id: "elmo", t: "Swap de elmo", h: ["T8_HEAD_LEATHER_UNDEAD", "T8_HEAD_CLOTH_SET1"], c: ["", "T8_CAPEITEM_MORGANA"], sk: { ...base.sk, h: [["ARMOR_CD_RESET", "PASSIVE_CD_REDUCTION"], ["ENERGYSHIELD2", "PASSIVE_INCREASED_DAMAGE"]] } },
        { id: "comp", tipo: "comp", t: "Comp", ks: ["bau"], v: [{ f: "Healer", e: "", g: "p", n: 1, b: [{ ...base, id: "com", t: "Com swap" }] }] }]);
      [...document.querySelectorAll("#subTabs button")].find(x => /Nossas/.test(x.textContent)).click(); }); await esp(900); await p.evaluate(() => skLoad());
    const ver = id => p.evaluate(async id => { nbView = "build"; nbOpen = id; nbRender(); await new Promise(f => setTimeout(f, 400)); const c = document.querySelector("#nbBox .bcard.open"), x = c.querySelector(".kb-swapbox"), t = c.querySelector(".tag.swap");
      return { tag: t && t.textContent, pecas: x && [...x.querySelectorAll(".kb-swt")].map(e => e.innerText.replace(/\n/g, ": ")), sk: x && [...x.querySelectorAll(".kb-sws li")].map(e => e.querySelector("small").textContent + " " + e.querySelector("span").textContent), nota: !!x && !!x.querySelector(".kb-swn"), larg: document.documentElement.scrollWidth }; }, id);
    const c = await ver("com"), e = await ver("elmo"), s = await ver("sem");
    conf(`swap no ${onde}: a faixa traz a arma, as quatro habilidades e avisa que a secundária sai`, c.tag === "Swap: Cajado da Redenção" && c.pecas.join() === "Arma: Cajado da Redenção" && c.sk.length === 4 && /^Q /.test(c.sk[0]) && /^Passiva /.test(c.sk[3]) && c.nota, c);
    conf(`swap no ${onde}: elmo com as habilidades dele e capa que só existe no swap`, e.tag === "Swap: Elmo e capa" && e.pecas.length === 2 && e.sk.length === 2 && /^D /.test(e.sk[0]) && !e.nota, e);
    conf(`swap no ${onde}: build sem swap não muda`, !s.tag && !s.pecas, s); if (cel) conf("swap no celular não passa da largura da tela", c.larg <= 386 && e.larg <= 386, [c.larg, e.larg]);
    const st2 = await p.evaluate(async () => { nbOpen = "com"; nbRender(); await new Promise(f => setTimeout(f, 300)); [...document.querySelectorAll("#nbBox .bcard.open .bld-seg button")].find(x => x.textContent === "Set 2").click(); await new Promise(f => setTimeout(f, 300)); return !!document.querySelector("#nbBox .kb-swapbox"); });
    conf(`swap no ${onde}: com o Set 2 aberto o quadro já mostra as peças, sem faixa repetida`, st2 === false);
    const cp = await p.evaluate(async () => { nbView = "comp"; nbOpen = "comp"; nbSubBuild = null; nbRender(); await new Promise(f => setTimeout(f, 300)); const t = !!document.querySelector("#nbBox .nb-cp-b .tag.swap"); nbSubBuild = { c: "comp", m: "com" }; nbRender(); await new Promise(f => setTimeout(f, 400)); return [t, document.querySelectorAll("#nbBox .kb-sws li").length, nbJson(NB_ALL.find(x => x.id === "com")).includes("_swap")]; });
    conf(`swap no ${onde}: dentro da composição também aparece, com as habilidades, e nada da tela é salvo`, JSON.stringify(cp) === "[true,4,false]", cp);
    conf(`swap no ${onde} sem erro de script`, !p.erros.length, p.erros); await p.context().close(); } };

  const pvp = async () => { const p = await abre("pvp", true); await p.evaluate(() => document.querySelector("#pvList .bcard .bc-tog").click()); await esp(1500); const l = await p.evaluate(() => document.documentElement.scrollWidth); conf("PvP no celular não passa da largura da tela", l <= 386, l); await p.context().close(); };
  await Promise.all([nossas(), posse(), filtro(), filtroBusca(), zvz(), pvp(), eSempre(), swap()].map((x, i) => x.catch(e => falhas.push(["Nossas", "Nossas com login", "filtro", "filtro com busca", "ZvZ", "PvP", "E da arma", "swap"][i] + " parou: " + e.message))));
  await b.close(); ok.forEach(x => console.log("ok   " + x)); falhas.forEach(x => console.log("FALHA " + x)); console.log(`\n${ok.length} testes de builds passaram${falhas.length ? ", " + falhas.length + " falharam" : ""}.`); process.exit(falhas.length ? 1 : 0);
})();
