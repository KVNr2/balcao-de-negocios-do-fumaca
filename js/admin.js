/* Painel de acessos (admin.html): liberar, bloquear, soltar ou trocar o PC do overlay, ligar o login obrigatório.
   Só a conta do admin (login_config.admin_email) enxerga as contas e consegue mudar alguma coisa: o banco confere. */
(function () {
  "use strict";
  if (window.top !== window.self) { document.body.textContent = ""; return; } /* não funciona dentro de outro site */
  var L = window.FumacaLogin, app = document.getElementById("app"), quem = document.getElementById("quem");
  var contas = [], cfg = null, filtro = "pendente", busca = "", confirmar = "", erro = "";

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
      .then(function (r) { contas = r[0] || []; cfg = (r[1] || [])[0] || null; erro = ""; })
      .catch(function (e) { erro = "Não consegui carregar as contas (" + e.message + ")."; });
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

    var barra = '<div class="barra"><div class="campo"><label for="busca">Buscar</label><input type="search" id="busca" placeholder="Nome, e-mail ou PC" value="' + esc(busca) + '"></div>' +
      '<div class="campo"><label>Mostrar</label>' + seg + "</div></div>";

    var lista = vis.length ? vis.map(function (c) {
      var u = esc(c.user_id), stc = STATUS[c.status] ? c.status : "pendente";
      var met = String(c.metodo || "").split(",").map(function (m) { return m === "google" ? "Google" : m === "email" ? "e-mail e senha" : m; }).filter(Boolean).join(" e ");
      var info = (met ? "<span>Entra com " + esc(met) + "</span>" : "") + "<span>Primeiro acesso em " + data(c.criado_em) + "</span>" +
        (c.ultimo_acesso ? "<span>Último acesso em " + data(c.ultimo_acesso) + "</span>" : "") +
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
    app.innerHTML = chave + limpar + barra + (erro ? '<div class="msg">' + esc(erro) + "</div>" : "") + '<div class="lista">' + lista + "</div>";
    var inp = document.getElementById("busca");
    inp.oninput = function () { busca = inp.value; var p = inp.selectionStart; desenhar(); var i2 = document.getElementById("busca"); i2.focus(); i2.setSelectionRange(p, p); };
  }

  app.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("button"); if (!b) return;
    var f = b.getAttribute("data-f"); if (f) { filtro = f; desenhar(); return; }
    var a = b.getAttribute("data-a"), u = b.getAttribute("data-u");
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
  setInterval(function () { if (!document.hidden && L.estado().admin && !confirmar) carregar().then(desenhar); }, 30000);
})();
