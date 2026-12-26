// Rotina diária das guildas do FumaBot: em cada servidor no modo guilda (fb_guild), tira o cargo de
// verificado de quem saiu da guilda na Albion. Hoje: KILLER TEAM (enquanto estiver ligada) e
// Sindicato dos Vagabundos. A guilda, a região, a tag e o canal do relatório vêm do /configurar.
//
// Roda no GitHub Actions com conexão DIRETA ao Postgres (sem API REST e sem Edge Function),
// para não gastar o log/rest do plano free do Supabase.
//
// Segredos esperados no repositório (Settings > Secrets and variables > Actions):
//   DATABASE_URL    string de conexão do Postgres (session pooler)
//   DISCORD_TOKEN   token do bot
//
// Uso:
//   node scripts/remover_cargos_kt.mjs             -> só simula (não altera nada)
//   node scripts/remover_cargos_kt.mjs --aplicar   -> remove os cargos de verdade
//   DISCORD_GUILD_ID=<id> ...                    -> só um servidor
//
// Segurança: nenhum cargo é removido só porque a lista de membros veio incompleta ou a API
// falhou. Cada personagem é conferido individualmente na API da Albion e, se o apelido do
// Discord não bater com o IGN registrado, a conta vai para "conferir" e fica como está.

import postgres from "postgres";

const DB_URL = process.env.DATABASE_URL ?? process.env.SUPABASE_DB_URL ?? "";
const BOT = process.env.DISCORD_TOKEN ?? "";
const SO_GUILD = process.env.DISCORD_GUILD_ID ?? "";
// KILLER TEAM: configurada antes do /configurar, então os valores dela ficam aqui.
const KT = { guild: "1058384924807270451", canal: "1576839778446344212", albionId: "dM-Tk9nnS7SdOPVhEOg5rA",
  nomes: ["KILLER TEAM", "Killer Team", "Killers Team"] };
const ALBION_API = {
  NA: "https://gameinfo.albiononline.com/api/gameinfo",
  EU: "https://gameinfo-ams.albiononline.com/api/gameinfo",
  ASIA: "https://gameinfo-sgp.albiononline.com/api/gameinfo",
};
// Valores do servidor em verificação (preenchidos por verificarServidor).
let GUILD_ID = "", CANAL_AVISO = "", ALBION_GUILD_ID = "", ALBION = ALBION_API.NA;
const APLICAR = process.argv.includes("--aplicar");

if (!DB_URL) {
  console.error("DATABASE_URL ausente (configure o segredo no GitHub).");
  process.exit(2);
}
if (!BOT) {
  console.error("DISCORD_TOKEN ausente (configure o segredo no GitHub).");
  process.exit(2);
}

// prepare:false deixa a conexão compatível também com o transaction pooler (porta 6543).
const sql = postgres(DB_URL, { max: 1, ssl: "require", prepare: false, connect_timeout: 20 });

const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Chamada à API do Discord, com espera no 429 e nova tentativa em 5xx.
async function dc(caminho, metodo = "GET", corpo) {
  for (let i = 0; i < 5; i++) {
    let r;
    try {
      r = await fetch("https://discord.com/api/v10" + caminho, {
        method: metodo,
        headers: {
          Authorization: `Bot ${BOT}`,
          ...(corpo ? { "Content-Type": "application/json" } : {}),
        },
        body: corpo ? JSON.stringify(corpo) : undefined,
        signal: AbortSignal.timeout(25000),
      });
    } catch (e) {
      if (i < 4) { await dormir(2000 + 2000 * i); continue; }
      throw e;
    }
    if (r.status === 429) {
      const espera = Number((await r.json().catch(() => ({})))?.retry_after ?? 2);
      await dormir(Math.ceil(espera * 1000) + 300);
      continue;
    }
    if (r.status === 404) return null;
    if (r.status >= 500) {
      if (i < 4) { await dormir(2000 + 2000 * i); continue; }
      throw new Error(`Discord HTTP ${r.status}`);
    }
    if (!r.ok) throw new Error(`Discord HTTP ${r.status} em ${metodo} ${caminho}`);
    if (r.status === 204) return {};
    return await r.json();
  }
  throw new Error("Discord: muitas tentativas (429)");
}

// Baixa JSON da API da Albion com tempo limite e novas tentativas.
async function baixarAlbion(url, ms = 40000) {
  let ultimo = null;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, {
        signal: AbortSignal.timeout(ms),
        headers: {
          "User-Agent": "fumaca-bot/1.0 (+https://github.com/KVNr2/balcao-de-negocios-do-fumaca)",
          Accept: "application/json",
        },
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      ultimo = e;
      if (i < 2) await dormir(3000 + 3000 * i);
    }
  }
  throw ultimo;
}

// Lista completa de membros. É só uma otimização: se falhar, cada pessoa é conferida
// individualmente antes de qualquer remoção.
async function membrosDaGuilda() {
  try {
    const lista = await baixarAlbion(`${ALBION}/guilds/${ALBION_GUILD_ID}/members`, 45000);
    if (!Array.isArray(lista) || lista.length === 0) return null;
    return new Set(lista.map((m) => String(m.Name ?? "").toLowerCase().trim()));
  } catch (e) {
    console.error("aviso: lista de membros indisponível:", String(e));
    return null;
  }
}

// Confere o personagem sozinho na API. Devolve null quando não deu para confirmar.
async function buscarJogador(ign, aceitos) {
  const s = await baixarAlbion(`${ALBION}/search?q=${encodeURIComponent(ign)}`);
  // Nicks que só mudam em maiúsculas são personagens diferentes: prefere o nome exato e quem está na guilda.
  const nome = (x) => String(x?.Name ?? x?.name ?? "");
  const naGuilda = (x) => !!aceitos && aceitos.has(String(x?.GuildName ?? x?.guildName ?? "").toLowerCase().trim());
  const exatos = (s?.players ?? []).filter((x) => nome(x) === ign);
  const parecidos = (s?.players ?? []).filter((x) => nome(x).toLowerCase() === ign.toLowerCase());
  const p = exatos.find(naGuilda) ?? parecidos.find(naGuilda) ?? exatos[0] ?? parecidos[0] ?? null;
  if (!p) return null;
  return {
    nome: String(p.Name ?? p.name ?? ign),
    guilda: String(p.GuildName ?? p.guildName ?? ""),
  };
}

async function tirarCargo(discordId, cargo) {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(
      `https://discord.com/api/v10/guilds/${GUILD_ID}/members/${discordId}/roles/${cargo}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bot ${BOT}`,
          "X-Audit-Log-Reason": "Saiu da guilda na Albion (verificação diária)",
        },
        signal: AbortSignal.timeout(25000),
      },
    );
    if (r.status !== 429) return r.status;
    const espera = Number((await r.json().catch(() => ({})))?.retry_after ?? 2);
    await dormir(Math.ceil(espera * 1000) + 300);
  }
  return 429;
}

async function postarAviso(titulo, descricao, cor) {
  if (!CANAL_AVISO || !/^\d{15,21}$/.test(CANAL_AVISO)) return;
  try {
    await dc(`/channels/${CANAL_AVISO}/messages`, "POST", {
      embeds: [
        {
          title: titulo,
          description: descricao.slice(0, 3900),
          color: cor,
          timestamp: new Date().toISOString(),
          footer: { text: "fumaça-bot · verificação diária" },
        },
      ],
    });
  } catch (e) {
    // O aviso é secundário: não derruba a rotina depois de já ter removido cargos.
    console.error("aviso no Discord falhou:", String(e));
  }
}

async function verificarServidor(cfg) {
  const ehKT = String(cfg.guild_id) === KT.guild;
  const proprio = !!String(cfg.albion_nome ?? "").trim();
  GUILD_ID = String(cfg.guild_id);
  CANAL_AVISO = String(cfg.canal_moderacao ?? (ehKT ? KT.canal : cfg.canal_criar) ?? "");
  ALBION_GUILD_ID = proprio ? String(cfg.albion_id ?? "") : KT.albionId;
  const regiaoGuilda = String(cfg.albion_regiao ?? "NA").toUpperCase();
  ALBION = ALBION_API[regiaoGuilda] ?? ALBION_API.NA;
  const cargo = String(cfg?.cargo_verificado ?? "");
  if (!/^\d{15,21}$/.test(cargo)) throw new Error("cargo de verificado não configurado em fb_guild");
  // Só tira o cargo de membro: cargo de aliado (fb_guild.cargos_ver) nunca é removido.
  if ((cfg.cargos_ver ?? []).map(String).includes(cargo)) throw new Error("o cargo a remover é de aliado; o expurgo só tira o cargo de membro");
  if (!ALBION_GUILD_ID) throw new Error("guilda da Albion sem id (rode /configurar servidor de novo)");

  const aceitos = new Set(
    [...(proprio ? [String(cfg.albion_nome)] : KT.nomes), String(cfg?.tag ?? "")]
      .map((n) => n.toLowerCase().trim())
      .filter(Boolean),
  );
  const tag = String(cfg?.tag ?? (ehKT ? "KT" : ""));

  // Só quem se registrou neste servidor (registros antigos, sem servidor, são da KILLER TEAM).
  const regs = ehKT
    ? await sql`select discord_id, ign, regiao from public.fb_usuario where ativo = true and (guild_id = ${GUILD_ID} or guild_id is null)`
    : await sql`select discord_id, ign, regiao from public.fb_usuario where ativo = true and guild_id = ${GUILD_ID}`;
  // Região do personagem precisa ser a mesma da guilda (cada região tem sua própria API).
  const chaves = { NA: ["", "NA", "AMERICAS", "AMERICA"], EU: ["EU", "EUROPA", "EUROPE"], ASIA: ["ASIA", "ASIATICA"] }[regiaoGuilda] ?? ["", "NA"];
  const naGuilda = await membrosDaGuilda();

  const removidos = [];
  const semCargo = [];
  const conferir = [];
  const outraRegiao = [];
  let consultasOk = 0;

  for (const r of regs) {
    const ign = String(r.ign ?? "").trim();
    const regiao = String(r.regiao ?? "NA").trim().toUpperCase();
    if (!chaves.includes(regiao)) {
      outraRegiao.push({ ign, regiao: r.regiao });
      continue;
    }
    if (!ign) { conferir.push({ discord_id: String(r.discord_id), ign, motivo: "IGN vazio" }); continue; }
    if (naGuilda?.has(ign.toLowerCase())) continue;

    // 1) Confere o personagem na API. Falha ou nome trocado => não mexe.
    let p = null;
    try {
      p = await buscarJogador(ign, aceitos);
      consultasOk++;
    } catch (e) {
      conferir.push({ discord_id: String(r.discord_id), ign, motivo: `API da Albion falhou (${String(e).slice(0, 80)})` });
      continue;
    } finally {
      await dormir(2000); // uma consulta de cada vez, sem pressa
    }
    if (!p) {
      conferir.push({ discord_id: String(r.discord_id), ign, motivo: "personagem não encontrado na API (nome trocado?)" });
      continue;
    }
    if (p.guilda && aceitos.has(p.guilda.toLowerCase().trim())) continue; // está na guilda

    // 2) Confere o membro no Discord (existe? tem o cargo? apelido bate?).
    let membro = null;
    try {
      membro = await dc(`/guilds/${GUILD_ID}/members/${r.discord_id}`);
    } catch (e) {
      conferir.push({ discord_id: String(r.discord_id), ign, motivo: `Discord falhou (${String(e).slice(0, 80)})` });
      continue;
    }
    if (!membro) {
      conferir.push({ discord_id: String(r.discord_id), ign, motivo: "não está no servidor do Discord" });
      continue;
    }
    const apelido = String(membro.nick ?? "");
    if (tag && apelido.startsWith(`[${tag}]`)) {
      const noApelido = apelido.slice(tag.length + 2).trim();
      if (noApelido && noApelido.toLowerCase() !== ign.toLowerCase()) {
        conferir.push({ discord_id: String(r.discord_id), ign, motivo: `apelido do Discord é "${apelido}"` });
        continue;
      }
    }

    const item = { discord_id: String(r.discord_id), ign: p.nome, guilda: p.guilda || "nenhuma guilda" };
    if (!(membro.roles ?? []).includes(cargo)) {
      semCargo.push(item);
      if (APLICAR) await sql`update public.fb_usuario set ativo = false where discord_id = ${r.discord_id} and guild_id = ${GUILD_ID}`;
      continue;
    }
    if (!APLICAR) { removidos.push({ ...item, simulado: true }); continue; }

    const status = await tirarCargo(String(r.discord_id), cargo);
    if ([200, 204, 404].includes(status)) {
      await sql`update public.fb_usuario set ativo = false where discord_id = ${r.discord_id} and guild_id = ${GUILD_ID}`;
      await sql`insert into public.fb_auditoria (guild_id, quem, acao, alvo, payload)
                values (${GUILD_ID}, 'sistema', 'verificar_guilda', ${`${item.ign} (${item.guilda}) -> ${r.discord_id}`}, ${JSON.stringify({ cargo, status })}::jsonb)`;
      removidos.push({ ...item, status });
    } else {
      semCargo.push({ ...item, status });
    }
    await dormir(1000);
  }

  // Se nem a lista nem a API de personagens responderam, não há como decidir nada: avisa.
  if (naGuilda === null && consultasOk === 0 && regs.length > 0) {
    await postarAviso(
      "⚠️ Verificação diária não rodou",
      "A API da Albion não respondeu e a lista de membros também não veio.\nNenhum cargo foi alterado; amanhã a rotina tenta de novo.",
      15548997,
    );
    throw new Error("API da Albion indisponível; nada foi alterado");
  }

  const linhas = [];
  if (removidos.length)
    linhas.push(
      `**${APLICAR ? "Cargo removido" : "Removeria o cargo"} (${removidos.length}):**\n` +
        removidos.map((c) => `• **${c.ign}** — ${c.guilda}`).join("\n"),
    );
  else linhas.push(APLICAR ? "**Nada a remover hoje.**" : "**Nada seria removido hoje.**");
  if (conferir.length)
    linhas.push(
      `**Conferir manualmente (${conferir.length}):**\n` +
        conferir.map((c) => `• **${c.ign}** — ${c.motivo}`).join("\n"),
    );
  if (semCargo.length)
    linhas.push(`Fora da guilda e já sem o cargo: **${semCargo.length}** (${semCargo.map((c) => c.ign).join(", ")})`);
  if (outraRegiao.length)
    linhas.push(
      `Regiões fora de ${regiaoGuilda}, não verificadas: **${outraRegiao.length}** (${outraRegiao.map((c) => c.ign).join(", ")})`,
    );
  linhas.push(`Membros na guilda na Albion: **${naGuilda ? naGuilda.size : "lista indisponível"}** · registrados ativos: **${regs.length}**.`);

  // O relatório vai sempre para a moderação, mesmo quando não há nada a fazer.
  await postarAviso(
    APLICAR ? "🧹 Verificação diária da guilda" : "🧪 Simulação da verificação diária",
    linhas.join("\n\n"),
    APLICAR ? 15105570 : 9807270,
  );

  return {
    servidor: GUILD_ID,
    ok: true,
    aplicar: APLICAR,
    membros_albion: naGuilda ? naGuilda.size : null,
    registrados: regs.length,
    removidos: removidos.length,
    sem_cargo: semCargo.length,
    conferir: conferir.length,
    outra_regiao: outraRegiao.length,
  };
}

// Só servidores com o expurgo ligado (fb_guild.expurgo). Um servidor com problema não impede os outros.
async function principal() {
  const guildas = await sql`select * from public.fb_guild
                            where modo = 'guilda' and cargo_verificado is not null
                              and coalesce(expurgo, true)
                              and (${SO_GUILD} = '' or guild_id = ${SO_GUILD})`;
  const saida = [];
  let falhou = false;
  for (const g of guildas) {
    try { saida.push(await verificarServidor(g)); }
    catch (e) { falhou = true; saida.push({ servidor: String(g.guild_id), ok: false, erro: String(e) }); console.error(g.guild_id, e); }
  }
  return { saida, falhou };
}

try {
  const { saida, falhou } = await principal();
  console.log(JSON.stringify(saida, null, 2));
  if (falhou) process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
