/* O código de cada aba entra só quando ela abre (js/partes.js). Aqui cada aba é aberta duas vezes numa página nova: direto pelo endereço e pelo menu,
   a partir do Início. Se faltar um arquivo na lista da aba, aparece "x is not defined" e o teste falha.
   Uso: python3 -m http.server 8766 (na raiz do site) e, em outro terminal, node tests/partes.js */
const { chromium } = require("playwright"), { simular } = require("./simular.js");
const BASE = process.env.SITE || "http://127.0.0.1:8766/", esp = ms => new Promise(f => setTimeout(f, ms));
const falhas = [], ok = [], conf = (n, c, i) => { (c ? ok : falhas).push(n + (c ? "" : " → " + JSON.stringify(i))); };
(async () => {
  const b = await chromium.launch();
  async function nova(hash, antes) { const c = await b.newContext({ viewport: { width: 1440, height: 1000 } }), p = await c.newPage(); p.erros = []; p.js = []; p.on("pageerror", e => p.erros.push(e.message));
    p.on("request", r => { const m = /\/js\/([a-z-]+)\.js/.exec(r.url()); if (m) p.js.push(m[1]); }); await simular(p); if (antes) await antes(p); await p.goto(BASE + (hash || "")); await esp(2200); return { c, p }; }
  const visivel = p => p.evaluate(() => { const x = document.querySelector(".leaves > .panel:not([hidden])"); return { id: x.id, letras: x.innerText.trim().length, abrindo: x.classList.contains("abrindo"), erro: !!x.querySelector(".aba-erro") }; });
  const ini = await nova(); const abas = await ini.p.evaluate(() => [...document.querySelectorAll("nav.tabs [role=tab]")].filter(t => !t.dataset.rep && t.id !== "t-admin" && t.id !== "t-inicio").map(t => t.id.slice(2)));
  const lazy = await ini.p.evaluate(() => PARTES_ORDEM); conf("o Início não baixa o código das outras abas", !ini.p.js.some(j => lazy.includes(j)), ini.p.js.filter(j => lazy.includes(j)));
  /* menu do item (botão direito) a partir do Início: o que falta entra sozinho */
  await ini.p.evaluate(() => itemMenu("T5_MAIN_SWORD", 1, 300, 200)); await esp(1500);
  conf("menu do item abre completo mesmo sem a aba do Craft aberta", await ini.p.evaluate(() => /qualidade e encantar/.test(document.querySelector(".imenu").textContent)) && !ini.p.erros.length, ini.p.erros);
  await ini.p.evaluate(() => [...document.querySelectorAll(".imenu-i")].find(x => /Como fabricar/.test(x.textContent)).click()); await esp(2500);
  conf("Como fabricar leva ao Craft com o item", (await visivel(ini.p)).id === "p-craft" && await ini.p.evaluate(() => document.getElementById("ofFind").value.length > 2) && !ini.p.erros.length, [await visivel(ini.p), ini.p.erros]); await ini.c.close();
  /* sem conexão na hora de abrir: avisa e deixa tentar de novo */
  { let corta = true; const x = await nova("", p => p.route("**/js/pesca.js**", r => corta ? r.abort() : r.fallback())); await x.p.evaluate(() => document.getElementById("t-pesca").click()); await esp(900);
    const a = await visivel(x.p); corta = false; await x.p.evaluate(() => { const q = document.querySelector("#p-pesca .aba-erro .btn"); if (q) q.click(); }); await esp(2500); const d = await visivel(x.p);
    conf("falha ao baixar uma aba mostra aviso, e tentar de novo resolve", a.erro && !d.erro && d.letras > 500, [a, d]); await x.c.close(); }
  /* quem troca de aba antes de a primeira terminar não vê a aba errada */
  { const x = await nova("", p => p.route("**/js/oficina.js**", async r => { await esp(1200); r.fallback(); })); await x.p.evaluate(() => { document.getElementById("t-craft").click(); document.getElementById("t-voce").click(); }); await esp(2600);
    conf("trocar de aba no meio do carregamento fica na última escolhida", (await visivel(x.p)).id === "p-voce" && !x.p.erros.length, x.p.erros); await x.c.close(); }
  const fila = [...abas], um = async () => { while (fila.length) { const t = fila.shift(); const x = await nova("#" + t); const v = await visivel(x.p), e1 = [...x.p.erros]; await x.c.close();
    const y = await nova(); await y.p.evaluate(i => document.getElementById("t-" + i).click(), t); await esp(2200); const w = await visivel(y.p); const e = e1.concat(y.p.erros);
    conf(`aba ${t} abre pelo endereço e pelo menu`, v.id === "p-" + t && w.id === "p-" + t && !v.abrindo && !w.abrindo && !v.erro && !w.erro && v.letras > 80 && !e.length, [v, w, e.slice(0, 3)]); await y.c.close(); } };
  await Promise.all([um(), um(), um(), um()]);
  await b.close(); ok.forEach(x => console.log("ok   " + x)); falhas.forEach(x => console.log("FALHA " + x)); console.log(`\n${ok.length} testes das partes passaram${falhas.length ? ", " + falhas.length + " falharam" : ""}.`); process.exit(falhas.length ? 1 : 0);
})();
