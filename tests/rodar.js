/* Testes do Balcão: abre o site com preços simulados (nada sai para a internet) e confere as contas que já deram erro.
   Uso: python3 -m http.server 8766 (na raiz do site) e, em outro terminal, node tests/rodar.js
   Sai com código 1 se algum teste falhar. Roda no GitHub a cada envio (.github/workflows/testes.yml). */
const { chromium } = require("playwright");
const BASE = process.env.SITE || "http://127.0.0.1:8766/";
const falhas = [], ok = [];
const conf = (nome, cond, info) => { (cond ? ok : falhas).push(nome + (cond ? "" : " → " + JSON.stringify(info))); };

/* preços simulados: cada item tem um preço que depende do id e da cidade, sempre o mesmo */
function precoBase(id) { const t = +id[1] || 4, e = +(id.split("@")[1] || 0);
  if (/_ORE|_FIBER|_HIDE|_WOOD|_ROCK/.test(id)) return 30 * Math.pow(2.1, t) * (1 + e);
  if (/METALBAR|CLOTH|LEATHER|PLANKS|STONEBLOCK/.test(id)) return 110 * Math.pow(2.1, t) * (1 + e);
  if (/ALCHEMY_RARE/.test(id)) return 5000 * t;
  return (1800 + (id.length * 137) % 1600) * Math.pow(2.1, t) * (1 + e * 1.2); }
const agora = () => new Date(Date.now() - 2 * 3600e3).toISOString().slice(0, 19);
async function simular(p) {
  /* ícones de skill do patch notes: imagem mínima, para o teste não depender do render do jogo */
  await p.route("https://render.albiononline.com/v1/spell/**", r => r.fulfill({ contentType: "image/png",
    body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==", "base64") }));
  await p.route(/^https:\/\/(?!127\.0\.0\.1).*\.(png|jpg|webp|woff2?|css)(\?.*)?$/, r => r.abort());
  await p.route("https://cdn.jsdelivr.net/**", r => r.abort());
  await p.route("https://albionmarket.gg/**", r => r.abort());
  await p.route("**/rest/v1/**", r => r.fulfill({ json: [] }));
  await p.route("**/api/v2/stats/**", route => { const u = decodeURIComponent(route.request().url());
    if (u.includes("gold")) return route.fulfill({ json: [{ price: 8300, timestamp: "2026-10-28T00:00:00" }] });
    if (u.includes("festivities")) { const tk = d => String(BigInt(d.getTime() + 62135596800000) * 10000n);
      return route.fulfill({ json: { Events: [
        { Kind: 2, UniqueName: "COMMON_ARCANESTAFF", StartTime: tk(new Date(Date.now() - 3600e3)), EndTime: tk(new Date(Date.now() + 8 * 3600e3)) },
        { Kind: 2, UniqueName: "COMMON_PLATE_ARMOR", StartTime: tk(new Date(Date.now() - 3600e3)), EndTime: tk(new Date(Date.now() + 8 * 3600e3)) },
        { Kind: 0, UniqueName: "HALLOWEEN2026", StartTime: tk(new Date(Date.now() - 864e5)), EndTime: tk(new Date(Date.now() + 9 * 864e5)) }],
        ExpiresAt: new Date(Date.now() + 8 * 3600e3).toISOString() } }); }
    const ids = (u.split(/\/(?:prices|history)\//)[1] || "").split(".json")[0].split(",").filter(Boolean);
    const locs = ((u.split("locations=")[1] || "").split("&")[0] || "Caerleon").split(",");
    if (u.includes("/history/")) return route.fulfill({ json: ids.flatMap(id => locs.map(l => ({ item_id: id, location: l, quality: 1,
      data: [0, 1, 2, 3, 4, 5, 6].map(d => ({ timestamp: new Date(Date.now() - d * 864e5).toISOString().slice(0, 19), item_count: 20 + (id.length + l.length) % 30, avg_price: Math.round(precoBase(id)) })) }))) });
    if (!u.includes("/prices/")) return route.fulfill({ json: [] });
    const out = []; for (const id of ids) for (const c of locs) { const s = Math.round(precoBase(id) * (0.9 + ((c.length * 7 + (+id[1] || 4)) % 5) / 20));
      out.push({ item_id: id, city: c, quality: 1, sell_price_min: s, sell_price_min_date: agora(), buy_price_max: Math.round(s * .85), buy_price_max_date: agora() }); }
    route.fulfill({ json: out }); });
}

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  const erros = []; p.on("pageerror", e => erros.push(e.message));
  await simular(p); await p.goto(BASE); await p.waitForTimeout(3000);

  /* 1. as páginas abrem sem erro */
  for (const t of ["t-voce", "t-plano", "t-refino", "t-craft", "t-encantar", "t-cozinha", "t-fazenda", "t-pesca", "t-trab", "t-mk", "t-mercado", "t-transp", "t-rot", "t-compras", "t-builds", "t-pvp", "t-perguntar", "t-bug", "t-versao"]) {
    await p.evaluate(t => { const x = document.getElementById(t); if (x) x.click(); }, t); await p.waitForTimeout(2500); }
  conf("páginas abrem sem erro de script", erros.length === 0, erros.slice(0, 5));

  /* 1b. Abrir o site já em Nossas: nossas.js renderiza e precisa de pgSlice (ui.js) e zimg (zvz.js), que vêm depois dele. */
  const p2 = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  const erros2 = []; p2.on("pageerror", e => erros2.push(e.message));
  await simular(p2);
  await p2.addInitScript(() => {
    const mk = (id, w, t) => ({ id, t, au: "Teste", k: "", ks: [""], data: "2026-11-28", votos: 0, w,
      wc: w.replace(/^T\d_/, "").replace(/@\d$/, ""), o: [], h: [], a: [], s: [], c: [], p: [], f: [] });
    localStorage.setItem("bSrc", "nos"); localStorage.setItem("nb:view", "build");
    localStorage.setItem("nb:mine", JSON.stringify([mk("inicio-a", "T8_2H_HAMMER", "Martelo"), mk("inicio-b", "T8_2H_BOW", "Arco")]));
  });
  await p2.goto(BASE); await p2.waitForTimeout(4000);
  const inicioNos = await p2.evaluate(() => ({ pagina: typeof pgSlice === "function", imagens: typeof zimg === "function",
    escondido: document.getElementById("nbBox")?.hidden, cards: document.querySelectorAll("#nbBox .bcard:not(.open)").length }));
  conf("site abre em Nossas sem erro e com a paginação carregada",
    erros2.length === 0 && inicioNos.pagina && inicioNos.imagens && inicioNos.escondido === false && inicioNos.cards === 2,
    { erros2, inicioNos });
  await p2.close();

  /* 1c. Perguntar e Relatar um bug: servidor simulado; o texto da IA e o do servidor nunca viram HTML */
  { const p3 = await b.newPage({ viewport: { width: 390, height: 800 } }); const e3 = []; p3.on("pageerror", e => e3.push(e.message)); await simular(p3); const env = [];
    await p3.addInitScript(() => { const j = btoa(JSON.stringify({ sub: "00000000-0000-0000-0000-000000000001" })); localStorage.setItem("fumaca:sessao", JSON.stringify({ access: "a." + j + ".c", refresh: "r", exp: 4e9 })); });
    await p3.route("**/functions/v1/perguntar", r => { const c0 = r.request().postDataJSON(), q = c0.pergunta; env.conversas = (env.conversas || []).concat([c0.conversa]); r.fulfill({ json: /limite/.test(q) ? { ok: false, err: "Você já fez 40 perguntas hoje." } :
      { ok: true, versao: "1.32.040", restam: 39, modo: "ia", resposta: "São **8x Tecido**:\n- item <img src=x onerror=window.XSS=1>", conferir: ["77"], fichas: [{ nome: "<b>Bolsa</b>", tipo: "item", id: "BAG", texto: "[item] Bolsa. x" }] } }); });
    await p3.route("**/rest/v1/rpc/bug_enviar", r => { env.push(r.request().postDataJSON().p); r.fulfill({ json: { ok: true, id: 7 } }); });
    await p3.route("**/rest/v1/bug_report**", r => r.fulfill({ json: env.length ? [{ id: 7, titulo: "<i>t</i>", status: "novo", criado_em: "2026-12-26T00:00:00Z" }] : [] }));
    await p3.route("**/storage/v1/object/bugs/**", r => { env.foto = r.request().url(); env.tipo = r.request().headers()["content-type"]; r.fulfill({ json: {} }); });
    await p3.goto(BASE + "#perguntar"); await p3.waitForTimeout(2500);
    await p3.fill("#pgQ", "receita da bolsa"); await p3.click("#pgBt"); await p3.waitForSelector(".pg-r .pg-txt"); await p3.fill("#pgQ", "limite"); await p3.click("#pgBt"); await p3.waitForSelector(".pg-r .aj-erro");
    const r1 = await p3.evaluate(() => ({ xss: window.XSS, b: document.querySelector(".pg-txt b").textContent, li: document.querySelector(".pg-txt li").textContent, conf: !!document.querySelector(".pg-conf"), larg: document.documentElement.scrollWidth <= innerWidth, tags: document.querySelectorAll(".pg-fi b b").length }));
    conf("Perguntar mostra a resposta como texto, com aviso de número a conferir, e cabe no celular", !r1.xss && r1.b === "8x Tecido" && /<img/.test(r1.li) && r1.conf && r1.larg && !r1.tags, r1);
    conf("a segunda pergunta leva a conversa; a primeira não", env.conversas.length === 2 && !env.conversas[0].length && env.conversas[1].length === 1 && env.conversas[1][0].p === "receita da bolsa", env.conversas);
    await p3.click("#pgNova"); await p3.fill("#pgQ", "outra"); await p3.click("#pgBt"); await p3.waitForSelector(".pg-r .pg-txt"); const cn = await p3.evaluate(() => document.querySelectorAll(".pg-r").length);
    conf("Começar outra conversa limpa a tela e esquece o assunto", cn === 1 && !env.conversas[2].length, [cn, env.conversas]);
    await p3.evaluate(() => document.getElementById("t-bug").click()); await p3.waitForTimeout(900);
    await p3.click("#bgForm .bg-pe .btn"); const vazio = await p3.textContent("#bgForm .aj-erro"); conf("relato vazio não é enviado", /título/.test(vazio) && !env.length, vazio);
    await p3.fill("#bgTit", "Janela some no ZvZ"); await p3.fill("#bgDes", "A janela some quando a luta começa");
    await p3.setInputFiles("#bgFoto", { name: "print.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==", "base64") }); await p3.waitForSelector(".bg-prev img");
    await p3.click("#bgForm .bg-pe .btn"); await p3.waitForSelector(".bg-ok"); await p3.waitForTimeout(500); const x = env[0] || {};
    conf("relato vai com print em JPEG na pasta da pessoa e com os dados técnicos", /00000000-0000-0000-0000-000000000001\/[a-f0-9]{24}\.jpg$/.test(env.foto || "") && env.tipo === "image/jpeg" && env.foto.endsWith(x.foto) && x.contexto && x.contexto.site && x.contexto.pagina === "perguntar" && x.gravidade === "atrapalha", { foto: env.foto, x });
    const r2 = await p3.evaluate(() => ({ t: document.querySelector(".bg-t")?.textContent, limpo: !document.getElementById("bgTit").value, larg: document.documentElement.scrollWidth <= innerWidth })); conf("relato enviado aparece na lista e o formulário limpa", r2.t === "<i>t</i>" && r2.limpo && r2.larg, r2);
    conf("Perguntar e Relatar sem erro de script", !e3.length, e3); await p3.close(); }

  /* 2. retorno de recursos (cidade com bônus de craft 15%, com e sem foco; refino 40%) */
  const rr = await p.evaluate(() => [rrr(0.15, true, 0), rrr(0.15, false, 0), rrr(0.40, true, 0), rrr(0, false, 0)]);
  conf("retorno de recursos", Math.abs(rr[0] - 0.4792) < 0.001 && Math.abs(rr[1] - 0.2481) < 0.001 && Math.abs(rr[2] - 0.5392) < 0.001 && Math.abs(rr[3] - 0.1525) < 0.001, rr);

  /* 3. Cozinha: preços carregados e ingrediente raro sem retorno */
  await p.evaluate(() => document.getElementById("t-cozinha").click()); await p.waitForTimeout(6000);
  const ck = await p.evaluate(async () => { await ensureCook(); const ids = Object.keys(COOK.r); const com = ids.filter(i => DATA.itens[i]).length;
    const m = cookModel("T3_POTION_MOB_RESET"); return { com, tot: ids.length, fix: m && m.fix, rare: m && m.parts.find(x => x.iid === "T3_ALCHEMY_RARE_PANTHER").p.p,
      ret: m && m.ret, cost: m && m.cost, p1: m && m.p1, net: m && m.net, fee: m && m.fee, r1: rrr(0.15, true, st.daily) }; });
  conf("Cozinha carrega o preço de quase todos os pratos", ck.com / ck.tot > 0.9, ck);
  conf("ingrediente raro não volta no retorno", ck.fix === ck.rare && Math.abs(ck.p1 - (ck.net - (ck.cost - ck.fix) * (1 - ck.r1) - ck.fix - ck.fee)) < 1, ck);

  /* 4. teto de foco: o que passa do teto conta sem foco */
  const mix = await p.evaluate(() => { SRC.tetoOn = true; SRC.teto = 1000; const m = focMix(30, 100, 50, 10); return m; });
  conf("teto de foco divide com e sem foco", mix.k === 10 && mix.tot === 10 * 50 + 20 * 10 && mix.foc === 1000, mix);

  /* 5. Plano do dia: a combinação respeita foco, dinheiro e mercado */
  const pl = await p.evaluate(() => { const mk = (n, q, f, pF, p0, inv, inv0, vol) => ({ name: n, q, f, pF, p0, inv, inv0, cap: Math.floor(vol * 4 * 0.8 / q) });
    const it = [mk("Resist", 5, 38, 7489, 3563, 8850, 12776, 5657), mk("Tecelao", 1, 2527, 50387, 42371, 29604, 37620, 30.7), mk("Judic", 1, 1299, 21523, 17515, 17273, 21282, 14.6), mk("Omelete", 1, 81, 22521, 3677, 42904, 61748, 588)];
    const r = C => { const p = plOtimo(it, C, 30000); return { L: p.reduce((a, x) => a + x.lucro, 0), I: p.reduce((a, x) => a + x.inv, 0), F: p.reduce((a, x) => a + x.foc, 0), n: p.map(x => x.name + x.modo + x.n) }; };
    return { c10: r(10e6), c30: r(30e6), sem: r(0) }; });
  conf("plano cabe no dinheiro e no foco", pl.c10.I <= 10e6 && pl.c10.F <= 30000 && pl.c30.I <= 30e6 && pl.c30.F <= 30000, pl);
  conf("plano rende o esperado com 10M (~9,4M)", pl.c10.L > 9.2e6, pl.c10);
  conf("plano usa o foco quando sobra dinheiro", pl.c30.F > 29000, pl.c30);

  /* 6. teleporte pelo peso */
  const tp = await p.evaluate(async () => { await pesoLoad(); return [tpCusto("T8_2H_HAMMER", "Thetford"), tpCusto("T8_ARMOR_PLATE_SET1", "Bridgewatch"), tpCusto("T8_2H_HAMMER", "Lymhurst")]; });
  conf("custo de teleporte pelo peso", tp[0] === 11902 && tp[1] === 2976 && tp[2] === 0, tp);

  /* 7. bônus diário de produção: a categoria do jogo casa com o item e entra no retorno */
  const bd = await p.evaluate(async () => { for (let i = 0; i < 40 && !(window.BONUS_DIA && window.BONUS_DIA.pct); i++) await new Promise(f => setTimeout(f, 250));
    for (let i = 0; i < 40 && !BONUS_CAT; i++) await new Promise(f => setTimeout(f, 250));
    const barra = document.querySelector(".fx-barra");
    return { arc: bdItem("T6_MAIN_ARCANESTAFF@1"), arcArt: bdItem("T6_2H_ARCANE_RINGPAIR_AVALON"), placa: bdItem("T5_ARMOR_PLATE_SET2"), couro: bdItem("T5_ARMOR_LEATHER_SET1"),
      espada: bdItem("T6_MAIN_SWORD"), barra: barra ? barra.innerText.replace(/\n/g, " | ") : null, naMain: !!(barra && barra.closest(".vip-top") && !barra.querySelector(".fx-x")) }; });
  conf("bônus diário casa com a categoria do item", bd.arc === 0.1 && bd.placa === 0.1 && bd.couro === 0 && bd.espada === 0, bd);
  conf("faixa de bônus aparece no cabeçalho, sem botão de fechar", bd.naMain && /Cajados arcanos/.test(bd.barra || "") && /Halloween/.test(bd.barra || ""), bd);

  /* 8. aba Builds da comunidade sem "Meus conjuntos" / "Novo conjunto" */
  const cj = await p.evaluate(async () => { document.getElementById("t-builds").click();
    for (let i = 0; i < 80 && !document.querySelector("#bList .bcard"); i++) await new Promise(f => setTimeout(f, 250));
    return { secao: !!document.getElementById("bConj"),
      botoes: [...document.querySelectorAll("#p-builds button")].filter(x => /Novo conjunto|Meus conjuntos|Pôr no conjunto|Tirar do conjunto/.test(x.textContent)).length }; });
  conf("Builds da comunidade sem Meus conjuntos nem Novo conjunto", !cj.secao && cj.botoes === 0, cj);

  /* 8a. Builds: todas as habilidades usadas têm nome em português no dicionário */
  const sk = await p.evaluate(async () => {
    await skLoad();
    const usadas = new Set();
    for (const b of GB) for (const v of Object.values(b.sk || {})) (Array.isArray(v) ? v.flat() : []).forEach(x => { if (x) usadas.add(x); });
    const faltam = [...usadas].filter(id => !SKS || !SKS.s[id] || !SKS.s[id][0]);
    return { faltam, total: usadas.size,
      meta: ["SHAPESHIFT_WEREWOLF", "SHAPE_Q_CONE_MELEE", "SHAPE_W_DAMAGE_AOE", "SHAPE_W_POLYMORPH"].map(id => spellName(id)) };
  });
  conf("Builds: habilidades das builds têm nome em português", sk.faltam.length === 0 &&
    sk.meta[0] === "Transformação - Lobisomem" && sk.meta[1] === "Choque Pulsante" &&
    sk.meta[2] === "Distorção" && sk.meta[3] === "Polimorfo", sk);

  /* 8a. composições da mesma origem das builds da comunidade entram na sinergia */
  const cg = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    for (let i = 0; i < 100 && !COMPS; i++) await esp(100);
    const d = await need("comps-grind").catch(() => null);
    const novo = d && Array.isArray(d.comps) ? d.comps : [];
    const g = novo.find(c => (c.slots || []).some(s => s.arma) && (c.modos || []).length);
    const wc = g && g.slots.find(s => s.arma).arma;
    const b = (GB || []).find(x => x.wc === wc);
    const antes = bMode; if (g) bMode = g.modos[0];
    const s = b ? synergyOf(b) : null; bMode = antes;
    return { n: novo.length, fonte: /AlbionOnlineGrind/.test((d && d.fonte) || ""),
      slots: g && g.slots.length, total: (COMPS && COMPS.comps.length) || 0,
      usa: !!(s && s.comps.some(r => r.c.grupo === "grind")) };
  });
  conf("Composições do AlbionOnlineGrind alimentam a sinergia", cg.n > 100 && cg.fonte && cg.slots > 0 && cg.total > 193 && cg.usa, cg);

  /* 8b. Pela comunidade: vista separada "Composições", com cards e voltando para "Individuais" */
  const compView = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-builds").click();
    for (let i = 0; i < 100 && !document.querySelector("#bView button"); i++) await esp(100);
    const botoes = [...document.querySelectorAll("#bView button")].map(x => x.textContent.trim());
    const origem = [...document.querySelectorAll("#bSrc button")].map(x => x.textContent.trim());
    const estiloAtivo = sel => { const b = document.querySelector(sel + '[aria-pressed="true"]'); if (!b) return null;
      const s = getComputedStyle(b); return [s.backgroundColor, s.boxShadow, s.borderColor].join("|"); };
    const switchPadrao = estiloAtivo("#bSrc button") === estiloAtivo("#bView button");
    /* o switch de baixo usa o mesmo componente do de cima, não uma variante em pílulas */
    const componente = sel => { const e = document.querySelector(sel); if (!e) return null; const s = getComputedStyle(e);
      return [s.border, s.borderRadius, s.backgroundColor, s.overflow, s.gap, s.height].join("|"); };
    const mesmoComponente = componente("#bSrc") === componente("#bView") &&
      [document.querySelector("#bSrc"), document.querySelector("#bView")].every(e => e && e.classList.contains("nb-src"));
    /* o ativo é escuro, com filete dourado embaixo — nunca fundo dourado */
    const dourado = /232, 171, 69/.test(estiloAtivo("#bSrc button") || "");
    const comp = document.querySelector("#bView button:nth-child(2)"); if (comp) comp.click();
    for (let i = 0; i < 100 && !document.querySelector("#bComps .ccard"); i++) await esp(100);
    const cards = [...document.querySelectorAll("#bComps .ccard")];
    const ref = document.querySelector("#bList .bcard"), cs = cards[0] && getComputedStyle(cards[0]), rs = ref && getComputedStyle(ref);
    const r = { botoes, origem, switchPadrao, mesmoComponente, dourado, cards: cards.length, visivel: !document.getElementById("bComps").hidden,
      listaEscondida: document.getElementById("bList").hidden,
      estrela: (() => { const card = cards[0], star = card && card.querySelector(".favstar");
        if (!card || !star) return false; const cr = card.getBoundingClientRect(), sr = star.getBoundingClientRect();
        return star.dataset.tab === "comps" && sr.top < cr.top + 60 && sr.left > cr.left + cr.width / 2; })(),
      tiles: cards[0] ? cards[0].querySelectorAll(".btile").length : 0,
      classe: !!(cards[0] && cards[0].classList.contains("bcard")),
      padrao: !!ref && !!cs && ["backgroundImage", "borderRadius", "fontFamily"].every(k => cs[k] === rs[k]),
      t8: !!cards[0] && [...cards[0].querySelectorAll("img[data-item]")].length > 0 &&
        [...cards[0].querySelectorAll("img[data-item]")].every(im => /^T8_/.test(im.dataset.item || "")),
      botao: (() => { const b = cards[0] && cards[0].querySelector(".bc-act .bc-more"); if (!b) return false;
        const cb = cards[0].getBoundingClientRect(), bb = b.getBoundingClientRect();
        return /Ver builds/.test(b.textContent) && Math.abs(bb.right - cb.right) < 30 && !cards[0].querySelector(".cc-open"); })(),
      fonte: /AlbionOnlineGrind/.test(document.getElementById("bComps").textContent || ""),
      grind: !!(COMPS && COMPS.comps.some(c => c.grupo === "grind")) };
    const volta = document.querySelector("#bView button:first-child"); if (volta) volta.click();
    r.volta = !document.getElementById("bList").hidden && document.getElementById("bComps").hidden;
    return r;
  });
  conf("Builds da comunidade: vista separada de composições com cards no padrão das abas",
    compView.botoes.join("|") === "Individuais|Composições" && compView.origem.join("|") === "Pela comunidade|Nossas" &&
    compView.switchPadrao && compView.mesmoComponente && compView.dourado && compView.visivel && compView.listaEscondida && compView.cards > 0 &&
    compView.tiles > 0 && compView.classe && compView.padrao && compView.t8 && compView.botao && compView.fonte && compView.grind &&
    compView.estrela && compView.volta, compView);

  /* 8c. Composição clicável: abre com um card de build por jogador e volta à lista */
  const compOpen = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-builds").click();
    for (let i = 0; i < 100 && !document.querySelector("#bView button:nth-child(2)"); i++) await esp(100);
    document.querySelector("#bView button:nth-child(2)").click();
    for (let i = 0; i < 100 && !document.querySelector("#bComps .ccard"); i++) await esp(100);
    const primeiro = document.querySelector("#bComps .ccard"); if (primeiro) primeiro.click();
    for (let i = 0; i < 100 && !document.querySelector("#bComps .cc-detail .bcard"); i++) await esp(100);
    const visivel = document.querySelector("#bComps .cc-detail .blist>.bcard"); if (visivel) visivel.scrollIntoView({ block: "center" });
    await esp(1200);
    const titulo = (document.querySelector("#bComps .ccd-head .orn") || {}).textContent || "";
    const c = (COMPS && COMPS.comps || []).find(x => x.nome === titulo);
    const r = { detail: !!document.querySelector("#bComps .cc-detail"),
      listaBuilds: !!document.querySelector("#bComps .cc-detail .blist"),
      cards: document.querySelectorAll("#bComps .cc-detail .blist>.bcard").length,
      imagens: document.querySelectorAll("#bComps .cc-detail .blist img[data-item]").length,
      /* equipamento em T8; poção/comida podem existir só em T7 e devem mostrar o ícone mesmo assim */
      t8: [...document.querySelectorAll("#bComps .cc-detail .blist img[data-item]")].every(im => {
        const id = im.dataset.item || "", cod = id.replace(/^T\d_/, "").replace(/@\d$/, "");
        return /POTION|MEAL|FOOD/.test(cod) || /^T8_/.test(id);
      }),
      icones: [...document.querySelectorAll("#bComps .cc-detail .blist .bc-kit li")].every(li => li.children.length === 1 && li.firstElementChild.tagName === "IMG") &&
        !document.querySelector("#bComps .cc-detail .blist img.nico-off"),
      /* dentro da composição são builds: não pode haver estrela de favorito */
      semFav: !document.querySelector("#bComps .cc-detail .favstar"),
      slots: c ? c.slots.length : 0, back: !!document.querySelector("#bComps .cc-back"), titulo,
      fechado: document.querySelectorAll("#bComps .cc-detail .bcard.open").length === 0 &&
        [...document.querySelectorAll("#bComps .cc-detail .bc-tog")].every(b => /Ver detalhes/.test(b.textContent)),
      mesmoPadrao: (() => { const a = document.querySelector("#bComps .cc-detail .blist>.bcard"), ref = document.querySelector("#bList .bcard");
        if (!a || !ref) return false; const ca = getComputedStyle(a), cr = getComputedStyle(ref);
        return a.dataset.gbClick === "1" && ["backgroundImage", "borderRadius", "fontFamily", "padding", "borderColor"].every(k => ca[k] === cr[k]); })() };
    const bxComp = document.querySelector("#bComps .cc-detail .blist>.bcard"), kxComp = bxComp && bxComp.querySelector(".kx-alb"), gearComp = bxComp && bxComp.querySelector(".bgear");
    r.semPainel = !!kxComp && getComputedStyle(kxComp).display === "none" && !!gearComp && getComputedStyle(gearComp).display === "none";
    const tog = document.querySelector("#bComps .cc-detail .bc-tog"); if (tog) tog.click();
    for (let i = 0; i < 40 && !document.querySelector("#bComps .cc-detail .bcard.open"); i++) await esp(100);
    const aberto = document.querySelector("#bComps .cc-detail .bcard.open");
    r.abre = !!aberto && document.querySelectorAll("#bComps .cc-detail .bcard.open").length === 1 &&
      /Recolher/.test((document.querySelector("#bComps .cc-detail .bc-tog") || {}).textContent || "") && !!aberto.querySelector(".kx");
    r.semCusto = !!aberto && [...aberto.querySelectorAll(".kx-alb,.bld-cost")].every(e => getComputedStyle(e).display === "none");
    const tog2 = document.querySelector("#bComps .cc-detail .bc-tog"); if (tog2) tog2.click();
    for (let i = 0; i < 40 && document.querySelector("#bComps .cc-detail .bcard.open"); i++) await esp(100);
    r.recolhe = document.querySelectorAll("#bComps .cc-detail .bcard.open").length === 0;
    const card1 = document.querySelector("#bComps .cc-detail .blist>.bcard"), corpo = card1 && card1.querySelector(".bc-top");
    if (corpo) corpo.click();
    for (let i = 0; i < 40 && !document.querySelector("#bComps .cc-detail .bcard.open"); i++) await esp(100);
    r.abreCorpo = document.querySelectorAll("#bComps .cc-detail .bcard.open").length === 1 &&
      !!document.querySelector("#bComps .cc-detail .bcard.open .kx");
    const tog3 = document.querySelector("#bComps .cc-detail .bc-tog"); if (tog3) tog3.click();
    for (let i = 0; i < 40 && document.querySelector("#bComps .cc-detail .bcard.open"); i++) await esp(100);
    r.recolheCorpo = document.querySelectorAll("#bComps .cc-detail .bcard.open").length === 0;
    const back = document.querySelector("#bComps .cc-back"); if (back) back.click();
    r.lista = !!document.querySelector("#bComps .cc-grid") && !document.querySelector("#bComps .cc-detail");
    const volta = document.querySelector("#bView button:first-child"); if (volta) volta.click();
    r.volta = !document.getElementById("bList").hidden && document.getElementById("bComps").hidden;
    bOpen = null; renderBuilds();
    return r;
  });
  conf("Composição abre detalhes da build na própria página e recolhe",
    compOpen.detail && compOpen.listaBuilds && compOpen.cards > 0 && compOpen.cards === compOpen.slots && compOpen.imagens > 0 && compOpen.t8 &&
    compOpen.icones && compOpen.semFav && compOpen.fechado && compOpen.mesmoPadrao && compOpen.semPainel && compOpen.abre && compOpen.semCusto && compOpen.recolhe &&
    compOpen.abreCorpo && compOpen.recolheCorpo && compOpen.back && compOpen.lista && compOpen.volta, compOpen);

  /* 8c-2. No celular a estrela fica no topo do card da composição e as miniaturas não viram quadrados vazios */
  await p.setViewportSize({ width: 390, height: 844 });
  const compEstreito = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.querySelector("#bView button:nth-child(2)").click();
    for (let i = 0; i < 100 && !document.querySelector("#bComps .ccard"); i++) await esp(100);
    const cardLista = document.querySelector("#bComps .ccard"), star = cardLista && cardLista.querySelector(".favstar");
    const cr = cardLista && cardLista.getBoundingClientRect(), sr = star && star.getBoundingClientRect();
    const r = { tela: innerWidth, largura: cr && Math.round(cr.width), cabe: !!cr && cr.width <= innerWidth + 2,
      estrelaTopo: !!sr && !!cr && sr.top < cr.top + 60,
      estrelaDireita: !!sr && !!cr && sr.left > cr.left + cr.width / 2,
      semFavDetalhe: false, semVazios: false, colunas: 0 };
    cardLista.click();
    for (let i = 0; i < 100 && !document.querySelector("#bComps .cc-detail .bcard"); i++) await esp(100);
    const visivel = document.querySelector("#bComps .cc-detail .blist>.bcard"); if (visivel) visivel.scrollIntoView({ block: "center" });
    await esp(1200);
    r.semFavDetalhe = !document.querySelector("#bComps .cc-detail .favstar");
    r.semVazios = [...document.querySelectorAll("#bComps .cc-detail .blist .bc-kit li")].every(li => li.children.length === 1 && li.firstElementChild.tagName === "IMG") &&
      !document.querySelector("#bComps .cc-detail .blist img.nico-off");
    const kit = document.querySelector("#bComps .cc-detail .blist .bc-kit");
    r.colunas = kit ? getComputedStyle(kit).gridTemplateColumns.split(" ").length : 0;
    document.querySelector("#bComps .cc-back").click();
    return r;
  });
  conf("Composição no celular: estrela no topo do card da composição e ícones sem quadrados vazios",
    compEstreito.cabe && compEstreito.estrelaTopo && compEstreito.estrelaDireita && compEstreito.semFavDetalhe &&
    compEstreito.semVazios && compEstreito.colunas === 3, compEstreito);
  await p.setViewportSize({ width: 1440, height: 1000 });

  /* 8d. Composições usam os mesmos filtros de Builds; a arma escolhida tem que estar na composição */
  const compFiltro = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-builds").click();
    for (let i = 0; i < 100 && !document.querySelector("#bView button:nth-child(2)"); i++) await esp(100);
    document.querySelector("#bView button:nth-child(2)").click();
    for (let i = 0; i < 100 && !document.querySelector("#bComps .ccard"); i++) await esp(100);
    const controles = !!document.querySelector("#bCont .msel-b") && !!document.querySelector("#bWeapons .msel-b") &&
      !document.querySelector(".b-filters").hidden && !document.querySelector("#bFilters .filter-body").hidden;
    const alvo = "arco"; bLine = [alvo]; bCompMode = []; renderBuilds();
    const cards = [...document.querySelectorAll("#bComps .ccard")];
    const nomes = cards.map(c => (c.querySelector(".cc-h b") || {}).textContent || "");
    const comps = nomes.map(n => (COMPS && COMPS.comps || []).find(c => c.nome === n)).filter(Boolean);
    const r = { controles, cards: comps.length, todos: comps.length > 0 && comps.every(c =>
      (c.slots || []).some(s => W2LINE && W2LINE[normCode(s.arma)] === alvo)),
      count: (document.getElementById("bCount").textContent || "") };
    bLine = []; renderBuilds();
    const volta = document.querySelector("#bView button:first-child"); if (volta) volta.click();
    return r;
  });
  conf("Filtro de arma da aba Builds vale para as composições",
    compFiltro.controles && compFiltro.cards > 0 && compFiltro.todos && /composi/.test(compFiltro.count), compFiltro);

  /* 8a. Tag: base vem da maestria da linha, item da spec da arma e árvore da soma das specs */
  const tg = await p.evaluate(() => {
    const b = GB.find(x => x.l === "metamorfo"); if (!b) return { erro: "sem build de metamorfo" };
    const g = SPECS.g.find(x => x.k === "c:metamorfo"), dona = PF.armas.metamorfo, wc = b.wc, sp = JSON.parse(JSON.stringify(PF.sp["c:metamorfo"] || { m: 0, s: {} }));
    try {
      PF.armas.metamorfo = 100;
      b.wc = g.it[1][0];                       // a arma desta build não tem spec
      PF.sp["c:metamorfo"] = { m: 0, s: { [g.it[0][0]]: 120, [g.it[2][0]]: 41 } };
      return { txt: gbSpecTag(b).textContent, max: g.it.length * 120 };
    } finally { PF.armas.metamorfo = dona; b.wc = wc; PF.sp["c:metamorfo"] = sp; }
  });
  conf("Builds: tag mostra base, item e árvore", tg.txt === `base 100 · item 0 · árvore 161/${tg.max}`, tg);

  /* 8a. Skills no set maiores; detalhe da peça e Set 2 mantidos como estavam */
  const ic = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-builds").click();
    document.querySelectorAll("#bSrc button")[0].click();
    for (let i = 0; i < 80 && !document.querySelector("#bList>.bcard"); i++) await esp(100);
    let alvo = null;
    const cards0 = [...document.querySelectorAll("#bList>.bcard")].slice(0, 20);
    const clicavel = cards0.length > 0 && cards0.every(c => c.dataset.gbClick === "1");
    for (const card of cards0) {
      const tog = card.querySelector(".bc-tog"); if (!tog) continue; tog.click();
      for (let i = 0; i < 30 && !document.querySelector("#bList>.bcard.open"); i++) await esp(50);
      const aberto = document.querySelector("#bList>.bcard.open");
      if (aberto && aberto.querySelector(".kb-swap")) { alvo = aberto; break; }
      const volta = aberto && aberto.querySelector(".bc-tog"); if (volta) volta.click(); await esp(60);
    }
    if (!alvo) return { erro: "sem card com Set 2" };
    const slot = [...alvo.querySelectorAll(".kb-slot")].find(s => s.querySelector(".kb-spi"));
    if (slot) { slot.click(); for (let i = 0; i < 30 && !alvo.querySelector(".kx-sk-i"); i++) await esp(80); }
    const w = s => { const x = alvo.querySelector(s); return x ? Math.round(x.getBoundingClientRect().width) : 0; };
    return { sk: w(".kx-sk-i"), spi: w(".kb-spi"), swap: w(".kb-swap"), clicavel };
  });
  conf("Builds: skills no set maiores, detalhe e Set 2 inalterados", ic.sk === 64 && ic.spi === 34 && ic.swap === 44 && ic.clicavel, ic);

  /* 8a. Poção, comida e capa: efeito fixo colado no item, fora dos ajustes de qualidade */
  const cons = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-builds").click();
    for (let i = 0; i < 80 && !GB; i++) await esp(100);
    const b = GB && GB.find(x => x.id === "astral-staff-solo-fame-farm-abyssal-depths-build");
    if (!b) return { erro: "sem build com poção, comida e capa" };
    await cosLoad();
    const antes = bOpen; bOpen = b.id;
    const tmp = el("div", { class: "blist" }); document.body.append(tmp); tmp.append(buildCard(b));
    const card = tmp.querySelector(".bcard");
    for (let i = 0; i < 60 && !card.querySelector(".kb-adj"); i++) await esp(50);
    const slotEm = (raiz, lab) => [...raiz.querySelectorAll(".kb-slot")].find(s => s.querySelector(".kb-lab") && s.querySelector(".kb-lab").textContent === lab);
    const badgeEm = (raiz, lab) => { const im = slotEm(raiz, lab) && slotEm(raiz, lab).querySelector("img.kb-cosi"); return { tem: !!im, spell: im && im.dataset.spell, tit: im && im.title }; };
    const slot = lab => slotEm(card, lab), badge = lab => badgeEm(card, lab);
    const pocao = badge("Poção"), comida = badge("Comida"), capa = badge("Capa");
    const ps = slot("Poção"); if (ps) ps.click();
    for (let i = 0; i < 40 && !card.querySelector(".kb-pick .kx-sk img.kb-cosi"); i++) await esp(50);
    const cel = card.querySelector(".kb-pick .kx-sk"), txt = cel && cel.querySelector("span") && cel.querySelector("span").textContent;
    const adj = card.querySelector(".kb-adj"), linhas = [...adj.querySelectorAll(".kx-it")].map(x => x.textContent);

    /* peixe cru: o spell é diferente da sprite do item (Peixe-gato Bocudo) */
    const pb = Object.assign({}, b, { id: b.id + "-peixe", f: ["T7_FISH_FRESHWATER_ALL_COMMON"] });
    for (const x of ["_qi", "_badge", "_refresh", "_skillsRefresh", "_glance", "_costSel", "_kxSel", "_set", "_tier"]) delete pb[x];
    bOpen = pb.id;
    const tmp2 = el("div", { class: "blist" }); document.body.append(tmp2); tmp2.append(buildCard(pb));
    const card2 = tmp2.querySelector(".bcard");
    for (let i = 0; i < 60 && !card2.querySelector(".kb-adj"); i++) await esp(50);
    const peixe = badgeEm(card2, "Comida");
    const fs = slotEm(card2, "Comida"); if (fs) fs.click();
    for (let i = 0; i < 40 && !card2.querySelector(".kb-pick .kx-sk img.kb-cosi"); i++) await esp(50);
    const fcel = card2.querySelector(".kb-pick .kx-sk"), ftxt = fcel && fcel.querySelector("span") && fcel.querySelector("span").textContent;

    const skillIcos = [...card.querySelectorAll("img.kb-spi, img.kx-sk-i, img.kx-sps img")];
    const comClasse = skillIcos.filter(x => x.classList.contains("kx-spell")).length;
    const estilos = skillIcos.map(x => { const e = getComputedStyle(x); return { bg: e.backgroundColor, filter: e.filter }; });
    const fundoEscuro = skillIcos.length > 0 && estilos.every(e => e.bg === "rgb(21, 28, 43)" && e.filter === "none");
    const resultado = { pocao, comida, capa, cel: !!cel, txt, peixe, peixeCel: !!fcel, peixeTxt: ftxt,
      ajustesLimpos: !adj.querySelector(".kx-fx") && !linhas.some(t => /Poção|Comida|Restaura|Condição/i.test(t)),
      skillIcos: skillIcos.length, comClasse, fundoEscuro, mostra: estilos[0] || null };
    tmp.remove(); tmp2.remove(); bOpen = antes; return resultado;
  });
  conf("Builds: spell real de poção/comida/capa/peixe no item e fora dos ajustes",
    cons.pocao && cons.pocao.tem && /^POTION_HEAL_P\d$/.test(cons.pocao.spell || "") && /Restaura/.test(cons.pocao.tit || "") &&
    cons.comida && cons.comida.tem && /^FOOD_BUFF_LIFESTEAL_P\d$/.test(cons.comida.spell || "") && /rouba/.test(cons.comida.tit || "") &&
    cons.capa && cons.capa.tem && /^PASSIVE_CAPE_THETFORD$/.test(cons.capa.spell || "") && /Corrente/.test(cons.capa.tit || "") &&
    cons.peixe && cons.peixe.tem && /^FOOD_FISH_FRESHWATER_7_RAW$/.test(cons.peixe.spell || "") && /Peixe-gato Bocudo/.test(cons.peixe.tit || "") &&
    cons.peixeCel && /Regeneração de Energia/.test(cons.peixeTxt || "") &&
    cons.cel && /Restaura/.test(cons.txt || "") && cons.ajustesLimpos, cons);
  conf("Skills: fundo escuro atrás do ícone, sem escurecer a skill",
    cons.skillIcos > 0 && cons.comClasse === cons.skillIcos && cons.fundoEscuro, cons);

  /* 8a. PvP: card fechado no mesmo padrão da comunidade e tier list na linha toda */
  const pv = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-pvp").click();
    for (let i = 0; i < 100 && !document.querySelector("#pvList>.bcard"); i++) await esp(100);
    const card = document.querySelector("#pvList>.bcard"), tier = document.querySelector("#pvList>.pv-arm"), list = document.getElementById("pvList");
    const disp = x => x ? getComputedStyle(x).display : null;
    return { cards: document.querySelectorAll("#pvList>.bcard").length,
      gear: disp(card && card.querySelector(".bgear")), cost: disp(card && card.querySelector(".bld-cost")),
      span: tier ? getComputedStyle(tier).gridColumnEnd : null,
      larga: !!tier && !!list && tier.getBoundingClientRect().width > list.getBoundingClientRect().width * 0.8,
      clicavel: !!card && card.dataset.gbClick === "1" };
  });
  conf("PvP: card fechado enxuto como na comunidade e tier list na largura toda",
    pv.cards > 0 && pv.gear === "none" && pv.cost === "none" && pv.span === "-1" && pv.larga && pv.clicavel, pv);

  /* 8a. PvP: a skill acompanha o item (estatística da comunidade), nunca a arma; aviso diz que é sugestão */
  const pvs = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-pvp").click();
    for (let i = 0; i < 100 && !document.querySelector("#pvList>.bcard"); i++) await esp(100);
    await Promise.all([pvSkLoad(), skLoad()]);
    const d = PVP.conteudos["hg2:2"], temporarios = [];
    const aberto = pvOpen;
    const abrir = id => {
      const b = d.builds.find(x => x.id === id); if (!b) return null;
      pvOpen = id; const card = pvCard(b, d), tmp = el("div", {}); tmp.append(card); document.body.append(tmp); temporarios.push(tmp); return card;
    };
    const card = abrir("hg22:MAIN_HOLYSTAFF|OFF_HORN_KEEPER");
    const peito = card && [...card.querySelectorAll(".kb-slot")].find(s => s.querySelector(".kb-lab") && s.querySelector(".kb-lab").textContent === "Peito");
    const titulos = peito ? [...peito.querySelectorAll(".kb-spi")].map(i => i.title) : [];
    const aviso = card && card.querySelector(".kb-aviso") && card.querySelector(".kb-aviso").textContent;
    const card2 = abrir("hg22:2H_SPEAR|");
    const duvidas = card2 ? [...card2.querySelectorAll(".kx-sk-q .kx-sk-qi")].map(x => x.textContent) : [];
    const arma = card2 && [...card2.querySelectorAll(".kb-slot")].find(s => s.querySelector(".kb-lab") && s.querySelector(".kb-lab").textContent === "Arma");
    const armas = arma ? [...arma.querySelectorAll(".kb-spi")].map(i => i.title) : [];
    temporarios.forEach(x => x.remove()); pvOpen = aberto;
    return { titulos, aviso, duvidas, armas };
  });
  conf("PvP: skills do item correto, aviso de sugestão e ? quando não há dados",
    pvs.titulos.some(t => /Escudo Expurgador/.test(t)) && !pvs.titulos.some(t => /Emissão de Energia/.test(t)) &&
    /Sugestão/.test(pvs.aviso || "") && /não informa/.test(pvs.aviso || "") && /não refletem/.test(pvs.aviso || "") &&
    pvs.duvidas.length === 4 && pvs.duvidas.every(t => t === "?") && pvs.armas.length === 0, pvs);

  /* 8a. PvP: o seletor de set fica no painel lateral, como em Builds, e alterna o carregamento */
  const pvSet = await p.evaluate(async () => {
    const d = PVP.conteudos["hg2:2"], b = d.builds.find(x => x.id === "hg22:MAIN_HOLYSTAFF|OFF_HORN_KEEPER");
    if (!b) return { erro: "sem build de teste" };
    const aberto = pvOpen, tmp = el("div", {}); document.body.append(tmp);
    pvOpen = b.id; const card = pvCard(b, d); tmp.append(card);
    const host = card.querySelector(".kx-costhost"), custo = card.querySelector(".bld-cost");
    const seg = custo && [...custo.querySelectorAll(".bld-seg")].find(g => g.getAttribute("aria-label") === "Set");
    const botoes = seg ? [...seg.querySelectorAll("button")].map(x => x.textContent.trim()) : [];
    const copia = () => albionLoadout(b, b._set || 0, b._tier || 0, bQf(b));
    const antes = copia(),pressionados = seg ? [...seg.querySelectorAll("button")].map(x => x.getAttribute("aria-pressed")) : [];
    const bt2 = seg ? [...seg.querySelectorAll("button")].find(x => /Set 2/.test(x.textContent)) : null;
    if (bt2) bt2.click();
    const depois = copia(), trocados = seg ? [...seg.querySelectorAll("button")].map(x => x.getAttribute("aria-pressed")) : [];
    const res = { lateral: !!(host && custo && host.contains(custo)), botoes, pressionados, trocados, muda: antes !== depois, set: b._set };
    tmp.remove(); pvOpen = aberto;
    return res;
  });
  conf("PvP: Set 1 / Set 2 no painel lateral e alterna o carregamento",
    pvSet.lateral && pvSet.botoes.join("|") === "Set 1|Set 2" &&
    pvSet.pressionados.join("|") === "true|false" && pvSet.trocados.join("|") === "false|true" &&
    pvSet.muda && pvSet.set === 1, pvSet);

  /* 8a. Favoritos: estrela e filtro "Só favoritos" em Builds, Composições e PvP (não dentro do detalhe da composição) */
  const fv = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    const testar = async (tab, aba, lista, vistaComp) => {
      document.getElementById(aba).click();
      if (vistaComp) document.querySelector("#bView button:nth-child(2)").click();
      else if (tab === "builds") document.querySelectorAll("#bSrc button")[0].click();
      for (let i = 0; i < 80 && !document.querySelector(`${lista}>.bcard`); i++) await esp(100);
      const card = document.querySelector(`${lista}>.bcard`);
      const star = card && card.querySelector(".favstar"), key = star && star.dataset.k;
      if (!star) return { tab, erro: "sem estrela" };
      const ip = card && card.querySelector(".ip-badge");
      const estrelaGrande = star.getBoundingClientRect().width >= 28;
      const ipNoFim = !ip || (!!ip.closest(".bc-act") && ip.getBoundingClientRect().top > star.getBoundingClientRect().top);
      const antes = FAV.has(tab, key);
      star.click();
      const ligou = FAV.has(tab, key) !== antes;
      const ctl = document.querySelector(`#p-${vistaComp ? "builds" : tab} .bsortrow .favonly input`);
      if (ctl) { ctl.checked = true; ctl.dispatchEvent(new Event("change")); }
      await esp(250);
      const cards = [...document.querySelectorAll(`${lista}>.bcard`)];
      const soFav = !!ctl && cards.length > 0 && cards.every(x => { const s = x.querySelector(".favstar"); return s && FAV.has(tab, s.dataset.k); });
      if (ctl) { ctl.checked = false; ctl.dispatchEvent(new Event("change")); await esp(200); }
      const voltarFav = [...document.querySelectorAll(`${lista} .favstar`)].find(x => x.dataset.k === key);
      if (voltarFav && FAV.has(tab, key) !== antes) voltarFav.click();
      return { tab, estrela: true, ligou, filtro: !!ctl, soFav,
        restaurado: FAV.has(tab, key) === antes, estrelaGrande, ipNoFim };
    };
    const builds = await testar("builds", "t-builds", "#bList", false);
    const comps = await testar("comps", "t-builds", "#bComps .cc-grid", true);
    const pvp = await testar("pvp", "t-pvp", "#pvList", false);
    return { builds, comps, pvp };
  });
  const fvOk = x => x.estrela && x.ligou && x.filtro && x.soFav && x.restaurado && x.estrelaGrande && x.ipNoFim;
  conf("Favoritos: estrela e “Só favoritos” filtram Builds, Composições e PvP",
    fvOk(fv.builds) && fvOk(fv.comps) && fvOk(fv.pvp), fv);

  /* 8a. O card fechado inteiro aparenta ser clicável: hover muda fundo e borda, sem degradê */
  const estiloCard = () => p.evaluate(() => { const c = document.querySelector("#pvList>.bcard"), s = getComputedStyle(c);
    return { borda: s.borderTopColor, fundo: s.backgroundColor, imagem: s.backgroundImage }; });
  const antesHover = await estiloCard();
  await p.locator("#pvList>.bcard").first().hover();
  await p.waitForTimeout(150);
  const noHover = await estiloCard();
  conf("Cards: hover destaca o card inteiro, não só o botão",
    antesHover.imagem === "none" && noHover.imagem === "none" && noHover.fundo !== antesHover.fundo && noHover.borda !== antesHover.borda,
    { antesHover, noHover });

  /* 8a. Builds e PvP: um bloco de filtros só, sem fundo próprio */
  const bFiltros = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-builds").click();
    for (let i = 0; i < 100 && !document.querySelector("#bList>.bcard"); i++) await esp(100);
    const bloco = document.querySelector("#p-builds > .filter-block.b-filters");
    const titulo = bloco && bloco.querySelector(".filter-block-h strong");
    const est = getComputedStyle(bloco), body = bloco.querySelector(".filter-body");
    const linhas = [...body.querySelectorAll(".filter-row")].filter(x => !x.hidden);
    const rotulos = linhas.map(x => x.querySelector(".filter-l").getBoundingClientRect().right);
    const controles = linhas.map(x => x.lastElementChild.getBoundingClientRect().left);
    const alinhado = xs => Math.max(...xs) - Math.min(...xs) <= 1;
    const sumario = bloco.querySelector(":scope > summary.filter-block-h");
    const eraAccordion = bloco.tagName === "DETAILS" && bloco.open && !!sumario;
    sumario.click(); const fechou = !bloco.open; sumario.click(); const reabriu = bloco.open;
    return { titulo: titulo && titulo.textContent.trim(), dentro: !!bloco && !!bloco.querySelector("#bCont") && !!bloco.querySelector("#bWeapons"),
      semFundo: est.backgroundColor === "rgba(0, 0, 0, 0)" && est.borderTopWidth === "0px" &&
        getComputedStyle(body).backgroundColor === "rgba(0, 0, 0, 0)",
      colunas: getComputedStyle(body).gridTemplateColumns.split(" ").length,
      rotulosAlinhados: alinhado(rotulos), controlesAlinhados: alinhado(controles), eraAccordion, fechou, reabriu };
  });
  conf("Builds: filtros em accordion, agrupados e alinhados, sem fundo mais claro",
    bFiltros.titulo === "Filtros" && bFiltros.dentro && bFiltros.semFundo && bFiltros.colunas === 2 &&
    bFiltros.rotulosAlinhados && bFiltros.controlesAlinhados &&
    bFiltros.eraAccordion && bFiltros.fechou && bFiltros.reabriu, bFiltros);

  /* 8a. PvP: um painel de filtros e funções em dropbox com várias checkboxes */
  const pvFiltros = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-pvp").click();
    for (let i = 0; i < 100 && !document.querySelector("#pvList>.bcard"); i++) await esp(100);
    const painel = document.querySelector("#p-pvp > details.pv-filters");
    const titulo = painel && painel.querySelector(".filter-block-h strong");
    const faixasAntigas = document.querySelectorAll("#p-pvp > .row-ctl").length;
    const body = painel.querySelector(".filter-body");
    const linhas = [...body.querySelectorAll(".filter-row")].filter(g => !g.hidden);
    const grupos = linhas.map(g => g.querySelector(".filter-l").textContent.trim());
    const rotulos = linhas.map(x => x.querySelector(".filter-l").getBoundingClientRect().right);
    const controles = linhas.map(x => x.lastElementChild.getBoundingClientRect().left);
    const alinhado = xs => Math.max(...xs) - Math.min(...xs) <= 1;
    const switchJusto = id => {
      const x = document.getElementById(id);
      const soma = [...x.querySelectorAll(":scope > button")].reduce((a, b) => a + b.getBoundingClientRect().width, 0);
      return x.getBoundingClientRect().width <= soma + 6;
    };
    const switchesJustos = switchJusto("pvTam") && switchJusto("pvView");
    const fundosIguais = getComputedStyle(painel).backgroundColor ===
      getComputedStyle(document.querySelector("#p-builds .filter-block")).backgroundColor;
    const cont = document.getElementById("pvCont");
    const conteudoDropbox = !!cont && cont.classList.contains("msel") && !cont.classList.contains("seg");
    const caixasConteudo = cont ? cont.querySelectorAll(".msel-o input[type=checkbox]").length : 0;
    const role = document.getElementById("pvRole");
    const eraDropbox = !!role && role.classList.contains("msel") && !role.classList.contains("seg");
    const botoesRole = role ? role.querySelectorAll(":scope > button").length : -1;
    const cbs = role ? [...role.querySelectorAll(".msel-o input[type=checkbox]")] : [];
    const caixas = cbs.length, nomes = cbs.map(x => x.closest("label").textContent.trim());
    role.querySelector(".msel-b").click();
    const abriu = !role.querySelector(".msel-p").hidden;
    const marcar = nome => {
      const cb = [...role.querySelectorAll(".msel-o input")].find(x => x.closest("label").textContent.includes(nome));
      if (cb) { cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true })); }
      return !!cb;
    };
    const marcou = marcar("Tanks") && marcar("Melee");
    const pronto = role.querySelector(".msel-f .btn"); if (pronto) pronto.click();
    await esp(250);
    const sumario = painel.querySelector(":scope > summary.filter-block-h");
    const eraAccordion = painel.tagName === "DETAILS" && painel.open && !!sumario;
    sumario.click(); const fechou = !painel.open; sumario.click(); const reabriu = painel.open;
    const res = { painel: !!painel && titulo && titulo.textContent.trim() === "Filtros", faixasAntigas, grupos,
      eraAccordion, fechou, reabriu,
      semFundo: getComputedStyle(painel).backgroundColor === "rgba(0, 0, 0, 0)" && getComputedStyle(body).backgroundColor === "rgba(0, 0, 0, 0)",
      colunas: getComputedStyle(body).gridTemplateColumns.split(" ").length,
      rotulosAlinhados: alinhado(rotulos), controlesAlinhados: alinhado(controles), switchesJustos,
      fundosIguais, conteudoDropbox, caixasConteudo, eraDropbox, botoesRole,
      caixas, nomes, abriu, marcou, selecionadas: pvR.size,
      resumo: role.querySelector(".msel-v").textContent.trim(), contagem: document.getElementById("pvCount").textContent,
      orfa: [...document.querySelectorAll("#p-pvp .filter-row .seg.wrap")].some(seg => seg.children.length === 1) };
    pvR.clear(); renderPvp(); await esp(150);
    return res;
  });
  conf("PvP: filtros em accordion, alinhados e switches ajustados, funções em dropbox",
    pvFiltros.painel && pvFiltros.faixasAntigas === 0 && pvFiltros.semFundo && pvFiltros.fundosIguais &&
    pvFiltros.eraAccordion && pvFiltros.fechou && pvFiltros.reabriu &&
    pvFiltros.colunas === 2 && pvFiltros.rotulosAlinhados && pvFiltros.controlesAlinhados && pvFiltros.switchesJustos &&
    pvFiltros.grupos.join("|") === "Conteúdo|Grupo|Lista|Função|Ordem|Ações|Situação" &&
    pvFiltros.eraDropbox && pvFiltros.botoesRole === 1 && pvFiltros.caixas === 5 &&
    pvFiltros.conteudoDropbox && pvFiltros.caixasConteudo === 5 &&
    pvFiltros.abriu && pvFiltros.marcou && pvFiltros.selecionadas === 2 &&
    /Tanks/.test(pvFiltros.resumo) && /Melee/.test(pvFiltros.resumo) &&
    /Tanks/i.test(pvFiltros.contagem) && /Melee/i.test(pvFiltros.contagem) &&
    !pvFiltros.orfa, pvFiltros);

  /* 8a. Matchups: os nomes de skills e itens nos textos saem dos dicionários, com ícone e seletor PT/EN */
  const mu = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-matchup").click();
    for (let i = 0; i < 80 && !document.querySelector("#muCards .mu-c"); i++) await esp(100);
    const cards = [...document.querySelectorAll("#muCards .mu-c")], txt = cards.map(c => c.textContent).join(" ");
    cards[0].click(); /* "outras" (itens do set) só entra na ficha completa */
    for (let i = 0; i < 40 && !document.querySelector("#muBody .pt-sk"); i++) await esp(50);
    const ficha = document.getElementById("muBody").textContent;
    const antes = { cards: cards.length, icones: cards.reduce((n, c) => n + c.querySelectorAll(".pt-sk").length, 0),
      estocadas: /Estocadas/.test(txt), fantasma: /Golpe Fantasma/.test(txt), casaco: /Casaco de Espreitador/.test(ficha),
      ingles: /Lunging Stabs|Ghost Strike|Stalker Jacket/.test(txt + " " + ficha) };
    document.getElementById("muDlg").close();
    setLang("en");
    for (let i = 0; i < 80 && /Estocadas/.test(document.getElementById("muCards").textContent); i++) await esp(100);
    antes.en = /Lunging Stabs/.test(document.getElementById("muCards").textContent);
    setLang("pt");
    for (let i = 0; i < 80 && /Lunging Stabs/.test(document.getElementById("muCards").textContent); i++) await esp(100);
    return antes;
  });
  conf("Matchups: skills e itens traduzidos nos textos, com ícone e idioma",
    mu.cards > 0 && mu.estocadas && mu.fantasma && mu.casaco && !mu.ingles && mu.icones > 0 && mu.en, mu);

  /* 8b. Nossas builds: criar composição, ver build sozinha e voltar à composição */
  const nc = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-builds").click();
    localStorage.removeItem("nb:mine"); localStorage.removeItem("nb:view"); localStorage.removeItem("bSrc");
    NB_CLOUD = false; NB_REPO = []; NB_ALL = []; nbRefreshAll();
    document.querySelectorAll("#bSrc button")[1].click();
    for (let i = 0; i < 40 && !document.querySelector("#nbBox .nb-view"); i++) await esp(100);
    const constmk = (id, t, w, k) => ({ id, t, au: "Teste", k, ks: [k], data: "2026-11-28", votos: 0, w, wc: w.replace(/^T\d_/, "").replace(/@\d$/, "") });
    nbSaveMine([constmk("nc-a", "Build A", "T8_MAIN_SWORD", ""), constmk("nc-b", "Build B", "T8_2H_HAMMER", "")]);
    nbRefreshAll(); nbView = "build"; nbRender();
    const viewBotoes = [...document.querySelectorAll("#nbBox .nb-view button")].map(b => b.textContent.trim());
    /* Nossas não pode repetir os switches da comunidade nem mostrar as builds dela, mesmo após renderBuilds() */
    const origemNossas = [...document.querySelectorAll("#bSrc button")].map(b => b.textContent.trim()).join("|") === "Pela comunidade|Nossas";
    const vistasVisiveis = [...document.querySelectorAll("#p-builds .seg")].filter(s => !s.hidden && s.offsetParent !== null &&
      [...s.querySelectorAll("button")].some(b => b.textContent.trim() === "Individuais")).length;
    const estilo = sel => { const b = document.querySelector(sel + '[aria-pressed="true"]'); if (!b) return null;
      const s = getComputedStyle(b); return [s.backgroundColor, s.boxShadow, s.borderColor].join("|"); };
    const switchPadrao = estilo("#bSrc button") === estilo("#nbBox .nb-view button");
    if (typeof renderBuilds === "function") renderBuilds();
    /* a lista da comunidade pode ficar no DOM (escondida), mas nenhum card dela pode estar visível */
    const cardsComunidadeVisiveis = [...document.querySelectorAll("#bList .bcard")].filter(c => c.offsetParent !== null).length;
    const compsEscondido = document.getElementById("bComps").hidden;
    const cardsCompComunidadeVisiveis = [...document.querySelectorAll("#bComps .ccard")].filter(c => c.offsetParent !== null).length;
    const semComunidade = document.getElementById("bView").hidden && document.getElementById("bList").hidden &&
      compsEscondido && !cardsCompComunidadeVisiveis && !cardsComunidadeVisiveis && vistasVisiveis === 1;
    const fechado = document.querySelector("#nbBox .bcard:not(.open)");
    const padraoFechado = !!fechado && !!fechado.querySelector(".bc-show") && getComputedStyle(fechado.querySelector(".bgear")).display === "none";
    const voto = fechado && fechado.querySelector(".nb-vote"), ip = fechado && fechado.querySelector(".ip-badge");
    const votoCompacto = !!voto && !!ip && voto.getBoundingClientRect().width <= 40 &&
      ip.getBoundingClientRect().top > voto.getBoundingClientRect().top && !!ip.closest(".bc-act") && fechado.dataset.gbClick === "1";
    const criar = [...document.querySelectorAll("#nbBox .nb-bar button")].find(b => /Criar composição/.test(b.textContent));
    criar.click();
    for (let i = 0; i < 60 && !document.querySelector(".nb-cp-form .nb-vg-atalhos"); i++) await esp(100);
    const form = document.querySelector(".nb-cp-form");
    form.querySelector('input[type="text"]').value = "Composição de teste";
    /* vagas: Tank com 1 build e Healer com 2 opções (continua 1 vaga); a 3ª vaga é opcional */
    const atalho = t => [...form.querySelectorAll(".nb-vg-atalhos button")].find(b => b.textContent.includes(t)).click();
    const pega = nome => { const row = [...form.querySelectorAll(".nb-cp-it")].find(r => r.querySelector("b").textContent === nome);
      [...row.querySelectorAll("button")].find(b => /Adicionar|Nova vaga/.test(b.textContent)).click(); };
    atalho("Tank"); pega("Build B");
    atalho("Healer"); pega("Build A"); pega("Build B");
    atalho("Melee"); pega("Build A");
    const opc = [...form.querySelectorAll(".nb-vg")][2].querySelector(".nb-vg-tipo");
    [...opc.querySelectorAll("button")].find(b => b.textContent === "Opcional").click();
    const resumoVagas = form.querySelector(".nb-vg-resumo").textContent;
    const salvar = [...form.querySelectorAll("button")].find(b => /Salvar composição/.test(b.textContent));
    salvar.click();
    for (let i = 0; i < 60 && !document.querySelector("#nbBox .bcard.nb-comp"); i++) await esp(100);
    const salvo = JSON.parse(localStorage.getItem("nb:mine") || "[]").find(x => x.tipo === "comp") || {};
    const cartao = document.querySelector("#nbBox .bcard.nb-comp");
    const aberto = !!cartao && !!cartao.querySelector(".nb-cp-det");
    const ver = cartao && cartao.querySelector(".nb-cp-b .bc-act button");
    if (ver) ver.click();
    for (let i = 0; i < 60 && !document.querySelector("#nbBox .bcard.nb-comp.open .kx"); i++) await esp(100);
    const detalheDentro = !!document.querySelector("#nbBox .bcard.nb-comp.open .kx");
    const manteveComposicoes = nbView === "comp" && !!document.querySelector("#nbBox .bcard.nb-comp.open") &&
      document.querySelectorAll("#nbBox .bcard.open:not(.nb-comp)").length === 0;
    const trilha = [...document.querySelectorAll("#nbBox .bcard.nb-comp.open .cc-back")].find(b => /Composição de teste/.test(b.textContent));
    if (trilha) trilha.click();
    for (let i = 0; i < 60 && !document.querySelector("#nbBox .bcard.nb-comp.open .nb-cp-b"); i++) await esp(100);
    const voltou = !!document.querySelector("#nbBox .bcard.nb-comp.open .nb-cp-b") && !document.querySelector("#nbBox .bcard.nb-comp.open .kx");
    const resultado = {
      tipo: salvo.tipo, p: salvo.p && salvo.p.length, o: salvo.o && salvo.o.length, min: salvo.min, max: salvo.max,
      vagas: (salvo.v || []).map(v => v.b.length).join(","), resumoVagas,
      grupo: !!cartao && !!cartao.querySelector(".nb-cp-grupo") && !!cartao.querySelector(".btile.nb-stack"),
      cartao: !!cartao, aberto, detalheDentro, manteveComposicoes, trilha: !!trilha, voltou,
      texto: cartao ? /Composição de teste/.test(cartao.textContent) : false,
      padraoFechado, votoCompacto, view: nbView, viewBotoes, origemNossas, semComunidade, cardsComunidadeVisiveis,
      compsEscondido, cardsCompComunidadeVisiveis, switchPadrao
    };
    return resultado;
  });
  conf("Nossas builds: composição abre os detalhes da build dentro dela e volta à lista",
    nc.tipo === "comp" && nc.p === 2 && nc.o === 1 && nc.min === 2 && nc.max === 3 && nc.vagas === "1,2,1" && nc.grupo &&
    /Principais 2/.test(nc.resumoVagas) && nc.cartao && nc.aberto && nc.detalheDentro && nc.manteveComposicoes &&
    nc.trilha && nc.voltou && nc.texto &&
    nc.padraoFechado && nc.votoCompacto && nc.view === "comp" && nc.viewBotoes.join("|") === "Individuais|Composições" &&
    nc.origemNossas && nc.semComunidade && nc.compsEscondido && !nc.cardsCompComunidadeVisiveis && nc.switchPadrao, nc);

  /* 8b-1. A regra do cartão sem capa não pode alcançar os cards das vagas: o nome deles tem que ficar abaixo dos ícones. */
  const ncLayout = await p.evaluate(() => {
    const r = el => el ? el.getBoundingClientRect() : null;
    const colide = (a, b) => !!a && !!b &&
      Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
      Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) > 4;
    const comp = document.querySelector("#nbBox .bcard.nb-comp.nb-sem-capa");
    const tituloComp = comp && comp.querySelector(":scope > .bc-top > .bc-mid");
    const cartoes = [...(comp ? comp.querySelectorAll(".nb-cp-b") : [])];
    const pares = cartoes.map(b => ({
      show: r(b.querySelector(".bc-show")), mid: r(b.querySelector(".bc-mid")),
      linha: b.querySelector(".bc-mid") ? getComputedStyle(b.querySelector(".bc-mid")).gridRowStart : ""
    }));
    /* o nome da build não pode aparecer duas vezes (negrito + .bc-wlabel) no mesmo card */
    const repeticoes = cartoes.filter(b => {
      const nome = b.querySelector(".bc-wlabel")?.textContent?.trim();
      return !!nome && [...b.querySelectorAll(".bc-mid *")].filter(x => !x.children.length && x.textContent.trim() === nome).length > 1;
    }).length;
    return { vagas: pares.length, colisoes: pares.filter(x => colide(x.show, x.mid)).length,
      abaixo: pares.filter(x => x.show && x.mid && x.mid.top >= x.show.bottom - 1).length,
      linhas: [...new Set(pares.map(x => x.linha))].join(","), repeticoes,
      tituloCompLinha: tituloComp ? getComputedStyle(tituloComp).gridRowStart : "" };
  });
  conf("Composição sem capa: título sobe, nomes das vagas ficam abaixo dos ícones e não repetem",
    ncLayout.vagas > 0 && ncLayout.colisoes === 0 && ncLayout.abaixo === ncLayout.vagas &&
    ncLayout.linhas === "2" && ncLayout.repeticoes === 0 && ncLayout.tituloCompLinha === "1", ncLayout);
  await p.setViewportSize({ width: 390, height: 844 });
  const ncEstreito = await p.evaluate(() => {
    nbView = "comp"; nbRender();
    const cartao = document.querySelector("#nbBox .bcard.nb-comp");
    const r = cartao && cartao.getBoundingClientRect();
    return { largura: r && Math.round(r.width), tela: window.innerWidth, cabe: !!r && r.width <= window.innerWidth + 2,
      botoes: !!cartao && [...cartao.querySelectorAll("button")].every(b => b.getBoundingClientRect().width > 0) };
  });
  conf("composição cabe na tela estreita", ncEstreito.cabe && ncEstreito.botoes, ncEstreito);
  await p.setViewportSize({ width: 1440, height: 1000 });
  await p.evaluate(() => { localStorage.removeItem("nb:mine"); localStorage.removeItem("nb:view"); localStorage.removeItem("bSrc"); NB_CLOUD = false; NB_REPO = []; nbRefreshAll(); });

  /* 8c. Nossas > Individuais: o dropbox de Arma aplica só no Pronto e o "×" volta para Todas.
     Usa cliques reais: o erro acontecia quando um clique no × caía num widget antigo, já reconstruído. */
  await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-builds").click();
    localStorage.removeItem("nb:mine"); localStorage.removeItem("nb:view"); localStorage.removeItem("bSrc");
    NB_CLOUD = false; NB_REPO = []; NB_ALL = []; nbRefreshAll();
    document.querySelectorAll("#bSrc button")[1].click();
    for (let i = 0; i < 40 && !document.querySelector("#nbBox .nb-view"); i++) await esp(100);
    const mk = (id, t, w, k) => ({ id, t, au: "Teste", k, ks: [k], data: "2026-11-28", votos: 0, w, wc: w.replace(/^T\d_/, "").replace(/@\d$/, "") });
    nbSaveMine([mk("na", "Build A", "T8_MAIN_SWORD", ""), mk("nb", "Build B", "T8_2H_HAMMER", "")]);
    nbRefreshAll(); nbView = "build"; nbRender();
  });
  await p.waitForSelector("#nbBox .bweapons .msel-b");
  const lerArma = () => p.evaluate(() => ({ resumo: document.querySelector("#nbBox .bweapons .msel-v")?.textContent.trim(),
    linhas: [...nbLine], cards: document.querySelectorAll("#nbBox .bcard:not(.open)").length }));
  const armaInicial = await lerArma();
  await p.click("#nbBox .bweapons .msel-b");
  await p.locator("#nbBox .bweapons .msel-o input").first().check();
  const armaMarcado = await lerArma();
  await p.click("#nbBox .bweapons > .msel-x");
  const armaLimpo = await lerArma();
  await p.click("#nbBox .bweapons .msel-b");
  await p.locator("#nbBox .bweapons .msel-o input").first().check();
  await p.click("#nbBox .bweapons .msel-f .btn");
  const armaPronto = await lerArma();
  conf("Nossas > Individuais: filtro de Arma aplica no Pronto e o × volta para Todas",
    armaInicial.resumo === "Todas" && armaMarcado.resumo !== "Todas" && armaMarcado.linhas.length === 0 &&
    armaMarcado.cards === armaInicial.cards && armaLimpo.resumo === "Todas" && armaLimpo.linhas.length === 0 &&
    armaLimpo.cards === armaInicial.cards && armaPronto.linhas.length === 1 && armaPronto.cards < armaInicial.cards,
    { armaInicial, armaMarcado, armaLimpo, armaPronto });
  await p.evaluate(() => { localStorage.removeItem("nb:mine"); localStorage.removeItem("nb:view"); localStorage.removeItem("bSrc"); NB_CLOUD = false; NB_REPO = []; nbRefreshAll(); });

  /* 8d. Nuvem: peças salvas como texto (formato antigo) não podem impedir a lista de builds.
     Antes, gbStrip estourava na primeira build e "Todas"/martelo+arco ficavam vazias. */
  const errosAntesNuvem = erros.length;
  await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-builds").click();
    localStorage.removeItem("nb:mine"); localStorage.removeItem("nb:view"); localStorage.removeItem("bSrc");
    const mk = (id, t, w, texto) => {
      const wc = w.replace(/^T\d_/, "").replace(/@\d$/, "");
      const b = { id, t, au: "Teste", k: "", ks: [""], data: "2026-11-28", votos: 0, w, wc, cloud: true };
      if (texto) Object.assign(b, { o: "", h: "T8_HEAD_PLATE_SET1", a: "T8_ARMOR_PLATE_SET1", s: "T8_SHOES_PLATE_SET1", c: "T8_CAPE", p: "T8_POTION_BERSERK", f: "T8_MEAL_SANDWICH" });
      else Object.assign(b, { o: [], h: ["T8_HEAD_PLATE_SET1"], a: ["T8_ARMOR_PLATE_SET1"], s: ["T8_SHOES_PLATE_SET1"], c: ["T8_CAPE"], p: ["T8_POTION_BERSERK"], f: ["T8_MEAL_SANDWICH"] });
      return b;
    };
    NB_CLOUD = true;
    NB_REPO = [mk("nu-arco", "Arco da nuvem", "T8_2H_BOW", true), mk("nu-martelo", "Martelo da nuvem", "T8_2H_HAMMER", true), mk("nu-espada", "Espada da nuvem", "T8_MAIN_SWORD", false)];
    NB_ALL = []; nbLine = []; nbCont = []; nbRefreshAll();
    document.querySelectorAll("#bSrc button")[1].click();
    for (let i = 0; i < 40 && !document.querySelector("#nbBox .nb-view"); i++) await esp(100);
    nbView = "build"; nbRender();
  });
  await p.waitForSelector("#nbBox .bweapons .msel-b");
  const lerNuvem = () => p.evaluate(() => ({ resumo: document.querySelector("#nbBox .bweapons .msel-v")?.textContent.trim(),
    linhas: [...nbLine], cards: document.querySelectorAll("#nbBox .bcard:not(.open)").length,
    contagem: document.getElementById("nbCount")?.textContent.trim(),
    vazias: [...document.querySelectorAll("#nbBox .nb-sec .empty")].map(x => x.textContent.trim()),
    normalizado: NB_ALL.every(b => ["o", "h", "a", "s", "c", "p", "f"].every(s => b[s] == null || Array.isArray(b[s]))) }));
  const nuvemTodas = await lerNuvem();
  await p.click("#nbBox .bweapons .msel-b");
  const rotulosNuvem = await p.locator("#nbBox .bweapons .msel-o .msel-t").allTextContents();
  for (const alvo of ["Martelos", "Arcos"]) {
    const i = rotulosNuvem.findIndex(x => x && x.startsWith(alvo));
    if (i >= 0) await p.locator("#nbBox .bweapons .msel-o input").nth(i).check();
  }
  await p.click("#nbBox .bweapons .msel-f .btn");
  const nuvemMarcadas = await lerNuvem();
  await p.click("#nbBox .bweapons > .msel-x");
  const nuvemLimpa = await lerNuvem();
  conf("Nuvem: builds com peças em texto aparecem no Todas e no filtro de Arma",
    nuvemTodas.normalizado && nuvemTodas.cards === 3 && nuvemTodas.contagem === "3 builds" && !nuvemTodas.vazias.length &&
    nuvemMarcadas.linhas.length === 2 && nuvemMarcadas.cards === 2 && nuvemMarcadas.contagem === "2 builds" &&
    nuvemLimpa.resumo === "Todas" && nuvemLimpa.linhas.length === 0 && nuvemLimpa.cards === 3 &&
    erros.length === errosAntesNuvem,
    { nuvemTodas, rotulosNuvem, nuvemMarcadas, nuvemLimpa, erros: erros.slice(errosAntesNuvem) });
  await p.evaluate(() => { localStorage.removeItem("nb:mine"); localStorage.removeItem("nb:view"); localStorage.removeItem("bSrc"); nbLine = []; nbCont = []; NB_CLOUD = false; NB_REPO = []; NB_ALL = []; nbRefreshAll(); });

  /* 8b. Criar build: a habilidade de poção/capa já vem com o item, sem seletor */
  const auto = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-builds").click();
    document.querySelectorAll("#bSrc button")[1].click();
    for (let i = 0; i < 60 && !document.querySelector("#nbBox .nb-bar button"); i++) await esp(100);
    const criar = [...document.querySelectorAll("#nbBox .nb-bar button")].find(b => /Criar build/.test(b.textContent));
    if (!criar) return { erro: "sem botão criar build" };
    criar.click();
    for (let i = 0; i < 80 && !document.querySelector("#nbBox .nb-form .nb-kg"); i++) await esp(100);
    await cosLoad();
    const escolher = async (lab, filtro, tier) => {
      const vaga = () => [...document.querySelectorAll("#nbBox .nb-kg .nb-cell")].find(c => c.title === lab);
      const cell = vaga(); if (!cell) return { erro: "sem casa " + lab };
      cell.click();
      for (let i = 0; i < 60 && !document.querySelector("#nbBox .nb-res .nb-it"); i++) await esp(100);
      const sel = document.querySelector('#nbBox .nb-ph select[aria-label="Tier"]');
      if (sel && tier) { sel.value = tier; sel.dispatchEvent(new Event("input")); await esp(100); }
      const bt = [...document.querySelectorAll("#nbBox .nb-res .nb-it")].find(x => filtro.test(x.textContent));
      if (!bt) return { erro: "sem item " + lab };
      bt.click(); await esp(150);
      const viva = vaga(), bdg = viva && viva.querySelector("img.nb-consi"), card = document.querySelector("#nbBox .nb-autosk .nb-skcard");
      const nome = card && card.querySelector(".nb-sktx b"), desc = card && card.querySelector(".nb-sktx small");
      return { badge: !!bdg, spell: bdg && bdg.dataset.spell, cartao: !!card,
        nome: nome && nome.textContent, desc: desc && desc.textContent,
        semEscolha: !/Escolha as habilidades/.test(document.querySelector("#nbBox .nb-pick").textContent || "") };
    };
    const pocao = await escolher("Poção", /Cura/, "6");
    const peixe = await escolher("Comida", /Peixe-gato Bocudo/, "7");
    const capa = await escolher("Capa", /Bridgewatch|Thetford|Martlock|Lymhurst/, "8");
    return { pocao, peixe, capa };
  });
  conf("Criar build: habilidade automática vem com a peça, sem seletor",
    auto.pocao && auto.pocao.badge && /^POTION_HEAL_P\d$/.test(auto.pocao.spell || "") && auto.pocao.cartao && /Restaura/.test(auto.pocao.desc || "") && auto.pocao.semEscolha &&
    auto.peixe && auto.peixe.badge && /^FOOD_FISH_FRESHWATER_7_RAW$/.test(auto.peixe.spell || "") && auto.peixe.cartao && /Regeneração de Energia/.test(auto.peixe.desc || "") && auto.peixe.semEscolha &&
    auto.capa && auto.capa.badge && /^PASSIVE_CAPE_/.test(auto.capa.spell || "") && auto.capa.cartao && /Quando|Condição/.test(auto.capa.desc || "") && auto.capa.semEscolha, auto);
  await p.evaluate(() => { localStorage.removeItem("nb:view"); nbRefreshAll(); });

  /* 8c. Patch notes: ícones de item (traduzido, inglês, grupos) e de skill (hab, nota, correções) */
  const pi = await p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    document.getElementById("t-patch").click();
    for (let i = 0; i < 60 && !(PATCHES && PT_NOMES && GEAR && PT_SKS && document.querySelectorAll("#patchBox .pt-ic").length); i++) await esp(200);
    const ic = item => { const x = ptIcone({ item }); return x && x.dataset.item; };
    const skills = sel => [...document.querySelectorAll(sel)].map(x => x.dataset.skill);
    return {
      carregado: !!PATCHES && !!PT_NOMES && !!GEAR && !!PT_SKS,
      naTela: document.querySelectorAll("#patchBox .pt-ic").length,
      traduzido: ic("Som Equilibrado"),
      ingles: ic("Evensong"),
      machadao: ic("Machadão"),
      grupoGelo: ic("todos os Cajados de Gelo"),
      grupoLuvas: ic("todas as Luvas de Guerra"),
      grupoMachados: ic("todos os Machados"),
      grupoSagrados: ic("todos os Cajados Sagrados"),
      grupoTecido: ic("Todas as Armaduras de Tecido"),
      gruposEn: ["all Axes", "all Holy Staffs", "all Nature Staffs", "all Quarterstaffs"].map(ic),
      rotulo: document.querySelector("#t-patch .tl").textContent.trim(),
      skTotal: document.querySelectorAll("#patchBox .pt-sk").length,
      skHab: skills("#pt-0 .pt-hab .pt-sk"),
      skNota: skills("#pt-1 .pt-nota .pt-sk"),
      skCorrecao: skills("#pt-fixes .pt-sk"),
      skAnteriores: document.querySelectorAll("#pt-ant .pt-sk").length
    };
  });
  conf("patch notes mostram ícones com nome traduzido, inglês e grupos",
    pi.carregado && pi.naTela > 0 && pi.traduzido === "T8_2H_ARCANE_RINGPAIR_AVALON" && pi.ingles === pi.traduzido &&
    pi.machadao === "T8_2H_AXE" && pi.grupoGelo === "T8_MAIN_FROSTSTAFF" && pi.grupoLuvas === "T8_2H_KNUCKLES_SET1" &&
    pi.grupoMachados === "T8_2H_AXE" && pi.grupoSagrados === "T8_MAIN_HOLYSTAFF" && pi.grupoTecido === "T8_ARMOR_CLOTH_SET3" &&
    JSON.stringify(pi.gruposEn) === JSON.stringify(["T8_2H_AXE", "T8_MAIN_HOLYSTAFF", "T8_MAIN_NATURESTAFF", "T8_2H_QUARTERSTAFF"]) &&
    pi.rotulo === "Patch", pi);
  conf("patch notes colam ícone de skill na hab, na nota e nas correções",
    pi.skTotal > 10 && pi.skHab.includes("ARCANE_METEOR") && pi.skNota.includes("AXE_CHARGE") &&
    pi.skCorrecao.includes("REJUVENATION") && pi.skAnteriores > 0, pi);

  /* 8c. cartão do programa na aba Versão: mostra só a nota ligada à versão no ar; sem nota ligada, diz que não mudou */
  const cartaoPrograma = () => p.evaluate(async () => {
    const esp = ms => new Promise(f => setTimeout(f, ms));
    const j = u => fetch(u + "?" + Date.now(), { cache: "no-store" }).then(r => r.json());
    const versao = (await j("programa/versao.json")).versao, itens = (await j("novidades.json")).itens || [];
    const nota = itens.find(x => x.programa === versao) || null, prog = () => document.querySelector("#vBox .v-prog")?.innerText || "";
    const pronto = () => prog().includes("v" + versao) && (nota ? (nota.itens || []).every(t => prog().includes(t)) : /não mudou/i.test(prog()));
    for (let i = 0; i < 200 && !pronto(); i++) await esp(100);
    /* textos de outras entradas (do site ou de outras versões) que não podem aparecer no cartão do programa */
    const intrusos = itens.filter(x => x !== nota).flatMap(x => x.itens || []).filter(t => !(nota?.itens || []).includes(t) && prog().includes(t));
    return { versao, temNota: !!nota, pronto: pronto(), dizSemMudanca: /(sem mudança no programa|não mudou)/i.test(prog()), intrusos,
      ligadas: itens.filter(x => /^2\.3\.1[56]$/.test(x.programa || "")).length, prog: prog().slice(0, 300) };
  });
  const nv = await cartaoPrograma();
  conf("cartão do programa mostra só a nota da versão no ar",
    nv.pronto && nv.dizSemMudanca === !nv.temNota && nv.intrusos.length === 0 && nv.ligadas === 0, nv);
  /* versão que veio só para acompanhar o site (simulada: nenhuma novidade é ligada a ela) */
  await p.route("**/programa/versao.json*", r => r.fulfill({ json: { versao: "99.0.0", sha256: "0".repeat(64) } }));
  await p.route("https://api.github.com/**", r => r.abort());
  await p.evaluate(() => renderVersao());
  const nvSem = await cartaoPrograma();
  conf("cartão do programa sem nota diz que o programa não mudou",
    nvSem.versao === "99.0.0" && !nvSem.temNota && nvSem.pronto && nvSem.dizSemMudanca && nvSem.intrusos.length === 0, nvSem);
  await p.unroute("**/programa/versao.json*"); await p.unroute("https://api.github.com/**");

  /* 9. Refino: T2 e T3 na lista, e refinar sem foco */
  const rf = await p.evaluate(async () => { document.getElementById("t-refino").click();
    OF.tiers.clear(); OF.tiers.add(2); OF.tiers.add(3); renderOf();
    for (let i = 0; i < 60; i++) { await new Promise(f => setTimeout(f, 250)); if (document.querySelectorAll("#p-refino .of-rec").length) break; }
    const com = [...document.querySelectorAll("#p-refino .of-rec")].map(x => x.textContent);
    const it = ofItems("refine").find(x => x.id === "T3_PLANKS"), mF = ofModel(it);
    const fc = document.getElementById("ofFocus"); fc.checked = false; fc.dispatchEvent(new Event("change"));
    for (let i = 0; i < 20; i++) { await new Promise(f => setTimeout(f, 250)); if (/sem foco/.test(document.querySelector("#p-refino .of-rec")?.textContent || "")) break; }
    const sem = [...document.querySelectorAll("#p-refino .of-rec")].map(x => x.textContent), mS = ofModel(it);
    fc.checked = true; fc.dispatchEvent(new Event("change")); OF.tiers.clear();
    return { nCom: com.length, focoCom: /foco/.test(com[0] || ""), nSem: sem.length, semFoco: /sem foco/.test(sem[0] || ""), rrF: mF && mF.rr, rrS: mS && mS.rr, nS: mS && mS.N, fcS: mS && mS.fc, ing: it && it.ing.map(g => g.id + "x" + g.n) }; });
  conf("refino mostra T2 e T3 e refina sem foco", rf.nCom >= 5 && rf.semFoco && rf.nS === 100 && rf.fcS === 0 && rf.rrS < rf.rrF && String(rf.ing) === "T3_WOODx2,T2_PLANKSx1", rf);

  /* 10. compra em mais de uma cidade: vale a mais barata entre as marcadas */
  const bc = await p.evaluate(() => { const id = "T5_PLANKS", r = DATA.itens[id] || {}; const cs = SHOP_LOCS.filter(c => r[c] && r[c][0] > 0);
    const dois = cs.slice(0, 2), esperado = Math.min(...dois.map(c => r[c][0]));
    OF.buyS = "inst"; OF.buyC = new Set(dois); const b = pickBuy(id); OF.buyC = new Set(); OF.buyS = "auto"; ofCards();
    const lista = document.querySelectorAll("#ofBuyList .of-opt").length;
    return { SHOP_N: SHOP_LOCS.length, dois, p: b && b.p, c: b && b.c, esperado, lista, ui: !!document.querySelector("#bmBuyC.msel") }; });
  const oc = await p.evaluate(() => { DATA.itens.T9_TESTE = { Lymhurst: [2576, 0, 1, 0], Brecilien: [2850, 1805, 1, 1], Martlock: [2775, 2400, 1, 1] };
    OF.buyS = "ordem"; const a = pickBuy("T9_TESTE"); OF.buyC = new Set(["Lymhurst"]); const b = pickBuy("T9_TESTE"); OF.buyC = new Set(); OF.buyS = "auto"; delete DATA.itens.T9_TESTE;
    return { a, b }; });
  conf("ordem de compra ignora lance perdido e cai na compra na hora sem ordem", oc.a.p === 2400 && oc.a.mode === "ordem" && oc.b.p === 2576 && oc.b.mode === "inst", oc);
  const au = await p.evaluate(() => { DATA.itens.T9_VENDA = { Lymhurst: [100000, 60000, 1, 1], Martlock: [98000, 97000, 1, 1], Thetford: [102000, 0, 1, 0], Caerleon: [180000, 0, 1, 0] };
    const pega = s => { OF.sellS = s; const x = pickSell("T9_VENDA"); return x && [x.p, x.c, x.mode]; };
    const o = { auto: pega("auto"), ordem: pega("ordem"), inst: pega("inst") }; OF.sellS = "auto"; delete DATA.itens.T9_VENDA; return o; });
  conf("estratégia de venda: automático pesa as taxas e ignora anúncio fora da curva", String(au.ordem) === "102000,Thetford,ordem" && String(au.inst) === "97000,Martlock,inst" && String(au.auto) === "102000,Thetford,ordem", au);
  conf("compra aceita mais de uma cidade", bc.dois.length === 2 && bc.p === bc.esperado && bc.dois.includes(bc.c) && bc.lista === 1 + bc.SHOP_N && bc.ui, bc);

  /* 11. Cozinha: estratégia e cidades de venda */
  const cv = await p.evaluate(async () => { document.getElementById("t-cozinha").click(); await new Promise(f => setTimeout(f, 4000));
    DATA.itens.T9_SOPA = { Lymhurst: [1000, 600, 1, 1], Martlock: [980, 970, 1, 1], Thetford: [1020, 0, 1, 0], Caerleon: [1800, 0, 1, 0] };
    const o = {}; for (const s of ["auto", "ordem", "inst", "tipico"]) { CKV.s = s; const x = ckSale("T9_SOPA"); o[s] = x && [x.p, x.c, x.mode]; }
    CKV.s = "auto"; CKV.c = new Set(["Lymhurst"]); o.lym = ckSale("T9_SOPA"); CKV.c = new Set(); delete DATA.itens.T9_SOPA;
    document.querySelector('#ckVS [data-v="inst"]').click(); for (let i = 0; i < 40 && !/na hora/.test(document.querySelector("#ckTable .ck-venda small")?.textContent || ""); i++) await new Promise(f => setTimeout(f, 500));
    o.cel = document.querySelector("#ckTable .ck-venda small")?.textContent || ""; document.querySelector('#ckVS [data-v="auto"]').click();
    o.ui = !!document.querySelector("#ckVC.msel"); return o; });
  conf("Cozinha escolhe a venda pela estratégia e pela cidade", String(cv.ordem) === "1020,Thetford,ordem" && String(cv.inst) === "970,Martlock,inst" && String(cv.auto) === "1020,Thetford,ordem" && cv.tipico[2] === "tipico" && cv.lym.c === "Lymhurst" && /na hora/.test(cv.cel) && cv.ui, cv);

  /* 12. Transporte: rota com lucro depois das taxas, carga pela montaria e pelo que o destino vende */
  const tr = await p.evaluate(async () => { document.getElementById("t-transp").click(); await new Promise(f => setTimeout(f, 6000)); await bagData();
    const id = "T1_FACTION_FOREST_TOKEN_1"; DATA.itens[id] = { Lymhurst: [3000, 2900, 1, 1], Martlock: [4000, 3500, 1, 1], Thetford: [4100, 0, 1, 0] };
    OF2.hs[id + "|Martlock"] = { vol: 100, avg: 4000 }; OF2.hs[id + "|Thetford"] = { vol: 10, avg: 4100 };
    Object.assign(TR, { grp: "hearts", buy: "auto", sell: "auto", mount: "T8_MOUNT_OX", cash: "", dias: 3, seguro: false }); TR.de = new Set(["Lymhurst"]); TR.para = new Set(["Martlock", "Thetford"]);
    const rs = trRoutes([{ api: id, id, nm: "x", t: 1, e: 0, kind: "Coração" }]); TR.de = new Set(); TR.para = new Set();
    return { n: rs.length, r: rs.map(r => [r.b, Math.round(r.lucro), r.n, r.lim.join("+"), r.buy.mode, r.sell.mode]), cards: document.querySelectorAll(".tr-card").length }; });
  conf("transporte calcula rota, carga e limite de vendas", tr.n === 2 && tr.r[0][0] === "Martlock" && tr.r[0][2] === 300 && tr.r[1][2] === 30 && tr.r[1][3] === "vendas", tr);

  /* 13. Rotação de craft: bônus só na cidade certa, foco da visita respeitado, ordens por cidade */
  const rot = await p.evaluate(async () => { localStorage.removeItem("rotacao"); document.getElementById("t-rot").click(); await new Promise(f => setTimeout(f, 5000));
    const it = rotCatalogo().find(x => x.city === "Martlock" && x.t === 6 && x.e === 0); ROT.itens = { Martlock: [it.id] }; await rotEnsure(document.getElementById("rotNote"));
    const a = rotModel(it, "Martlock"), b = rotModel(it, "Lymhurst"), pl = rotPlano("Martlock", rotFocoVisita(), 0);
    renderRot(); await new Promise(f => setTimeout(f, 3000));
    return { cat: rotCatalogo().length, rA: a.rF, rB: b.rF, foco: pl.foco, max: rotFocoVisita(), n: pl.linhas[0] && (pl.linhas[0].nF + pl.linhas[0].nN), hoje: /Martlock/.test(document.getElementById("rotHoje").textContent), ord: document.querySelectorAll("#rotOrd table").length }; });
  conf("rotação aplica bônus da cidade, respeita o foco e lista as ordens", rot.cat > 1000 && rot.rA > rot.rB && rot.foco <= rot.max && rot.n > 0 && rot.hoje && rot.ord === 1, rot);
  const rdet = await p.evaluate(async () => { const it = rotCatalogo().find(x => x.city === "Martlock" && x.t === 6 && x.e === 0); ROT.itens = { Martlock: [it.id] }; ROT.qtd = {};
    await renderRot(); const inp = document.querySelector("#rotCid .rot-q input"); const sug = inp && +inp.value;
    inp.value = "12"; inp.dispatchEvent(new Event("change")); await new Promise(f => setTimeout(f, 1500));
    const l = rotPlano("Martlock", rotFocoVisita(), 0).linhas[0], d = document.querySelector("#rotCid .rot-det");
    const r = { sug, n: l.nF + l.nN, salvo: ROT.qtd.Martlock && ROT.qtd.Martlock[it.id], mats: d.querySelectorAll(".rot-mt tbody tr img, .rot-mt tbody tr .ico").length, cmp: d.querySelectorAll(".rot-det2 .rot-cmp tbody tr").length, linhas: d.querySelectorAll(".rot-plf").length };
    ROT.qtd = {}; rotSave(); return r; });
  conf("rotação: quantidade escolhida vale e fica salva; cidade mostra materiais com imagem e detalhes", rdet.sug > 0 && rdet.n === 12 && rdet.salvo === 12 && rdet.mats > 0 && rdet.cmp === 6 && rdet.linhas === 2, rdet);
  const rtet = await p.evaluate(() => { const it = rotCatalogo().find(x => x.city === "Martlock" && x.t === 6 && x.e === 0); ROT.itens = { Martlock: [it.id] }; ROT.qtd = {};
    const m = rotModel(it, "Martlock"); ROT.vDias = 3; ROT.fatia = 50; const a = rotPlano("Martlock", rotFocoVisita(), 0).linhas[0];
    ROT.vDias = 6; const b = rotPlano("Martlock", rotFocoVisita(), 0).linhas[0]; ROT.vDias = 3;
    return { vol: m.vol, a: a.n, b: b.n, esperado: Math.floor(m.vol * 0.5 * 3) }; });
  conf("rotação: sugestão não passa do que você vende no prazo", rtet.a === rtet.esperado && rtet.b >= rtet.a, rtet);
  const hmed = await p.evaluate(() => { const dia = i => new Date(Date.now() - i * 864e5).toISOString().slice(0, 10) + "T00:00:00";
    const pico = histDias([{ data: [[1, 40], [2, 3], [3, 2], [4, 3], [5, 2], [6, 3], [7, 2]].map(([d, n]) => ({ timestamp: dia(d), item_count: n, avg_price: 100 })) }]);
    const lento = histDias([{ data: [{ timestamp: dia(3), item_count: 1, avg_price: 80e6 }] }]);
    const hoje = histDias([{ data: [{ timestamp: dia(0), item_count: 500, avg_price: 1 }] }]);
    return { pico: pico.vol, media: pico.media, lento: lento.vol, hoje: hoje.vol, nota: !!volNota(pico) }; });
  conf("vendas por dia: mediana dos 7 dias, item lento usa a média, hoje não conta", hmed.pico === 3 && hmed.media > 7 && Math.abs(hmed.lento - 1 / 7) < 1e-9 && hmed.hoje === 0 && hmed.nota, hmed);
  const cenc2 = await p.evaluate(async () => { document.getElementById("t-cozinha").click(); await new Promise(f => setTimeout(f, 1500)); await ensureCook();
    const a = cookModel("T8_MEAL_STEW"), b = cookModel("T8_MEAL_STEW@2"), pz = cookModel("T6_POTION_HEAL@3"), mol = b && b.parts.find(x => x.iid === "T1_FISHSAUCE_LEVEL2");
    SRC.ckO = { ...(SRC.ckO || {}), T1_FISHSAUCE_LEVEL2: "faco" }; const f = cookModel("T8_MEAL_STEW@2"), mf = f && f.parts.find(x => x.iid === "T1_FISHSAUCE_LEVEL2");
    const esperado = 45 * ckBuy("T1_FISHCHOPS").p + 3 * ckBuy("T1_SEAWEED").p; delete SRC.ckO.T1_FISHSAUCE_LEVEL2;
    CK_ENC.clear(); CK_ENC.add(2); await renderCook(); const linhas = [...document.querySelectorAll("#ckTable tbody tr[data-fav]")].map(tr => tr.dataset.fav);
    CK_ENC.clear(); CK_ENC.add(0); renderCook();
    const craft = ofItems("meal").find(x => x.id === "T8_MEAL_STEW@1");
    return { nome: b && b.name, mol: mol && mol.c, custo: a && b && mol ? Math.round(b.cost - a.cost - mol.c * mol.p.p) : null, foco: COOK.r["T8_MEAL_STEW@2"][3], ext: pz && pz.parts.some(x => x.iid === "T1_ALCHEMY_EXTRACT_LEVEL3"),
      faco: mf && mf.p.src === "faco" && Math.round(mf.p.p) === Math.round(esperado), linhas: linhas.length, so2: linhas.every(x => x.endsWith("@2")), craftE: craft && craft.e }; });
  conf("cozinha: comida e poção encantadas com molho de peixe e extrato arcano no custo", cenc2.nome === "Guisado de Carne .2" && cenc2.mol === 90 && cenc2.custo === 0 && cenc2.foco === 1152 && cenc2.ext && cenc2.faco && cenc2.linhas > 0 && cenc2.so2 && cenc2.craftE === 1, cenc2);
  const pxv = await p.evaluate(async () => { const id = "T4_TESTE_VENDA", H = (c, vol, avg) => { OF2.hs[id + "|" + c] = { vol, avg }; };
    const r = { Bridgewatch: [130000, 0], "Fort Sterling": [110000, 100000], Lymhurst: [120000, 0] };
    H("Bridgewatch", 0, 0); H("Fort Sterling", 18, 105000); H("Lymhurst", 16, 122000);
    const sem = PX.melhorVenda(r, Object.keys(r), "auto"), com = PX.melhorVenda(r, Object.keys(r), "auto", { id });
    const cap = PX.melhorVenda({ Lymhurst: [200000, 0] }, ["Lymhurst"], "auto", { id });
    const capQ = PX.melhorVenda({ Lymhurst: [200000, 0] }, ["Lymhurst"], "auto", { id, qual: 3 });
    H("Fort Sterling", 0.5, 105000); H("Lymhurst", 0.4, 122000); const pouco = PX.melhorVenda(r, Object.keys(r), "ordem", { id });
    const ordem = PX.melhorVenda({ "Fort Sterling": [0, 90000] }, ["Fort Sterling"], "auto", { id });
    const velho = window.apiJSON; window.apiJSON = async () => [{ item_id: "X", city: "Black Market", buy_price_max: 17000, buy_price_max_date: new Date().toISOString().slice(0, 19), sell_price_min: 0 },
      { item_id: "X", city: "Bridgewatch", sell_price_min: 130000, sell_price_min_date: new Date().toISOString().slice(0, 19), buy_price_max: 0 }];
    let menu; try { menu = (await imPrecos(["X"], 1, true)).X; } finally { window.apiJSON = velho; }
    return { sem: sem && sem.c, com: com && com.c + ":" + com.p, cap: cap && cap.p + ":" + cap.anuncio, capQ: capQ && capQ.p, pouco: pouco && pouco.c + ":" + !!pouco.semSaida, ordem: ordem && ordem.mode + ":" + !!ordem.semSaida, menuP: menu && menu.p, menuC: menu && menu.c }; });
  conf("venda: anúncio só conta onde o item vende, com teto de 1,3× o preço médio da cidade", pxv.sem === "Bridgewatch" && pxv.com === "Lymhurst:120000" && pxv.cap === "158600:200000" && pxv.capQ === 200000 && pxv.pouco === "Lymhurst:true" && pxv.ordem === "inst:false", pxv);
  conf("menu do item: anúncio aparece mesmo quando a ordem de compra vem primeiro", pxv.menuP === 130000 && pxv.menuC === "Bridgewatch", pxv);
  const v2 = await p.evaluate(async () => { const id = "T4_TESTE_V2", H = (c, vol, avg) => { OF2.hs[id + "|" + c] = { vol, avg }; };
    const r = { Bridgewatch: [130000, 0], "Fort Sterling": [110000, 0], Lymhurst: [120000, 0], Martlock: [125000, 0] };
    H("Bridgewatch", 0, 0); H("Fort Sterling", 18, 105000); H("Lymhurst", 16, 122000); H("Martlock", 0.5, 120000);
    const a = PX.melhorVenda(r, Object.keys(r), "ordem", { id }), b = PX.segunda(r, Object.keys(r), "ordem", { id }), so1 = PX.segunda({ Lymhurst: [120000, 0] }, ["Lymhurst"], "ordem", { id });
    const it = rotCatalogo().find(x => x.city === "Lymhurst" && x.t === 5 && x.e === 0); await rotEnsure(document.getElementById("rotNote")); const m = rotModel(it, "Lymhurst");
    return { a: a && a.c, b: b && b.c, so1, rot: !m.venda2 || (m.venda2.c !== m.venda.c && m.venda2.k <= m.venda.k), txt: m.venda2 ? rotV2Txt(m).startsWith("2ª cidade:") : true }; });
  conf("venda: segunda cidade de venda é a segunda que deixa mais prata entre as que vendem", v2.a === "Lymhurst" && v2.b === "Fort Sterling" && v2.so1 === null && v2.rot && v2.txt, v2);
  const ckc = await p.evaluate(async () => { document.getElementById("t-cozinha").click(); await new Promise(f => setTimeout(f, 800)); await ensureCook();
    const id = "T7_MULLEIN", r = DATA.itens[id] || {}, cs = Object.keys(r).filter(c => r[c][0] > 0); const c1 = cs[0];
    CKV.b.clear(); const todas = ckBuy(id); CKV.b.add(c1); const uma = ckBuy(id); CKV.b.clear();
    feeSetK("ck:p", 500); feeSetK("ck:f", 500); const pz = cookModel("T7_POTION_STONESKIN"); feeSetK("ck:f", 900); const pzF = cookModel("T7_POTION_STONESKIN"); feeSetK("ck:p", 800); const pz2 = cookModel("T7_POTION_STONESKIN");
    await renderCook(); const ui = document.querySelector("#ckFee input"), fk = ui && ui.closest(".fee-ui").dataset.fk; ui.value = "700"; ui.dispatchEvent(new Event("input")); await new Promise(f => setTimeout(f, 450));
    const salvo = JSON.parse(localStorage.getItem("taxasEstacao") || "{}"); feeSetK("ck:f", 500); feeSetK("ck:p", 500);
    const it = rotCatalogo().find(x => x.city === "Lymhurst" && x.t === 5 && x.e === 0); await rotEnsure(document.getElementById("rotNote"));
    feeSetK("rot:Lymhurst", 0); const r0 = rotModel(it, "Lymhurst"), m0 = rotModel(it, "Martlock"); feeSetK("rot:Lymhurst", 1000); const r1 = rotModel(it, "Lymhurst"), m1 = rotModel(it, "Martlock"); feeSetK("rot:Lymhurst", 500);
    feeSetK("craft", 0); const refino = +document.getElementById("fee").value; feeSetK("craft", 500);
    return { c1, uma: uma && uma.p, esperado: r[c1] && r[c1][0], todas: !!todas, potFee: pz && Math.round(pz.fee), esperadoFee: Math.round(5 * COOK.r.T7_POTION_STONESKIN[4] * 0.1125 * 5), nut: COOK.r.T7_POTION_STONESKIN[4],
      separado: pzF.fee === pz.fee && pz2.fee > pz.fee, fk, salvo: salvo["ck:f"], rot0: r0.fee === 0, rot1: r1.fee > 0, outra: m0.fee === m1.fee, refino }; });
  conf("taxa da estação: cada estação com o seu valor (cozinha, alquimia, cidade da rotação, craft e refino), poção com taxa, cidades de compra", ckc.uma === ckc.esperado && ckc.todas && ckc.potFee === ckc.esperadoFee && ckc.nut === 1899 && ckc.separado && ckc.fk === "ck:f" && ckc.salvo === 700 && ckc.rot0 && ckc.rot1 && ckc.outra && ckc.refino === 500, ckc);
  const refl = await p.evaluate(async () => { document.getElementById("t-refino").click(); await new Promise(f => setTimeout(f, 3000));
    const velho = window.histFetch; let solta; window.histFetch = () => new Promise(f => { solta = f; }); for (const k in OF2.hs) delete OF2.hs[k];
    const ini = Date.now(); await Promise.race([renderOf(), new Promise(f => setTimeout(f, 8000))]); const ms = Date.now() - ini;
    const linhas = document.querySelectorAll("#ofTable .of-row").length, aviso = /Conferindo em quais cidades/.test(document.getElementById("ofNote").textContent);
    window.histFetch = velho; if (solta) solta(); await new Promise(f => setTimeout(f, 1500)); return { ms, linhas, aviso }; });
  conf("refino: a lista aparece sem esperar as vendas por cidade (que chegam depois)", refl.linhas > 0 && refl.aviso && refl.ms < 8000, refl);
  const ilha = await p.evaluate(async () => { document.getElementById("t-cozinha").click(); await new Promise(f => setTimeout(f, 800)); await ensureCook(); if (!FARM) FARM = await need("farm"); await ensureFZ();
    const antes = JSON.stringify(SRC.ckO || {}), id = "T6_MEAL_STEW", a = cookModel(id);
    SRC.ckO = { ...(SRC.ckO || {}), T6_POTATO: "planto", T6_MEAT: "planto", T4_BREAD: "faco", T3_FLOUR: "faco", T3_WHEAT: "planto" };
    const b = cookModel(id), carne = b.parts.find(x => x.iid === "T6_MEAT"), pao = b.parts.find(x => x.iid === "T4_BREAD"), lpb = ckLotsPerBatch(b);
    const folhas = ckLeaves("T4_BREAD", 12, []).map(x => x.iid), plano = ckFarmPlan(b, 1), txt = plano ? plano.textContent : "";
    const painel = cookPanel(b).textContent; SRC.ckO = JSON.parse(antes);
    return { meat: carne && carne.p.src === "planto" && !!carne.p.meat && carne.p.meat.per === 18, pao: pao && pao.p.src, folhas, lpb, menor: b.cost < a.cost,
      batata: /Batatas/.test(txt), carneTxt: /açougue/.test(txt), trigo: /Trigo/.test(txt), sub: /para Pão/.test(painel) }; });
  conf("cozinha: carne criada na ilha, pão e farinha feitos por você, e os lotes da ilha por fornada", ilha.meat && ilha.pao === "faco" && ilha.folhas.join() === "T3_WHEAT" && ilha.lpb > 0 && ilha.batata && ilha.carneTxt && ilha.trigo && ilha.sub, ilha);
  const renc = await p.evaluate(async () => { const it = rotCatalogo().find(x => x.city === "Lymhurst" && x.t === 5 && x.e === 2); ROT.itens = { Lymhurst: [it.id] }; ROT.qtd = {};
    ROT.enc = "runas"; await rotEnsure(document.getElementById("rotNote")); const a = rotModel(it, "Lymhurst");
    ROT.enc = "craft"; const b = rotModel(it, "Lymhurst"); ROT.enc = "auto"; const c = rotModel(it, "Lymhurst");
    ROT.enc = "runas"; ROT.qtd = { Lymhurst: { [it.id]: 3 } }; const comp = rotCompras(rotPlano("Lymhurst", rotFocoVisita(), 0)).map(x => x.id); ROT.enc = "auto"; ROT.qtd = {};
    return { usa: a.enc && a.enc.usa, runas: a.mats.filter(x => x.g.enc).map(x => x.g.id + ":" + x.g.n), semRuna: b.mats.every(x => !x.g.enc), auto: c.enc && c.enc.usa, menor: c.enc && Math.min(c.enc.a, c.enc.b) === (c.enc.usa === "runas" ? c.enc.b : c.enc.a), comp }; });
  conf("rotação: item .2 pode ser .0 + runas e almas, com os materiais na compra", renc.usa === "runas" && renc.runas.length === 2 && /RUNE/.test(renc.runas[0]) && /SOUL/.test(renc.runas[1]) && renc.semRuna && renc.menor && renc.comp.some(x => /_SOUL$/.test(x)), renc);
  const cenc = await p.evaluate(async () => { document.getElementById("t-craft").click(); await new Promise(f => setTimeout(f, 3000));
    OF.tiers.clear(); OF.tiers.add(5); OF.enchs.clear(); OF.enchs.add(2); await ensureOfG("g:espada", null); const it = ofItems("g:espada").find(x => x.e === 2 && x.encR);
    if (!it) return { it: false }; const r = {}; for (const w of ["runas", "craft", "auto"]) { OF2.enc = w; const m = ofModel(it); r[w] = { usa: m.enc && m.enc.usa, ids: m.parts.map(x => x.id), a: m.enc && m.enc.a, b: m.enc && m.enc.b, fc1: m.fc1 }; }
    OF2.enc = "auto"; OF.tiers.clear(); OF.enchs.clear(); return { it: true, ...r }; });
  conf("craft: item .2 por .0 + runas e almas, ou já encantado, ou o mais barato", cenc.it && cenc.runas.usa === "runas" && cenc.runas.ids.some(x => /_RUNE$/.test(x)) && cenc.runas.ids.some(x => /_SOUL$/.test(x)) && !cenc.runas.ids.some(x => /_LEVEL/.test(x))
    && cenc.craft.usa === "craft" && !cenc.craft.ids.some(x => /_RUNE$|_SOUL$/.test(x)) && cenc.auto.usa === (cenc.auto.b < cenc.auto.a ? "runas" : "craft") && cenc.runas.fc1 < cenc.craft.fc1, cenc);
  const r4 = await p.evaluate(() => { const it = rotCatalogo().find(x => x.city === "Martlock" && x.t === 6 && x.e === 4); try { return { ok: rotRotaEnc(it) === null && !!rotModel(it, "Martlock") }; } catch (e) { return { ok: false, err: e.message }; } });
  conf("rotação: item .4 não quebra (sem caminho de encantar)", r4.ok, r4);

  const rf2 = await p.evaluate(() => { const it = rotCatalogo().find(x => x.city === "Martlock" && x.t === 6 && x.e === 0); ROT.itens = { Martlock: [it.id] };
    const m = rotModel(it, "Martlock"); ROT.minPct = String(Math.ceil(m.pct * 100) + 5); const fora = rotPlano("Martlock", rotFocoVisita(), 0).linhas[0];
    ROT.minPct = ""; ROT.minVol = String((m.vol || 0) + 1000); const fora2 = rotPlano("Martlock", rotFocoVisita(), 0).linhas[0]; ROT.minVol = "";
    return { f1: fora.fora && fora.nF + fora.nN === 0, f2: fora2.fora && fora2.nF + fora2.nN === 0, tem: ROT.cidades.includes("Thetford") }; });
  conf("rotação: filtros de lucro % e vendas tiram o item do plano; Thetford na lista", rf2.f1 && rf2.f2 && rf2.tem, rf2);

  const e0 = await p.evaluate(async () => { ROT.enchs = [0];
    await rotSugCalc("Fort Sterling", () => {}, "spec"); const k = Object.keys(ROT_SUG).find(x => x.startsWith("Fort Sterling")); const l = (ROT_SUG[k] && ROT_SUG[k].lista) || [];
    ROT.enchs = []; return { n: l.length, enc: l.map(x => x.m.it.e) }; });
  conf("rotação: só sem encantamento", e0.enc.every(e => e === 0), e0);

  const bmr = await p.evaluate(() => { const id = "T9_BMTESTE"; DATA.itens[id] = { Lymhurst: [100000, 0, 1, 0], "Black Market": [0, 150000, 0, 1] };
    ROT.bm = true; const a = rotVenda(id); ROT.bm = false; const b = rotVenda(id); ROT.bm = true; delete DATA.itens[id]; return { a: a && a.c, b: b && b.c }; });
  conf("rotação: venda no Mercado Negro liga e desliga", bmr.a === "Black Market" && bmr.b === "Lymhurst", bmr);

  const rfl = await p.evaluate(() => { const id = "T9_VTESTE"; DATA.itens[id] = { Lymhurst: [100000, 90000, 1, 1], Martlock: [98000, 0, 1, 0], Thetford: [99000, 0, 1, 0], Caerleon: [250000, 0, 1, 0] };
    const o = {}; ROT.vendaC = []; ROT.venda = "auto"; o.auto = rotVenda(id); ROT.venda = "inst"; o.inst = rotVenda(id); ROT.venda = "auto"; ROT.vendaC = ["Martlock"]; o.mart = rotVenda(id); ROT.vendaC = [];
    const t6 = rotCatalogo().filter(it => { ROT.tiers = [6]; ROT.grupo = "armaduras"; return rotCatOk(it); }); ROT.tiers = []; ROT.grupo = ""; delete DATA.itens[id];
    return { auto: o.auto && [o.auto.c, o.auto.mode], inst: o.inst && [o.inst.c, o.inst.mode], mart: o.mart && o.mart.c, t6: t6.length, ok6: t6.every(it => it.t === 6 && it.grp === "armaduras") }; });
  conf("rotação: filtros de venda, cidade, tier e tipo", rfl.auto[0] !== "Caerleon" && rfl.inst[1] === "inst" && rfl.mart === "Martlock" && rfl.t6 > 0 && rfl.ok6, rfl);

  const pts = await p.evaluate(() => { const id = "T1_FACTION_FOREST_TOKEN_1"; DATA.itens[id] = { Lymhurst: [3000, 2900, 1, 1], Martlock: [4000, 3500, 1, 1], Thetford: [4100, 0, 1, 0] };
    Object.assign(TR, { pontos: true, qtdPontos: "50", seguro: false, sell: "auto" }); TR.de = new Set(); TR.para = new Set();
    const rs = trRoutes([{ api: id, id, nm: "x", home: "Lymhurst", t: 1, e: 0, kind: "Coração" }]); TR.pontos = false; TR.qtdPontos = "";
    const lo = TR_LOADED; lo.add("X"); const tem = lo.has("X");
    return { origens: [...new Set(rs.map(r => r.a))], custo: rs.every(r => r.buy.k === 0), n: rs.map(r => r.n), mesma: rs.some(r => r.b === "Lymhurst"), tem }; });
  conf("transporte: corações por pontos de facção saem sem custo da cidade da facção", String(pts.origens) === "Lymhurst" && pts.custo && pts.n.every(n => n <= 50) && pts.mesma && pts.tem, pts);

  /* 14. motor único de preços: as quatro páginas dão o mesmo resultado para o mesmo preço */
  const px = await p.evaluate(() => { const id = "T9_PXTESTE"; DATA.itens[id] = { Lymhurst: [1000, 950, 1, 1], Martlock: [980, 600, 1, 1], Thetford: [1020, 0, 1, 0], Caerleon: [1800, 0, 1, 0], "Black Market": [0, 1100, 0, 1] };
    const o = { teto: Math.round(PX.teto(DATA.itens[id])) };
    o.cMart = PX.compra(DATA.itens[id], "Martlock", "ordem"); o.cLance = PX.compra(DATA.itens[id], "Lymhurst", "ordem", { lance: 1 }).p; o.vBM = PX.venda(DATA.itens[id], "Black Market", "ordem", Infinity).mode;
    OF.sellS = "auto"; OF.sellC = new Set(["Lymhurst", "Martlock", "Thetford", "Caerleon"]); const a = pickSell(id); OF.sellC = new Set();
    CKV.s = "auto"; CKV.c = new Set(["Lymhurst", "Martlock", "Thetford", "Caerleon"]); const b = ckSale(id); CKV.c = new Set();
    TR.sell = "auto"; const tt = PX.teto(DATA.itens[id]); const c = ["Lymhurst", "Martlock", "Thetford", "Caerleon"].map(x => trSell(DATA.itens[id], x, tt)).filter(Boolean).sort((x, y) => y.k - x.k)[0];
    ROT.venda = "auto"; ROT.vendaC = ["Lymhurst", "Martlock", "Thetford", "Caerleon"]; ROT.bm = false; const d = rotVenda(id); ROT.vendaC = []; ROT.bm = true;
    OF.buyS = "auto"; const e = pickBuy(id); OF.buyS = "auto"; delete DATA.itens[id];
    return { ...o, cMart: o.cMart.mode, venda: [a, b, c, d].map(x => x && x.c + ":" + x.mode + ":" + x.p), compra: e && e.c + ":" + e.mode + ":" + e.p }; });
  conf("motor único: teto, lance perdido, Mercado Negro e as quatro páginas iguais", px.teto === 1313 && px.cMart === "inst" && px.cLance === 951 && px.vBM === "inst" && new Set(px.venda).size === 1 && px.venda[0] === "Thetford:ordem:1020" && px.compra === "Lymhurst:ordem:950", px);

  /* 15. qualidade pela spec: confere com o exemplo do Albion Free Market (750 pontos: Excelente ou melhor 8,97%, Obra-prima 0,847%) */
  const ql = await p.evaluate(() => { const c = qualChances(750), z = qualChances(0); return { exc: (c[4] + c[5]) * 100, op: c[5] * 100, soma: c.slice(1).reduce((a, b) => a + b, 0), n0: z[1] }; });
  conf("chances de qualidade pela spec", Math.abs(ql.exc - 8.972) < 0.01 && Math.abs(ql.op - 0.8468) < 0.005 && Math.abs(ql.soma - 1) < 1e-9 && Math.abs(ql.n0 - 0.689) < 1e-9, ql);

  const rref = await p.evaluate(async () => { const it = rotCatalogo().find(x => x.city === "Martlock" && x.t === 6 && x.e === 0 && x.ing.some(g => /METALBAR|LEATHER|CLOTH|PLANKS/.test(g.id)));
    ROT.itens = { Martlock: [it.id] }; ROT.refinar = true; await rotEnsure(document.getElementById("rotNote"));
    const g = it.ing.find(g => /METALBAR|LEATHER|CLOTH|PLANKS/.test(g.id)), ref = rotRef(g.id, false), refF = rotRef(g.id, true), m = rotModel(it, "Martlock");
    const usa = m.mats.some(x => x.m.use.mode === "refino"); renderRot(); await new Promise(f => setTimeout(f, 2500));
    const ord = document.getElementById("rotOrd").textContent; ROT.refinar = false;
    return { ok: !!ref, menorComFoco: refF && ref && refF.k < ref.k, usa, ordRaw: usa ? /para refinar em/.test(ord) : true, spf: m.refSpf }; });
  conf("rotação: refinar você mesmo entra no custo e nas ordens", rref.ok && rref.menorComFoco && rref.ordRaw, rref);

  /* 16. Lista de compras: soma o mesmo material na mesma cidade, separa por cidade e marca comprado */
  const lc = await p.evaluate(async () => { localStorage.removeItem("compras"); LC = [];
    lcAdd([{ id: "T5_PLANKS", q: 10, nm: "Tábua T5", c: "Lymhurst", p: 1000, modo: "ordem" }, { id: "T5_METALBAR", q: 4, nm: "Barra T5", c: "Martlock", p: 2000, modo: "inst" }], "Craft: A");
    lcAdd([{ id: "T5_PLANKS", q: 5.2, nm: "Tábua T5", c: "Lymhurst", p: 1100, modo: "ordem" }], "Rotação: Lymhurst");
    document.getElementById("t-compras").click(); await new Promise(f => setTimeout(f, 800));
    const cards = document.querySelectorAll("#lcBox .lc-c").length, linhas = document.querySelectorAll("#lcBox .lc-i").length;
    document.querySelector("#lcBox .lc-i input").click(); await new Promise(f => setTimeout(f, 300));
    const salvo = JSON.parse(localStorage.getItem("compras")); const t = salvo.find(i => i.id === "T5_PLANKS");
    const badge = document.querySelector("#t-compras .fl").textContent; localStorage.removeItem("compras"); LC = [];
    return { cards, linhas, q: t.q, origem: t.origem.length, feito: salvo.some(i => i.feito), badge }; });
  conf("lista de compras soma, separa por cidade e marca comprado", lc.cards === 2 && lc.linhas === 2 && lc.q === 16 && lc.origem === 2 && lc.feito && /1 item/.test(lc.badge), lc);

  conf("nenhum erro de script no fim", erros.length === 0, erros.slice(0, 5));
  await b.close();
  console.log(ok.map(x => "ok   " + x).join("\n")); if (falhas.length) { console.log(falhas.map(x => "FALHOU " + x).join("\n")); process.exit(1); }
  console.log(`\n${ok.length} testes passaram.`);
})().catch(e => { console.error(e); process.exit(1); });
