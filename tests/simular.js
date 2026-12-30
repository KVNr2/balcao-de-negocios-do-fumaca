/* Preços e respostas de mentira para os testes: nada sai para a internet. Usado por rodar.js e telas.js. */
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
module.exports = { simular, precoBase };
