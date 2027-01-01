/* Painel de acessos (admin.html): liberar, bloquear, soltar ou trocar o PC do overlay, ligar o login obrigatório.
   Só a conta do admin (login_config.admin_email) enxerga as contas e consegue mudar alguma coisa: o banco confere. */
(function () {
  "use strict";
  /* só abre sozinha ou no quadro que o próprio site cria na página Administração (login.js). Dentro de outro site, o navegador não deixa
     ver o frameElement: a página fica vazia. */
  var DENTRO = false;
  if (window.top !== window.self) {
    try { DENTRO = window.parent === window.top && !!window.frameElement && window.frameElement.id === "adminQuadro" && window.top.location.origin === location.origin; } catch (e) {}
    if (!DENTRO) { document.body.textContent = ""; return; }
    document.documentElement.classList.add("dentro");
  }
  var L = window.FumacaLogin, app = document.getElementById("app"), quem = document.getElementById("quem");
  var contas = [], logins = [], emails = [], emErro = "", relatos = [], bugErro = "", portais = [], lidos = [], atalhos = [], atErro = "", verAcertos = false, poErro = "", mapas = null, verTodos = false, cfg = null, filtro = "pendente", busca = "", confirmar = "", erro = "";

  /* uma aba por assunto; a escolhida fica no endereço (#portais), para voltar nela ao recarregar */
  var ABAS = [["contas", "Contas"], ["emails", "E-mails"], ["portais", "Portais"], ["bugs", "Bugs"]];
  function lerAba() { var h = location.hash.slice(1); return ABAS.some(function (a) { return a[0] === h; }) ? h : "contas"; }
  var aba = lerAba();

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function data(t) {
    if (!t) return "";
    var d = new Date(t);
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" }) + " às " +
      d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  function get(path) {
    return fetch(L.url + "/rest/v1/" + path, { cache: "no-store", headers: { apikey: L.key, Authorization: "Bearer " + L.key } })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }

  function carregar() {
    return Promise.all([get("acesso?select=*&order=criado_em.desc"), get("login_config?select=ativo,admin_email")])
      .then(function (r) { contas = r[0] || []; cfg = (r[1] || [])[0] || null; erro = ""; return L.rpc("admin_sessoes").then(function (l) { logins = Array.isArray(l) ? l : []; }, function () { logins = []; }); })
      .catch(function (e) { erro = "Não consegui carregar as contas (" + e.message + ")."; })
      .then(function () { return get("acesso_lista?select=discord_id,ign,email,criado_em&order=criado_em.desc"); })
      .then(function (r) { emails = r || []; emErro = ""; }).catch(function (e) { emErro = "Não consegui carregar os e-mails do Discord (" + e.message + ")."; })
      .then(function () { return get("avalon_leitura?select=id,de,para,dados,por,criado_em&dados->>motivo=neq.lida&order=id.desc&limit=300"); })
      .then(function (r) { portais = r || []; poErro = ""; return get("avalon_leitura?select=id,de,para,dados,por,criado_em&dados->>motivo=eq.lida&order=id.desc&limit=1000"); })
      .then(function (r) { lidos = r || []; }).catch(function (e) { poErro = "Não consegui carregar os portais sem tempo (" + e.message + ")."; })
      .then(function () { return get("avalon_atalho?select=resultado,por,criado_em&order=id.desc&limit=1000"); })
      .then(function (r) { atalhos = r || []; atErro = ""; }).catch(function (e) { atErro = "Não consegui carregar os usos do atalho (" + e.message + ")."; })
      .then(function () { if (mapas || !portais.length && !lidos.length) return; return Promise.all(["data/avalon.json", "data/zones.json"].map(function (u) { return fetch(u).then(function (r) { return r.json(); }); })).then(function (ls) { mapas = {}; ls.forEach(function (l) { l.forEach(function (m) { mapas[m.i] = m.n; }); }); }).catch(function () {}); })
      .then(function () { return get("bug_report?select=*&order=id.desc&limit=100"); })
      .then(function (r) { relatos = r || []; bugErro = ""; }).catch(function (e) { bugErro = "Não consegui carregar os relatos (" + e.message + ")."; });
  }

  /* e-mails informados no Discord (🔑-intuição): quem ainda não entrou só aparece aqui */
  function htmlEmails() {
    var q = busca.trim().toLowerCase(), conta = function (m) { return contas.filter(function (c) { return String(c.email).toLowerCase() === m; })[0]; };
    var l = emails.map(function (x) { return { x: x, c: conta(x.email) }; }).sort(function (a, b) { return (a.c ? 1 : 0) - (b.c ? 1 : 0); })
      .filter(function (o) { return !q || (o.x.ign + " " + o.x.email).toLowerCase().indexOf(q) >= 0; });
    var falta = emails.filter(function (x) { return !conta(x.email); }).length;
    return '<h2>E-mails do Discord</h2><p class="mail">' + emails.length + (emails.length === 1 ? " pessoa informou" : " pessoas informaram") + " o e-mail; " +
      (falta ? falta + (falta === 1 ? " ainda não entrou" : " ainda não entraram") + " no programa." : "todas já entraram no programa.") + "</p>" + (emErro ? '<div class="msg">' + esc(emErro) + "</div>" : "") +
      '<div class="lista">' + (l.length ? l.map(function (o) {
        var x = o.x, d = esc(x.discord_id), st = !o.c ? "pendente" : o.c.status === "liberado" ? "liberado" : o.c.status === "bloqueado" ? "bloqueado" : "pendente";
        return '<div class="conta"><div><div class="nome">' + esc(x.ign) + '<span class="selo ' + st + '">' + (!o.c ? "Ainda não entrou" : { liberado: "Liberado", bloqueado: "Bloqueado", pendente: "Esperando" }[st]) +
          '</span></div><div class="mail">' + esc(x.email) + '</div><div class="info"><span>Informou em ' + data(x.criado_em) + '</span></div></div><div class="acoes">' +
          (confirmar === "email:" + x.discord_id ? '<button class="perigo" data-a="email-sim" data-d="' + d + '">Confirmar: soltar' + (o.c && o.c.status === "liberado" ? " e tirar o acesso" : "") + '</button><button data-a="cancelar">Cancelar</button>'
            : '<button data-a="email" data-d="' + d + '">Soltar e-mail</button>') + "</div></div>";
      }).join("") : '<div class="vazio">' + (emails.length ? "Nenhum e-mail nesta busca." : "Ninguém informou o e-mail no Discord ainda.") + "</div>") + "</div>";
  }

  /* portais da Estrada atravessados sem o tempo ser lido (avalonrelato.go do overlay): motivo e o que fazer */
  var MOT = {
    sem_caixinha: ["A caixinha não apareceu", "Nenhuma foto mostrava a caixinha do portal.", "Se repetir com a mesma pessoa, peça para deixar o mouse mais tempo em cima do portal."],
    mouse_parado: ["Mouse parado", "A primeira foto não tinha a caixinha, e com o mouse parado o programa não tentou de novo.", "Precisa de correção no programa."],
    caixinha_ilegivel: ["Caixinha ilegível", "A caixinha apareceu, mas o nome do mapa não foi reconhecido.", "Precisa melhorar a leitura. O print fica no PC da pessoa: ocr-auto.png."],
    nome_sem_tempo: ["Leu o mapa, não o tempo", "O nome foi reconhecido, mas o tempo para fechar não.", "Precisa melhorar a leitura. O print fica no PC da pessoa: ocr-auto-semtempo.png."],
    leu_outro_portal: ["Leu outro portal", "O mouse estava em cima de outro portal.", "Nada a corrigir."],
    jogo_sem_foco: ["Jogo fora da frente", "O Albion não era a janela da frente.", "Nada a corrigir."],
    longe_do_portal: ["Nenhum portal por perto", "O programa não conhece portal a menos de 20 m de onde a pessoa estava.", "Conferir a posição do portal nesse mapa."],
    captura_falhou: ["A foto da tela falhou", "O Windows não entregou a imagem da tela.", "Ver o PC da pessoa."],
    leitor_falhou: ["O leitor de texto falhou", "O leitor do Windows deu erro.", "Ver o erro abaixo e o PC da pessoa."],
    atalho_lendo: ["Atalho em uso", "A leitura pelo atalho estava acontecendo na mesma hora.", "Nada a corrigir."],
    sem_leitura: ["A leitura não rodou", "O programa não chegou a tentar nesse mapa.", "Se repetir, precisa de correção no programa."]
  };
  var PAS = { sem_caixa: "fotos sem a caixinha", sem_tempo: "leituras sem o tempo", lida: "leituras completas", parado: "vezes com o mouse parado", sem_foco: "vezes com o jogo fora da frente", sem_foto: "fotos que falharam", ocupado: "vezes com o atalho em uso" };
  var COMO = { auto: "pela leitura automática", atalho: "pelo atalho", clique: "por uma foto do clique", leve: "por uma foto tirada perto do portal", sabida: "já estava na Rede", entrada: "na foto da entrada" };
  var seg = function (n) { return String(+n || 0).replace(".", ",") + " s"; };
  /* d.fotos só existe nos registros da versão que também manda os acertos: só esses entram na conta */
  function fotosTxt(d) {
    var f = d.fotos; if (!f) return d.cliques != null ? "<span>Fotos do clique lidas: " + esc(d.cliques) + "</span>" : "";
    var c = (f.cliques || []).map(function (x) { return seg(x.antes) + " antes, a " + (+x.dist || 0) + " m do portal"; }).join("; ");
    return "<span>" + (d.mundo ? "Entrou pelo mundo aberto." : "Ficou perto do portal por " + esc(seg(d.perto_s)) + " antes de atravessar.") + "</span><span>Fotos guardadas: " + ((+f.clique || 0) + (+f.leve || 0)) + (d.mundo ? " (ao entrar)" : " (" + (+f.clique || 0) + " de clique)") +
      (f.lidas && f.caixa != null ? ", " + (+f.caixa || "nenhuma") + " com a caixinha" : "") + (f.lidas ? ", " + (+f.lidas) + " lidas em " + esc(seg(Math.round(f.ms / 100) / 10)) : "") + "</span>" + (c && !d.mundo ? "<span>Cliques: " + esc(c) + "</span>" : "") +
      (d.botao ? "<span>Botão do mouse apertado: esquerdo " + esc(seg(d.botao.esq)) + ", direito " + esc(seg(d.botao.dir)) + ", nos últimos " + esc(seg(d.botao.de)) + " perto do portal</span>" : "");
  }
  function lidosTxt(d) {
    var l = d.leu || {}, t = "Tempo lido " + (COMO[l.como] || l.como || "?"); if (l.como === "sabida") return "O tempo já estava na Rede";
    return t + ", " + seg(l.antes) + " antes de atravessar, a " + (+l.dist || 0) + " m do portal" + (l.como === "clique" ? " (" + (+l.atraso || 0) + " ms depois do clique)" : "");
  }
  /* usos do atalho de Avalon (avalonatalhorelato.go do overlay, da 3.0 em diante): quantos leram e quem usa */
  var AT = { leu_tudo: ["leu o mapa e o tempo", "leram o mapa e o tempo"], so_nome: ["leu só o mapa", "leram só o mapa"], nada: ["não leu nada", "não leram nada"], ignorado: ["foi apertado durante outra leitura", "foram apertados durante outra leitura"], sem_mapa: ["leu, mas o overlay não sabia o mapa de saída", "leram, mas o overlay não sabia o mapa de saída"] };
  function htmlAtalho(pessoa) {
    var conta = function (l) { return Object.keys(AT).map(function (k) { var n = l.filter(function (r) { return r.resultado === k; }).length; return n ? n + " " + AT[k][n > 1 ? 1 : 0] : ""; }).filter(Boolean).join(", "); };
    var por = {}; atalhos.forEach(function (r) { (por[r.por] = por[r.por] || []).push(r); });
    if (atErro) return '<h2>Usos do atalho</h2><div class="msg">' + esc(atErro) + "</div>";
    return '<h2>Usos do atalho</h2><p class="mail" style="word-break:normal">' + (atalhos.length ? "<b>" + atalhos.length + (atalhos.length === 1 ? " uso" : " usos") + (atalhos.length >= 1000 ? " mais novos" : " em 30 dias") + ":</b> " + esc(conta(atalhos)) + "." : "Nenhum uso registrado. Só a versão 3.0 em diante manda.") + "</p>" +
      (atalhos.length ? '<div class="lista">' + Object.keys(por).sort(function (a, b) { return por[b].length - por[a].length; }).map(function (u) {
        return '<div class="conta"><div><div class="nome">' + esc(pessoa(u)) + '</div><div class="mail" style="word-break:normal">' + por[u].length + (por[u].length === 1 ? " uso, em " : " usos, o último em ") + data(por[u][0].criado_em) + "<br>" + esc(conta(por[u])) + "</div></div></div>";
      }).join("") + "</div>" : "");
  }
  /* até a 3.0.4, quem leu o nome só nas fotos guardadas saía como "não apareceu" ou "ilegível" */
  function motivo(d) { return (d.fotos || {}).nome && ["sem_caixinha", "caixinha_ilegivel"].indexOf(d.motivo) >= 0 ? "nome_sem_tempo" : d.motivo; }
  /* o mesmo portal (os dois lados são um só) com o tempo lido ou já sabido, até 2 min antes ou depois: a Rede não ficou sem ele */
  function salvoPerto(r) {
    var t = new Date(r.criado_em).getTime(), m = null;
    lidos.forEach(function (x) {
      var s = (new Date(x.criado_em).getTime() - t) / 1000;
      if ((x.de === r.de && x.para === r.para || x.de === r.para && x.para === r.de) && Math.abs(s) <= 120 && (m === null || Math.abs(s) < Math.abs(m))) m = s;
    });
    return m;
  }
  /* quantas travessias tiveram o tempo lido, da versão mais nova para a mais velha; a versão de teste ("3.0.5 ocr-1") conta à parte */
  function porVersao(leu, falhou) {
    var v = {}, soma = function (d, k) { var n = d.versao || "?"; v[n] = v[n] || { leu: 0, falhou: 0 }; v[n][k]++; };
    leu.forEach(function (o) { soma(o.d, "leu"); }); falhou.forEach(function (r) { soma(r.dados || {}, "falhou"); });
    return Object.keys(v).sort(function (a, b) { return b.localeCompare(a, "pt-BR", { numeric: true }); }).slice(0, 4).map(function (n) {
      var t = v[n].leu + v[n].falhou; return n + ": " + v[n].leu + " de " + t + " (" + Math.round(100 * v[n].leu / t) + "%)";
    }).join("; ");
  }
  function htmlPortais() {
    var q = busca.trim().toLowerCase(), pessoa = function (u) { var c = contas.filter(function (x) { return x.user_id === u; })[0], e = c && emails.filter(function (x) { return x.email === String(c.email).toLowerCase(); })[0]; return e ? e.ign : c ? c.nome || c.email : "conta apagada"; };
    var mapa = function (m) { return mapas && mapas[m] ? mapas[m].replace(/ - /g, "-") + " (" + m + ")" : m; };
    var l = portais.map(function (r) { return { r: r, d: r.dados || {}, quem: pessoa(r.por), par: mapa(r.de) + " → " + mapa(r.para) }; }).filter(function (o) { return !q || (o.quem + " " + o.par).toLowerCase().indexOf(q) >= 0; });
    var conta = function (o) { return Object.keys(PAS).filter(function (k) { return o && +o[k]; }).map(function (k) { return +o[k] + " " + PAS[k]; }).join(", "); };
    var lst = function (v) { return Array.isArray(v) ? v.map(String).join(" | ") : ""; };
    var ac = lidos.map(function (r) { return { r: r, d: r.dados || {}, quem: pessoa(r.por), par: mapa(r.de) + " → " + mapa(r.para) }; });
    var leu = ac.filter(function (o) { return (o.d.leu || {}).como !== "sabida"; }), falharam = portais.filter(function (r) { return (r.dados || {}).fotos; }), tot = leu.length + falharam.length, por = {}, salvos = falharam.filter(function (r) { return salvoPerto(r) !== null; }).length;
    leu.forEach(function (o) { var k = (o.d.leu || {}).como; por[k] = (por[k] || 0) + 1; });
    var resumo = tot ? '<p class="mail" style="word-break:normal"><b>O tempo foi lido em ' + leu.length + " de " + tot + " travessias (" + Math.round(100 * leu.length / tot) + "%).</b> " +
      Object.keys(COMO).filter(function (k) { return por[k]; }).map(function (k) { return por[k] + " " + COMO[k]; }).join(", ") + (ac.length > leu.length ? ". Fora da conta: " + (ac.length - leu.length) + (ac.length - leu.length === 1 ? " travessia em que" : " travessias em que") + " o tempo já estava na Rede" : "") + "." + (portais.length >= 300 || lidos.length >= 1000 ? " Só os registros mais novos entram na conta." : "") + "<br>Por versão, da mais nova: " + esc(porVersao(leu, falharam)) + "." + (salvos ? "<br>" + salvos + (salvos === 1 ? " das travessias sem tempo não deixou" : " das travessias sem tempo não deixaram") + " a Rede sem ele: o tempo do mesmo portal entrou por outra leitura, até 2 minutos antes ou depois." : "") + "</p>" : "";
    var acertos = ac.filter(function (o) { return !q || (o.quem + " " + o.par).toLowerCase().indexOf(q) >= 0; }).slice(0, 100);
    var htmlAcertos = acertos.length ? '<div class="acoes" style="margin:16px 0"><button data-a="acertos" aria-expanded="' + verAcertos + '">' + (verAcertos ? "Esconder" : "Ver") + " acertos (" + acertos.length + (acertos.length === 100 ? " mais novos" : "") + ')</button></div>' + (verAcertos ? '<div class="lista">' + acertos.map(function (o) {
      return '<div class="conta"><div><div class="nome">' + esc(lidosTxt(o.d)) + '</div><div class="mail" style="word-break:normal">' + esc(o.quem) + ", " + data(o.r.criado_em) + "<br>" + esc(o.par) + '</div><div class="info">' + fotosTxt(o.d) + "<span>Tela " + esc((o.d.tela || []).join(" x ")) + ", versão " + esc(o.d.versao || "?") + "</span></div></div></div>";
    }).join("") + "</div>" : "") : "";
    return '<h2>Portais sem tempo</h2><p class="mail">Alguém atravessou um portal da Estrada e o tempo para fechar não foi lido. Os registros somem em 30 dias.</p>' + resumo + (poErro ? '<div class="msg">' + esc(poErro) + "</div>" : "") +
      '<div class="lista">' + (l.length ? l.map(function (o) {
        var d = o.d, sp = salvoPerto(o.r), j = d.jogo || {}, m = MOT[motivo(d)] || [d.motivo || "Motivo desconhecido", "", ""], f = conta(d.fim), li = lst(d.linhas), le = lst(d.lidos);
        return '<div class="conta"><div><div class="nome">' + esc(m[0]) + '</div><div class="mail" style="word-break:normal">' + esc(o.quem) + ", " + data(o.r.criado_em) + "<br>" + esc(o.par) + '</div><div class="info">' +
          (m[1] ? '<span style="color:var(--parch-2);font-size:15px">' + esc(m[1]) + " <b>" + esc(m[2]) + "</b></span>" : "") + (sp !== null ? "<span>A Rede não ficou sem o tempo deste portal: ele entrou por outra leitura, " + Math.round(Math.abs(sp)) + " s " + (sp < 0 ? "antes" : "depois") + ".</span>" : "") + (f ? "<span>No último minuto: " + esc(f) + "</span>" : "") + (li ? "<span>Texto lido: " + esc(li) + "</span>" : "") +
          (le ? "<span>Mapas lidos: " + esc(le) + "</span>" : "") + (d.erro ? "<span>Erro: " + esc(d.erro) + "</span>" : "") + fotosTxt(d) + "<span>Tela " + esc((d.tela || []).join(" x ")) + (j.escala ? ", tamanho da caixinha no programa " + Math.round(100 * j.escala) + "%" : "") + ", versão " + esc(d.versao || "?") + "</span></div></div></div>";
      }).join("") : '<div class="vazio">' + (portais.length ? "Nenhum relato nesta busca." : "Nenhum relato até agora.") + "</div>") + "</div>" + htmlAcertos + htmlAtalho(pessoa);
  }

  /* relatos de bug: tudo o que a pessoa escreveu passa por esc() */
  var ST = { novo: "Novo", andamento: "Em andamento", resolvido: "Resolvido", descartado: "Fechado" }, GR = { trava: "Não dá para usar", atrapalha: "Atrapalha", leve: "Detalhe" };
  function htmlRelatos() {
    var abertos = relatos.filter(function (r) { return r.status === "novo" || r.status === "andamento"; }), l = verTodos ? relatos : abertos;
    var nome = function (u) { var c = contas.filter(function (x) { return x.user_id === u; })[0]; return c ? c.nome || c.email : "conta apagada"; };
    return '<h2>Relatos de bug</h2><div class="barra"><div class="seg" role="group" aria-label="Filtrar relatos"><button data-a="bug-abertos" aria-pressed="' + !verTodos + '">Abertos<span class="n">' + abertos.length +
      '</span></button><button data-a="bug-todos" aria-pressed="' + verTodos + '">Todos<span class="n">' + relatos.length + "</span></button></div></div>" + (bugErro ? '<div class="msg">' + esc(bugErro) + "</div>" : "") +
      '<div class="lista">' + (l.length ? l.map(function (r) {
        var id = esc(r.id), c = r.contexto || {}, bloco = function (t, v) { return v ? '<span style="white-space:pre-wrap;color:var(--parch-2);font-size:15px"><b>' + t + ":</b> " + esc(v) + "</span>" : ""; };
        return '<div class="conta"><div><div class="nome">#' + id + " " + esc(r.titulo) + '<span class="selo ' + (r.status === "resolvido" ? "liberado" : "pendente") + '">' + esc(ST[r.status] || r.status) + '</span></div><div class="mail">' + esc(r.area) + " · " + esc(GR[r.gravidade] || "") + " · " + esc(nome(r.user_id)) + " · " + data(r.criado_em) +
          '</div><div class="info">' + bloco("O que aconteceu", r.descricao) + bloco("Como repetir", r.passos) + bloco("Esperado", r.esperado) + bloco("Frequência", { sempre: "sempre", as_vezes: "às vezes", uma_vez: "uma vez" }[r.frequencia]) +
          "<span>" + esc(Object.keys(c).map(function (k) { return k + ": " + c[k]; }).join(" · ")) + '</span><span id="foto-' + id + '"></span></div></div><div class="acoes">' + (r.foto ? '<button data-a="bug-foto" data-b="' + id + '">Ver print</button>' : "") +
          [["andamento", "Em andamento"], ["resolvido", "Resolvido"], ["descartado", "Fechar"]].filter(function (x) { return x[0] !== r.status; }).map(function (x) { return '<button data-a="bug-st" data-s="' + x[0] + '" data-b="' + id + '">' + x[1] + "</button>"; }).join("") + "</div></div>";
      }).join("") : '<div class="vazio">Nenhum relato ' + (verTodos ? "ainda" : "aberto") + ".</div>") + "</div>";
  }
  function verFoto(id) {
    var r = relatos.filter(function (x) { return String(x.id) === id; })[0], alvo = document.getElementById("foto-" + id); if (!r || !alvo) return;
    alvo.textContent = "Carregando…";
    L.token().then(function (t) { return fetch(L.url + "/storage/v1/object/authenticated/bugs/" + r.foto.split("/").map(encodeURIComponent).join("/"), { headers: { apikey: L.key, Authorization: "Bearer " + t } }); })
      .then(function (x) { if (!x.ok) throw 0; return x.blob(); }).then(function (b) { var im = document.createElement("img"); im.alt = "Print do relato"; im.style.cssText = "max-width:100%;border-radius:8px;margin-top:8px"; im.src = URL.createObjectURL(b); alvo.textContent = ""; alvo.append(im); })
      .catch(function () { alvo.textContent = "Não consegui abrir o print."; });
  }

  function acao(nome, args, botao) {
    if (botao) botao.disabled = true;
    return L.rpc(nome, args).then(function () { return carregar(); })
      .catch(function (e) { erro = "A ação não foi feita (" + e.message + ")."; })
      .then(desenhar);
  }

  function desenharQuem() {
    var e = L.estado();
    quem.innerHTML = e.logado ? esc(e.email) + ' <button id="sair">Sair</button>' : "";
    var b = document.getElementById("sair"); if (b) b.onclick = L.sair;
  }

  function desenhar() {
    desenharQuem();
    var e = L.estado();
    if (!e.logado) {
      app.innerHTML = '<div class="card"><h2>Entrar</h2><p>Entre com a conta Google do administrador para ver e liberar os acessos. O painel só aceita a conta Google do administrador.</p>' +
        (e.erro ? '<p class="msg">' + esc(e.erro) + "</p>" : "") + '<button class="pri" id="entrar">Entrar com Google</button></div>';
      document.getElementById("entrar").onclick = L.entrar;
      return;
    }
    if (!e.admin) {
      app.innerHTML = '<div class="card"><h2>Sem permissão</h2><p>A conta ' + esc(e.email) + " não é a do administrador.</p></div>";
      return;
    }
    var naoConf = contas.filter(function (c) { return c.confirmado === false; }).length;
    var contasV = contas.filter(function (c) { return c.confirmado !== false; });
    var n = { pendente: 0, liberado: 0, bloqueado: 0 };
    contasV.forEach(function (c) { n[c.status] = (n[c.status] || 0) + 1; });
    var q = busca.trim().toLowerCase();
    var STATUS = { pendente: "Esperando", liberado: "Liberado", bloqueado: "Bloqueado" };
    var vis = contasV.filter(function (c) {
      return (filtro === "todos" || c.status === filtro) &&
        (!q || (c.email + " " + (c.nome || "") + " " + (c.disp_nome || "")).toLowerCase().indexOf(q) >= 0);
    });

    var ativo = cfg && cfg.ativo;
    var chave = '<div class="card chave"><div><h2>Login obrigatório</h2>' +
      '<div class="estado-chave ' + (ativo ? "on" : "off") + '">' + (ativo ? "Ligado" : "Desligado") + "</div>" +
      "<p>" + (ativo
        ? "Só quem está liberado usa o site e o overlay. Os preços do mercado só saem para contas liberadas."
        : "Hoje todo mundo usa o site e o overlay sem login. Libere as contas antes de ligar: quem não estiver liberado fica de fora na hora.") +
      "</p></div><div class=\"acoes\">" +
      (confirmar === "chave"
        ? '<button class="' + (ativo ? "perigo" : "pri") + '" data-a="chave-sim">' + (ativo ? "Confirmar: desligar" : "Confirmar: ligar agora") + '</button><button data-a="cancelar">Cancelar</button>'
        : '<button data-a="chave">' + (ativo ? "Desligar" : "Ligar") + "</button>") +
      "</div></div>";

    var seg = '<div class="seg" role="group" aria-label="Filtrar contas">' +
      [["pendente", "Esperando"], ["liberado", "Liberados"], ["bloqueado", "Bloqueados"], ["todos", "Todas"]].map(function (s) {
        var cnt = s[0] === "todos" ? contasV.length : n[s[0]];
        return '<button data-f="' + s[0] + '" aria-pressed="' + (filtro === s[0]) + '">' + s[1] + '<span class="n">' + cnt + "</span></button>";
      }).join("") + "</div>";

    var campo = '<div class="campo"><label for="busca">Buscar</label><input type="search" id="busca" placeholder="' + { contas: "Nome, e-mail ou PC", emails: "Nick ou e-mail", portais: "Pessoa ou mapa", bugs: "" }[aba] + '" value="' + esc(busca) + '"></div>';
    var barra = '<div class="barra">' + campo + '<div class="campo"><label>Mostrar</label>' + seg + "</div></div>", soBusca = '<div class="barra">' + campo + "</div>";

    var lista = vis.length ? vis.map(function (c) {
      var u = esc(c.user_id), stc = STATUS[c.status] ? c.status : "pendente";
      var met = String(c.metodo || "").split(",").map(function (m) { return m === "google" ? "Google" : m === "email" ? "e-mail e senha" : m; }).filter(Boolean).join(" e ");
      var info = (met ? "<span>Entra com " + esc(met) + "</span>" : "") + "<span>Primeiro acesso em " + data(c.criado_em) + "</span>" +
        (c.ultimo_acesso ? "<span>Último acesso em " + data(c.ultimo_acesso) + "</span>" : "") +
        (c.versao ? "<span>Overlay " + esc(c.versao) + "</span>" : "") +
        ["site", "overlay"].map(function (t) {   /* onde a conta está logada agora, sem IP */
          var l = logins.filter(function (x) { return x.user_id === c.user_id && x.tipo === t; });
          return l.length ? "<span>Logada no " + t + ": " + l.map(function (x) { return esc(x.aparelho) + ", desde " + data(x.desde); }).join("; ") + "</span>" : "";
        }).join("") +
        (c.disp_id
          ? "<span>PC do overlay: " + esc(c.disp_nome || "sem nome") + ", preso desde " + data(c.disp_vinculado_em) +
            (c.disp_ultimo_uso ? "; usado por último em " + data(c.disp_ultimo_uso) : "") + "</span>"
          : "<span>Ainda não usou o overlay; o primeiro PC em que entrar fica preso à conta.</span>") +
        (c.nota ? "<span>Nota: " + esc(c.nota) + "</span>" : "");
      var b = [];
      if (c.status !== "liberado") b.push('<button class="' + (c.status === "pendente" ? "pri" : "") + '" data-a="liberado" data-u="' + u + '">Liberar</button>');
      if (c.status !== "bloqueado") b.push('<button class="perigo" data-a="bloqueado" data-u="' + u + '">Bloquear</button>');
      if (c.status === "bloqueado") b.push('<button data-a="pendente" data-u="' + u + '">Voltar para espera</button>');
      if (c.disp_id) b.push(confirmar === "soltar:" + c.user_id
        ? '<button class="perigo" data-a="soltar-sim" data-u="' + u + '">Confirmar: soltar PC</button>'
        : '<button data-a="soltar" data-u="' + u + '">Soltar PC</button>');
      var tent = c.tent_id
        ? '<div class="tent"><span>Tentou usar o overlay em outro PC: <b>' + esc(c.tent_nome || "sem nome") + "</b>, em " + data(c.tent_em) +
          '.</span><button data-a="aceitar" data-u="' + u + '">Trocar para este PC</button></div>'
        : "";
      return '<div class="conta"><div><div class="nome">' + esc(c.nome || c.email) + '<span class="selo ' + stc + '">' +
        STATUS[stc] + '</span></div><div class="mail">' + esc(c.email) +
        '</div><div class="info">' + info + '</div></div><div class="acoes">' + b.join("") + "</div>" + tent + "</div>";
    }).join("") : '<div class="vazio">' + (contas.length ? "Nenhuma conta neste filtro." : "Ninguém entrou com Google ainda. As contas aparecem aqui depois do primeiro login.") + "</div>";

    var limpar = naoConf ? '<div class="card chave"><p>' + naoConf + (naoConf === 1 ? " conta criada ainda não confirmou" : " contas criadas ainda não confirmaram") +
      " o e-mail. Elas não aparecem na lista e são apagadas sozinhas depois de 24 horas.</p><div class=\"acoes\"><button data-a=\"limpar\">Apagar as de mais de 24 h</button></div></div>" : "";
    var num = { contas: n.pendente, portais: portais.length, bugs: relatos.filter(function (r) { return r.status === "novo" || r.status === "andamento"; }).length,
      emails: emails.filter(function (x) { return !contas.some(function (c) { return String(c.email).toLowerCase() === x.email; }); }).length };
    var OQ = { contas: "esperando liberação", emails: "ainda não entraram", portais: "relatos", bugs: "abertos" };
    var abas = '<div class="seg abas" role="tablist" aria-label="Seções do painel">' + ABAS.map(function (a) {
      return '<button role="tab" id="aba-' + a[0] + '" data-t="' + a[0] + '" aria-selected="' + (aba === a[0]) + '" aria-controls="painel" tabindex="' + (aba === a[0] ? 0 : -1) + '">' + a[1] +
        (num[a[0]] ? '<span class="n" title="' + num[a[0]] + " " + OQ[a[0]] + '">' + num[a[0]] + "</span>" : "") + "</button>";
    }).join("") + "</div>";
    var corpo = aba === "emails" ? soBusca + htmlEmails() : aba === "portais" ? soBusca + htmlPortais() : aba === "bugs" ? htmlRelatos() : chave + limpar + barra + '<div class="lista">' + lista + "</div>";
    app.innerHTML = abas + (erro ? '<div class="msg">' + esc(erro) + "</div>" : "") + '<div id="painel" role="tabpanel" aria-labelledby="aba-' + aba + '">' + corpo + "</div>";
    var inp = document.getElementById("busca"); if (!inp) return;
    inp.oninput = function () { busca = inp.value; var p = inp.selectionStart; desenhar(); var i2 = document.getElementById("busca"); i2.focus(); i2.setSelectionRange(p, p); };
  }

  function trocaAba(t, foco) {
    if (t !== aba) { aba = t; busca = ""; confirmar = ""; history.replaceState(null, "", "#" + t); desenhar(); }
    if (foco) document.getElementById("aba-" + t).focus();
  }
  window.addEventListener("hashchange", function () { trocaAba(lerAba()); });
  app.addEventListener("keydown", function (ev) {
    if (!ev.target.getAttribute || !ev.target.getAttribute("data-t")) return;
    var i = ABAS.map(function (a) { return a[0]; }).indexOf(aba), d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
    if (d) { ev.preventDefault(); trocaAba(ABAS[(i + d + ABAS.length) % ABAS.length][0], true); }
  });
  app.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("button"); if (!b) return;
    var t = b.getAttribute("data-t"); if (t) { trocaAba(t, true); return; }
    var f = b.getAttribute("data-f"); if (f) { filtro = f; desenhar(); return; }
    var a = b.getAttribute("data-a"), u = b.getAttribute("data-u");
    var bid = b.getAttribute("data-b");
    if (a === "bug-todos" || a === "bug-abertos") { verTodos = a === "bug-todos"; desenhar(); return; }
    if (a === "acertos") { verAcertos = !verAcertos; desenhar(); return; }
    if (a === "bug-foto") { verFoto(bid); return; }
    if (a === "bug-st") { acao("admin_bug", { p_id: +bid, p_status: b.getAttribute("data-s") }, b); return; }
    if (a === "email") { confirmar = "email:" + b.getAttribute("data-d"); desenhar(); return; }
    if (a === "email-sim") { confirmar = ""; acao("admin_lista_soltar", { p_discord: b.getAttribute("data-d") }, b); return; }
    if (a === "cancelar") { confirmar = ""; desenhar(); }
    else if (a === "chave") { confirmar = "chave"; desenhar(); }
    else if (a === "chave-sim") { confirmar = ""; acao("admin_login_ativo", { p_ativo: !(cfg && cfg.ativo) }, b); }
    else if (a === "liberado" || a === "bloqueado" || a === "pendente") acao("admin_definir", { p_user: u, p_status: a }, b);
    else if (a === "soltar") { confirmar = "soltar:" + u; desenhar(); }
    else if (a === "soltar-sim") { confirmar = ""; acao("admin_dispositivo", { p_user: u, p_acao: "soltar" }, b); }
    else if (a === "aceitar") acao("admin_dispositivo", { p_user: u, p_acao: "aceitar" }, b);
    else if (a === "limpar") acao("admin_limpar_nao_confirmadas", {}, b);
  });

  function tudo() {
    return L.checar().then(function (e) { return e.admin ? carregar() : null; }).then(desenhar);
  }
  tudo();
  setInterval(function () { if (!document.hidden && !(DENTRO && !document.body.offsetWidth) && L.estado().admin && !confirmar && !app.querySelector("[id^=foto-] img")) carregar().then(desenhar); }, 30000);
})();
