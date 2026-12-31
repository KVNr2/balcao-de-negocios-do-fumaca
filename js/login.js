/* Login do Balcão do Fumaça (Supabase Auth): Google ou e-mail e senha, e o portão de acesso do site.
   - A chave "login obrigatório" fica no banco (login_config.ativo). Desligada: o site funciona como antes, sem pedir nada.
   - Ligada: só entra quem fez login e foi liberado pelo admin no painel (admin.html). O banco confere tudo de novo
     (a tabela de preços só responde a conta liberada), então esconder esta tela não dá acesso a nada.
   - Segurança: Google e links de e-mail no padrão PKCE (o endereço de volta traz só um código de uso único, trocado aqui
     pela sessão); nenhuma senha é guardada no navegador; mensagens de erro genéricas (não dizem se um e-mail existe);
     espera crescente depois de várias senhas erradas; todo texto vindo de fora é escapado antes de ir para a tela.
   - conta.html usa este mesmo arquivo (data-conta) para criar conta, entrar e trocar a senha, com a chave ligada ou não.
   - admin.html usa só a parte de sessão (data-so-api) e desenha a própria tela.
   - Dentro do Albion Overlay o login é feito pelo próprio overlay. As abas do site embutidas nele (?overlay=1) recebem o
     token por mensagem da janela do overlay (só aceitam de http://127.0.0.1:47832); as páginas servidas pelo próprio
     overlay (127.0.0.1:47832) pedem em /login/sessao, na mesma origem. O token de renovação nunca sai do overlay. */
(function () {
  "use strict";
  var NV = {
    url: "https://gbgiclketkytljfipzul.supabase.co",
    key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdiZ2ljbGtldGt5dGxqZmlwenVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1MjM1OTUsImV4cCI6MjEwODA5OTU5NX0.k0PEpZpUvq3jbyyvCH8NHlClN9ES1TX4GjjDNgacLzE"
  };
  var SITE = "https://kvnr2.github.io/balcao-de-negocios-do-fumaca/";
  /* CAPTCHA (Cloudflare Turnstile): chave PÚBLICA do widget. Vazia = sem CAPTCHA. Quando for preenchida, ligar também
     o CAPTCHA no Supabase (Authentication > Bot and Abuse Protection), com a chave secreta colada pelo Pedro. */
  var CAPTCHA_SITE = "";
  var LS = "fumaca:sessao", LS_ATIVO = "fumaca:login-ativo", LS_OK = "fumaca:login-ok";
  var OV = "http://127.0.0.1:47832";
  var PAGINA_OV = location.host === "127.0.0.1:47832";
  var NO_OVERLAY = PAGINA_OV || (/[?&]overlay=1\b/.test(location.search) && window.parent !== window);
  var CONTA = !!(document.currentScript && document.currentScript.hasAttribute("data-conta"));
  var SO_API = !!(document.currentScript && document.currentScript.hasAttribute("data-so-api"));
  var fetch0 = window.fetch.bind(window);

  /* 0) versões antigas do Albion Overlay (sem login, anteriores à 2.3.20): elas mostram este site pelo endereço local
     delas (127.0.0.1:47832/site/), então este código roda lá dentro. Se a versão publicada já for a 2.3.20 ou maior,
     o overlay antigo instalado é atualizado na hora; uma cópia fora da instalação (backup) é fechada a cada vez que abrir. */
  var VERSAO_COM_LOGIN = "2.3.20";
  function versaoMaior(a, b) { /* a >= b */
    a = String(a || "0").split("."); b = String(b || "0").split(".");
    for (var i = 0; i < 3; i++) { var x = +a[i] || 0, y = +b[i] || 0; if (x !== y) return x > y; }
    return true;
  }
  function desativarAntigo() {
    /* várias abas do overlay antigo carregam o site ao mesmo tempo: só a primeira age (60 s) */
    var t = +(ler("lg:desativando") || 0); if (Date.now() - t < 60000) return;
    gravar("lg:desativando", String(Date.now()));
    var aviso = function (t, p) {
      var d = document.getElementById("lg-desativado") || document.createElement("div");
      d.id = "lg-desativado";
      d.setAttribute("style", "position:fixed;inset:0;z-index:2147483647;background:#15100f;color:#efe2c4;display:flex;align-items:center;justify-content:center;padding:24px;font:16px/1.5 'Alegreya Sans','Segoe UI',sans-serif");
      d.innerHTML = '<div style="max-width:440px;background:#24191a;border:1px solid #4a3527;border-radius:14px;padding:24px 26px"><h2 style="font:600 22px \'El Messiri\',Georgia,serif;margin:0 0 8px">' + t + '</h2><p style="margin:0;color:#cdbd9c">' + p + "</p></div>";
      (document.body || document.documentElement).appendChild(d);
    };
    var mostrar = function (t, p) { if (document.body) aviso(t, p); else document.addEventListener("DOMContentLoaded", function () { aviso(t, p); }); };
    mostrar("Versão desativada", "Esta versão do Albion Overlay foi desativada. Baixando a versão nova; o overlay reabre sozinho em alguns segundos.");
    fetch0("/atualizar", { method: "POST" }).then(function (r) { return r.json(); }).catch(function () { return {}; }).then(function (j) {
      if (j && j.atualizou) return;
      mostrar("Versão desativada", "Esta cópia do Albion Overlay não funciona mais. Baixe a versão nova em kvnr2.github.io/balcao-de-negocios-do-fumaca.");
      setTimeout(function () { fetch0("/sair", { method: "POST" }).catch(function () {}); }, 6000);
    });
  }
  /* verifica ao abrir e a cada 2 minutos: versão sem login (sem /login/estado) quando a publicada já tem login,
     ou versão com login abaixo da mínima do banco (desatualizado) */
  function verificarVersao() {
    fetch0("/login/estado", { cache: "no-store" }).then(function (r) {
      if (r.status === 404) {
        return fetch0("/site/programa/versao.json?x=" + Date.now(), { cache: "no-store" }).then(function (v) { return v.json(); }).then(function (v) {
          if (v && versaoMaior(v.versao, VERSAO_COM_LOGIN)) desativarAntigo();
        });
      }
      if (!r.ok) return;
      return r.json().then(function (e) { if (e && e.desatualizado) desativarAntigo(); });
    }).catch(function () {});
  }
  if (PAGINA_OV) {
    verificarVersao();
    setInterval(verificarVersao, 120000);
  }


  function ler(k, s) { try { return (s || localStorage).getItem(k); } catch (e) { return null; } }
  function gravar(k, v, s) { try { s = s || localStorage; if (v == null) s.removeItem(k); else s.setItem(k, v); } catch (e) {} }
  function agora() { return Math.floor(Date.now() / 1000); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var ses = null; /* {access, refresh, exp} */
  try { ses = JSON.parse(ler(LS) || "null"); } catch (e) { ses = null; }
  if (ses && (typeof ses.access !== "string" || typeof ses.exp !== "number")) ses = null;
  var aviso = "", avisoOk = "", telaPedida = "", perdeu = null; /* perdeu: a sessão deste navegador acabou porque a conta entrou em outro lugar */

  function salvarSessao(j) {
    ses = { access: String(j.access_token), refresh: String(j.refresh_token || ""), exp: +j.expires_at || (agora() + (+j.expires_in || 3600)) };
    gravar(LS, JSON.stringify(ses));
  }

  /* várias abas dividem a mesma sessão: se outra aba já renovou ou entrou de novo, esta usa a de lá */
  function outraAba() {
    var j = null; try { j = JSON.parse(ler(LS) || "null"); } catch (e) {}
    if (!j || typeof j.access !== "string" || typeof j.exp !== "number" || (ses && j.access === ses.access)) return false;
    ses = j; return true;
  }
  function esquecer() { ses = null; gravar(LS, null); gravar(LS_OK, null); }

  /* erros do Supabase em português, sem revelar se o e-mail existe */
  function traduz(j, st) {
    var c = (j && (j.error_code || j.code || j.error)) || "", m = ((j && (j.msg || j.error_description || j.message)) || "").toLowerCase();
    if (/captcha/.test(c + " " + m)) return "Confirme que você não é um robô e tente de novo.";
    if (/database error saving new user|unexpected_failure/.test(c + " " + m)) return "Muitos cadastros agora. Tente de novo mais tarde.";
    if (st === 429 || /rate|limit/.test(c)) return "Muitas tentativas. Espere alguns minutos e tente de novo.";
    if (c === "email_not_confirmed" || /not confirmed/.test(m)) return "Confirme o e-mail antes de entrar: procure o link na caixa de entrada e no spam.";
    if (c === "weak_password" || /password should|weak/.test(m)) return "Senha fraca: use pelo menos 8 caracteres, com letras e números.";
    if (c === "invalid_credentials" || /invalid login/.test(m)) return "E-mail ou senha incorretos.";
    if (c === "same_password") return "A senha nova precisa ser diferente da atual.";
    if (/expired|invalid.*(code|token|flow)/.test(c + " " + m)) return "Este link venceu ou já foi usado. Peça um novo.";
    return "Não deu certo agora. Tente de novo em instantes.";
  }

  /* 1) volta do Google ou de um link de e-mail: ?code= (PKCE) é trocado pela sessão */
  var trocando = null;
  (function () {
    var q = new URLSearchParams(location.search), h = new URLSearchParams((location.hash || "").slice(1));
    var code = q.get("code"), errDesc = q.get("error_description") || h.get("error_description");
    if (!code && !errDesc) return;
    var volta = ler("lg:voltar", sessionStorage) || "";
    var verif = ler("lg:pkce", sessionStorage) || "", tipoEmail = "";
    if (!verif) { verif = ler("lg:pkce-email") || ""; tipoEmail = ler("lg:pkce-tipo") || ""; }
    ["lg:voltar", "lg:pkce"].forEach(function (k) { gravar(k, null, sessionStorage); });
    ["lg:pkce-email", "lg:pkce-tipo"].forEach(function (k) { gravar(k, null); });
    ["code", "error", "error_code", "error_description", "state", "type"].forEach(function (k) { q.delete(k); });
    var qs = q.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + (volta || (errDesc ? "" : location.hash)));
    if (errDesc) { aviso = /expired/i.test(errDesc) ? "Este link venceu ou já foi usado. Peça um novo." : "O login não foi concluído (" + String(errDesc).slice(0, 120) + "). Tente de novo."; return; }
    if (!/^[A-Za-z0-9_-]{8,256}$/.test(code)) { aviso = "Link de login inválido."; return; }
    if (!verif) {
      /* link de confirmação aberto em outro navegador ou aparelho: o e-mail já foi confirmado pelo Supabase */
      avisoOk = "E-mail confirmado. Agora entre com o seu e-mail e senha."; telaPedida = "entrar"; return;
    }
    trocando = fetch0(NV.url + "/auth/v1/token?grant_type=pkce", {
      method: "POST", headers: { apikey: NV.key, "Content-Type": "application/json" },
      body: JSON.stringify({ auth_code: code, code_verifier: verif })
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { st: r.status, j: j }; }); }).then(function (x) {
      if (x.st === 200 && x.j.access_token) {
        salvarSessao(x.j);
        if (tipoEmail === "recuperar") telaPedida = "nova-senha";
        else if (tipoEmail === "criar") avisoOk = "E-mail confirmado.";
      } else aviso = traduz(x.j, x.st);
    }).catch(function () { aviso = "Sem resposta do servidor de login."; });
  })();

  /* 2) token válido (renova perto de vencer; no overlay, pede ao programa) */
  var renovando = null, ovTok = null, esperaMsg = [];
  window.addEventListener("message", function (ev) {
    if (ev.origin !== OV || !ev.data || ev.data.tipo !== "fumaca-sessao") return;
    ovTok = typeof ev.data.access === "string" && ev.data.access ? { access: ev.data.access, exp: +ev.data.exp || 0 } : null;
    var w = esperaMsg; esperaMsg = []; w.forEach(function (f) { f(); });
  });
  function tokenOverlay() {
    if (ovTok && ovTok.exp - 60 > agora()) return Promise.resolve(ovTok.access);
    if (PAGINA_OV) {
      return fetch0("/login/sessao", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { ovTok = j && typeof j.access === "string" && j.access ? j : null; return ovTok ? ovTok.access : null; })
        .catch(function () { return null; });
    }
    return new Promise(function (ok) {
      var feito = false, fim = function () { if (feito) return; feito = true; ok(ovTok && ovTok.exp - 60 > agora() ? ovTok.access : null); };
      esperaMsg.push(fim); setTimeout(fim, 3000);
      try { window.parent.postMessage({ tipo: "fumaca-pede-sessao" }, OV); } catch (e) { fim(); }
    });
  }
  function token() {
    if (NO_OVERLAY) return tokenOverlay();
    if (trocando) return trocando.then(function () { trocando = null; return token(); });
    if (!ses || !ses.access) return Promise.resolve(null);
    if (ses.exp - 60 > agora()) return Promise.resolve(ses.access);
    if (outraAba() && ses.exp - 60 > agora()) return Promise.resolve(ses.access);
    if (!ses.refresh) return Promise.resolve(null);
    if (!renovando) {
      renovando = fetch0(NV.url + "/auth/v1/token?grant_type=refresh_token", {
        method: "POST", headers: { apikey: NV.key, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: ses.refresh })
      }).then(function (r) {
        if (r.status === 400 || r.status === 401 || r.status === 403) { if (!outraAba()) { perdeu = perdeu || {}; esquecer(); } return null; }
        return r.ok ? r.json() : null;
      }).then(function (j) {
        if (j && j.access_token) salvarSessao({ access_token: j.access_token, refresh_token: j.refresh_token || ses.refresh, expires_at: j.expires_at, expires_in: j.expires_in });
        return ses && ses.exp - 60 > agora() ? ses.access : null;
      }).catch(function () { return null; }).then(function (t) { renovando = null; return t; });
    }
    return renovando;
  }

  /* 3) toda chamada ao Supabase vai com o token da pessoa (se houver) */
  window.fetch = function (input, init) {
    var u = typeof input === "string" ? input : (input && input.url) || "";
    if (u.indexOf(NV.url + "/rest/") !== 0 && u.indexOf(NV.url + "/functions/") !== 0) return fetch0(input, init);
    return token().then(function (t) {
      if (!t) return fetch0(input, init);
      var o = {}; for (var k in (init || {})) o[k] = init[k];
      var h = new Headers(o.headers || (typeof input !== "string" && input.headers) || undefined);
      var a = h.get("Authorization");
      if (!a || a === "Bearer " + NV.key) h.set("Authorization", "Bearer " + t);
      o.headers = h;
      return fetch0(input, o);
    });
  };

  function rpc(nome, args) {
    return window.fetch(NV.url + "/rest/v1/rpc/" + nome, {
      method: "POST",
      headers: { apikey: NV.key, Authorization: "Bearer " + NV.key, "Content-Type": "application/json" },
      body: JSON.stringify(args || {})
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text().then(function (t) { return t ? JSON.parse(t) : null; }); /* funções sem retorno respondem vazio */
    });
  }
  function auth(caminho, corpo, metodo, comToken) {
    var h = { apikey: NV.key, "Content-Type": "application/json" };
    var p = comToken ? token() : Promise.resolve(null);
    return p.then(function (t) {
      if (t) h.Authorization = "Bearer " + t;
      return fetch0(NV.url + "/auth/v1/" + caminho, { method: metodo || "POST", headers: h, body: JSON.stringify(corpo || {}) });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { st: r.status, j: j }; }); });
  }

  /* PKCE */
  function b64url(buf) {
    var s = "", a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function pkce() {
    var rnd = new Uint8Array(48); crypto.getRandomValues(rnd);
    var verif = b64url(rnd);
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(verif)).then(function (h) { return { verif: verif, desafio: b64url(h) }; });
  }
  function aqui() { return location.origin + location.pathname + location.search; }

  /* CAPTCHA */
  var capPronto = null, capId = null;
  function capCarregar() {
    if (!CAPTCHA_SITE) return Promise.resolve(false);
    if (capPronto) return capPronto;
    capPronto = new Promise(function (ok) {
      window.__lgCap = function () { ok(true); };
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__lgCap"; s.async = true;
      s.onerror = function () { ok(false); };
      document.head.appendChild(s);
    });
    return capPronto;
  }
  function capMontar() {
    var el = document.getElementById("lg-cap"); if (!el || !CAPTCHA_SITE) return;
    capCarregar().then(function (ok) {
      if (!ok || !window.turnstile || !document.body.contains(el)) return;
      try { capId = window.turnstile.render(el, { sitekey: CAPTCHA_SITE, theme: "dark", language: "pt-br" }); } catch (e) {}
    });
  }
  function capToken() { if (!CAPTCHA_SITE) return ""; try { return (window.turnstile && window.turnstile.getResponse(capId)) || ""; } catch (e) { return ""; } }
  function capReset() { try { if (window.turnstile && capId != null) window.turnstile.reset(capId); } catch (e) {} }
  function comCaptcha(corpo) {
    if (!CAPTCHA_SITE) return corpo;
    corpo.gotrue_meta_security = { captcha_token: capToken() };
    return corpo;
  }
  var SEM_CAPTCHA = "Confirme que você não é um robô.";
  function paginaConta() { return location.origin.indexOf("github.io") >= 0 ? location.origin + location.pathname.replace(/[^/]*$/, "") + "conta.html" : SITE + "conta.html"; }

  function entrarGoogle() {
    pkce().then(function (p) {
      gravar("lg:voltar", location.hash || "", sessionStorage); gravar("lg:pkce", p.verif, sessionStorage);
      location.href = NV.url + "/auth/v1/authorize?provider=google&code_challenge=" + p.desafio +
        "&code_challenge_method=s256&redirect_to=" + encodeURIComponent(aqui());
    });
  }

  /* espera crescente depois de senhas erradas (o Supabase também limita por endereço de internet) */
  function travaSenha() {
    var t = +(ler("lg:espera") || 0); return t > Date.now() ? Math.ceil((t - Date.now()) / 1000) : 0;
  }
  function errouSenha() {
    var n = (+(ler("lg:erros") || 0)) + 1; gravar("lg:erros", String(n));
    if (n >= 5) gravar("lg:espera", String(Date.now() + Math.min(300, 15 * Math.pow(2, n - 5)) * 1000));
  }
  function emailOk(e) { return /^[^\s@<>()"',;:]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/.test(e) && e.length <= 254; }
  function senhaOk(s) { return s.length >= 8 && s.length <= 72 && /[A-Za-z]/.test(s) && /[0-9]/.test(s); }

  function entrarSenha(email, senha) {
    var w = travaSenha();
    if (w) return Promise.resolve("Muitas tentativas erradas. Espere " + w + " s.");
    if (!emailOk(email) || !senha) return Promise.resolve("Preencha e-mail e senha.");
    if (CAPTCHA_SITE && !capToken()) return Promise.resolve(SEM_CAPTCHA);
    return auth("token?grant_type=password", comCaptcha({ email: email, password: senha })).then(function (x) {
      if (x.st === 200 && x.j.access_token) { salvarSessao(x.j); gravar("lg:erros", null); gravar("lg:espera", null); return ""; }
      if (x.st === 400 || x.st === 401) errouSenha();
      return traduz(x.j, x.st);
    }).catch(function () { return "Sem resposta do servidor de login."; });
  }
  function criarConta(email, senha) {
    if (!emailOk(email)) return Promise.resolve("Confira o e-mail.");
    if (!senhaOk(senha)) return Promise.resolve("Senha fraca: use de 8 a 72 caracteres, com letras e números.");
    if (CAPTCHA_SITE && !capToken()) return Promise.resolve(SEM_CAPTCHA);
    return pkce().then(function (p) {
      gravar("lg:pkce-email", p.verif); gravar("lg:pkce-tipo", "criar");
      return auth("signup?redirect_to=" + encodeURIComponent(paginaConta()), comCaptcha({ email: email, password: senha, code_challenge: p.desafio, code_challenge_method: "s256" }));
    }).then(function (x) {
      if (x.st === 200) {
        if (x.j && x.j.access_token) { salvarSessao(x.j); return ""; }
        return "ok";
      }
      return traduz(x.j, x.st);
    }).catch(function () { return "Sem resposta do servidor de login."; });
  }
  function recuperar(email) {
    if (!emailOk(email)) return Promise.resolve("Confira o e-mail.");
    if (CAPTCHA_SITE && !capToken()) return Promise.resolve(SEM_CAPTCHA);
    return pkce().then(function (p) {
      gravar("lg:pkce-email", p.verif); gravar("lg:pkce-tipo", "recuperar");
      return auth("recover?redirect_to=" + encodeURIComponent(paginaConta()), comCaptcha({ email: email, code_challenge: p.desafio, code_challenge_method: "s256" }));
    }).then(function (x) { return x.st === 429 ? traduz(x.j, 429) : "ok"; })   /* mesma resposta exista o e-mail ou não */
      .catch(function () { return "Sem resposta do servidor de login."; });
  }
  function novaSenha(senha) {
    if (!senhaOk(senha)) return Promise.resolve("Senha fraca: use de 8 a 72 caracteres, com letras e números.");
    return auth("user", { password: senha }, "PUT", true).then(function (x) { return x.st === 200 ? "" : traduz(x.j, x.st); })
      .catch(function () { return "Sem resposta do servidor de login."; });
  }

  function sair() {
    var t = ses && ses.access;
    esquecer();
    var fim = function () { location.reload(); };
    if (!t || NO_OVERLAY) return fim();
    /* só este navegador: sem o scope, sair do site derrubava o overlay junto */
    fetch0(NV.url + "/auth/v1/logout?scope=local", { method: "POST", headers: { apikey: NV.key, Authorization: "Bearer " + t } }).catch(function () {}).then(fim);
  }

  /* onde a conta está logada: uma lista igual no site, no overlay e na página da conta. Nunca mostra o IP. */
  function quandoFoi(t) {
    var d = new Date(t); if (isNaN(d)) return "";
    var h = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), hoje = new Date(), ontem = new Date(Date.now() - 864e5);
    return d.toDateString() === hoje.toDateString() ? "hoje às " + h : d.toDateString() === ontem.toDateString() ? "ontem às " + h : "em " + d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " às " + h;
  }
  function sessoes() { return rpc("minhas_sessoes").then(function (l) { return Array.isArray(l) ? l : []; }); }
  function sessoesHtml(l) {
    var linha = function (tipo, nome) {
      var meus = l.filter(function (x) { return x.tipo === tipo; });
      return '<div class="lg-sg"><b>' + nome + "</b>" + (meus.length ? meus.map(function (x) {
        var ap = x.tipo === "overlay" ? (x.pc || "Albion Overlay") : String(x.aparelho || "");
        return '<div class="lg-sl"><span class="lg-st"><span class="lg-ap">' + esc(ap) + "</span>" + (x.esta ? '<em class="lg-aqui">este aqui</em>' : "") +
          "<small>Entrou " + quandoFoi(x.desde) + (x.esta ? "" : ", último uso " + quandoFoi(x.uso)) + "</small></span>" +
          (x.esta ? "" : '<button type="button" class="lg-enc" data-enc="' + esc(x.id) + '">Sair de lá</button>') + "</div>";
      }).join("") : '<div class="lg-sl"><span class="lg-st muted">Sem login agora</span></div>') + "</div>";
    };
    return '<div class="lg-ses">' + linha("site", "No site") + linha("overlay", "No overlay") + "</div>";
  }
  /* enche a caixa e cuida do botão "Sair de lá" (dois toques, para ninguém sair sem querer) */
  function sessoesEm(cx) {
    porCss();
    var puxa = function () {
      return sessoes().then(function (l) { cx.innerHTML = l.length ? sessoesHtml(l) : ""; })
        .catch(function () { cx.innerHTML = '<p class="lg-sf">Não consegui ver agora onde a conta está logada.</p>'; });
    };
    if (!cx._lg) { cx._lg = 1; cx.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-enc]"); if (!b) return;
      if (!b._sim) { b._sim = 1; b.textContent = "Confirmar"; setTimeout(function () { if (b.isConnected && !b.disabled) { b._sim = 0; b.textContent = "Sair de lá"; } }, 5000); return; }
      b.disabled = true; b.textContent = "Saindo…"; rpc("sessao_encerrar", { p_id: b.getAttribute("data-enc") }).catch(function () {}).then(puxa);
    }); }
    return puxa();
  }

  /* 4) telas */
  var CSS = "html.lg-trava body>*:not(#lg-tela){display:none!important}" +
    "#lg-tela{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto;background:var(--night,#15100f);font-family:var(--f-body,'Alegreya Sans','Segoe UI',system-ui,sans-serif);color:var(--parch,#efe2c4)}" +
    "#lg-tela .lg-c{max-width:420px;width:100%;margin:auto;background:var(--cloth,#24191a);border:1px solid var(--line,#4a3527);border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.5);overflow:hidden}" +
    "#lg-tela .lg-toldo{height:7px;background:repeating-linear-gradient(90deg,var(--madder,#8e2c2c) 0 26px,var(--parch,#efe2c4) 26px 52px)}" +
    "#lg-tela .lg-in{padding:26px 28px 24px}" +
    "#lg-tela h2{font-family:var(--f-display,'El Messiri',Georgia,serif);font-weight:600;font-size:24px;margin:0 0 10px;color:var(--parch,#efe2c4)}" +
    "#lg-tela p{font-size:16px;line-height:1.5;margin:0 0 14px;color:var(--parch-2,#cdbd9c)}" +
    "#lg-tela .lg-mail{color:var(--parch,#efe2c4);font-weight:600}" +
    ".lg-ses{display:grid;gap:12px;margin:0 0 16px}.lg-sg>b{display:block;font-size:14px;margin:0 0 4px;color:var(--brass,#c79a55)}" +
    ".lg-sl{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:8px 12px;border:1px solid var(--line,#4a3527);border-radius:10px;background:var(--night-2,#1b1312)}.lg-sl+.lg-sl{margin-top:6px}" +
    ".lg-st{min-width:0;overflow-wrap:anywhere;color:var(--parch,#efe2c4)}.lg-st.muted{color:var(--parch-2,#cdbd9c)}.lg-st small{display:block;font-size:13.5px;color:var(--parch-2,#cdbd9c)}" +
    ".lg-aqui{font-style:normal;font-size:13px;font-weight:600;margin-left:8px;padding:1px 8px;border-radius:99px;color:var(--gain,#7cc79a);border:1px solid currentColor;white-space:nowrap}" +
    ".lg-enc{flex:none;height:36px;padding:0 12px;border-radius:8px;border:1px solid var(--line,#4a3527);background:transparent;color:var(--parch,#efe2c4);font:600 14px var(--f-body,'Alegreya Sans',sans-serif);cursor:pointer}.lg-enc:hover{border-color:var(--brass,#c79a55)}.lg-enc:focus-visible{outline:2px solid var(--saffron,#e9a93f);outline-offset:2px}" +
    "#lg-tela .lg-erro{color:var(--loss,#ee8670);font-size:14px;margin:10px 0 0}" +
    "#lg-tela .lg-ok{color:var(--gain,#7cc79a);font-size:14px;margin:0 0 12px}" +
    "#lg-tela .lg-acoes{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}" +
    "#lg-tela form{display:flex;flex-direction:column;gap:12px;margin:0}" +
    "#lg-tela label{font-size:13px;font-weight:600;color:var(--parch-2,#cdbd9c);display:flex;flex-direction:column;gap:4px}" +
    "#lg-tela input{height:var(--ctl-h,40px);background:var(--night-2,#1c1513);border:1px solid var(--line-soft,#33251f);border-radius:var(--r-ctl,8px);color:var(--parch,#efe2c4);font:inherit;font-size:15px;padding:0 12px}" +
    "#lg-tela input:focus-visible{outline:2px solid var(--saffron,#e8ab45);outline-offset:2px}" +
    "#lg-tela button{height:var(--ctl-h,40px);padding:0 18px;border-radius:var(--r-ctl,8px);font:inherit;font-size:15px;cursor:pointer}" +
    "#lg-tela button[disabled]{opacity:.6;cursor:default}" +
    "#lg-tela .lg-pri{background:var(--saffron,#e8ab45);color:var(--saffron-ink,#1d1206);border:0;font-weight:700}" +
    "#lg-tela .lg-sec{background:transparent;color:var(--parch,#efe2c4);border:1px solid var(--line,#4a3527);display:inline-flex;align-items:center;justify-content:center;gap:10px}" +
    "#lg-tela .lg-sec:hover,#lg-tela .lg-sec:focus-visible{border-color:var(--saffron,#e8ab45)}" +
    "#lg-tela button:focus-visible{outline:2px solid var(--saffron,#e8ab45);outline-offset:2px}" +
    "#lg-tela .lg-ou{display:flex;align-items:center;gap:10px;color:var(--smoke,#a39382);font-size:13px;margin:16px 0}" +
    "#lg-tela .lg-ou:before,#lg-tela .lg-ou:after{content:'';flex:1;height:1px;background:var(--line-soft,#33251f)}" +
    "#lg-tela .lg-links{display:flex;justify-content:space-between;gap:10px;margin-top:14px;font-size:14px}" +
    "#lg-tela .lg-link{background:none;border:0;padding:0;height:auto;color:var(--brass,#b98c46);text-decoration:underline;text-underline-offset:3px;font-size:14px}" +
    "#lg-tela .lg-link:hover{color:var(--saffron,#e8ab45)}" +
    "#lg-tela .lg-g{width:18px;height:18px;background:#fff;border-radius:50%;display:inline-flex;align-items:center;justify-content:center}";

  var estado = { ativo: false, logado: false, status: "", admin: false, email: "", nome: "" };
  var avisos = [];
  function avisar() { avisos.forEach(function (f) { try { f(estado); } catch (e) {} }); }

  /* atalho para a Administração no menu (Pedro, 27/12). É só um atalho: esconder não protege nada. Quem protege é o banco, que confere a
     conta do administrador em cada leitura e em cada ação (login_eh_admin). Regras: o botão só nasce depois que o servidor responde que a
     conta é a do administrador; nada disso fica guardado no navegador; sai do menu se a resposta mudar; não aparece dentro do overlay nem
     em página de outro site. Abre dentro do site, como as outras páginas (Pedro, 27/12 22:11): a admin.html vai num quadro da própria
     página, e continua recusando qualquer outro lugar (admin.js). */
  function adminAba() {
    var nav = document.querySelector("nav.tabs"), b = document.createElement("button"), p = document.createElement("section");
    b.type = "button"; b.id = "t-admin"; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "p-admin"); b.setAttribute("aria-selected", "false"); b.tabIndex = -1;
    b.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5.5c0 4.3-2.9 7.6-7 9.5-4.1-1.9-7-5.2-7-9.5V6z"/><path d="M9 12l2.2 2.2L15 10"/></svg><span class="tl">Administração</span>';
    p.className = "panel"; p.id = "p-admin"; p.hidden = true; p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", "t-admin");
    b.addEventListener("click", function () {
      if (!p.firstChild) {
        var f = document.createElement("iframe"); f.id = "adminQuadro"; f.title = "Administração"; f.style.cssText = "display:block;width:100%;border:0;min-height:60vh;background:transparent";
        f.addEventListener("load", function () { /* o quadro cresce com o conteúdo: só a página rola */
          var m = f.contentDocument && f.contentDocument.querySelector("main"); if (!m) return;
          new ResizeObserver(function () { if (m.offsetHeight) f.style.height = m.offsetHeight + 8 + "px"; }).observe(m);
        });
        f.src = "admin.html"; p.appendChild(f);
      }
      var antes = store.get("tab"); showTab("t-admin"); store.set("tab", antes || "t-voce"); /* a escolha não fica guardada no navegador */
    });
    nav.appendChild(b); document.getElementById("p-bug").after(p); tabs.push(b);
  }
  function adminTira() {
    var b = document.getElementById("t-admin"), p = document.getElementById("p-admin"); if (!b) return;
    if (!p.hidden) showTab("t-voce");
    tabs.splice(tabs.indexOf(b), 1); b.remove(); p.remove();
  }
  avisos.push(function admin(e) {
    if (SO_API || CONTA || NO_OVERLAY || window.top !== window.self) return;
    if (!(e.logado && e.admin === true)) { adminTira(); return; }
    if (document.getElementById("t-admin")) return;
    if (document.readyState !== "complete") { window.addEventListener("load", function () { admin(estado); }, { once: true }); return; } /* espera o menu (main.js) */
    if (typeof tabs !== "undefined" && typeof showTab === "function") adminAba();
  });

  function trancar(on) { document.documentElement.classList.toggle("lg-trava", !!on); }
  if (!SO_API && (CONTA || (ler(LS_ATIVO) === "1" && ler(LS_OK) !== "1"))) trancar(true);

  function quando(f) { if (document.body) f(); else document.addEventListener("DOMContentLoaded", f); }

  var G = '<span class="lg-g" aria-hidden="true"><svg viewBox="0 0 48 48" width="13" height="13"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg></span>';
  var BTN_G = '<button type="button" class="lg-sec" data-a="google">' + G + "Entrar com Google</button>";

  function porCss() { if (!document.getElementById("lg-css")) { var st = document.createElement("style"); st.id = "lg-css"; st.textContent = CSS; document.head.appendChild(st); } }
  function tela(tipo) {
    quando(function () {
      porCss();
      var d = document.getElementById("lg-tela");
      if (!tipo) { if (d) d.remove(); trancar(false); return; }
      if (!d) { d = document.createElement("div"); d.id = "lg-tela"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "lg-titulo"); document.body.appendChild(d); }
      trancar(true);
      var t = "", corpo = "", acoes = "";
      var ok = avisoOk ? '<p class="lg-ok" role="status">' + esc(avisoOk) + "</p>" : "";
      var err = '<p class="lg-erro" role="alert" id="lg-erro"' + (aviso ? "" : " hidden") + ">" + esc(aviso) + "</p>";
      if (tipo === "entrar" && NO_OVERLAY) {
        t = "Entre pelo Albion Overlay";
        corpo = "<p>Para usar o overlay, entre com a sua conta na tela de login do próprio overlay.</p>";
        acoes = '<button class="lg-sec" data-a="checar">Verificar de novo</button>';
      } else if (tipo === "entrar") {
        t = CONTA ? "Sua conta" : "Entrar no Balcão do Fumaça";
        corpo = (CONTA ? "" : "<p>O acesso é liberado por conta. Se for o seu primeiro acesso, o pedido vai para liberação.</p>") + ok +
          '<form data-f="entrar" novalidate><label>E-mail<input type="email" name="email" autocomplete="username" maxlength="254" required></label>' +
          '<label>Senha<input type="password" name="senha" autocomplete="current-password" maxlength="72" required></label>' +
          (CAPTCHA_SITE ? '<div id="lg-cap"></div>' : '') + '<button class="lg-pri" type="submit">Entrar</button></form>' + err +
          '<div class="lg-links"><button type="button" class="lg-link" data-a="ir-criar">Criar conta</button><button type="button" class="lg-link" data-a="ir-esqueci">Esqueci a senha</button></div>' +
          '<div class="lg-ou">ou</div>' + BTN_G;
      } else if (tipo === "criar") {
        t = "Criar conta";
        corpo = "<p>Use um e-mail que você abre: vamos mandar um link para confirmar. Depois, o acesso ainda precisa ser liberado.</p>" +
          '<form data-f="criar" novalidate><label>E-mail<input type="email" name="email" autocomplete="username" maxlength="254" required></label>' +
          '<label>Senha (8 ou mais caracteres, com letras e números)<input type="password" name="senha" autocomplete="new-password" minlength="8" maxlength="72" required></label>' +
          '<label>Repita a senha<input type="password" name="senha2" autocomplete="new-password" maxlength="72" required></label>' +
          (CAPTCHA_SITE ? '<div id="lg-cap"></div>' : '') + '<button class="lg-pri" type="submit">Criar conta</button></form><p>Ao usar a conta, valem os <a href="termos.html" target="_blank" rel="noopener">Termos de uso</a> e a <a href="privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.</p>' + err +
          '<div class="lg-links"><button type="button" class="lg-link" data-a="ir-entrar">Já tenho conta</button></div>' +
          '<div class="lg-ou">ou</div>' + BTN_G;
      } else if (tipo === "criada") {
        t = "Confirme o seu e-mail";
        corpo = "<p>Se o endereço estiver certo, chegou um link de confirmação nele (veja também o spam). Depois de confirmar, entre com o e-mail e a senha.</p>";
        acoes = '<button class="lg-sec" data-a="ir-entrar">Voltar para entrar</button>';
      } else if (tipo === "esqueci") {
        t = "Esqueci a senha";
        corpo = "<p>Informe o e-mail da conta. Se ele estiver cadastrado, chega um link para criar uma senha nova.</p>" +
          '<form data-f="esqueci" novalidate><label>E-mail<input type="email" name="email" autocomplete="username" maxlength="254" required></label>' +
          (CAPTCHA_SITE ? '<div id="lg-cap"></div>' : '') + '<button class="lg-pri" type="submit">Enviar link</button></form>' + err +
          '<div class="lg-links"><button type="button" class="lg-link" data-a="ir-entrar">Voltar para entrar</button></div>';
      } else if (tipo === "enviado") {
        t = "Confira o seu e-mail";
        corpo = "<p>Se o endereço estiver cadastrado, chegou um link para criar uma senha nova (veja também o spam). O link vale por pouco tempo.</p>";
        acoes = '<button class="lg-sec" data-a="ir-entrar">Voltar para entrar</button>';
      } else if (tipo === "nova-senha") {
        t = "Criar senha nova";
        corpo = '<form data-f="nova-senha" novalidate><label>Senha nova (8 ou mais caracteres, com letras e números)<input type="password" name="senha" autocomplete="new-password" minlength="8" maxlength="72" required></label>' +
          '<label>Repita a senha<input type="password" name="senha2" autocomplete="new-password" maxlength="72" required></label>' +
          '<button class="lg-pri" type="submit">Salvar senha</button></form>' + err;
      } else if (tipo === "conta") {
        t = "Sua conta";
        corpo = ok + '<div id="lg-onde"></div><p>Você entrou como <span class="lg-mail">' + esc(estado.email) + "</span>." +
          (estado.status === "liberado" ? " O acesso está liberado." : estado.status === "bloqueado" ? " Esta conta está sem acesso." : " O acesso ainda espera liberação.") +
          "</p><p>No Albion Overlay, entre com este mesmo e-mail e senha (ou com o Google, se foi assim que você criou a conta).</p>";
        acoes = '<a class="lg-sec" style="display:inline-flex;align-items:center;height:40px;padding:0 18px;border-radius:8px;text-decoration:none" href="' + esc(SITE) + '">Ir para o site</a>' +
          '<button class="lg-sec" data-a="ir-nova">Trocar a senha</button><button class="lg-sec" data-a="sair">Sair</button>';
      } else if (tipo === "encerrada") {
        var ql = perdeu && perdeu.email ? 'A conta <span class="lg-mail">' + esc(perdeu.email) + "</span>" : "A sua conta";
        t = perdeu && perdeu.onde ? "Sua conta entrou em outro lugar" : "Entre de novo";
        corpo = (perdeu && perdeu.onde ? "<p>" + ql + " entrou em outro navegador (" + esc(perdeu.onde) + ", " + quandoFoi(perdeu.desde) + "). Cada conta fica em um lugar no site e em um PC no overlay.</p><p>Se não foi você, entre aqui e troque a senha.</p>"
          : "<p>O login deste navegador acabou. Isso acontece quando a conta entra em outro navegador ou quando você sai por outro aparelho.</p>");
        acoes = '<button class="lg-pri" data-a="ir-entrar">Entrar aqui</button>';
      } else if (tipo === "pendente") {
        t = "Esperando liberação";
        corpo = ok + '<p>A conta <span class="lg-mail">' + esc(estado.email) + "</span> ainda não foi liberada. Assim que for, é só verificar de novo.</p>";
        acoes = '<button class="lg-sec" data-a="checar">Verificar de novo</button><button class="lg-sec" data-a="sair">Sair desta conta</button>';
      } else if (tipo === "bloqueado") {
        t = "Acesso bloqueado";
        corpo = '<p>A conta <span class="lg-mail">' + esc(estado.email) + "</span> está sem acesso ao Balcão do Fumaça.</p>";
        acoes = '<button class="lg-sec" data-a="sair">Sair desta conta</button>';
      } else {
        t = "Não consegui confirmar o acesso";
        corpo = "<p>Sem resposta do servidor de login. Confira a internet e tente de novo.</p>";
        acoes = '<button class="lg-sec" data-a="checar">Tentar de novo</button>';
      }
      aviso = ""; avisoOk = "";
      d.innerHTML = '<div class="lg-c"><div class="lg-toldo"></div><div class="lg-in"><h2 id="lg-titulo">' + t + "</h2>" + corpo +
        (acoes ? '<div class="lg-acoes">' + acoes + "</div>" : "") + "</div></div>";
      var foco = d.querySelector("input,button"); if (foco) foco.focus();
      var onde = document.getElementById("lg-onde"); if (onde) { onde.parentNode.insertBefore(onde.nextElementSibling, onde); sessoesEm(onde); }
      capId = null; capMontar();
    });
  }

  function erroNaTela(m) {
    var e = document.getElementById("lg-erro");
    if (e) { e.textContent = m; e.hidden = !m; }
  }

  quando(function () {
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("#lg-tela [data-a]"); if (!b) return;
      var a = b.getAttribute("data-a");
      if (a === "google") entrarGoogle();
      else if (a === "sair") sair();
      else if (a === "checar") checar();
      else if (a === "ir-criar") tela("criar");
      else if (a === "ir-esqueci") tela("esqueci");
      else if (a === "ir-entrar") tela("entrar");
      else if (a === "ir-nova") tela("nova-senha");
    });
    document.addEventListener("submit", function (ev) {
      var f = ev.target.closest && ev.target.closest("#lg-tela form[data-f]"); if (!f) return;
      ev.preventDefault();
      var tipo = f.getAttribute("data-f"), em = f.email ? f.email.value.trim().toLowerCase() : "", s = f.senha ? f.senha.value : "", s2 = f.senha2 ? f.senha2.value : "";
      if (f.senha2 && s !== s2) { erroNaTela("As duas senhas não são iguais."); return; }
      var btn = f.querySelector("button[type=submit]"); btn.disabled = true; erroNaTela("");
      var p = tipo === "entrar" ? entrarSenha(em, s) : tipo === "criar" ? criarConta(em, s) : tipo === "esqueci" ? recuperar(em) : novaSenha(s);
      p.then(function (r) {
        capReset();
        if (f.senha) f.senha.value = ""; if (f.senha2) f.senha2.value = "";
        btn.disabled = false;
        if (r && r !== "ok") { erroNaTela(r); return; }
        if (tipo === "criar") return r === "ok" ? tela("criada") : checar();
        if (tipo === "esqueci") return tela("enviado");
        if (tipo === "nova-senha") avisoOk = "Senha nova salva.";
        checar();
      });
    });
  });

  var checando = null;
  function checar() {
    if (checando) return checando;
    checando = rpc("login_status").then(function (j) {
      if (j.encerrada && !NO_OVERLAY && outraAba()) return rpc("login_status"); /* outra aba deste navegador já entrou de novo */
      return j;
    }).then(function (j) {
      if (j.encerrada && !NO_OVERLAY) { perdeu = { onde: j.onde, desde: j.desde, email: estado.email }; esquecer(); }
      estado = { ativo: !!j.ativo, logado: !!j.logado, status: String(j.status || ""), admin: !!j.admin, email: String(j.email || ""), nome: String(j.nome || ""), pc: String(j.disp_nome || "") };
      if (estado.logado) perdeu = null;
      gravar(LS_ATIVO, estado.ativo ? "1" : "0");
      var ok = !estado.ativo || (estado.logado && estado.status === "liberado");
      gravar(LS_OK, ok ? "1" : null);
      if (SO_API) { if (aviso) estado.erro = aviso; /* página que desenha a própria tela (admin.html) */ }
      else if (telaPedida && (telaPedida !== "nova-senha" || estado.logado)) { tela(telaPedida); telaPedida = ""; }
      else if (!estado.logado && perdeu && (CONTA || estado.ativo) && !NO_OVERLAY) tela("encerrada");
      else if (CONTA) tela(estado.logado ? "conta" : (/^#(criar|esqueci)$/.test(location.hash) ? location.hash.slice(1) : "entrar"));
      else if (ok) tela(null);
      else if (!estado.logado) tela("entrar");
      else tela(estado.status === "bloqueado" ? "bloqueado" : "pendente");
      avisar();
      return estado;
    }).catch(function (e) {
      try { console.warn("login: não confirmei o acesso", e); } catch (x) {}
      if (SO_API) estado.erro = aviso || "Sem resposta do servidor de login.";
      else if (CONTA) tela("erro");
      else if (ler(LS_ATIVO) === "1" && ler(LS_OK) !== "1") tela("erro"); else tela(null);
      return estado;
    }).then(function (e) { checando = null; return e; });
    return checando;
  }

  window.FumacaLogin = {
    estado: function () { return estado; },
    checar: checar, entrar: entrarGoogle, sair: sair, token: token, rpc: rpc,
    aoMudar: function (f) { avisos.push(f); }, sessoesEm: sessoesEm, quandoFoi: quandoFoi, noOverlay: NO_OVERLAY, paginaOverlay: PAGINA_OV,
    url: NV.url, key: NV.key
  };

  /* outra aba entrou, saiu ou renovou: esta acompanha */
  window.addEventListener("storage", function (ev) {
    if (ev.key !== LS || NO_OVERLAY) return;
    if (outraAba()) { if (!estado.logado) checar(); } else if (!ler(LS) && ses) { ses = null; checar(); }
  });

  checar();
  if (!SO_API && !CONTA) {
    setInterval(function () { if (!document.hidden) checar(); }, 5 * 60 * 1000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden && ler(LS_ATIVO) === "1") checar(); });
  }
})();
