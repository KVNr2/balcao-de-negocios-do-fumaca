/* Testes do Início, do tour de cada página, das salas de voz e do chat por sala. Preços, contas e salas simulados.
   Uso: python3 -m http.server 8766 (na raiz do site) e, em outro terminal, node tests/telas.js */
const { chromium } = require("playwright"), { simular } = require("./simular.js");
const BASE = process.env.SITE || "http://127.0.0.1:8766/";
const falhas = [], ok = [];
const conf = (nome, cond, info) => { (cond ? ok : falhas).push(nome + (cond ? "" : " → " + JSON.stringify(info))); };
const esp = ms => new Promise(f => setTimeout(f, ms));

/* banco das salas de mentira: guarda as pessoas e as mensagens na memória */
function salas({ semChat = false } = {}) {
  const pes = { taverna: { zoleran00: { eu: "zoleran00", nome: "Oleran", tela: false, av: null, entrou: 1 } } }, msgs = []; let id = 0;
  const x = { pedidos: [], fala: (nome, texto) => msgs.push({ id: ++id, eu: "z" + nome.toLowerCase() + "00", nome, av: null, texto, t: new Date().toISOString() }) };
  x.rpc = (n, a) => { x.pedidos.push(n);
    if (n === "voz_canais") return Object.entries(pes).map(([sala, p]) => ({ sala, gente: Object.values(p) }));
    if (n === "voz_sync") { if (semChat && "p_msg" in a) return null;
      const p = pes[a.p_sala] = pes[a.p_sala] || {}; p[a.p_eu] = { eu: a.p_eu, nome: a.p_nome, tela: false, av: null, entrou: 2 };
      return { ok: true, pessoas: Object.values(p), sinais: [], ...("p_msg" in a ? { chat: true, msgs: msgs.filter(m => m.id > a.p_msg) } : {}) }; }
    if (n === "voz_falar") { msgs.push({ id: ++id, eu: a.p_eu, nome: pes[a.p_sala][a.p_eu].nome, av: null, texto: a.p_texto, t: new Date().toISOString() }); return { ok: true, id }; }
    if (n === "voz_sair") { delete pes[a.p_sala][a.p_eu]; return { ok: true }; }
    return n.startsWith("voz_") ? { ok: true } : []; };
  return x; }

async function abrir(b, { cel = false, hash = "", banco = salas(), antes } = {}) {
  const c = await b.newContext(cel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
  const p = await c.newPage(); p.erros = []; p.on("pageerror", e => p.erros.push(e.message)); await simular(p);
  await p.route("**/rest/v1/rpc/**", r => { const n = r.request().url().split("/rpc/")[1].split("?")[0]; const j = banco.rpc(n, JSON.parse(r.request().postData() || "{}")); return j === null ? r.fulfill({ status: 404, json: {} }) : r.fulfill({ json: j }); });
  if (antes) await p.addInitScript(antes);
  await p.goto(BASE + hash); await p.waitForFunction(() => document.querySelector("#reload") && !/carregando/.test(document.querySelector("#when").textContent), null, { timeout: 60000 }); await esp(1200);
  return { p, c }; }

/* cada passo de cada tour aponta para algo que existe, aparece na tela e não fica embaixo do cartão */
async function tours(b, cel, parte, partes) {
  const { p, c } = await abrir(b, { cel }), ruins = []; await p.evaluate(() => pede("tour"));
  if (!parte && !cel) { const x = await p.evaluate(() => Object.entries(TOURS).filter(([, t]) => !(t[0][0] === null && t[0][3].lista.length > 1) || t.some(q => q[2].length > 190)).map(([k]) => k)); conf("cada tour começa dizendo o que dá para fazer, com textos curtos", !x.length, x);
    const y = await p.evaluate(() => [...document.querySelectorAll("nav.tabs [role=tab]")].filter(t => !t.dataset.rep && t.id !== "t-admin").map(t => "p-" + t.id.slice(2)).filter(k => !TOURS[k])); conf("toda aba tem o seu tour", !y.length, y); }
  const ids = (await p.evaluate(() => Object.keys(TOURS))).filter((_, i) => i % partes === parte);
  for (const id of ids) {
    await p.evaluate(i => showTab("t-" + i.slice(2), true), id); await esp(900); await p.evaluate(i => Tour.abre(i), id);
    const n = await p.evaluate(i => TOURS[i].length, id);
    for (let i = 0; i < n; i++) { let r, mal = true;
      for (let k = 0; k < 8 && mal; k++) { await esp(k ? 500 : 900); r = await p.evaluate(() => { const t = document.querySelector(".tour"); if (!t) return { fechou: true }; const f = t.querySelector(".tour-foco").getBoundingClientRect(), q = t.querySelector(".tour-c").getBoundingClientRect(),
        so = Math.max(0, Math.min(f.right, q.right) - Math.max(f.left, q.left)) * Math.max(0, Math.min(f.bottom, q.bottom) - Math.max(f.top, q.top)) / (f.width * f.height || 1);
        return { sem: t.classList.contains("sem-alvo"), y: f.top, h: f.height, so, cy: q.top, cb: q.bottom, H: innerHeight }; });
        const livre = await p.evaluate(([a, k]) => TOURS[a][k][0] === null, [id, i]); /* o passo de abertura fica no meio, sem apontar */
        mal = livre ? r.fechou || !r.sem : r.fechou || r.sem || r.h < 10 || r.y > r.H - 30 || r.y + r.h < 20 || r.so > .35 || r.cy < 0 || r.cb > r.H; }
      if (mal) ruins.push([id, i + 1, r]);
      await p.keyboard.press("ArrowRight"); }
    await esp(150); if (await p.evaluate(() => Tour.aberto())) { ruins.push([id, "não fechou"]); await p.keyboard.press("Escape"); } }
  conf(`tour: todos os passos têm alvo na tela (${cel ? "celular" : "computador"}, parte ${parte + 1})`, !ruins.length && ids.length > 5, ruins); conf(`tour ${cel ? "celular" : "computador"} ${parte + 1} sem erro de script`, !p.erros.length, p.erros); await c.close(); }

async function inicio(b) {
  const { p, c } = await abrir(b);
  const r = await p.evaluate(() => ({ pag: document.querySelector(".leaves>.panel:not([hidden])").id, portas: document.querySelectorAll(".ini-porta").length, dia: document.querySelector("#iniDia .ini-frase").textContent, para: document.getElementById("heroAnswer").textContent,
    fora: [...document.querySelectorAll("nav.tabs [role=tab]")].filter(t => !t.dataset.rep && !["t-inicio", "t-admin"].includes(t.id) && t.style.display !== "none" && !t.hidden).map(t => t.id).filter(id => ![...document.querySelectorAll(".ini-links button,.ini-porta-h b")].some(x => x.textContent === document.getElementById(id).querySelector(".tl").textContent) && id !== "t-live") }));
  conf("visita nova abre no Início", r.pag === "p-inicio", r.pag); conf("Início: oito assuntos e a mercadoria do dia igual à de Para você", r.portas === 8 && r.dia === r.para && r.dia.length > 20, r); conf("Início leva a todas as páginas do menu", !r.fora.length, r.fora);
  await p.fill("#iniQ", "portal"); const sug = await p.evaluate(() => [...document.querySelectorAll("#iniRes li b")].map(x => x.textContent)); conf("busca do Início acha a página pelo assunto", sug.some(s => /Portais|Rede/.test(s)), sug);
  await p.press("#iniQ", "Enter"); await esp(400); conf("Enter abre a página achada", await p.evaluate(() => document.querySelector(".leaves>.panel:not([hidden])").id !== "p-inicio"));
  await p.keyboard.press("Control+k"); await p.keyboard.type("refino"); await p.keyboard.press("Enter"); await esp(400); conf("Ctrl + K leva a outra página", await p.evaluate(() => document.querySelector(".leaves>.panel:not([hidden])").id === "p-refino"));
  await p.reload(); await esp(2500); conf("recarregar volta para a mesma página", await p.evaluate(() => document.querySelector(".leaves>.panel:not([hidden])").id === "p-refino" && getComputedStyle(document.getElementById("pagehead")).visibility === "visible"));
  conf("nenhuma página tem o antigo Como usar", await p.evaluate(() => !/Como usar/.test(document.body.textContent))); conf("Início sem erro de script", !p.erros.length, p.erros); await c.close();
  const o = await abrir(b, { hash: "?overlay=1" }); conf("no overlay continua abrindo em Para você, sem busca no menu", await o.p.evaluate(() => document.querySelector(".leaves>.panel:not([hidden])").id === "p-voce" && !document.getElementById("navBusca").getClientRects().length)); await o.c.close(); }

async function leve(b) { /* o Início não pode voltar a baixar nem montar o que ninguém pediu */
  const c = await b.newContext(), p = await c.newPage(), urls = []; p.on("request", r => urls.push(r.url().replace(BASE, "").split("?")[0])); await simular(p);
  await p.addInitScript(() => { window.cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.cls += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  await p.goto(BASE); await esp(4500); const pes = urls.filter(u => /^data\/(builds-grind|comps|catalog|carga|pvp|fichas|terreno)/.test(u)), dobro = urls.filter((u, i) => /^(data|js|css|fontes)\//.test(u) && urls.indexOf(u) !== i);
  conf("Início não baixa dados de outras páginas", !pes.length, pes); conf("nada é baixado duas vezes", !dobro.length, dobro); conf("a tela não pula ao carregar", await p.evaluate(() => window.cls) < .1, await p.evaluate(() => window.cls)); conf("letras vêm do próprio site", !urls.some(u => /googleapis|gstatic/.test(u))); await c.close(); }

async function live(b, cel) {
  const banco = salas(), { p, c } = await abrir(b, { cel, banco, hash: "#live", antes: () => { localStorage.setItem("lv:nome", '"Pedro"'); navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error("x"), { name: "NotFoundError" })); } }), q = cel ? "celular" : "computador";
  await p.waitForSelector("#vzAbertas .dz-ab"); await p.click("#vzAbertas .dz-ab"); await p.waitForFunction(() => vzEstado().dentro && vzEstado().pessoas === 2, null, { timeout: 15000 });
  if (cel) await p.click("#vzAbaChat"); conf(`Live no ${q}: o chat aparece na sala`, await p.evaluate(() => document.getElementById("vzTxt").getClientRects().length > 0));
  await p.fill("#vzTxt", "oi <img src=x onerror=alert(1)> https://exemplo.com"); await p.press("#vzTxt", "Enter"); await p.waitForFunction(() => vzEstado().msgs > 0 && document.getElementById("vzTxt").value === "", null, { timeout: 8000 });
  conf(`chat no ${q}: texto entra como texto e link vira link`, await p.evaluate(() => { const m = document.querySelector("#vzMsgs .dz-mt"); return !!m && !m.querySelector("img") && m.textContent.includes("<img") && m.querySelector("a").rel.includes("noopener"); }));
  await p.evaluate(() => showTab("t-craft", true)); banco.fala("Oleran", "cadê você"); await p.waitForFunction(() => vzEstado().naoLidas === 1, null, { timeout: 12000 }).catch(() => {});
  conf(`fora da Live no ${q}: a barrinha mostra a sala e avisa a mensagem`, await p.evaluate(() => { const x = document.getElementById("vzBarra"); return !!x && !x.hidden && /1 mensagem nova/.test(x.textContent); }));
  await p.click("#vzBarra .dz-bv"); await esp(400); if (cel) await p.click("#vzAbaChat"); await esp(400); conf(`voltar à sala no ${q} zera o aviso`, await p.evaluate(() => vzEstado().naoLidas === 0 && document.getElementById("vzBarra").hidden));
  await p.evaluate(() => document.getElementById("vzSair").click()); await esp(500); conf(`sair no ${q} volta para a lista de salas`, await p.evaluate(() => !vzEstado().dentro) && banco.pedidos.includes("voz_sair")); conf(`Live no ${q} sem erro de script`, !p.erros.length, p.erros); await c.close(); }

async function semBanco(b) { /* banco ainda sem o chat: a voz funciona igual, só não aparece o chat */
  const { p, c } = await abrir(b, { banco: salas({ semChat: true }), hash: "#live", antes: () => { localStorage.setItem("lv:nome", '"Pedro"'); navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error("x"), { name: "NotFoundError" })); } });
  await p.waitForSelector("#vzAbertas .dz-ab"); await p.click("#vzAbertas .dz-ab"); await p.waitForFunction(() => vzEstado().pessoas === 2, null, { timeout: 15000 }).catch(() => {});
  conf("banco sem o chat: a sala abre sem chat", await p.evaluate(() => vzEstado().dentro && vzEstado().pessoas === 2 && !document.getElementById("vzChat").getClientRects().length)); await c.close(); }

(async () => {
  const b = await chromium.launch(), certo = (nome, f) => f.catch(e => conf(nome + " foi até o fim", false, String(e).slice(0, 300)));
  await Promise.all((process.env.SO === "resto" ? [] : [0, 1, 2, 3].flatMap(i => [certo("tour computador", tours(b, false, i, 4)), certo("tour celular", tours(b, true, i, 4))])));
  if (process.env.SO !== "tour") await certo("peso", leve(b));
  if (process.env.SO !== "tour") await Promise.all([certo("início", inicio(b)), certo("Live no computador", live(b, false)), certo("Live no celular", live(b, true)), certo("banco sem chat", semBanco(b))]);
  await b.close(); ok.forEach(x => console.log("ok   " + x)); falhas.forEach(x => console.log("FALHA " + x));
  console.log(falhas.length ? `\n${falhas.length} falharam.` : `\n${ok.length} testes das telas passaram.`); process.exit(falhas.length ? 1 : 0);
})();
