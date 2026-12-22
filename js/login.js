/* Login com Google (Supabase Auth) do painel de acessos (admin.html).
   O site continua aberto para todos; o login obrigatório vale só para o Albion Overlay (login.go no programa).
   - Login no padrão PKCE: o Google devolve só um código de uso único (?code=), trocado aqui pela sessão.
   - As chamadas ao Supabase desta página saem com o token da pessoa logada (a tabela de contas só responde ao admin). */
(function () {
  "use strict";
  var NV = {
    url: "https://gbgiclketkytljfipzul.supabase.co",
    key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdiZ2ljbGtldGt5dGxqZmlwenVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1MjM1OTUsImV4cCI6MjEwODA5OTU5NX0.k0PEpZpUvq3jbyyvCH8NHlClN9ES1TX4GjjDNgacLzE"
  };
  var LS = "fumaca:sessao";
  var fetch0 = window.fetch.bind(window);

  function ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function gravar(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function agora() { return Math.floor(Date.now() / 1000); }

  var ses = null; /* {access, refresh, exp} */
  try { ses = JSON.parse(ler(LS) || "null"); } catch (e) { ses = null; }
  var erroLogin = "";

  /* 1) volta do Google: ?code= (PKCE) é trocado pela sessão; ?error_description= vira aviso */
  var trocando = null;
  (function () {
    var q = new URLSearchParams(location.search);
    var code = q.get("code"), errDesc = q.get("error_description");
    if (!code && !errDesc) return;
    var volta = "", verif = "";
    try { volta = sessionStorage.getItem("lg:voltar") || ""; verif = sessionStorage.getItem("lg:pkce") || "";
      sessionStorage.removeItem("lg:voltar"); sessionStorage.removeItem("lg:pkce"); } catch (e) {}
    ["code", "error", "error_code", "error_description", "state"].forEach(function (k) { q.delete(k); });
    var qs = q.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + (volta || location.hash));
    if (errDesc) { erroLogin = errDesc; return; }
    if (!verif) { erroLogin = "O login voltou sem a chave de conferência. Tente entrar de novo."; return; }
    trocando = fetch0(NV.url + "/auth/v1/token?grant_type=pkce", {
      method: "POST", headers: { apikey: NV.key, "Content-Type": "application/json" },
      body: JSON.stringify({ auth_code: code, code_verifier: verif })
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (x) {
      if (x.ok && x.j.access_token) {
        ses = { access: x.j.access_token, refresh: x.j.refresh_token || "", exp: x.j.expires_at || (agora() + (x.j.expires_in || 3600)) };
        gravar(LS, JSON.stringify(ses));
      } else erroLogin = (x.j && (x.j.error_description || x.j.msg)) || "Não consegui completar o login.";
    }).catch(function () { erroLogin = "Sem resposta do servidor de login."; });
  })();

  /* 2) token válido (renova perto de vencer) */
  var renovando = null;
  function token() {
    if (trocando) return trocando.then(function () { trocando = null; return token(); });
    if (!ses || !ses.access) return Promise.resolve(null);
    if (ses.exp - 60 > agora()) return Promise.resolve(ses.access);
    if (!ses.refresh) return Promise.resolve(null);
    if (!renovando) {
      renovando = fetch0(NV.url + "/auth/v1/token?grant_type=refresh_token", {
        method: "POST", headers: { apikey: NV.key, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: ses.refresh })
      }).then(function (r) {
        if (r.status === 400 || r.status === 401) { ses = null; gravar(LS, null); return null; }
        return r.ok ? r.json() : null;
      }).then(function (j) {
        if (j && j.access_token) {
          ses = { access: j.access_token, refresh: j.refresh_token || ses.refresh, exp: j.expires_at || (agora() + (j.expires_in || 3600)) };
          gravar(LS, JSON.stringify(ses));
        }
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
      method: "POST", cache: "no-store",
      headers: { apikey: NV.key, Authorization: "Bearer " + NV.key, "Content-Type": "application/json" },
      body: JSON.stringify(args || {})
    }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }

  function b64url(buf) {
    var s = "", a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function entrar() {
    var rnd = new Uint8Array(48); crypto.getRandomValues(rnd);
    var verif = b64url(rnd);
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(verif)).then(function (h) {
      try { sessionStorage.setItem("lg:voltar", location.hash || ""); sessionStorage.setItem("lg:pkce", verif); } catch (e) {}
      location.href = NV.url + "/auth/v1/authorize?provider=google&code_challenge=" + b64url(h) +
        "&code_challenge_method=s256&redirect_to=" + encodeURIComponent(location.origin + location.pathname + location.search);
    });
  }

  var estado = { ativo: false, logado: false, status: "", admin: false, email: "", nome: "" };

  function sair() {
    var t = ses && ses.access;
    ses = null; gravar(LS, null);
    var fim = function () { location.reload(); };
    if (!t) return fim();
    fetch0(NV.url + "/auth/v1/logout", { method: "POST", headers: { apikey: NV.key, Authorization: "Bearer " + t } }).catch(function () {}).then(fim);
  }

  var checando = null;
  function checar() {
    if (checando) return checando;
    checando = rpc("login_status").then(function (j) {
      estado = { ativo: !!j.ativo, logado: !!j.logado, status: j.status || "", admin: !!j.admin, email: j.email || "", nome: j.nome || "" };
      return estado;
    }).catch(function (e) {
      try { console.warn("login: não confirmei o acesso", e); } catch (x) {}
      estado.erro = erroLogin || "Sem resposta do servidor de login.";
      return estado;
    }).then(function (e) { if (erroLogin) e.erro = erroLogin; checando = null; return e; });
    return checando;
  }

  window.FumacaLogin = {
    estado: function () { return estado; },
    checar: checar, entrar: entrar, sair: sair, token: token, rpc: rpc,
    url: NV.url, key: NV.key
  };
})();
