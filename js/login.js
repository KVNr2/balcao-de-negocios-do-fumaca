/* Login com Google (Supabase Auth) e portão de acesso do site e do overlay.
   - A chave "login obrigatório" fica no banco (login_config.ativo). Desligada: o site funciona como antes, sem pedir nada.
   - Ligada: só entra quem fez login com Google e foi liberado pelo admin no painel (admin.html).
   - Toda chamada ao Supabase sai com o token da pessoa logada (a tabela de preços só responde para quem está liberado).
   - Login no padrão PKCE: o Google devolve só um código de uso único (?code=), trocado aqui pela sessão.
   - Dentro do Albion Overlay o login é feito pelo próprio overlay. As abas do site embutidas nele (?overlay=1) recebem o
     token por mensagem da janela do overlay (só aceitam de http://127.0.0.1:47832); as páginas servidas pelo próprio
     overlay (127.0.0.1:47832) pedem em /login/sessao, na mesma origem. O token de renovação nunca sai do overlay. */
(function () {
  "use strict";
  var NV = {
    url: "https://gbgiclketkytljfipzul.supabase.co",
    key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdiZ2ljbGtldGt5dGxqZmlwenVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1MjM1OTUsImV4cCI6MjEwODA5OTU5NX0.k0PEpZpUvq3jbyyvCH8NHlClN9ES1TX4GjjDNgacLzE"
  };
  var LS = "fumaca:sessao", LS_ATIVO = "fumaca:login-ativo", LS_OK = "fumaca:login-ok";
  var OV = "http://127.0.0.1:47832";
  var PAGINA_OV = location.host === "127.0.0.1:47832";
  var NO_OVERLAY = PAGINA_OV || (/[?&]overlay=1\b/.test(location.search) && window.parent !== window);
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

  /* 2) token válido (renova perto de vencer; no overlay, pede ao programa) */
  var renovando = null, ovTok = null;
  var esperaMsg = [];
  window.addEventListener("message", function (ev) {
    if (ev.origin !== OV || !ev.data || ev.data.tipo !== "fumaca-sessao") return;
    ovTok = ev.data.access ? { access: String(ev.data.access), exp: +ev.data.exp || 0 } : null;
    var w = esperaMsg; esperaMsg = []; w.forEach(function (f) { f(); });
  });
  function tokenOverlay() {
    if (ovTok && ovTok.exp - 60 > agora()) return Promise.resolve(ovTok.access);
    if (PAGINA_OV) {
      return fetch0("/login/sessao", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { ovTok = j && j.access ? j : null; return ovTok ? ovTok.access : null; })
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

  /* 4) portão */
  var CSS = "html.lg-trava body>*:not(#lg-tela){display:none!important}" +
    "#lg-tela{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--night,#15100f);font-family:var(--f-body,'Alegreya Sans','Segoe UI',system-ui,sans-serif);color:var(--parch,#efe2c4)}" +
    "#lg-tela .lg-c{max-width:420px;width:100%;background:var(--cloth,#24191a);border:1px solid var(--line,#4a3527);border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.5);overflow:hidden}" +
    "#lg-tela .lg-toldo{height:7px;background:repeating-linear-gradient(90deg,var(--madder,#8e2c2c) 0 26px,var(--parch,#efe2c4) 26px 52px)}" +
    "#lg-tela .lg-in{padding:26px 28px 24px}" +
    "#lg-tela h2{font-family:var(--f-display,'El Messiri',Georgia,serif);font-weight:600;font-size:24px;margin:0 0 10px;color:var(--parch,#efe2c4)}" +
    "#lg-tela p{font-size:16px;line-height:1.5;margin:0 0 14px;color:var(--parch-2,#cdbd9c)}" +
    "#lg-tela .lg-mail{color:var(--parch,#efe2c4);font-weight:600}" +
    "#lg-tela .lg-erro{color:var(--loss,#ee8670);font-size:14px}" +
    "#lg-tela .lg-acoes{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}" +
    "#lg-tela button{height:var(--ctl-h,40px);padding:0 18px;border-radius:var(--r-ctl,8px);font:inherit;font-size:15px;cursor:pointer}" +
    "#lg-tela .lg-pri{background:var(--saffron,#e8ab45);color:var(--saffron-ink,#1d1206);border:0;font-weight:700;display:inline-flex;align-items:center;gap:10px}" +
    "#lg-tela .lg-sec{background:transparent;color:var(--parch,#efe2c4);border:1px solid var(--line,#4a3527)}" +
    "#lg-tela .lg-sec:hover,#lg-tela .lg-sec:focus-visible{border-color:var(--saffron,#e8ab45)}" +
    "#lg-tela button:focus-visible{outline:2px solid var(--saffron,#e8ab45);outline-offset:2px}" +
    "#lg-tela .lg-g{width:18px;height:18px;background:#fff;border-radius:50%;display:inline-flex;align-items:center;justify-content:center}";

  var estado = { ativo: false, logado: false, status: "", admin: false, email: "", nome: "" };
  var avisos = [];
  function avisar() { avisos.forEach(function (f) { try { f(estado); } catch (e) {} }); }

  function trancar(on) { document.documentElement.classList.toggle("lg-trava", !!on); }
  if (ler(LS_ATIVO) === "1" && ler(LS_OK) !== "1") trancar(true);

  function quando(f) { if (document.body) f(); else document.addEventListener("DOMContentLoaded", f); }
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var G = '<span class="lg-g" aria-hidden="true"><svg viewBox="0 0 48 48" width="13" height="13"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg></span>';

  function tela(tipo) {
    quando(function () {
      if (!document.getElementById("lg-css")) { var st = document.createElement("style"); st.id = "lg-css"; st.textContent = CSS; document.head.appendChild(st); }
      var d = document.getElementById("lg-tela");
      if (!tipo) { if (d) d.remove(); trancar(false); return; }
      if (!d) { d = document.createElement("div"); d.id = "lg-tela"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); document.body.appendChild(d); }
      trancar(true);
      var t = "", corpo = "", acoes = "";
      if (tipo === "entrar" && NO_OVERLAY) {
        t = "Entre pelo Albion Overlay";
        corpo = "<p>Para usar o overlay, entre com a sua conta Google na tela de login do próprio overlay.</p>";
        acoes = '<button class="lg-sec" data-a="checar">Verificar de novo</button>';
      } else if (tipo === "entrar") {
        t = "Entrar no Balcão do Fumaça";
        corpo = "<p>O acesso ao site é liberado por conta. Entre com o Google; se for o seu primeiro acesso, o pedido vai para liberação.</p>" +
          (erroLogin ? '<p class="lg-erro">' + esc(erroLogin) + "</p>" : "");
        acoes = '<button class="lg-pri" data-a="entrar">' + G + "Entrar com Google</button>";
      } else if (tipo === "pendente") {
        t = "Esperando liberação";
        corpo = '<p>A conta <span class="lg-mail">' + esc(estado.email) + "</span> ainda não foi liberada. Assim que for, é só verificar de novo.</p>";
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
      d.innerHTML = '<div class="lg-c"><div class="lg-toldo"></div><div class="lg-in"><h2>' + t + "</h2>" + corpo + '<div class="lg-acoes">' + acoes + "</div></div></div>";
      d.onclick = function (ev) {
        var b = ev.target.closest && ev.target.closest("button[data-a]"); if (!b) return;
        var a = b.getAttribute("data-a");
        if (a === "entrar") entrar(); else if (a === "sair") sair(); else checar();
      };
      var foco = d.querySelector("button"); if (foco) foco.focus();
    });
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

  function sair() {
    var t = ses && ses.access;
    ses = null; gravar(LS, null); gravar(LS_OK, null);
    var fim = function () { location.reload(); };
    if (!t || NO_OVERLAY) return fim();
    fetch0(NV.url + "/auth/v1/logout", { method: "POST", headers: { apikey: NV.key, Authorization: "Bearer " + t } }).catch(function () {}).then(fim);
  }

  var checando = null;
  function checar() {
    if (checando) return checando;
    checando = rpc("login_status").then(function (j) {
      estado = { ativo: !!j.ativo, logado: !!j.logado, status: j.status || "", admin: !!j.admin, email: j.email || "", nome: j.nome || "" };
      gravar(LS_ATIVO, estado.ativo ? "1" : "0");
      var ok = !estado.ativo || (estado.logado && estado.status === "liberado");
      gravar(LS_OK, ok ? "1" : null);
      if (ok) tela(null);
      else if (!estado.logado) tela("entrar");
      else tela(estado.status === "bloqueado" ? "bloqueado" : "pendente");
      avisar();
      return estado;
    }).catch(function (e) {
      try { console.warn("login: não confirmei o acesso", e); } catch (x) {}
      /* sem resposta: se a chave nunca foi vista ligada, ou se esta conta já estava liberada, deixa usar */
      if (ler(LS_ATIVO) === "1" && ler(LS_OK) !== "1") tela("erro"); else tela(null);
      return estado;
    }).then(function (e) { checando = null; return e; });
    return checando;
  }

  window.FumacaLogin = {
    estado: function () { return estado; },
    checar: checar, entrar: entrar, sair: sair, token: token, rpc: rpc,
    aoMudar: function (f) { avisos.push(f); },
    url: NV.url, key: NV.key
  };

  checar();
  setInterval(function () { if (!document.hidden) checar(); }, 5 * 60 * 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && ler(LS_ATIVO) === "1") checar(); });
})();
