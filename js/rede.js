/* Rede: os portais abertos da Estrada de Avalon e o caminho a pé até as cidades, o mesmo desenho da aba Rede do Albion Overlay.
   - Quem grava as ligações é o overlay, quando alguém atravessa ou lê um portal. O site só mostra.
   - Acesso: só conta liberada. Quem decide é o banco: a função avalon_conexoes não responde sem login e volta vazia para conta não
     liberada, e a tabela não abre para ninguém. Esconder a tela aqui é só para explicar o que falta. Quando a conta sai ou perde o
     acesso, o desenho e as posições guardadas neste navegador são apagados.
   - O caminho a pé (rdRota) é a mesma conta do overlay (avalonconex.go, acxRota): até a cidade mais perto, pelo mapa do jogo
     (data/mundo.json, tirado de mundo_mapa.json e mundo_zonas.json do repositório do overlay).
   - Da linha "DESENHO DO OVERLAY" até "FIM" é cópia do overlaypage.go; as poucas diferenças estão marcadas com "site:". Mudou lá, copiar aqui. */
(function(){
function ls(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var CADA=30000; /* de quanto em quanto tempo busca de novo, só com a página na tela */

/* ---------- mapas do jogo e caminho a pé ---------- */
var MAPAS=null;
function rdMapas(){ if(MAPAS) return Promise.resolve(MAPAS);
  return Promise.all([need("avalon"),need("mundo")]).then(function(r){ var m={}; r[0].forEach(function(x){ m[x.i]={nome:x.n,tipo:x.y,tier:x.t,zona:"",viz:[]}; });
    Object.keys(r[1]).forEach(function(k){ var x=r[1][k]; m[k]={nome:x.n,tipo:x.y,tier:x.t,zona:x.z||"",viz:x.v||[]}; }); return MAPAS=m; }); }
var MERCADOS={"0006":1,"0007":1,"1001":1,"1002":1,"2003":1,"2004":1,"3005":1,"3006":1,"3007":1,"3008":1,"4001":1,"4002":1};
function rdEhCidade(k){ return /^BLACKBANK-/.test(k)||!!MERCADOS[k]||!!MAPAS[k]&&/^(CITY|CITY_PORTAL|REST)$/.test(MAPAS[k].tipo); }
function rdRota(de){
  if(rdEhCidade(de)||!MAPAS[de]) return [];
  var pai={},prof={},fila=[de]; pai[de]=""; prof[de]=0;
  while(fila.length){ var x=fila.shift();
    if(x!==de&&rdEhCidade(x)){ var r=[]; for(var y=x;y;y=pai[y]) r.unshift(y); return r; }
    if(prof[x]>=12||!MAPAS[x]) continue;
    MAPAS[x].viz.forEach(function(v){ if(!(v in pai)){ pai[v]=x; prof[v]=prof[x]+1; fila.push(v); } }); }
  return []; }
function rdJunta(l){ /* ligações do banco + caminhos a pé, no formato que o desenho espera */
  var tnl=/^TNL-\d{3}$/, feito={}, rotas=[], nos={};
  l.forEach(function(c){ if(!tnl.test(c.de)||tnl.test(c.para)) return; var r=rdRota(c.para);
    for(var i=1;i<r.length;i++){ var a=r[i-1],b=r[i],k=a<b?a+"|"+b:b+"|"+a; if(feito[k]) continue; feito[k]=1; rotas.push({de:a,para:b,fecha_em:c.fecha_em,visto_em:c.visto_em,fonte:"rota"}); } });
  l=l.concat(rotas); l.forEach(function(c){ [c.de,c.para].forEach(function(k){ var m=MAPAS[k]; if(m) nos[k]={nome:m.nome,tipo:m.tipo,tier:m.tier,zona:m.zona}; }); });
  return {mapas:nos,conexoes:l}; }

/* ---------- acesso ---------- */
var LG=window.FumacaLogin, visto=false, respondeu=false; /* respondeu: o servidor já disse quem é a conta */
function rdPode(e){ return !!e.logado&&(!e.ativo||e.status==="liberado"||e.admin===true); }
function rdApaga(){ RD.j=null; RD.g=null; RD.pos={}; RD.lig={}; RD.vb=null; RD.sig=""; RD.t=0; RD.acha=null; Object.keys(RDW.anda).forEach(function(c){ RDW.anda[c](); }); RDW.feito={};
  try{ localStorage.removeItem("rede:pos"); }catch(e){} var sv=$("rdSvg"); if(sv){ sv.innerHTML=""; sv._h=sv._s=""; } }
function rdFecha(e){ rdApaga(); var st=$("rdSt"), vz=$("rdVz"); if(!st) return;
  st.textContent="A rede é só para conta liberada."; vz.hidden=false; vz.textContent="";
  if(e.logado) vz.textContent=e.status==="bloqueado"?"Esta conta está sem acesso.":"A sua conta ainda não foi liberada. Assim que for, a rede aparece aqui.";
  else vz.append("Entre com a sua conta para ver a rede. ",el("a",{href:"conta.html",text:"Entrar"})); }

/* ---------- tela ---------- */
function rdVisivel(){ var p=$("p-rede"); return !!p&&!p.hidden&&!document.hidden; }
function rdMonta(){ var p=$("p-rede"); if(p.dataset.ok) return; p.dataset.ok="1";
  $("rdCorpo").innerHTML='<div class="rd"><div class="rd-bar"><span class="rd-st" id="rdSt" role="status">Carregando a rede…</span><span class="rd-sp"></span><input class="rd-busca" id="rdBusca" type="search" placeholder="Procurar mapa" autocomplete="off" aria-label="Procurar mapa na rede"><span class="rd-ach" id="rdAch" role="status"></span><button type="button" class="bc-more" id="rdMenos" aria-label="Afastar" title="Afastar">−</button><button type="button" class="bc-more" id="rdMais" aria-label="Aproximar" title="Aproximar">+</button><button type="button" class="bc-more" id="rdCentro">Centralizar</button><button type="button" class="bc-more" id="rdRefaz" title="Refaz o desenho do zero, inclusive os mapas que você mudou de lugar">Rearrumar</button></div>'+
   '<div class="rd-box" id="rdBox"><svg id="rdSvg" role="img" aria-label="Rede de mapas da Estrada de Avalon"></svg><div class="rd-vz" id="rdVz" hidden></div></div>'+
   '<div class="rd-leg"><span><i class="l az"></i>portal da Estrada (mais grosso = mais tempo)</span><span><i class="l am"></i>menos de 3 h</span><span><i class="l vm"></i>menos de 1 h</span><span><i class="l cz"></i>atravessado, tempo ainda não lido</span><span><i class="l tr"></i>a pé, até a cidade mais perto</span><span class="rd-tiers">tier <b style="background:#2f74d0">IV</b><b style="background:#cf3b34">V</b><b style="background:#e37b25">VI</b><b class="cl" style="background:#e9c640">VII</b><b class="cl" style="background:#f2efe6">VIII</b></span><span><i class="n ho"></i>nosso HO</span><span><i class="n mz"></i>mundo aberto (borda: cor da zona; branca = black)</span></div></div>';
  $("rdCentro").onclick=function(){ if(!RD.j) return; RD.vb=null; rdDesenha(); };
  $("rdRefaz").onclick=function(){ if(!RD.j) return; RD.refaz=true; rdDesenha(); };
  /* a fonte chegou depois do desenho: mede os nomes de novo */
  if(document.fonts&&document.fonts.addEventListener) document.fonts.addEventListener("loadingdone",function(){ var sv=$("rdSvg"); sv._h=sv._s=""; if(RD.j&&rdVisivel()) rdDesenha(); });
  /* a janela mudou de tamanho: letras e bolinhas acompanham */
  var tm; addEventListener("resize",function(){ clearTimeout(tm); tm=setTimeout(function(){ if(RD.vb&&rdVisivel()){ var s=$("rdSvg"),v=RD.vb,h=v[2]*s.clientHeight/(s.clientWidth||1); RD.vb=[v[0],v[1]+(v[3]-h)/2,v[2],h]; s.setAttribute("viewBox",RD.vb.join(" ")); rdEscala(); } },120); });
  rdBuscaLiga(); rdInterage(); }
function rdPuxa(){
  if(!LG) return Promise.resolve(); RD.t=Date.now();
  /* na primeira vez espera o servidor dizer quem é a conta; depois quem avisa é o login (aoMudar) */
  return (visto?Promise.resolve(LG.estado()):LG.checar()).then(function(e){ if(!respondeu) throw new Error("login"); visto=true; /* sem resposta não é o mesmo que sem acesso: não apaga nada */
    if(!rdPode(e)){ rdFecha(e); return; }
    return Promise.all([LG.rpc("avalon_conexoes",{p_mapa:null}),rdMapas()]).then(function(r){
      if(!rdPode(LG.estado())) return; /* a conta saiu enquanto a resposta vinha */
      RD.j=rdJunta(Array.isArray(r[0])?r[0]:[]);
      if(rdVisivel()) try{ rdDesenha(); }catch(x){ $("rdSt").textContent="Não consegui desenhar a rede. Clique em Rearrumar."; setTimeout(function(){ throw x; },0); } });
  }).catch(function(x){ var m=/^HTTP (\d+)/.exec(x&&x.message||""); $("rdSt").textContent=m&&(m[1]==="401"||m[1]==="403")?"O seu login venceu. Recarregue a página e entre de novo.":"Não consegui buscar a rede agora ("+(m?"erro "+m[1]:"sem resposta")+"). Tento de novo em 30 s."; }); }
function renderRede(){ rdMonta(); if(Date.now()-RD.t>10000) rdPuxa(); else if(RD.j) rdDesenha(); }

/* ===== DESENHO DO OVERLAY (overlaypage.go, 2.3.62) ===== */
var RD_V=2,RD0=ls("rede:pos")||{};if(RD0.v!==RD_V)RD0={}; /* posições guardadas por outro desenho não servem */
var RD={pos:RD0.p||{},lig:RD0.l||{},j:null,t:0,vb:null,sig:"",comps:0};
function rdSigla(y){return {HIDEOUT:"H",HIDEOUT_DEEP:"HD",BLACK_LOW:"BL",BLACK_MEDIUM:"BM",BLACK_HIGH:"BH",LOW:"L",MEDIUM:"M",HIGH:"HI",DEEP:"D",DEEP_RAID:"DR",ROYAL:"R",ROYAL_RED:"RR"}[y]||"?"}
function rdRom(t){return ["","I","II","III","IV","V","VI","VII","VIII"][t]||String(t||"?")}
/* Cores dos sets do Albion (Pedro 26/12): IV azul, V vermelho, VI laranja, VII amarelo, VIII branco. */
function rdCor(t){return t>=8?"#f2efe6":t>=7?"#e9c640":t>=6?"#e37b25":t>=5?"#cf3b34":t>=4?"#2f74d0":"#8a8f99"}
function rdHora(t){var d=new Date(t);return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}
function rdTempo(ms){var m=Math.max(0,Math.round(ms/60000)),h=Math.floor(m/60);return h+"h "+(m%60)+"m"}
function rdGrafo(){
 var j=RD.j||{},cs=j.conexoes||[],ms=j.mapas||{},agora=Date.now(),nos={},ar={};
 function no(k){if(!nos[k]){var m=ms[k]||{};nos[k]={k:k,nome:m.nome||k,tipo:m.tipo||"",tier:m.tier||0,zona:m.zona||"",ent:m.entrada||0}}return nos[k]}
 if(j.atual&&ms[j.atual])no(j.atual);
 Object.keys(ms).forEach(function(k){if(ms[k].entrada)no(k)}); /* onde caiu vindo de Brecilien ou do HO: aparece mesmo sem ligação */
 cs.forEach(function(c){no(c.de);no(c.para);var a=c.de<c.para?c.de:c.para,b=c.de<c.para?c.para:c.de,k=a+"|"+b,f=c.fecha_em?Date.parse(c.fecha_em):0,v=Date.parse(c.visto_em)||0,o=ar[k];
  if(!o)ar[k]=o={a:a,b:b,f:0,v:0,tr:true};if(c.fonte!="trilha"&&c.fonte!="rota")o.tr=false;if(f>o.f)o.f=f;if(v>o.v)o.v=v});
 /* Portal atravessado sem tempo lido entra tracejado por 4 h (Pedro, 26/12 21:34: "Xilos está ligada com Xebos-Emimsum e
    não juntou"); antes só entrava com "fecha em". Com tempo lido vira linha cheia. */
 var arr=Object.keys(ar).map(function(k){return ar[k]}).filter(function(e){return e.f?e.f>agora:(e.tr||agora-e.v<4*3600e3)});
 var usa={};arr.forEach(function(e){usa[e.a]=usa[e.b]=1});
 Object.keys(nos).forEach(function(k){if(!usa[k]&&k!=j.atual&&!nos[k].ent)delete nos[k]});
 /* Grupo sem nenhum mapa da estrada (TNL-) não aparece (Pedro, 26/12 21:23): ex. trilha 3345-3356 cuja ligação com a
    estrada ficou sem tempo lido. */
 var vz={},vi={};Object.keys(nos).forEach(function(k){vz[k]=[]});arr.forEach(function(e){if(vz[e.a]&&vz[e.b]){vz[e.a].push(e.b);vz[e.b].push(e.a)}});
 Object.keys(nos).forEach(function(k){if(vi[k])return;var c=[],fi=[k];vi[k]=1;while(fi.length){var x=fi.shift();c.push(x);vz[x].forEach(function(y){if(!vi[y]){vi[y]=1;fi.push(y)}})}
  if(!c.some(function(x){return /^TNL-/.test(x)}))c.forEach(function(x){delete nos[x]})});
 arr=arr.filter(function(e){return nos[e.a]&&nos[e.b]});
 return {nos:nos,arr:arr};
}
/* Constelação (Pedro, 28/12 10:02): a rede inteira como um céu, com todos os mapas do caminho a pé até a cidade, que são o que liga
   uma rede na outra. Mapa sem ligação com o que já foi visto forma uma rede à parte, até uma ligação juntar as duas.
   Tamanho de cada mapa no desenho: r = bolinha (cresce com as ligações), w e h = nome embaixo dela, na letra de 14. */
var RD_S=2.15; /* rdCeu trabalha na letra de 14; no desenho ela tem 30 */
function rdCidade(t){return /^(CITY|REST)/.test(t)}
function rdMede(g){var gr={},m={};g.arr.forEach(function(e){[e.a,e.b].forEach(function(k){var o=gr[k]=gr[k]||{n:0,p:0};o.n++;if(!e.tr)o.p++})});
 Object.keys(g.nos).forEach(function(k){var nd=g.nos[k],o=gr[k]||{n:0,p:0},t=/^TNL-/.test(k),c=rdCidade(nd.tipo);
  m[k]={r:k==RD_HO?30:c?24:t?17+Math.min(5,o.n)*1.6:14,w:nd.nome.replace(/ - /g,"-").length*(c?8.4:t?8:7.6)+(nd.ent?90:6),h:t?32:18,pe:!t&&!c&&!o.p}}); /* pe = só passa a pé, sem portal */
 return m}
/* Redes separadas (grupos ligados entre si): a sua primeiro, depois da maior para a menor. */
function rdComps(g){var viz={},visto={},comps=[],atual=(RD.j||{}).atual,ks=Object.keys(g.nos);
 ks.forEach(function(k){viz[k]=[]});g.arr.forEach(function(e){viz[e.a].push(e.b);viz[e.b].push(e.a)});
 ks.forEach(function(k){if(visto[k])return;var c=[],fila=[k];visto[k]=1;while(fila.length){var x=fila.shift();c.push(x);viz[x].forEach(function(y){if(!visto[y]){visto[y]=1;fila.push(y)}})}comps.push(c)});
 comps.sort(function(a,b){return (b.indexOf(atual)>=0)-(a.indexOf(atual)>=0)||b.length-a.length||(a[0]<b[0]?-1:1)});
 RD.compsL=comps;RD.comps=comps.length;g.viz=viz;return comps}
/* desenho de uma rede só, do zero */
function rdUma(g,c){var arr=g.arr.filter(function(e){return c.indexOf(e.a)>=0});g.med=g.med||rdMede(g);
 return rdConta(c,arr,g.med)}
/* rdCeu leva uns 3 segundos numa rede grande: roda num Worker, sem parar a página (Pedro, 28/12). A mesma rede dá sempre o
   mesmo desenho (o sorteio tem semente fixa), então o resultado fica guardado. Enquanto falta algum, rdCresce não muda nada
   e a tela fica com o desenho que já estava. Sem Worker, ou
   numa rede pequena (uns milésimos), a conta roda aqui mesmo. */
var RDW={feito:{},anda:{},quer:{},falta:false,sem:false};
function rdConta(c,arr,med){var ch=c.join()+"|"+arr.map(function(e){return e.a+(e.tr?"~":">")+e.b}).join(),p=RDW.feito[ch];
 RDW.quer[ch]=1;if(p)return p;
 if(!RDW.sem&&c.length>12)try{if(!RDW.anda[ch])RDW.anda[ch]=rdTrabalha(ch,c,arr,med);RDW.falta=true;p={};c.forEach(function(k){p[k]={x:0,y:0}});return p}catch(e){RDW.sem=true}
 return RDW.feito[ch]=rdAumenta(rdCeu(c,arr,med))}
function rdAumenta(p){Object.keys(p).forEach(function(k){p[k].x*=RD_S;p[k].y*=RD_S});return p}
function rdTrabalha(ch,c,arr,med){
 var u=URL.createObjectURL(new Blob([rdCeu+"\nonmessage=function(m){postMessage(rdCeu(m.data.c,m.data.arr,m.data.m))}"],{type:"text/javascript"})),w=new Worker(u),m={};
 function fim(p){w.terminate();URL.revokeObjectURL(u);clearTimeout(t);delete RDW.anda[ch];if(p)RDW.feito[ch]=rdAumenta(p);else RDW.sem=true;if(rdVisivel())rdDesenha()}
 var t=setTimeout(function(){fim(null)},60000);
 w.onmessage=function(m){fim(m.data)};w.onerror=function(ev){ev.preventDefault();fim(null)};
 c.forEach(function(k){m[k]=med[k]});w.postMessage({c:c,arr:arr.map(function(e){return {a:e.a,b:e.b,tr:!!e.tr}}),m:m});
 return function(){w.terminate();URL.revokeObjectURL(u);clearTimeout(t);delete RDW.anda[ch]}}
function rdCentroDe(g,c){return c.slice().sort(function(a,b){return g.viz[b].length-g.viz[a].length||(a<b?-1:1)})[0]}
function rdCaixa(c,p){var b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};c.forEach(function(k){b.x0=Math.min(b.x0,p[k].x);b.x1=Math.max(b.x1,p[k].x);b.y0=Math.min(b.y0,p[k].y);b.y1=Math.max(b.y1,p[k].y)});return b}
/* tudo do zero (primeira vez ou botão Rearrumar): a sua rede (ou a maior) no meio, as outras em volta, na vaga mais perto */
function rdLayout(g){var P={},postas=[],F=170;
 rdComps(g).forEach(function(c,i){var p=rdUma(g,c),b=rdCaixa(c,p),mx=(b.x0+b.x1)/2,my=(b.y0+b.y1)/2,cx=[],dx=-mx,dy=-my;
  c.forEach(function(k){var m=g.med[k],w=Math.max(m.w/2,m.r)*RD_S,r=m.r*RD_S;cx.push([p[k].x-w,p[k].y-r,p[k].x+w,p[k].y+r+m.h*RD_S])});
  g.arr.forEach(function(e){var A=p[e.a],B=p[e.b];if(A&&B)for(var z=1;z<4;z++){var x=A.x+(B.x-A.x)*z/4,y=A.y+(B.y-A.y)*z/4;cx.push([x-20,y-20,x+20,y+20])}});
  if(i&&!RDW.falta)fora:for(var R=200;R<2e4;R+=60)for(var a=0;a<60;a++){dx=R*1.8*Math.cos(a*.10472)-mx;dy=R*Math.sin(a*.10472)-my;
   if(cx.every(function(q){return postas.every(function(o){return q[2]+dx+F<o[0]||q[0]+dx-F>o[2]||q[3]+dy+F<o[1]||q[1]+dy-F>o[3]})}))break fora}
  cx.forEach(function(q){postas.push([q[0]+dx,q[1]+dy,q[2]+dx,q[3]+dy])});c.forEach(function(k){P[k]={x:p[k].x+dx,y:p[k].y+dy}})});
 RD.pos=P}
/* ===== A rede cresce sem embaralhar (Pedro, 26/12 22:55-23:03) =====
   Mapa já desenhado não sai do lugar; mapa novo entra no vão mais livre perto do vizinho, sem cruzar linha nem encostar em
   outro mapa. Só quando uma ligação NOVA não cabe assim é que a rede dela (e só ela) é refeita. Posições em ls("rede:pos"). */
function rdOri(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)}
function rdCorta(p,q,r,s){return rdOri(p,q,r)*rdOri(p,q,s)<0&&rdOri(r,s,p)*rdOri(r,s,q)<0}
function rdDistSeg(p,a,b){var dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)}
function rdCabe(g,a,b,pa,pb,P){
 for(var i=0;i<g.arr.length;i++){var e=g.arr[i],A=P[e.a],B=P[e.b];if(!A||!B||e.a==a&&e.b==b||e.a==b&&e.b==a)continue;
  if(e.a!=a&&e.b!=a&&e.a!=b&&e.b!=b&&rdCorta(pa,pb,A,B))return false;
  if(e.a!=a&&e.b!=a&&!P[a]&&rdDistSeg(pa,A,B)<110)return false} /* mapa novo em cima de uma linha */
 for(var k in P)if(k!=a&&k!=b&&rdDistSeg(P[k],pa,pb)<90)return false;
 return true}
function rdLugar(g,k,P){var viz=g.viz[k].filter(function(o){return P[o]}),v=viz[0],V=P[v],melhor=null,ms=-1e9;
 var an=g.viz[v].filter(function(o){return P[o]}).map(function(o){return Math.atan2(P[o].y-V.y,P[o].x-V.x)});
 /* com folga; se não houver vaga, mais apertado, antes de refazer a rede inteira */
 [[340,[380,460,560,680,820]],[240,[270,320,380,460,560,680,820,980]]].forEach(function(F){if(!melhor)F[1].forEach(function(R,ri){for(var i=0;i<48;i++){var a=i/48*2*Math.PI,c={x:V.x+R*Math.cos(a),y:V.y+R*Math.sin(a)},ok=true;
  for(var o in P)if(Math.hypot(P[o].x-c.x,P[o].y-c.y)<F[0]){ok=false;break}
  if(!ok||!viz.every(function(o){return rdCabe(g,k,o,c,P[o],P)}))continue;
  var vao=an.length?Math.min.apply(0,an.map(function(b){var d=Math.abs(a-b)%(2*Math.PI);return Math.min(d,2*Math.PI-d)})):Math.PI;
  var nota=vao*2-ri*0.6-viz.slice(1).reduce(function(s,o){return s+Math.hypot(P[o].x-c.x,P[o].y-c.y)/400},0);
  if(nota>ms){ms=nota;melhor=c}}})});
 return melhor}
/* põe a rede c, desenhada em p, com o mapa âncora onde ele já estava; se bater em outra rede, vai para a direita de todas */
function rdPoe(c,p,P,anc){var de=anc?P[anc]:null;c.forEach(function(k){delete P[k]});
 var b=rdCaixa(c,p),dx=0,dy=0,resto=Object.keys(P),M=300;
 if(de){dx=de.x-p[anc].x;dy=de.y-p[anc].y}
 if(resto.length&&(!de||resto.some(function(k){return P[k].x>b.x0+dx-M&&P[k].x<b.x1+dx+M&&P[k].y>b.y0+dy-M&&P[k].y<b.y1+dy+M}))){
  var r=rdCaixa(resto,P);dx=r.x1+560-b.x0;dy=r.y0-b.y0}
 c.forEach(function(k){P[k]={x:p[k].x+dx,y:p[k].y+dy}});
 if(de&&RD.vb){RD.vb[0]+=P[anc].x-de.x;RD.vb[1]+=P[anc].y-de.y}} /* a vista acompanha o âncora */
/* devolve false quando ainda falta uma conta do Worker: nesse caso nada muda, e a conta pronta chama rdDesenha de novo */
function rdCresce(g){var era=RD.pos,vb=RD.vb&&RD.vb.slice(),P={},comps=rdComps(g),lig={},atual=(RD.j||{}).atual;
 RDW.falta=false;RDW.quer={};if(!RD.refaz)Object.keys(era).forEach(function(k){P[k]=era[k]});RD.pos=P;
 g.arr.forEach(function(e){lig[e.a+"|"+e.b]=1});
 Object.keys(P).forEach(function(k){if(!g.nos[k])delete P[k]});
 if(!Object.keys(P).length){rdLayout(g);RD.vb=null}
 else comps.forEach(function(c){
  var tinha=c.filter(function(k){return P[k]}),refaz=false;
  if(!tinha.length){rdPoe(c,rdUma(g,c),P,null);return} /* rede nova: canto livre */
  /* ligação nova entre dois mapas já desenhados */
  g.arr.forEach(function(e){var A=P[e.a],B=P[e.b];if(refaz||!A||!B||c.indexOf(e.a)<0||RD.lig[e.a+"|"+e.b])return;
   if(Math.hypot(A.x-B.x,A.y-B.y)>1500||!rdCabe(g,e.a,e.b,A,B,P))refaz=true});
  var falta=c.filter(function(k){return !P[k]});
  while(!refaz&&falta.length){var k=falta.filter(function(x){return g.viz[x].some(function(o){return P[o]})})[0],q=rdLugar(g,k,P);
   if(!q){refaz=true;break}P[k]=q;falta.splice(falta.indexOf(k),1)}
  if(refaz)rdPoe(c,rdUma(g,c),P,tinha.indexOf(atual)>=0?atual:rdCentroDe(g,tinha))});
 Object.keys(RDW.anda).forEach(function(ch){if(!RDW.quer[ch])RDW.anda[ch]()}); /* conta de uma rede que já mudou */
 if(RDW.falta){RD.pos=era;RD.vb=vb;return false}
 Object.keys(RDW.feito).forEach(function(ch){if(!RDW.quer[ch])delete RDW.feito[ch]});
 RD.refaz=false;RD.lig=lig;rdGuarda();return true}
function rdGuarda(){ls("rede:pos",{v:RD_V,p:RD.pos,l:RD.lig})}
/* Posições da constelação (c = mapas, arr = ligações, m = rdMede), com sorteio de semente fixa. 1) de vários sorteios, cada par de
   mapas é puxado para a distância do seu número de passos, e ficam os que cruzam menos; 2) galhos inteiros giram ou viram
   até desfazer cruzamento e aperto (há redes que não cabem no papel sem cruzar: a de 28/12 precisa de 1); 3) tudo ganha folga, com
   bolinha e nome como uma caixa só, sem aceitar passo que cruze linha nova. */
function rdCeu(c,arr,m){
 if(c.length==1){var um={};um[c[0]]={x:0,y:0};return um} /* mapa sozinho: não há distância para medir (28/12: a conta dividia por zero e a Rede não abria) */
 var n=c.length,E=arr.length,id={},s=209,i,j,e,k;function rnd(){return (s=(s*16807)%2147483647)/2147483647}
 for(i=0;i<n;i++)id[c[i]]=i;var EA=new Int32Array(E),EB=new Int32Array(E),V=[];for(i=0;i<n;i++)V[i]=[];
 for(e=0;e<E;e++){EA[e]=id[arr[e].a];EB[e]=id[arr[e].b];V[EA[e]].push(EB[e]);V[EB[e]].push(EA[e])}
 var R=c.map(function(k){return m[k].r}),W=c.map(function(k){return Math.max(m[k].w/2,m[k].r)}),H=c.map(function(k){return m[k].h});
 /* distância em passos entre todos */
 var D=new Float64Array(n*n);D.fill(99);for(i=0;i<n;i++){var f=[i];D[i*n+i]=0;for(j=0;j<f.length;j++)V[f[j]].forEach(function(y){if(D[i*n+y]==99){D[i*n+y]=D[i*n+f[j]]+1;f.push(y)}})}
 function conta(X,Y,lim){var q=0;for(var e=0;e<E;e++){var a=EA[e],b=EB[e],ax=X[a],ay=Y[a],bx=X[b]-ax,by=Y[b]-ay;for(var f=e+1;f<E;f++){var p=EA[f],r=EB[f];if(p==a||p==b||r==a||r==b)continue;
  var px=X[p]-ax,py=Y[p]-ay,rx=X[r]-ax,ry=Y[r]-ay;if((bx*py-by*px)*(bx*ry-by*rx)>=0)continue;var dx=X[r]-X[p],dy=Y[r]-Y[p];if((dx*(ay-Y[p])-dy*(ax-X[p]))*(dx*(Y[b]-Y[p])-dy*(X[b]-X[p]))<0&&++q>lim)return q}}return q}
 function aperto(X,Y){var q=0;for(var i=0;i<n;i++)for(var j=i+1;j<n;j++){var ox=W[i]+W[j]+14-Math.abs(X[i]-X[j]),oy=66-Math.abs(Y[i]-Y[j]);if(ox>0&&oy>0)q+=Math.min(ox,oy)}return q+pisa(X,Y)*130}
 /* linha que passa por cima de mapa que não é dela */
 function pisa(X,Y){var q=0;for(var e=0;e<E;e++){var a=EA[e],b=EB[e],ax=X[a],ay=Y[a],dx=X[b]-ax,dy=Y[b]-ay,l=dx*dx+dy*dy||1;for(var i=0;i<n;i++){if(i==a||i==b)continue;var px=X[i]-ax,py=Y[i]-ay,t=(px*dx+py*dy)/l;if(t<=0||t>=1)continue;var z=R[i]+13;px-=t*dx;py-=t*dy;if(px*px+py*py<z*z)q++}}return q}
 function estica(X,Y,vez,U){ /* tensão: cada par à distância do seu número de passos */
  for(var v=0;v<vez;v++)for(var i=0;i<n;i++){var sx=0,sy=0,sw=0;for(var j=0;j<n;j++){if(j==i)continue;var d=D[i*n+j],w=1/(d*d),dx=X[i]-X[j],dy=Y[i]-Y[j],l=Math.sqrt(dx*dx+dy*dy)||1,g=d*U/l;sx+=w*(X[j]+dx*g);sy+=w*(Y[j]+dy*g);sw+=w}X[i]=sx/sw;Y[i]=sy/sw}}
 var cand=[],U=150,vz=n<4?1:n<20?12:44;for(var t=0;t<vz;t++){var X=new Float64Array(n),Y=new Float64Array(n);for(i=0;i<n;i++){X[i]=(rnd()-.5)*U*6;Y[i]=(rnd()-.5)*U*6}estica(X,Y,n<20?60:45,U);cand.push([conta(X,Y,1e9),X,Y])}
 cand.sort(function(a,b){return a[0]-b[0]});
 /* galhos: cada lado de uma ligação que é ponte gira ou vira em bloco */
 var galho=[];for(e=0;e<E;e++){[[EA[e],EB[e]],[EB[e],EA[e]]].forEach(function(z){var vi={},f=[z[1]];vi[z[1]]=1;for(var j=0;j<f.length;j++)V[f[j]].forEach(function(y){if(f[j]==z[1]&&y==z[0])return;if(!vi[y]){vi[y]=1;f.push(y)}});if(!vi[z[0]]&&f.length<=n/2)galho.push([z[0],f])})}
 function quemCruza(X,Y){var l=[];for(var e=0;e<E;e++){var a=EA[e],b=EB[e],ax=X[a],ay=Y[a],bx=X[b]-ax,by=Y[b]-ay;for(var f=e+1;f<E;f++){var p=EA[f],r=EB[f];if(p==a||p==b||r==a||r==b)continue;var px=X[p]-ax,py=Y[p]-ay,rx=X[r]-ax,ry=Y[r]-ay;if((bx*py-by*px)*(bx*ry-by*rx)>=0)continue;var dx=X[r]-X[p],dy=Y[r]-Y[p];if((dx*(ay-Y[p])-dy*(ax-X[p]))*(dx*(Y[b]-Y[p])-dy*(X[b]-X[p]))<0)l.push(a,b,p,r)}}return l}
 function custo(X,Y,cz){return cz*400+aperto(X,Y)*1.2}
 function conserta(X,Y,vez){var ruim=null,cz=conta(X,Y,1e9),q=custo(X,Y,cz);for(var v=0;v<vez;v++){var T=120*Math.pow(.01,v/vez),qm,g=null,ox,oy,o=rnd();
   if(o<.65&&galho.length){g=galho[rnd()*galho.length|0];qm=g[1]}else{if(v%40==0||!ruim)ruim=quemCruza(X,Y);qm=[ruim.length&&rnd()<.6?ruim[rnd()*ruim.length|0]:rnd()*n|0];/* leva junto os vizinhos de um lado, às vezes */if(rnd()<.45){var ja={},f=[qm[0]],tam=2+rnd()*8|0;ja[qm[0]]=1;while(f.length&&qm.length<tam){var x=f.shift();V[x].forEach(function(y){if(!ja[y]&&qm.length<tam){ja[y]=1;qm.push(y);f.push(y)}})}}}ox=qm.map(function(i){return X[i]});oy=qm.map(function(i){return Y[i]});
   if(g){var P=g[0],px=X[P],py=Y[P],a=o<.2?0:(rnd()-.5)*(rnd()<.4?6.28:1.6),co=Math.cos(a),si=Math.sin(a),ax=X[qm[0]]-px,ay=Y[qm[0]]-py,l=ax*ax+ay*ay||1;qm.forEach(function(i){var x=X[i]-px,y=Y[i]-py;if(o<.2){var u=(x*ax+y*ay)/l;X[i]=px+2*u*ax-x;Y[i]=py+2*u*ay-y}else{X[i]=px+x*co-y*si;Y[i]=py+x*si+y*co}})}
   else if(qm.length>1){var dx=(rnd()-.5)*900,dy=(rnd()-.5)*900;qm.forEach(function(i){X[i]+=dx;Y[i]+=dy})}else{var i=qm[0],w=V[i][rnd()*V[i].length|0],a=rnd()*6.28,r=U*(.7+rnd()*.7);if(rnd()<.5){X[i]=X[w]+r*Math.cos(a);Y[i]=Y[w]+r*Math.sin(a)}else{X[i]+=(rnd()-.5)*160;Y[i]+=(rnd()-.5)*160;}}
   var tens=0;if(!g){var den={};qm.forEach(function(i){den[i]=1});qm.forEach(function(i,z){V[i].forEach(function(y){if(den[y])return;var d1=Math.hypot(X[i]-X[y],Y[i]-Y[y]),d0=Math.hypot(ox[z]-X[y],oy[z]-Y[y]);tens+=(Math.abs(d1-U)-Math.abs(d0-U))*.5})})}
   var c2=conta(X,Y,cz+3),q2=custo(X,Y,c2);if(q2+tens<=q||rnd()<Math.exp((q-q2-tens)/T)){cz=c2;q=q2}else qm.forEach(function(i,z){X[i]=ox[z];Y[i]=oy[z]})}return cz}
 /* folga: nome e bolinha são uma caixa só, a linha fica longe dos nomes, e nenhum passo que cruze linha é aceito */
 function folga(X,Y,vez){var le=[],i,e;for(i=0;i<n;i++){le[i]=[];for(e=0;e<E;e++)if(EA[e]==i||EB[e]==i)le[i].push(e)}
  function livre(k,qx,qy){for(var z=0;z<le[k].length;z++){var g=le[k][z],o=EA[g]==k?EB[g]:EA[g],ox=X[o],oy=Y[o],ux=ox-qx,uy=oy-qy;for(var j=0;j<E;j++){var a=EA[j],b=EB[j];if(a==k||b==k||a==o||b==o)continue;var ax=X[a],ay=Y[a],bx=X[b],by=Y[b];
   if((ux*(ay-qy)-uy*(ax-qx))*(ux*(by-qy)-uy*(bx-qx))<0&&((bx-ax)*(qy-ay)-(by-ay)*(qx-ax))*((bx-ax)*(oy-ay)-(by-ay)*(ox-ax))<0)return false}}return true}
  for(var it=0;it<vez;it++){var T=1-it/vez;for(var i=0;i<n;i++){var x=X[i],y=Y[i],fx=0,fy=0,j,dx,dy,d;
   for(var z=0;z<le[i].length;z++){var g=le[i][z],o=EA[g]==i?EB[g]:EA[g];dx=X[o]-x;dy=Y[o]-y;d=Math.sqrt(dx*dx+dy*dy)||1;var cs=Math.abs(dx/d),L=(arr[g].tr?44:66)+R[i]*.8+R[o]*.8+cs*(W[i]+W[o])*.66+(1-cs)*(arr[g].tr?18:44),f=(d-L)/d*.24;fx+=dx*f;fy+=dy*f}
   var y0=y-R[i],y1=y+R[i]+H[i],cy=y+H[i]/2;
   for(j=0;j<n;j++){if(j==i)continue;dx=x-X[j];dy=y-Y[j];var q=dx*dx+dy*dy;if(q<810000){if(q<64)q=64;var u=5200*(1+T)/q/Math.sqrt(q);fx+=dx*u*1.7;fy+=dy*u}
    var ox=W[i]+W[j]+14-Math.abs(dx);if(ox>0){var oy=Math.min(y1,Y[j]+R[j]+H[j])-Math.max(y0,Y[j]-R[j])+12;if(oy>0){if(ox<oy*1.1)fx+=(dx<0?-1:1)*ox*.35;else fy+=(dy<0?-1:1)*oy*.35}}}
   for(var e=0;e<E;e++){var a=EA[e],b=EB[e];if(a==i||b==i)continue;var ax=X[a],ay=Y[a];dx=X[b]-ax;dy=Y[b]-ay;var t=((x-ax)*dx+(cy-ay)*dy)/(dx*dx+dy*dy||1);t=t<0?0:t>1?1:t;var hx=x-ax-t*dx,hy=cy-ay-t*dy,h=Math.sqrt(hx*hx+hy*hy)||1;if(h>W[i]+40)continue;var al=Math.abs(hx/h)*W[i]+Math.abs(hy/h)*(R[i]+H[i]/2)+11;if(h<al){fx+=hx/h*(al-h)*.4;fy+=hy/h*(al-h)*.4}}
   /* o nome dos outros longe das minhas linhas */
   for(var z=0;z<le[i].length;z++){var g=le[i][z],o=EA[g]==i?EB[g]:EA[g];dx=X[o]-x;dy=Y[o]-y;var l=dx*dx+dy*dy||1;for(j=0;j<n;j++){if(j==i||j==o)continue;var qx=X[j],qy=Y[j]+H[j]/2,t=((qx-x)*dx+(qy-y)*dy)/l;if(t<=0||t>=1)continue;var hx=x+t*dx-qx,hy=y+t*dy-qy,h=Math.sqrt(hx*hx+hy*hy)||1;if(h>W[j]+40)continue;var al=Math.abs(hx/h)*W[j]+Math.abs(hy/h)*(R[j]+H[j]/2)+11;if(h<al){fx+=hx/h*(al-h)*.3*(1-t);fy+=hy/h*(al-h)*.3*(1-t)}}}
   d=Math.sqrt(fx*fx+fy*fy);if(d<.05)continue;var mm=Math.min(d,30*T+2);for(var z=0;z<4;z++,mm/=2.5){var qx=x+fx/d*mm,qy=y+fy/d*mm;if(livre(i,qx,qy)){X[i]=qx;Y[i]=qy;break}}}}}
 /* sobra: nomes em cima de nome, bolinha ou linha */
 function nota(X,Y){var q=conta(X,Y,1e9)*60+pisa(X,Y)*60,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(var i=0;i<n;i++){x0=Math.min(x0,X[i]-W[i]);x1=Math.max(x1,X[i]+W[i]);y0=Math.min(y0,Y[i]-R[i]);y1=Math.max(y1,Y[i]+R[i]+H[i]);
  for(var j=i+1;j<n;j++){if(Math.abs(X[i]-X[j])<W[i]+W[j]&&Math.min(Y[i]+R[i]+H[i],Y[j]+R[j]+H[j])>Math.max(Y[i]-R[i],Y[j]-R[j]))q+=25}}return q+Math.max((x1-x0)/1.9,y1-y0)*.05}
 var best=null,bn=1e18,qt=n<4?1:n<20?3:5;for(t=0;t<Math.min(qt,cand.length);t++){var X=cand[t][1],Y=cand[t][2];if(n>3)conserta(X,Y,n<20?1500:7000);
  /* gira para ficar deitado, como a janela */var mx=0,my=0,xx=0,yy=0,xy=0;for(i=0;i<n;i++){mx+=X[i]/n;my+=Y[i]/n}for(i=0;i<n;i++){xx+=(X[i]-mx)*(X[i]-mx);yy+=(Y[i]-my)*(Y[i]-my);xy+=(X[i]-mx)*(Y[i]-my)}var a=-.5*Math.atan2(2*xy,xx-yy)+.12,co=Math.cos(a),si=Math.sin(a);
  for(i=0;i<n;i++){var x=X[i]-mx,y=Y[i]-my;X[i]=(x*co-y*si)*1.25;Y[i]=(x*si+y*co)*.95}
  folga(X,Y,n<20?350:420);var q=nota(X,Y);if(q<bn){bn=q;best=[X,Y]}}
 /* conta que não fechou não deixa a Rede sem abrir: os mapas ficam em roda */
 var p={};for(i=0;i<n;i++){var x=best?best[0][i]:NaN,y=best?best[1][i]:NaN;if(!isFinite(x)||!isFinite(y)){best=null;break}p[c[i]]={x:x,y:y}}
 if(!best)for(i=0;i<n;i++)p[c[i]]={x:n*30*Math.cos(i/n*6.2832),y:n*30*Math.sin(i/n*6.2832)};return p}
/* nome do mapa (e o código da estrada embaixo): o desenho já deixa o lugar embaixo da bolinha; a posição final quem dá é rdNomes */
function rdRotulo(k,nd,m,x,y){var c=/^TNL-/.test(k)?rdSigla(nd.tipo)+"-"+k.replace("TNL-","")+(k==RD_HO?" · nosso HO":""):"",ci=rdCidade(nd.tipo);
 return '<text class="rd-l'+(ci?' ci':/^TNL-/.test(k)?'':' ma')+(m.pe?' pe':'')+'" dominant-baseline="central" x="'+x+'" y="'+y+'"'+(ci?' style="fill:'+rdCorCid(nd.nome)+'"':'')+'>'+esc(nd.nome.replace(/ - /g,"-"))+(nd.ent?' · entrou '+rdHora(nd.ent):'')+(c?'<tspan class="rd-c" x="'+x+'" dy="1.15em">'+c+'</tspan>':'')+'</text>'}
/* cor de cada cidade, a mesma no portal dela; os Rests da black zone em areia */
function rdCorCid(n){var c={"Fort Sterling":"#dfe6ee",Lymhurst:"#7fc35a",Bridgewatch:"#e59a3c",Martlock:"#5b9be6",Thetford:"#a978d8",Caerleon:"#d0553f"};for(var k in c)if(n.indexOf(k)==0)return c[k];return "#cbb98a"}
/* para que lado cada linha arqueia: o que passa mais longe dos outros mapas */
function rdDobras(g,P){g.arr.forEach(function(e){var A=P[e.a],B=P[e.b],m=0,mc=1e9;if(!A||!B)return;var r=Math.hypot(A.x-B.x,A.y-B.y),pt=Object.keys(P).filter(function(k){return k!=e.a&&k!=e.b&&P[k].x>Math.min(A.x,B.x)-r&&P[k].x<Math.max(A.x,B.x)+r&&P[k].y>Math.min(A.y,B.y)-r&&P[k].y<Math.max(A.y,B.y)+r});
 [.09,-.09,0,.17,-.17].forEach(function(f,i){var o=rdArco(A,B,f),c=i;pt.forEach(function(k){var z=(g.med[k]?g.med[k].r:20)*RD_S+40,d=1e9;for(var u=1;u<10;u++){var q=o.meio(u/10);d=Math.min(d,Math.hypot(q.x-P[k].x,q.y-P[k].y))}if(d<z)c+=(z-d)});if(c<mc){mc=c;m=f}});e.f0=m})}
/* linha entre dois mapas: um arco leve; meio = o ponto do arco na fração u */
function rdArco(A,B,f){if(A.x>B.x||A.x==B.x&&A.y>B.y){var t=A;A=B;B=t}if(f==null)f=.09;var C={x:(A.x+B.x)/2-(B.y-A.y)*f,y:(A.y+B.y)/2+(B.x-A.x)*f};
 return {A:A,B:B,C:C,d:"M"+A.x.toFixed(1)+" "+A.y.toFixed(1)+"Q"+C.x.toFixed(1)+" "+C.y.toFixed(1)+" "+B.x.toFixed(1)+" "+B.y.toFixed(1),
  meio:function(u){var v=1-u;return {x:v*v*A.x+2*u*v*C.x+u*u*B.x,y:v*v*A.y+2*u*v*C.y+u*u*B.y}}}}
/* Nosso HO (Setent-In-Qinsum): o ícone de hideout das Estradas de Avalon do site (torre de pedra com a cúpula vermelha, imagens/ico-ho.png). */
/* 2.3.39: fundo do Balcão, torre do HO, tiers nas cores dos sets, sem ligações sem tempo lido. */
var RD_HO="TNL-399";
function rdForma(nd,x,y,cls,k,r){
 var c=rdCor(nd.tier),y0=nd.tipo,sh;
 if(k==RD_HO){var h=r*2.6,w=Math.round(h*62/96);return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+cls+' ho" fill="rgba(21,16,15,.55)"/><image href="imagens/ico-ho.png" x="'+(x-w/2)+'" y="'+(y-h*0.62)+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid meet" pointer-events="none"/>'}
 /* cidades: estrela na cor da cidade (rdCorCid) */
 if(y0=="CITY_PORTAL"||y0=="CITY"||y0=="REST"){var st=[];for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*0.5:r+4;st.push((x+rr*Math.cos(a)).toFixed(1)+","+(y+rr*Math.sin(a)).toFixed(1))}
  return '<polygon points="'+st.join(" ")+'" class="'+cls+'" fill="'+rdCorCid(nd.nome)+'"/>'}
 /* mundo aberto: círculo escuro com a borda na cor da zona (azul, amarelo, vermelho; branca = black zone) */
 if(y0=="ROYAL_ZONE"||y0=="BLACK_ZONE")return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+cls+' mundo" fill="#2a2d33" stroke="'+({azul:"#5aa0f0",amarelo:"#e8c547",vermelho:"#e0574b"}[nd.zona]||(y0=="ROYAL_ZONE"?"#5aa0f0":"#f1ece0"))+'"/>';
 if(/^HIDEOUT/.test(y0))sh='<rect x="'+(x-r)+'" y="'+(y-r)+'" width="'+2*r+'" height="'+2*r+'" rx="5"';
 else if(/^BLACK/.test(y0))sh='<polygon points="'+x+','+(y-r-3)+' '+(x+r+3)+','+y+' '+x+','+(y+r+3)+' '+(x-r-3)+','+y+'"';
 else if(/^DEEP/.test(y0)){var pts=[];for(var i=0;i<6;i++){var a=Math.PI/6+i*Math.PI/3;pts.push((x+(r+2)*Math.cos(a)).toFixed(1)+","+(y+(r+2)*Math.sin(a)).toFixed(1))}sh='<polygon points="'+pts.join(" ")+'"'}
 else sh='<circle cx="'+x+'" cy="'+y+'" r="'+r+'"';
 return sh+' class="'+cls+'" fill="'+c+'"/>';
}
function rdDesenha(){
 var sv=$("rdSvg");if(!sv)return;
 var g=rdGrafo(),ks=Object.keys(g.nos),st=$("rdSt"),vz=$("rdVz"),atual=(RD.j||{}).atual,agora=Date.now();
 var sig=Object.keys(g.nos).sort().join(",")+"|"+g.arr.map(function(e){return e.a+">"+e.b}).sort().join(",");
 if(sig!==RD.sig||RD.refaz){if(!rdCresce(g)){if(st)st.textContent="Arrumando o desenho…";vz.hidden=!!RD.sig;vz.textContent="Arrumando o desenho da rede. Na primeira vez leva alguns segundos.";return}RD.sig=sig}
 RD.g=g;
 if(st)st.textContent=ks.length?(ks.length+" mapas, "+g.arr.length+" ligações abertas"+(RD.comps>1?" em "+RD.comps+" redes separadas":"")+(atual&&g.nos[atual]?". Você está em "+g.nos[atual].nome.replace(/ - /g,"-"):"")):"Nenhuma ligação conhecida ainda";
 vz.hidden=!!ks.length||!RD.j;vz.textContent="Quando alguém com o Albion Overlay aberto atravessar um portal da Estrada ou ler o tempo dele, a ligação aparece aqui.";
 /* s = o desenho sem os tempos: quando só um tempo mudou, troca o texto dele e não refaz o resto */
 var P=RD.pos,med=g.med=rdMede(g),s='<g id="rdG">',h=s,labs=[],pil="",pis="",luz="",lin="",ns="";
 rdDobras(g,P);
 g.arr.forEach(function(e){var A=P[e.a],B=P[e.b];if(!A||!B)return;
  var o=rdArco(A,B,e.f0),q=o.meio(.5),resta=e.f?e.f-agora:0,ho=resta/3600e3,cls=e.tr?"tr":e.f?(ho<1?"vm":ho<3?"am":"az"):"cz",lab=e.tr?"":e.f?rdTempo(resta):"visto há "+rdTempo(agora-e.v).replace(/^0h /,"");
  /* quanto mais tempo falta, mais grossa (em degraus, para não refazer o desenho a cada minuto) */
  var w=e.tr?2.4:!e.f||ho<3?2.8:ho<6?3.6:ho<10?4.6:ho<16?5.6:7,tag='" style="--w:'+w+'" d="'+o.d+'"/>';
  if(!e.tr)luz+='<path class="rd-e g1 '+cls+tag+'<path class="rd-e g2 '+cls+tag;lin+='<path class="rd-e '+cls+tag;
  if(lab){var z='<g class="rd-p '+cls+'" data-a="'+esc(e.a)+'" data-b="'+esc(e.b)+'" transform="translate('+q.x.toFixed(1)+' '+q.y.toFixed(1)+')"><rect y="-10.5" height="21" rx="10.5"/><text>';
   pil+=z+esc(lab)+'</text></g>';pis+=z+'</text></g>';labs.push(lab)}});
 ks.forEach(function(k){var nd=g.nos[k],p=P[k],m=med[k],x=p.x,y=p.y,r=m.r,rom=rdRom(nd.tier),ci=rdCidade(nd.tipo),cb=k==atual?"#45d6e8":ci?rdCorCid(nd.nome):/^TNL-/.test(k)?rdCor(nd.tier):"#cfd6e2",
   org=' style="transform-origin:'+x+'px '+y+'px"',b='<g class="rd-n'+(m.pe?' pe':'')+'" data-k="'+esc(k)+'"><title>'+esc(nd.nome)+' ('+esc(k)+')'+(nd.tier?', tier '+nd.tier:'')+'</title>';
  ns+=b+'<g class="rd-ns"'+org+'><circle class="rd-h" cx="'+x+'" cy="'+y+'" r="'+(r*(m.pe?1.5:2)).toFixed(1)+'" fill="'+cb+'" opacity=".12"/>'+(m.pe?'':'<circle cx="'+x+'" cy="'+y+'" r="'+(r*1.5).toFixed(1)+'" fill="'+cb+'" opacity=".2"/>')+rdForma(nd,x,y,"rd-s"+(k==atual?" aqui":"")+(RD.acha&&RD.acha[k]?" acha":""),k,r)+
   (nd.tier&&!ci&&k!=RD_HO?'<text class="rd-r'+(nd.tier>=7&&!/_ZONE$/.test(nd.tipo)?' cl':'')+'" style="font-size:'+(r*(rom.length>3?.74:rom.length>2?.86:.96)).toFixed(1)+'px" x="'+x+'" y="'+(y+1)+'">'+rom+'</text>':'')+'</g>'+rdRotulo(k,nd,m,x,y)+'</g>'});
 h+=luz+lin+ns+pil;s+=luz+lin+ns+pis;
 h+='</g>';s+='</g>';
 if(sv._h!==h){
  if(sv._s!==s){sv.innerHTML=h;RD.nomes=""}
  sv.querySelectorAll(".rd-p").forEach(function(t,i){var l=labs[i],x=t.lastChild,W=Math.round(l.length*7.4+14);if(x.textContent!==l)x.textContent=l;
   if(t.dataset.w!=W){t.dataset.w=W;t.firstChild.setAttribute("x",-W/2);t.firstChild.setAttribute("width",W)}});
  sv._h=h;sv._s=s}
 if(!RD.vb)RD.vb=rdVista();
 sv.setAttribute("viewBox",RD.vb.map(function(v){return v.toFixed(1)}).join(" "));rdEscala();
}
/* letras acompanham o mapa (30 de altura no desenho), mas na tela ficam entre 11 e 16 px: de longe não somem, de perto não estouram */
/* Nomes (Pedro, 27/12 02:40: ficavam em cima das bolinhas, porque a distância era pela letra e a bolinha cresce quando se afasta).
   Cada nome fica encostado na borda de verdade do seu mapa, em 1 de 16 direções: a que menos bate em bolinha, nome, tempo e linha. */
function rdRaio(k){return (RD.g.med[k].r+2)*(RD.kn||1)}
/* RD.nomes: já arrumados neste desenho e neste zoom, e arrumar de novo daria o mesmo */
function rdNomes(){var sv=$("rdSvg"),cz=RD.kt+"|"+RD.kn;if(!sv||!sv.getBBox||!RD.kt||!RD.g||RD.nomes===cz)return;var P=RD.pos,g=RD.g,kt=RD.kt,ks=Object.keys(g.nos).filter(function(k){return P[k]}),R={},pos=[],ocup=[],tempos=[],lin=[];
 ks.forEach(function(k){R[k]=rdRaio(k)});var longe=sv.classList.contains("longe"),pi={};sv.querySelectorAll(".rd-p").forEach(function(t){pi[t.getAttribute("data-a")+"|"+t.getAttribute("data-b")]=t});
 var arcos=[];g.arr.forEach(function(e){var A=P[e.a],B=P[e.b];if(!A||!B)return;var o=rdArco(A,B,e.f0),M=o.meio(.5),t=pi[e.a+"|"+e.b];lin.push([o.A,M],[M,o.B]);
  if(t){var w=t.getAttribute("data-w")/2*kt;arcos.push({o:o,t:t,w:w});for(var i=-1;i<=1;i++)tempos.push({x:M.x+i*w*.7,y:M.y})}});
 function corta(b,A,B){var t0=0,t1=1,dx=B.x-A.x,dy=B.y-A.y,l=[[-dx,A.x-b.x],[dx,b.x+b.w-A.x],[-dy,A.y-b.y],[dy,b.y+b.h-A.y]];
  for(var i=0;i<4;i++){var p=l[i][0],q=l[i][1];if(!p){if(q<0)return false}else{var r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r}else{if(r<t0)return false;if(r<t1)t1=r}}}return true}
 function perto(b,c,r){var dx=Math.max(b.x-c.x,0,c.x-b.x-b.w),dy=Math.max(b.y-c.y,0,c.y-b.y-b.h);return dx*dx+dy*dy<r*r}
 var grau={};g.arr.forEach(function(e){grau[e.a]=(grau[e.a]||0)+1;grau[e.b]=(grau[e.b]||0)+1});
 var ts=[],falta=false;sv.querySelectorAll("text.rd-l").forEach(function(t){var k=t.parentNode.getAttribute("data-k");if(!P[k]||longe&&g.med[k].pe)return;try{if(!t._w)t._w=t.getBBox().width/kt}catch(e){falta=true;return}if(t._w)ts.push({t:t,k:k});else falta=true});
 ts.sort(function(a,b){return (grau[b.k]||0)-(grau[a.k]||0)||(a.k<b.k?-1:1)});RD.dir=RD.dir||{};
 /* 1) o que cada uma das direções custa por causa do que não se mexe: bolinhas, tempos, linhas. Colado na bolinha ou, se for preciso, um pouco afastado */
 ts.forEach(function(o){var p=P[o.k],w=o.t._w*kt,h=(o.t.childElementCount?27:15)*kt,r0=R[o.k]+2*kt,pref=Math.PI/2,rm=r0+16*kt;
  /* só o que está ao alcance deste nome entra na conta */
  var x0=p.x-rm-w-1,x1=p.x+rm+w+1,y0=p.y-rm-h-1,y1=p.y+rm+h+1;function alcanca(x,y,d){return x+d>x0&&x-d<x1&&y+d>y0&&y-d<y1}
  var ks1=ks.filter(function(q){return q!=o.k&&alcanca(P[q].x,P[q].y,R[q]+2*kt)}),tempos1=tempos.filter(function(q){return alcanca(q.x,q.y,9*kt)}),
   lin1=lin.filter(function(l){var A=l[0],B=l[1];return Math.max(A.x,B.x)>x0&&Math.min(A.x,B.x)<x1&&Math.max(A.y,B.y)>y0&&Math.min(A.y,B.y)<y1});
  o.c=[];for(var i=0;i<32;i++){var a=(i%16)*Math.PI/8,c=Math.cos(a),s=Math.sin(a),lado=c>0.3?1:c<-0.3?-1:0,r=i<16?r0:rm,b={w:w,h:h,i:i,l:lado};
   b.x=p.x+c*r+(lado>0?0:lado<0?-w:-w/2);b.y=p.y+s*r+(s-1)*h/2;
   b.c=Math.abs(Math.atan2(Math.sin(a-pref),Math.cos(a-pref)))*3+(i<16?0:12)-(RD.dir[o.k]===i?4:0);
   ks1.forEach(function(q){if(perto(b,P[q],R[q]+2*kt))b.c+=100});
   tempos1.forEach(function(q){if(perto(b,q,9*kt))b.c+=45});
   lin1.forEach(function(l){if(corta(b,l[0],l[1]))b.c+=30});o.c.push(b)}
  o.perto=ts.filter(function(q){return q!=o&&Math.abs(P[q.k].x-p.x)<rm+w+q.t._w*kt+R[q.k]+22*kt&&Math.abs(P[q.k].y-p.y)<rm+h+R[q.k]+49*kt})});
 /* 2) nome com nome: cada um escolhe o seu lugar, e depois todos revêem; quando dois ainda se cobrem, mudam os dois juntos
    (Pedro, 28/12 11:00: Poues-Unatam em cima de Quaent-Vynsum) */
 function bate(b,q){return b.x<q.x+q.w+4*kt&&q.x<b.x+b.w+4*kt&&b.y<q.y+q.h&&q.y<b.y+b.h}
 function soma(o,b,fora){var c=b.c;for(var i=0;i<o.perto.length;i++){var q=o.perto[i];if(q!=fora&&q.m&&bate(b,q.m))c+=140}return c}
 function escolhe(o){var m=null,mc=1e9;o.c.forEach(function(b){var c=soma(o,b);if(c<mc-.01){mc=c;m=b}});var mudou=o.m!==m;o.m=m;return mudou}
 ts.forEach(escolhe);
 for(var vez=0;vez<4;vez++){var mexeu=false;ts.forEach(function(o){if(escolhe(o))mexeu=true});
  ts.forEach(function(o){o.perto.forEach(function(q){if(!bate(o.m,q.m))return;var mc=soma(o,o.m,q)+soma(q,q.m,o)+140,mo=null,mq=null,cq=q.c.map(function(b){return soma(q,b,o)});
   o.c.forEach(function(b){var c=soma(o,b,q);if(c<mc)q.c.forEach(function(d,z){var t=c+cq[z]+(bate(b,d)?140:0);if(t<mc-.01){mc=t;mo=b;mq=d}})});if(mo){o.m=mo;q.m=mq;mexeu=true}})});
  if(!mexeu)break}
 ts.forEach(function(o){var m=o.m,w=m.w;
  if(RD.dir[o.k]!==m.i)falta=true; /* a direção de agora pesa na próxima vez: repete até parar de mudar */
  RD.dir[o.k]=m.i;ocup.push(m);o.t.style.textAnchor=m.l>0?"start":m.l<0?"end":"middle";
  var tx=(m.l>0?m.x:m.l<0?m.x+w:m.x+w/2).toFixed(1);o.t.setAttribute("x",tx);if(o.t.childElementCount)o.t.firstElementChild.setAttribute("x",tx);o.t.setAttribute("y",(m.y+7.5*kt).toFixed(1))});
 /* o tempo corre pela linha até o ponto mais livre de nomes, bolinhas e outros tempos */
 var cxs=ocup.concat(ks.map(function(k){return {x:P[k].x-R[k],y:P[k].y-R[k],w:2*R[k],h:2*R[k]}}));
 arcos.forEach(function(a){var m=null,mc=1e9,h=22*kt;for(var z=0;z<=20;z++){var u=.5+(z%2?1:-1)*Math.ceil(z/2)*.03,q=a.o.meio(u),b={x:q.x-a.w,y:q.y-h/2,w:2*a.w,h:h},c=Math.abs(u-.5)*30*kt*kt;
   cxs.forEach(function(o){var ox=Math.min(b.x+b.w,o.x+o.w)-Math.max(b.x,o.x),oy=Math.min(b.y+h,o.y+o.h)-Math.max(b.y,o.y);if(ox>0&&oy>0)c+=ox*oy});if(c<mc){mc=c;m=b;m.q=q}}
  cxs.push(m);a.t.setAttribute("transform","translate("+m.q.x.toFixed(1)+" "+m.q.y.toFixed(1)+")")});
 RD.nomes=falta?"":cz}
/* e = tamanho de 1 px da tela no desenho. Letras de 16 a 11 px e bolinhas de tamanho fixo na tela até a vista de abrir; mais longe, tudo
   vai encolhendo, mais devagar que o desenho, e os nomes dos mapas só de passagem a pé somem (voltam ao chegar perto) */
function rdEscala(){var sv=$("rdSvg");if(!sv||!RD.vb)return;var w=sv.clientWidth||800,h=sv.clientHeight||500,e=Math.max(RD.vb[2]/w,RD.vb[3]/h),L=3.6,f=e>L?Math.sqrt(L/e):1,px=Math.max(11,Math.min(16,30/e))*f;if(e>12)px*=12/e;
 RD.kt=px*e/14;RD.kn=Math.max(1,.86*Math.min(e,12)*Math.pow(f,1.6));sv.classList.toggle("longe",e>4.6);sv.style.setProperty("--k",RD.kt.toFixed(3));sv.style.setProperty("--kn",RD.kn.toFixed(3));rdNomes()}
/* Vista ao abrir e no Centralizar (Pedro, 26/12 22:20: "ter um zoom mínimo pois fica muito bagunçado"): enquadra só a
   rede onde você está (ou a maior), e no máximo 4300 de largura em volta de você; as outras redes ficam fora, arrastando. */
function rdVista(){var P=RD.pos,atual=(RD.j||{}).atual,cs=RD.compsL||[],c=cs[0]||Object.keys(P);
 var sv=$("rdSvg"),asp=sv&&sv.clientWidth?sv.clientHeight/sv.clientWidth:0.6;
 if(!c.length)return [-200,-200*asp,400,400*asp];
 var xs=c.map(function(k){return P[k].x}),ys=c.map(function(k){return P[k].y});
 var x0=Math.min.apply(0,xs)-180,x1=Math.max.apply(0,xs)+180,y0=Math.min.apply(0,ys)-90,y1=Math.max.apply(0,ys)+90;
 var w=Math.max(x1-x0,(y1-y0)/asp,700),cx=(x0+x1)/2,cy=(y0+y1)/2;
 /* 4300, ou menos numa janela estreita, para os nomes de todos os mapas caberem (rdEscala) */
 var lim=Math.max(1700,Math.min(4300,(sv&&sv.clientWidth||1200)*3.6));if(w>lim){w=lim;var foco=atual&&P[atual]&&c.indexOf(atual)>=0?atual:null;
  if(!foco){var gr={};rdGrafo().arr.forEach(function(e){gr[e.a]=(gr[e.a]||0)+1;gr[e.b]=(gr[e.b]||0)+1});
   foco=c.slice().sort(function(a,b){return (gr[b]||0)-(gr[a]||0)})[0]} /* fora da estrada: o mapa com mais ligações */
  cx=P[foco].x;cy=P[foco].y}
 return [cx-w/2,cy-w*asp/2,w,w*asp]}
function rdFoca(k){var P=RD.pos[k],sv=$("rdSvg");if(!P||!sv)return;var asp=sv.clientWidth?sv.clientHeight/sv.clientWidth:0.6,w=1700;
 RD.vb=[P.x-w/2,P.y-w*asp/2,w,w*asp];sv.setAttribute("viewBox",RD.vb.map(function(v){return v.toFixed(1)}).join(" "));rdEscala()}
/* Procurar: nome do mapa sem acento, maiúscula, hífen nem espaço ("xilos osa", "qiient-et"), ou o número (367 = TNL-367).
   Marca todos os achados; Enter vai de um para o outro e centraliza nele. */
function rdNorm(t){return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"")}
function rdBuscaLiga(){var b=$("rdBusca"),a=$("rdAch");if(!b)return;var lista=[],i=0;
 function acha(){var q=rdNorm(b.value),g=rdGrafo(),r=[];RD.acha={};
  if(q.length>=2)Object.keys(g.nos).forEach(function(k){var n=g.nos[k],cod=k.replace("TNL-","");if(rdNorm(n.nome).indexOf(q)>=0||rdNorm(k)===q||cod===q){r.push(k);RD.acha[k]=1}});
  r.sort(function(x,y){return g.nos[x].nome<g.nos[y].nome?-1:1});lista=r;i=0;sv_redes();
  a.textContent=q.length<2?"":r.length?(r.length==1?"1 mapa":r.length+" mapas"):"não está na rede";
  if(r.length==1)rdFoca(r[0])}
 function sv_redes(){var vb=RD.vb;rdDesenha();if(vb){RD.vb=vb;$("rdSvg").setAttribute("viewBox",vb.join(" "));rdEscala()}}
 b.addEventListener("input",acha);
 b.addEventListener("keydown",function(ev){if(ev.key=="Enter"&&lista.length){ev.preventDefault();rdFoca(lista[i%lista.length]);a.textContent=(i%lista.length+1)+" de "+lista.length;i++}
  else if(ev.key=="Escape"){b.value="";acha()}})}
/* Arrastar anda pela rede, mesmo começando em cima de um mapa; segurar um mapa por 0,4 s muda ele de lugar (Pedro, 26/12 22:59). */
function rdInterage(){
 var sv=$("rdSvg"),arr=null,dedos={},pinca=null;
 function pt(ev){var r=sv.getBoundingClientRect(),vb=RD.vb;return {x:vb[0]+(ev.clientX-r.left)/r.width*vb[2],y:vb[1]+(ev.clientY-r.top)/r.height*vb[3]}}
 function poe(){sv.setAttribute("viewBox",RD.vb.join(" "));rdEscala()}
 /* afastar não tem limite (Pedro, 28/12 06:30); 1e6 é umas 70 vezes a rede de hoje, só para a conta não estourar */
 function zoom(q,f){var vb=RD.vb;if(!vb)return;f=Math.max(500,Math.min(1e6,vb[2]*f))/vb[2];RD.vb=[q.x-(q.x-vb[0])*f,q.y-(q.y-vb[1])*f,vb[2]*f,vb[3]*f];poe()}
 function meio(f){var vb=RD.vb;if(vb)zoom({x:vb[0]+vb[2]/2,y:vb[1]+vb[3]/2},f)}
 $("rdMais").onclick=function(){meio(1/1.4)};$("rdMenos").onclick=function(){meio(1.4)};
 /* site: dois dedos na tela aproximam e afastam */
 function dois(){var l=Object.keys(dedos).map(function(k){return dedos[k]});return l.length==2?{d:Math.hypot(l[0].clientX-l[1].clientX,l[0].clientY-l[1].clientY)||1,clientX:(l[0].clientX+l[1].clientX)/2,clientY:(l[0].clientY+l[1].clientY)/2}:null}
 sv.addEventListener("contextmenu",function(ev){if(arr||pinca)ev.preventDefault()});
 sv.addEventListener("pointerdown",function(ev){if(!RD.vb)return;dedos[ev.pointerId]=ev;pinca=dois();if(pinca){ev.preventDefault();solta();sv.setPointerCapture(ev.pointerId);return}ev.preventDefault();try{getSelection().removeAllRanges()}catch(e){}var n=ev.target.closest(".rd-n");
  arr={k:n?n.dataset.k:null,vb:RD.vb.slice(),cx:ev.clientX,cy:ev.clientY};sv.setPointerCapture(ev.pointerId);sv.style.cursor="grabbing";
  if(arr.k){var eu=arr;arr.t=setTimeout(function(){if(arr===eu){arr.mapa=true;sv.style.cursor="move"}},400)}});
 sv.addEventListener("pointermove",function(ev){if(dedos[ev.pointerId])dedos[ev.pointerId]=ev;
  if(pinca){var n=dois();if(!n)return;var r=sv.getBoundingClientRect(),vb=RD.vb;RD.vb=[vb[0]-(n.clientX-pinca.clientX)/r.width*vb[2],vb[1]-(n.clientY-pinca.clientY)/r.height*vb[3],vb[2],vb[3]];zoom(pt(n),pinca.d/n.d);pinca=n;return}
  if(!arr)return;
  if(arr.mapa){if(!RD.pos[arr.k])return;var q=pt(ev);RD.pos[arr.k]={x:q.x,y:q.y};rdDesenha();return}
  if(!arr.anda&&Math.hypot(ev.clientX-arr.cx,ev.clientY-arr.cy)<=5)return;
  arr.anda=true;clearTimeout(arr.t);
  var r=sv.getBoundingClientRect();RD.vb=[arr.vb[0]-(ev.clientX-arr.cx)/r.width*arr.vb[2],arr.vb[1]-(ev.clientY-arr.cy)/r.height*arr.vb[3],arr.vb[2],arr.vb[3]];poe()});
 function solta(){if(arr){clearTimeout(arr.t);if(arr.mapa)rdGuarda()}arr=null;sv.style.cursor=""}
 function sai(ev){delete dedos[ev.pointerId];pinca=dois();solta()}
 sv.addEventListener("pointerup",sai);sv.addEventListener("pointercancel",sai);
 sv.addEventListener("wheel",function(ev){ev.preventDefault();if(RD.vb)zoom(pt(ev),ev.deltaY>0?1.15:1/1.15)},{passive:false});
 sv.addEventListener("dblclick",function(ev){if(RD.vb)zoom(pt(ev),1/1.6)});
}
/* ===== FIM do desenho do overlay ===== */

/* abre quando a página Rede aparece (menu, endereço #rede ou volta para ela) */
var painel=$("p-rede"); if(!painel) return;
new MutationObserver(function(){ if(!painel.hidden) renderRede(); }).observe(painel,{attributes:true,attributeFilter:["hidden"]});
if(!painel.hidden) renderRede();
setInterval(function(){ if(rdVisivel()) rdPuxa(); },CADA);
document.addEventListener("visibilitychange",function(){ if(rdVisivel()&&Date.now()-RD.t>CADA) rdPuxa(); });
if(LG) LG.aoMudar(function(e){ respondeu=true; if(!rdPode(e)){ rdFecha(e); return; } if(!RD.j&&visto&&rdVisivel()) rdPuxa(); });

var css=document.createElement("style"); css.textContent=`
.rd{display:flex;flex-direction:column;gap:10px}
.rd-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.rd-sp{flex:1}
.rd-bar .bc-more{height:var(--ctl-h,40px);margin:0}#rdMenos,#rdMais{min-width:var(--ctl-h,40px);padding:0;font-size:20px;line-height:1}
.rd-st{font:500 15px var(--f-body);color:var(--parch-2)}
.rd-box{position:relative;height:clamp(420px,calc(100dvh - 330px),1200px);border:1px solid var(--line);border-radius:12px;overflow:hidden;background-color:var(--night);background-image:radial-gradient(75% 65% at 50% -8%,rgba(232,171,69,.13),transparent 72%),radial-gradient(55% 50% at 100% 108%,rgba(142,44,44,.20),transparent 72%),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cg fill='none' stroke='%23b98c46' stroke-opacity='.10' stroke-width='1.2'%3E%3Cpath d='M60 10l14 36 36 14-36 14-14 36-14-36-36-14 36-14z'/%3E%3Cpath d='M60 28l9 23 23 9-23 9-9 23-9-23-23-9 23-9z'/%3E%3Cpath d='M0 0l20 20M120 0l-20 20M0 120l20-20M120 120l-20-20'/%3E%3Ccircle cx='60' cy='60' r='6'/%3E%3C/g%3E%3C/svg%3E");background-size:auto,auto,120px 120px;user-select:none;-webkit-user-select:none}
.rd-box svg{width:100%;height:100%;display:block;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
.rd-box svg:active{cursor:grabbing}
.rd-vz{position:absolute;width:90%;left:50%;top:50%;transform:translate(-50%,-50%);max-width:420px;text-align:center;color:var(--smoke);font-size:15px;line-height:1.5}
.rd-e{fill:none;stroke-width:calc(var(--k,1)*var(--w,4)*1px);stroke-linecap:round}
.rd-e.g1{stroke-opacity:.14;stroke-width:calc(var(--k,1)*(var(--w,4)*1px + 13px))}.rd-e.g2{stroke-opacity:.38;stroke-width:calc(var(--k,1)*(var(--w,4)*1px + 5px))}
.rd-e.az{stroke:#6db3ff}.rd-e.am{stroke:#f0b545}.rd-e.vm{stroke:#ff6256}.rd-e.cz{stroke:#8a90a0;stroke-dasharray:14 14}.rd-e.tr{stroke:#cbb98a;stroke-opacity:.85;stroke-dasharray:13 10;stroke-linecap:butt}
.rd-p{pointer-events:none}.rd-p rect,.rd-p text{transform:scale(var(--k,1))}.rd-p rect{fill:var(--night);stroke:#6db3ff;stroke-width:1.5px}.rd-p text{font:700 12px var(--f-body);fill:#e2eeff;text-anchor:middle;dominant-baseline:central}
.rd-p.am rect{stroke:#f0b545}.rd-p.am text{fill:#f0b545}.rd-p.vm rect{stroke:#ff6256}.rd-p.vm text{fill:#ff7a6f}.rd-p.cz rect{stroke:#8a90a0}.rd-p.cz text{fill:#b4bac8;font-weight:500}
.rd-n{cursor:pointer}.rd-ns{transform-box:view-box;transform:scale(var(--kn,1))}
.rd-s{stroke:#f1ece0;stroke-width:2}
.rd-s.acha{stroke:#e8ab45;stroke-width:7}
.rd-busca{width:200px;height:var(--ctl-h,40px);padding:0 10px;border-radius:8px;border:1px solid var(--line);background:var(--night);color:var(--parch);font:500 14px var(--f-body)}.rd-busca:focus{outline:2px solid #e8ab45;outline-offset:1px}.rd-ach{font:500 13px var(--f-body);color:var(--smoke);min-width:70px}
.rd-s.mundo{stroke-width:3}
.rd-s.ho{stroke:#8e2c2c;stroke-width:2}
.rd-r{font:800 18px var(--f-body);fill:#fff;text-anchor:middle;dominant-baseline:central;letter-spacing:-.5px;pointer-events:none;paint-order:stroke;stroke:rgba(0,0,0,.55);stroke-width:2.5px;stroke-linejoin:round}.rd-r.cl{fill:#1d1206;stroke:rgba(255,255,255,.55);stroke-width:2px}
.rd-l{font:700 calc(var(--k,1)*14px) var(--f-body);fill:#f0b95a;text-anchor:middle;paint-order:stroke;stroke:var(--night);stroke-width:calc(var(--k,1)*4px);stroke-linejoin:round;pointer-events:none}
.rd-l.ma{fill:#f3ede1}.rd-l.pe{font-weight:500;fill:#c9c6bd}.rd-l.ci{font-weight:800}.rd-c{font-size:.8em;font-weight:600;fill:#a9b3c9}#rdSvg.longe .rd-l.pe{display:none}
.rd-leg{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;font-size:13px;color:var(--parch-2)}
.rd-leg i{display:inline-block;margin-right:6px;vertical-align:middle}.rd-tiers b{display:inline-block;min-width:22px;margin-left:3px;padding:0 4px;border-radius:4px;color:#fff;font:800 12px/18px var(--f-body);text-align:center}.rd-tiers b.cl{color:#1d1206}
.rd-leg i.l{width:22px;height:4px;border-radius:2px}.rd-leg i.az{background:#6db3ff}.rd-leg i.am{background:#f0b545}.rd-leg i.vm{background:#ff6256}.rd-leg i.cz{height:0;border-top:3px dashed #7d828c}.rd-leg i.tr{height:0;border-top:3px dashed #cbb98a}
.rd-leg i.n{width:12px;height:12px;border-radius:3px;border:3px solid #4fd8e8;background:#e37b25}.rd-leg i.n.ho{width:14px;height:20px;border:0;border-radius:0;background:url("imagens/ico-ho.png") center/contain no-repeat}.rd-leg i.n.mz{border-radius:50%;border-color:#f1ece0;background:#2a2d33}
@media (max-width:700px){.rd-st{flex-basis:100%}.rd-sp{display:none}.rd-busca{flex:1 1 100%}.rd-ach{min-width:0}.rd-ach:empty{display:none}.rd-box{height:clamp(320px,62dvh,640px);min-height:0}}
`; document.head.append(css);
})();
