/* Perguntar (dúvidas sobre o jogo, respondidas com o catálogo) e Relatar um bug.
   Tudo o que vem do servidor ou da IA entra como texto (textContent), nunca como HTML. */
(function () {
  "use strict";
  var L = window.FumacaLogin, q = function (i) { return document.getElementById(i); };
  if (!L || !q("pgForm") || !q("bgForm")) return;
  function mk(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  /* ---------- Perguntar ---------- */
  var out = q("pgOut"), inp = q("pgQ"), bt = q("pgBt"), nova = q("pgNova"), ocupado = false, conversa = [];   // conversa: as últimas trocas vão junto, para "e a T5?" fazer sentido
  ["Sou novo e quero coletar. Por onde começo?", "Se eu morrer na zona vermelha, perco tudo?", "O que mudou no último patch?", "Receita da bolsa T4"].forEach(function (t) {
    var b = mk("button", "pg-chip", t); b.type = "button"; b.onclick = function () { inp.value = t; perguntar(); }; q("pgEx").append(b);
  });
  /* só o básico que a IA costuma usar: listas com traço e **negrito** */
  function texto(s) {
    var box = mk("div", "pg-txt"), ul = null;
    String(s).split(/\n+/).forEach(function (ln) {
      ln = ln.trim(); if (!ln) return;
      var it = ln.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/), alvo = mk(it ? "li" : "p");
      (it ? it[1] : ln).split(/(\*\*[^*]+\*\*)/).forEach(function (p) { if (p) alvo.append(/^\*\*[^*]+\*\*$/.test(p) ? mk("b", "", p.slice(2, -2)) : p); });
      if (it) { if (!ul) { ul = mk("ul"); box.append(ul); } ul.append(alvo); } else { ul = null; box.append(alvo); }
    });
    return box;
  }
  var ORIGEM = { ia: "Escrita por IA com base no catálogo", guardada: "Escrita por IA com base no catálogo", papo: "", ficha: "Direto do catálogo, sem IA", sem_ia: "Sem IA agora", nada: "" };
  var TIPO = { item: "Item", monstro: "Monstro", habilidade: "Habilidade", guia: "Guia do jogo", mapa: "Mapa", site: "Dados do site" };
  if (nova) nova.onclick = function () { if (ocupado) return; conversa = []; nova.hidden = true; out.replaceChildren(); inp.placeholder = VAZIO; inp.focus(); };
  var VAZIO = inp.placeholder;
  function perguntar() {
    var p = inp.value.trim(); if (ocupado) return;
    if (p.length < 3) { inp.focus(); return; }
    ocupado = true; bt.disabled = true; bt.textContent = "Pensando…"; out.setAttribute("aria-busy", "true");
    var car = mk("div", "pg-r"); car.append(mk("h3", "pg-q", p));
    fetch(L.url + "/functions/v1/perguntar", { method: "POST", cache: "no-store", headers: { apikey: L.key, Authorization: "Bearer " + L.key, "Content-Type": "application/json" }, body: JSON.stringify({ pergunta: p, conversa: conversa }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) { car.append(mk("p", "aj-erro", j.err || "Não consegui responder.")); return; }
        car.append(texto(j.resposta));
        if (j.modo !== "papo" && j.modo !== "sem_ia") {
          conversa.push({ p: p, r: String(j.resposta).slice(0, 700) }); conversa = conversa.slice(-4);
          if (nova) nova.hidden = false; inp.placeholder = "Continue o assunto ou pergunte outra coisa";
        }
        if (j.conferir && j.conferir.length) car.append(mk("p", "pg-conf", "Confira no catálogo: a IA calculou ou escreveu números que não estão lá (" + j.conferir.slice(0, 6).join("; ") + ")."));
        if (j.fichas && j.fichas.length) {
          var d = mk("details", "pg-f"); d.append(mk("summary", "", j.fichas.length === 1 ? "Ver o que a IA leu" : "Ver o que a IA leu (" + j.fichas.length + ")")); d.open = j.modo === "sem_ia";
          j.fichas.forEach(function (f) { var x = mk("div", "pg-fi"); x.append(mk("b", "", f.nome), mk("span", "tiny muted", " " + (TIPO[f.tipo] || "")), mk("pre", "", f.texto.replace(/^\[[^\]]*\]\s*/, ""))); d.append(x); });
          car.append(d);
        }
        car.append(mk("p", "tiny muted", [j.fora ? "Parte da resposta não veio do catálogo" : ORIGEM[j.modo], "Jogo " + j.versao, j.restam != null ? "Restam " + j.restam + " perguntas hoje" : ""].filter(Boolean).join(" · ")));
        inp.value = "";
      }).catch(function () { car.append(mk("p", "aj-erro", "Sem resposta do servidor. Confira a internet e tente de novo.")); })
      .then(function () { ocupado = false; bt.disabled = false; bt.textContent = "Perguntar"; out.removeAttribute("aria-busy"); out.prepend(car); while (out.children.length > 10) out.lastChild.remove(); });
  }
  q("pgForm").addEventListener("submit", function (e) { e.preventDefault(); perguntar(); });

  /* ---------- Relatar um bug ---------- */
  var AREA = [["site", "Site"], ["overlay", "Albion Overlay"], ["bot", "Bot do Discord"], ["precos", "Preços"], ["builds", "Builds"], ["avalon", "Avalon e mapas"], ["voz", "Sala de voz"], ["perguntar", "Perguntar"], ["outro", "Outro"]];
  var GRAV = [["trava", "Não dá para usar"], ["atrapalha", "Atrapalha"], ["leve", "Detalhe"]], FREQ = [["sempre", "Sempre"], ["as_vezes", "Às vezes"], ["uma_vez", "Uma vez só"]];
  var STATUS = { novo: "Recebido", andamento: "Em andamento", resolvido: "Resolvido", descartado: "Fechado" };
  var f = q("bgForm"), foto = null, val = { gravidade: "atrapalha", frequencia: "" }, noOv = /[?&]overlay=1\b/.test(location.search);
  function campo(rot, el, dica) { var d = mk("div", "aj-f"), l = mk("label", "aj-l", rot); l.htmlFor = el.id; d.append(l, el); if (dica) { var t = mk("p", "tiny muted", dica); t.id = el.id + "D"; el.setAttribute("aria-describedby", t.id); d.append(t); } return d; }
  function area(id, max, lin, ph) { var t = mk("textarea", "aj-c"); t.id = id; t.maxLength = max; t.rows = lin; t.placeholder = ph || ""; return t; }
  function opcoes(nome, rot, ops) {
    var d = mk("div", "aj-f"), s = mk("div", "seg"); s.setAttribute("role", "group"); s.setAttribute("aria-label", rot);
    ops.forEach(function (o) { var b = mk("button", "", o[1]); b.type = "button"; b.setAttribute("aria-pressed", String(val[nome] === o[0]));
      b.onclick = function () { val[nome] = o[0]; s.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }; s.append(b); });
    d.append(mk("span", "aj-l", rot), s); return d;
  }
  var sel = mk("select", "aj-c"); sel.id = "bgArea"; AREA.forEach(function (a) { var o = mk("option", "", a[1]); o.value = a[0]; sel.append(o); }); if (noOv) sel.value = "overlay";
  var tit = mk("input", "aj-c"); tit.id = "bgTit"; tit.maxLength = 100; tit.placeholder = "Ex.: a janela some quando entro em ZvZ";
  var des = area("bgDes", 3000, 4, "O que você viu na tela"), pas = area("bgPas", 2000, 3, "1. Abri a aba Avalon\n2. Cliquei em…"), esp = area("bgEsp", 1000, 2);
  var arq = mk("input"); arq.type = "file"; arq.id = "bgFoto"; arq.accept = "image/*"; arq.className = "aj-arq";
  var prev = mk("div", "bg-prev"), auto = mk("details", "bg-auto"), msg = mk("p", "aj-erro"), env = mk("button", "btn", "Enviar relato"); msg.setAttribute("role", "alert"); prev.hidden = true;
  /* o botão padrão do navegador muda de idioma e de aparência: fica escondido (mas funciona no teclado) e quem aparece é a nossa caixa */
  var cxFoto = mk("div", "aj-f"), solta = mk("label", "bg-solta"); solta.htmlFor = "bgFoto"; arq.setAttribute("aria-label", "Escolher imagem do print"); arq.setAttribute("aria-describedby", "bgFotoD");
  solta.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/></svg>';
  var soltaT = mk("span"); soltaT.append(mk("b", "", "Escolher imagem"), mk("span", "", "ou arraste aqui, ou cole com Ctrl+V")); solta.append(soltaT);
  var dicaF = mk("p", "tiny muted", "Confira se não aparece nada que você não queira mostrar."); dicaF.id = "bgFotoD"; cxFoto.append(mk("span", "aj-l", "Print (opcional)"), arq, solta, dicaF);
  ["dragenter", "dragover"].forEach(function (t) { solta.addEventListener(t, function (e) { e.preventDefault(); solta.classList.add("em"); }); });
  ["dragleave", "drop"].forEach(function (t) { solta.addEventListener(t, function (e) { e.preventDefault(); solta.classList.remove("em"); }); });
  solta.addEventListener("drop", function (e) { usarFoto(e.dataTransfer && e.dataTransfer.files[0]); });
  var linha = mk("div", "aj-2"); linha.append(campo("Onde aconteceu", sel), opcoes("gravidade", "O quanto atrapalha", GRAV));
  var mais = mk("details", "bg-mais"); mais.append(mk("summary", "", "Mais detalhes (ajuda a corrigir mais rápido)"), campo("Como repetir o problema", pas), opcoes("frequencia", "Acontece", FREQ), campo("O que você esperava", esp));
  var pe = mk("div", "bg-pe"); pe.append(env, msg);
  f.append(linha, campo("Título", tit), campo("O que aconteceu", des), mais, cxFoto, prev, auto, pe);

  function contexto() {
    var ua = navigator.userAgent, nav = (ua.match(/(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/) || []), ov = "";
    try { if (noOv && window.parent !== window && window.parent.S) ov = String(window.parent.S.versao || "").replace(/^Albion Overlay\s*/, ""); } catch (e) { /* outra origem */ }
    var pag = ""; try { pag = sessionStorage.getItem("bug:pagina") || ""; } catch (e) { }
    var c = { site: document.documentElement.dataset.v || "", pagina: pag, navegador: nav[1] ? ({ Edg: "Edge", OPR: "Opera", Version: "Safari" }[nav[1]] || nav[1]) + " " + nav[2] : "outro",
      sistema: (ua.match(/Windows|Android|iPhone|iPad|Mac OS X|Linux/) || ["outro"])[0], tela: innerWidth + "x" + innerHeight + " (escala " + (Math.round(devicePixelRatio * 100) / 100) + ")", hora: new Date().toISOString() };
    if (noOv) c.overlay = ov || "não identificada"; return c;
  }
  var ROT = { site: "Versão do site", overlay: "Versão do overlay", pagina: "Última página aberta", navegador: "Navegador", sistema: "Sistema", tela: "Tamanho da janela", hora: "Hora" };
  function mostraAuto() { var c = contexto(), u = mk("ul", "tiny muted"); Object.keys(c).forEach(function (k) { u.append(mk("li", "", ROT[k] + ": " + (c[k] || "não identificada"))); }); auto.textContent = ""; auto.append(mk("summary", "", "Dados enviados junto"), u); }

  /* o print é reduzido no próprio navegador (até 1600 px, JPEG); isso também tira os dados escondidos do arquivo, como a localização */
  function usarFoto(file) {
    msg.textContent = ""; if (!file) return;
    if (!/^image\//.test(file.type)) { msg.textContent = "Esse arquivo não é uma imagem."; return; }
    var u = URL.createObjectURL(file), im = new Image();
    im.onerror = function () { URL.revokeObjectURL(u); msg.textContent = "Não consegui abrir essa imagem. Tente um print em PNG ou JPG."; };
    im.onload = function () {
      var e = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), cv = mk("canvas"); cv.width = Math.max(1, Math.round(im.naturalWidth * e)); cv.height = Math.max(1, Math.round(im.naturalHeight * e));
      cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
      (function tenta(k) { cv.toBlob(function (b) { if (b && b.size > 1400000 && k > .4) return tenta(k - .15); if (!b || b.size > 1400000) { msg.textContent = "A imagem ficou grande demais. Corte só a parte do problema."; return; } foto = b; pintaFoto(); }, "image/jpeg", k); })(.85);
    };
    im.src = u;
  }
  function pintaFoto() {
    prev.textContent = ""; prev.hidden = !foto; solta.hidden = !!foto; if (!foto) { arq.value = ""; return; }
    var im = mk("img"); im.alt = "Print que será enviado"; im.src = URL.createObjectURL(foto); im.onload = function () { URL.revokeObjectURL(im.src); };
    var x = mk("button", "btn ghost", "Remover print"); x.type = "button"; x.onclick = function () { foto = null; pintaFoto(); }; prev.append(im, x);
  }
  arq.addEventListener("change", function () { usarFoto(arq.files[0]); });
  document.addEventListener("paste", function (e) { if (q("p-bug").hidden) return; var it = [].slice.call((e.clipboardData || {}).items || []).filter(function (i) { return /^image\//.test(i.type); })[0]; if (it) { e.preventDefault(); usarFoto(it.getAsFile()); } });

  function sobe() {
    if (!foto) return Promise.resolve(null);
    return L.token().then(function (t) {
      var uid = ""; try { uid = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub; } catch (e) { throw new Error("Entre com a sua conta para relatar."); }
      var nome = uid + "/" + Array.from(crypto.getRandomValues(new Uint8Array(12)), function (b) { return b.toString(16).padStart(2, "0"); }).join("") + ".jpg";
      return fetch(L.url + "/storage/v1/object/bugs/" + nome, { method: "POST", headers: { apikey: L.key, Authorization: "Bearer " + t, "Content-Type": "image/jpeg" }, body: foto })
        .then(function (r) { if (!r.ok) throw new Error("O print não foi enviado. Tente de novo ou envie sem ele."); return nome; });
    });
  }
  f.addEventListener("submit", function (e) {
    e.preventDefault(); if (env.disabled) return; msg.textContent = "";
    if (tit.value.trim().length < 5) { msg.textContent = "Escreva um título com pelo menos 5 letras."; tit.focus(); return; }
    if (des.value.trim().length < 10) { msg.textContent = "Conte um pouco mais do que aconteceu."; des.focus(); return; }
    env.disabled = true; env.textContent = "Enviando…";
    sobe().then(function (nome) { return L.rpc("bug_enviar", { p: { area: sel.value, gravidade: val.gravidade, frequencia: val.frequencia, titulo: tit.value, descricao: des.value, passos: pas.value, esperado: esp.value, contexto: contexto(), foto: nome } }).catch(function () { throw new Error("Não consegui enviar. O que você escreveu continua aqui; tente de novo."); }); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.err) || "Não consegui enviar. Tente de novo.");
        [tit, des, pas, esp].forEach(function (x) { x.value = ""; }); foto = null; pintaFoto();
        var ok = mk("p", "bg-ok", "Relato #" + j.id + " enviado. Obrigado! Você acompanha a situação dele aqui embaixo."); ok.setAttribute("role", "status"); var a = f.querySelector(".bg-ok"); if (a) a.remove(); f.prepend(ok); ok.scrollIntoView({ block: "nearest" }); meus();
      }).catch(function (er) { msg.textContent = er.message; }).then(function () { env.disabled = false; env.textContent = "Enviar relato"; });
  });
  function meus() {
    fetch(L.url + "/rest/v1/bug_report?select=id,titulo,status,criado_em&order=id.desc&limit=20", { cache: "no-store", headers: { apikey: L.key, Authorization: "Bearer " + L.key } })
      .then(function (r) { return r.ok ? r.json() : []; }).then(function (l) {
        var b = q("bgMeus"); b.textContent = ""; if (!Array.isArray(l) || !l.length) return; b.append(mk("h3", "orn", "Relatos enviados")); var u = mk("ul", "bg-lista");
        l.forEach(function (x) { var li = mk("li"); li.append(mk("span", "bg-n", "#" + x.id), mk("span", "bg-t", x.titulo), mk("span", "bg-s " + (STATUS[x.status] ? x.status : ""), STATUS[x.status] || x.status), mk("span", "tiny muted", new Date(x.criado_em).toLocaleDateString("pt-BR"))); u.append(li); }); b.append(u);
      }).catch(function () { });
  }
  function abriu() { if (!q("p-bug").hidden) { mostraAuto(); meus(); } }
  new MutationObserver(abriu).observe(q("p-bug"), { attributes: true, attributeFilter: ["hidden"] }); abriu();
})();
