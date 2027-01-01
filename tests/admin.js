/* Administração, aba Portais: a conta por versão, o nome lido só nas fotos e o portal que outra leitura salvou. Login e banco simulados, dados inventados.
   Uso: python3 -m http.server 8766 (na raiz do site) e, em outro terminal, node tests/admin.js */
const { chromium } = require("playwright");
const BASE = process.env.SITE || "http://127.0.0.1:8766/", falhas = [], ok = [], conf = (n, c, i) => { (c ? ok : falhas).push(n + (c ? "" : " → " + JSON.stringify(i))); };
const h = s => new Date(Date.UTC(2026, 11, 31, 3, 0, s)).toISOString();
const rel = (id, de, para, s, motivo, versao, mais) => ({ id, de, para, por: "u1", criado_em: h(s), dados: Object.assign({ motivo, versao, tela: [2560, 1440], fotos: { clique: 1, leve: 5, lidas: 6, ms: 3000, caixa: 0, cliques: [] }, fim: { sem_caixa: 1 } }, mais) });
const FALHAS = [
  rel(9, "TNL-117", "4329", 100, "sem_caixinha", "3.0.4", { fotos: { clique: 2, leve: 5, lidas: 7, ms: 1, nome: 2 }, jogo: { escala: 0.514 } }), // o nome saiu nas fotos; salvo 4 s antes
  rel(8, "TNL-159", "TNL-314", 300, "nome_sem_tempo", "3.0.4"),                          // ninguém salvou
  rel(7, "TNL-082", "TNL-311", 500, "sem_caixinha", "3.0.3"),                            // salvo 58 s depois, pelo outro lado
  rel(6, "TNL-056", "TNL-057", 900, "sem_caixinha", "2.3.62")];                          // salvo só 3 min depois
const LIDAS = [
  rel(5, "TNL-117", "4329", 96, "lida", "3.0.4", { leu: { como: "leve", seg: 34251, antes: 0.4, dist: 7 } }),
  rel(4, "TNL-311", "TNL-082", 558, "lida", "3.0.3", { leu: { como: "auto", seg: 27840, antes: 0.2, dist: 4 } }),
  rel(3, "TNL-056", "TNL-057", 1080, "lida", "3.0.4", { leu: { como: "auto", seg: 100, antes: 0.2, dist: 4 } }),
  rel(2, "TNL-001", "TNL-002", 1200, "lida", "3.0.4", { leu: { como: "sabida", seg: 0 } })];
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1100, height: 1000 } })).newPage(), erros = [];
  p.on("pageerror", e => erros.push(e.message));
  await p.route("**/js/login.js*", r => r.fulfill({ contentType: "text/javascript", body: 'window.FumacaLogin={url:location.origin+"/banco",key:"k",estado:function(){return{logado:true,admin:true,email:"a@exemplo"}},checar:function(){return Promise.resolve(this.estado())},entrar:function(){},sair:function(){},token:function(){return Promise.resolve("t")},rpc:function(){return Promise.resolve([])},aoMudar:function(){},quando:function(f){f&&f()}};' }));
  await p.route("**/banco/**", r => { const u = decodeURIComponent(r.request().url()); const d = u.includes("avalon_leitura") ? (u.includes("neq.lida") ? FALHAS : LIDAS) : u.includes("acesso?") ? [{ user_id: "u1", email: "p@exemplo", nome: "Pessoa", status: "liberado", criado_em: h(0) }] : u.includes("login_config") ? [{ ativo: true, admin_email: "a@exemplo" }] : []; r.fulfill({ contentType: "application/json", body: JSON.stringify(d) }); });
  await p.goto(BASE + "admin.html#portais"); await p.waitForFunction(() => document.querySelectorAll("#painel .conta").length >= 4, null, { timeout: 8000 }).catch(() => {});
  const txt = await p.evaluate(() => (document.getElementById("painel") || document.body).innerText), cart = await p.evaluate(() => [...document.querySelectorAll("#painel .conta")].map(x => x.innerText));
  conf("conta por versão, da mais nova", /3\.0\.4: 2 de 4 \(50%\); 3\.0\.3: 1 de 2 \(50%\); 2\.3\.62: 0 de 1 \(0%\)/.test(txt), txt.slice(0, 700));
  conf("a conta geral não mudou", /lido em 3 de 7 travessias \(43%\)/.test(txt), txt.slice(0, 400));
  conf("diz quantas não deixaram a Rede sem o tempo", /2 das travessias sem tempo não deixaram a Rede sem ele/.test(txt), txt.slice(0, 700));
  conf("nome lido só nas fotos não é mais 'não apareceu'", /^Leu o mapa, não o tempo/.test(cart[0] || ""), cart[0]);
  conf("salvo antes e depois, também pelo outro lado", /outra leitura, 4 s antes/.test(cart[0]) && /outra leitura, 58 s depois/.test(cart[2]), [cart[0], cart[2]]);
  conf("o que ninguém salvou, ou só 3 min depois, continua como falta", !/outra leitura/.test(cart[1] + cart[3]), [cart[1], cart[3]]);
  conf("mostra o tamanho guardado quando o relato traz", /no programa 51%/.test(cart[0]) && !/no programa/.test(cart[1]), cart[0]);
  conf("sem erro de script", !erros.length, erros);
  if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
  await p.setViewportSize({ width: 390, height: 800 }); conf("cabe no celular", await p.evaluate(() => document.documentElement.scrollWidth <= 390), await p.evaluate(() => document.documentElement.scrollWidth));
  await b.close(); ok.forEach(x => console.log("ok   " + x)); falhas.forEach(x => console.log("FALHA " + x)); process.exit(falhas.length ? 1 : 0);
})();
