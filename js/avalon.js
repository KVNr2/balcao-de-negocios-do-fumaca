/* ================= Avalon: mapas das Estradas de Avalon ================= */
const AV_RES={ORE:["Minério","ore"],FIBER:["Fibra","fiber"],WOOD:["Madeira","wood"],ROCK:["Pedra","stone"],HIDE:["Couro","hide"]};
const AV_TYPE_G=g=>/^HIDEOUT/.test(g)?"HO":/^ROYAL/.test(g)?"ROYAL":/^BLACK/.test(g)?"BLACK":"TUNNEL";
const AV_G_PT={HO:"Hideout",ROYAL:"Royal (azul)",BLACK:"Black",TUNNEL:"Tunnel"};
const AV_Y_PT={ROYAL:"Royal",ROYAL_RED:"Royal",BLACK_LOW:"Low Black",BLACK_MEDIUM:"Medium Black",BLACK_HIGH:"High Black",LOW:"Low Tunnel",MEDIUM:"Medium Tunnel",HIGH:"High Tunnel",DEEP:"Deep Tunnel",DEEP_RAID:"Deep Tunnel (raid)",HIDEOUT:"Hideout",HIDEOUT_DEEP:"Deep Hideout"};
const AV_EXTRA={blue:["Baú azul",m=>m.cb>0],green:["Baú verde",m=>m.cg>0],gold:["Baú dourado",m=>m.cy>0],solo:["Dungeon solo",m=>m.s>0],group:["Dungeon de grupo",m=>m.g>0],raid:["Raid",m=>m.e>0],mist:["Portal da Brecilien",m=>m.mi>0]};
const AV_TZ=[["local","Do meu navegador"],["UTC","UTC"],["America/Sao_Paulo","São Paulo"],["America/New_York","Nova York"],["Europe/London","Londres"],["Europe/Berlin","Berlim"],["Asia/Tokyo","Tóquio"]];
const AV={data:null,q:"",tier:0,type:"",sort:"nome",res:new Set(),extra:new Set(),shown:60,saved:[],hist:[],inited:false};
const avNorm=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const avRead=(k,d)=>{ try{ return JSON.parse(store.get(k)||"")||d; }catch(e){ return d; } };
const avSum=o=>Object.values(o||{}).reduce((a,b)=>a+b,0);
const avRes=(m,k)=>avSum(m.r[k]);
const avResTot=m=>Object.keys(m.r).reduce((a,k)=>a+avRes(m,k),0);
const avDg=m=>m.s+m.g+m.e;
/* OCR do overlay: quando o nome lido não bate certinho ("Seta:n-In-Odetum"), acha o mapa mais parecido. Letras que o OCR confunde custam meio ponto. */
const avChave=s=>avNorm(String(s||"").replace(/0/g,"o").replace(/[1|!]/g,"l").replace(/5/g,"s")).replace(/[^a-z]/g,"").replace(/i/g,"l");
const AV_PAR=new Set(["co","eo","ce","uv","mn","ao","hn","bh","rn","ft","ij","lt"]);
function avDist(a,b){ let ant=Array.from({length:b.length+1},(_,j)=>j); for(let i=1;i<=a.length;i++){ const cur=[i]; for(let j=1;j<=b.length;j++){ const x=a[i-1],y=b[j-1]; const c=x===y?0:AV_PAR.has(x<y?x+y:y+x)?0.5:1; cur[j]=Math.min(ant[j-1]+c,cur[j-1]+1,ant[j]+1); } ant=cur; } return ant[b.length]; }
function avParecidos(q,n=3){ const k=avChave(q); if(k.length<5||!AV.data) return []; return AV.data.map(m=>({m,d:avDist(k,m._k||(m._k=avChave(m.n)))})).sort((a,b)=>a.d-b.d).slice(0,n).map(x=>({...x,lim:Math.max(1.5,0.3*k.length)})); }
/* só troca sozinho quando é perto o bastante e bem mais perto que o segundo colocado */
function avOcrMapa(q){ const p=avParecidos(q,2); return p[0]&&p[0].d<=p[0].lim&&(!p[1]||p[1].d-p[0].d>=1)?p[0].m:null; }
function avMatch(m){
  if(AV.tier&&m.t!==AV.tier) return false;
  if(AV.type&&(AV.type==="ROYAL"?m.y!=="ROYAL":AV_TYPE_G(m.y)!==AV.type&&m.y!==AV.type)) return false;
  for(const k of AV.res) if(!avRes(m,k)) return false;
  for(const k of AV.extra) if(!AV_EXTRA[k][1](m)) return false;
  if(AV.q&&AV.qExato){ return m._n===avNorm(AV.q); }   /* nome lido pelo OCR do overlay: só o mapa com o nome completo igual */
  if(AV.q){ const ws=(" "+m._n).replace(/[^a-z0-9]+/g," "); for(const w of avNorm(AV.q).split(" ")) if(w&&!ws.includes(" "+w)) return false; }   /* cada termo casa só no começo de uma palavra do nome: "te ay" acha "Tetitos - Ayoslum" e não "Hurites - Ouaylos" */
  return true;
}
const AV_MC={o:"#c98b4a",w:"#b07a46",f:"#7fc16b",h:"#d9b78e",s:"#a9a9b4"}, AV_MN={o:"Minério",w:"Madeira",f:"Fibra",h:"Couro",s:"Pedra",D:"Dungeon solo",G:"Dungeon de grupo",E:"Raid",P:"Portal",B:"Portal da Brecilien"};
/* terreno desenhado por código a partir dos arquivos do jogo (ao-bin-dumps): estradas, rios, penhascos e chão. As fotos têm prioridade; o terreno desenhado só entra se as fotos não abrirem. */
async function avLoadVis(){
  if(AV.img!==undefined) return;
  try{ const r=await fetch(`imagens/avalon/index.json?v=${VER}`); AV.img=r.ok?await r.json():null; }catch(e){ AV.img=null; }
  if(AV.img) return;
  try{ const r=await fetch(`data/terreno-avalon.json?v=${VERD}`); AV.ter=r.ok?await r.json():null; }catch(e){ AV.ter=null; }
}
/* minimapa desenhado com as posições do jogo: círculos = recursos, losango = dungeon solo, quadrado = grupo, estrela = raid, anel = portal */
function avMini(m){
  const NS="http://www.w3.org/2000/svg", [bx,by,W,H]=m.b||[0,0,1,1], vh=Math.max(40,Math.round(100*H/W)); const sv=document.createElementNS(NS,"svg"); sv.setAttribute("viewBox",`0 0 100 ${vh}`); sv.setAttribute("class","av-mini"); sv.setAttribute("role","img"); sv.setAttribute("aria-label",`Minimapa de ${m.n}`);
  const add=(tag,at,tx)=>{ const e=document.createElementNS(NS,tag); for(const k in at) e.setAttribute(k,at[k]); if(tx){ const t=document.createElementNS(NS,"title"); t.textContent=tx; e.append(t); } sv.append(e); return e; };
  add("rect",{x:0,y:0,width:100,height:vh,rx:4,class:"av-mbg"});
  const tr=AV.ter&&AV.ter[m.i];
  if(tr){ const g=document.createElementNS(NS,"g"); g.setAttribute("transform",`scale(${10*100/W} ${10*vh/H})`); g.setAttribute("class","av-ter");
    for(const [k,c] of [["g","tg"],["c","tc"],["w","tw"],["r","tr"]]) if(tr[k]){ const p=document.createElementNS(NS,"path"); p.setAttribute("d",tr[k]); p.setAttribute("class",c); g.append(p); }
    sv.append(g); }
  else for(let g=1;g<4;g++){ add("line",{x1:g*25,y1:0,x2:g*25,y2:vh,class:"av-mg"}); add("line",{x1:0,y1:vh*g/4,x2:100,y2:vh*g/4,class:"av-mg"}); }
  for(const [k,x,y] of m.m||[]){ const X=(x-bx)/W*100, Y=(y-by)/H*vh; if(!(X>=0&&X<=100&&Y>=0&&Y<=vh)) continue; const tt=AV_MN[k];
    if(AV_MC[k]) add("circle",{cx:X,cy:Y,r:3,fill:AV_MC[k],class:"av-md"},tt);
    else if(k==="D") add("rect",{x:X-2.6,y:Y-2.6,width:5.2,height:5.2,transform:`rotate(45 ${X} ${Y})`,class:"av-mdg solo"},tt);
    else if(k==="G") add("rect",{x:X-2.7,y:Y-2.7,width:5.4,height:5.4,class:"av-mdg grp"},tt);
    else if(k==="E") add("path",{d:`M${X} ${Y-4}L${X+1.3} ${Y-1.3}L${X+4} ${Y}L${X+1.3} ${Y+1.3}L${X} ${Y+4}L${X-1.3} ${Y+1.3}L${X-4} ${Y}L${X-1.3} ${Y-1.3}Z`,class:"av-mdg raid"},tt);
    else add("circle",{cx:X,cy:Y,r:3.2,class:"av-mp"+(k==="B"?" mist":"")},tt); }
  return sv;
}
const avTyCls=y=>y==="ROYAL_RED"?"red":({HO:"ho",ROYAL:"royal",BLACK:"black",TUNNEL:"tunnel"})[AV_TYPE_G(y)];
const avTypeTxt=y=>AV_Y_PT[y]||y;
/* dungeons e portais do mapa, como tags coloridas (mesmas cores do minimapa) */
function avInfo(m){ const o=[]; const add=(cls,txt,n,tip)=>{ if(n>0) o.push({cls,txt,n,tip}); };
  add("solo","Dungeon solo",m.s,"Dungeons de 1 jogador"); add("grp","Dungeon de grupo",m.g,"Dungeons de grupo"); add("raid","Raid",m.e,"Raids");
  add("ho","Hideout",m.ho||0,"Portais de hideout"); add("mist","Brecilien",m.mi||0,"Portal para a Brecilien");
  add("blue","Baú azul",m.cb,"Baús azuis (raros), segundo o Albion Roads"); add("green","Baú verde",m.cg,"Baús verdes (comuns), segundo o Albion Roads"); add("gold","Baú dourado",m.cy,"Baús dourados (lendários), segundo o Albion Roads");
  return o; }
const avTag=(x,big)=>el("span",{class:"av-it "+x.cls+(big?" big":""),title:x.tip},el("span",{class:"av-itn",text:x.txt}),el("b",{text:"×"+x.n}));
/* ícones pequenos ao lado do nome do mapa (tipo, Brecilien, baús, dungeons), no estilo dos filtros do albionmaps */
const AV_SVG={ho:'<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',royal:'<path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4z"/>',black:'<path d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14z"/><circle cx="9.3" cy="11.5" r="1.3"/><circle cx="14.7" cy="11.5" r="1.3"/>',tunnel:'<path d="M4 20v-8a8 8 0 0 1 16 0v8"/><path d="M9 20v-5a3 3 0 0 1 6 0v5"/>',mist:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',chest:'<rect x="4" y="10" width="16" height="9" rx="1"/><path d="M4 10a8 5 0 0 1 16 0"/><path d="M12 13v3"/>',dg:'<path d="M12 3l8 9-8 9-8-9z"/>'};
function avIcon(kind,cls,tip,n){ const s=el("span",{class:"av-ic "+cls,title:tip,role:"img","aria-label":tip}); s.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${AV_SVG[kind]}</svg>`; if(n>0) s.append(el("b",{text:String(n)})); return s; }
function avIcons(m){ const w=el("span",{class:"av-ics"});
  if(m.mi) w.append(avIcon("mist","mist","Tem portal para a Brecilien"));
  if(m.cb) w.append(avIcon("chest","blue","Baús azuis (raros)",m.cb)); if(m.cg) w.append(avIcon("chest","green","Baús verdes (comuns)",m.cg)); if(m.cy) w.append(avIcon("chest","gold","Baús dourados (lendários)",m.cy));
  const dg=avDg(m); if(dg>0) w.append(avIcon("dg","dg",`${dg} dungeon${dg>1?"s":""} (solo ${m.s}, grupo ${m.g}, raid ${m.e})`,dg));
  return w; }
/* ícone grande do tipo do mapa, à esquerda do nome (imagens do jogo para HO e Tunnel) */
const AV_TYIMG={ho:"imagens/ico-ho.png",tunnel:"imagens/ico-tunnel.png",black:"imagens/ico-black.svg",royal:"imagens/ico-blue.svg",red:"imagens/ico-red.svg"};
function avTyIcon(m){ const c=avTyCls(m.y), g=AV_TYPE_G(m.y).toLowerCase(), tip=avTypeTxt(m.y), src=AV_TYIMG[c==="red"?"red":g], b=el("span",{class:"av-tyi "+c,title:tip,role:"img","aria-label":tip});
  b.append(el("img",{src,alt:"",loading:"lazy",decoding:"async"})); return b; }
function avZoom(m,pic){
  /* janela do mapa (simplificada): mapa grande à esquerda; à direita, uma lista só — recursos (total e por tier) e o que tem no mapa (dungeons, baús, portais) */
  const old=document.getElementById("avZoom"); if(old) old.remove();
  const ov=el("div",{id:"avZoom",class:"av-zoom av-z2",role:"dialog","aria-modal":"true","aria-label":`Mapa ${m.n}`});
  const box=el("div",{class:"av-zbox"}), top=el("header",{class:"av-ztop"});
  const x=el("button",{type:"button",class:"av-zx","aria-label":"Fechar",text:"×"});
  const tit=el("div",{class:"av-zt2"}); const sub=el("p",{class:"av-zsub"}); sub.append(el("span",{class:"tag t"+m.t,text:`T${m.t}`}),el("span",{class:"av-ty "+avTyCls(m.y),text:avTypeTxt(m.y)})); if(AV.saved.some(z=>z.i===m.i)) sub.append(el("span",{class:"av-zrota",text:"★ na sua rota"}));
  tit.append(el("h3",{text:m.n}),sub);
  top.append(avTyIcon(m),tit,x);
  const body=el("div",{class:"av-zbody"});
  const mid=el("div",{class:"av-zmid"}); mid.append(pic?el("img",{class:"av-zimg",src:`imagens/avalon/${pic}`,alt:`Mapa ${m.n}`}):avMini(m));
  const side=el("aside",{class:"av-zside"});
  const sec=(t)=>{ const s=el("section",{class:"av-zsec"}); s.append(el("h4",{text:t})); side.append(s); return s; };
  const R=sec("Recursos");
  for(const k of Object.keys(AV_RES)){ const n=avRes(m,k); if(!n) continue; const ts=Object.keys(m.r[k]).map(Number).sort((a,b)=>a-b), mt=ts[ts.length-1];
    const row=el("div",{class:"av-zl2"}); row.append(fullImg(`T${mt}_${k}`,"av-ri")||el("i",{class:"av-rd r-"+AV_RES[k][1]}));
    const tx=el("div",{class:"av-zl2t"}), tt=el("div",{class:"av-zt"}); ts.forEach(t=>tt.append(el("span",{class:"av-zc",title:`Tier ${t}`},el("small",{text:`T${t}`}),el("b",{text:`×${m.r[k][t]}`}))));
    tx.append(el("span",{text:AV_RES[k][0]}),tt); row.append(tx,el("b",{class:"av-rq",title:"Quantidade no mapa",text:`×${n}`})); R.append(row); }
  if(!R.querySelector(".av-zl2")) R.append(el("p",{class:"av-zvz",text:"Sem recursos"}));
  const D=sec("No mapa"), inf=avInfo(m);
  const dg=el("div",{class:"av-zg"}); inf.forEach(i=>dg.append(avTag(i,true))); if(inf.length) D.append(dg);
  if(!inf.length) D.append(el("p",{class:"av-zvz",text:"Sem dungeons nem baús"}));
  side.prepend(D);   /* primeiro o que tem no mapa (baús, dungeons, portais), depois os recursos */
  body.append(mid,side); box.append(top,body); ov.append(box);
  const close=()=>{ ov.remove(); document.removeEventListener("keydown",key); }, key=e=>{ if(e.key==="Escape") close(); };
  ov.addEventListener("click",e=>{ if(e.target===ov||e.target===x) close(); }); document.addEventListener("keydown",key);
  box.tabIndex=-1; document.body.append(ov); box.focus({preventScroll:true});   /* foco na janela (Esc fecha), sem acender o anel no × */
}
function avCard(m){
  const saved=AV.saved.some(x=>x.i===m.i), card=el("article",{class:"av-card"+(saved?" on":"")});
  const hd=el("div",{class:"av-hd"}); hd.append(el("span",{class:"av-nm"},avTyIcon(m),el("b",{class:"av-n",text:m.n}),avIcons(m)));
  const star=el("button",{type:"button",class:"av-star","aria-pressed":String(saved),title:saved?"Tirar da rota":"Salvar na rota (até 6)","aria-label":saved?"Tirar da rota":"Salvar na rota",text:saved?"★":"☆"});
  star.addEventListener("click",()=>avToggle(m.i)); hd.append(star); card.append(hd);
  const tg=el("div",{class:"av-tags"}); tg.append(el("span",{class:"tag t"+m.t,text:`T${m.t}`}),el("span",{class:"av-ty "+avTyCls(m.y),title:AV_Y_PT[m.y]||m.y,text:avTypeTxt(m.y)}));
  if(m.mi) tg.append(el("span",{class:"tag good",title:"Tem portal para a Brecilien",text:"Brecilien"}));
  const pic=AV.img&&AV.img[avNorm(m.n).replace(/ /g,"-")];
  if(pic){ const im=el("img",{class:"av-pic",src:`imagens/avalon/${pic}`,alt:`Mapa ${m.n}`,loading:"lazy",decoding:"async"}); const mini=avMini(m); im.addEventListener("error",()=>im.replaceWith(mini)); card.append(tg,im); } else card.append(tg,avMini(m));
  const rs=el("div",{class:"av-res"});
  for(const k of Object.keys(AV_RES)){ const n=avRes(m,k); if(!n) continue; const t=Object.keys(m.r[k]).sort().map(x=>`T${x}: ${m.r[k][x]}`).join(" · "); const c=el("span",{class:"av-r"+(AV.res.has(k)?" hi":""),title:`${AV_RES[k][0]} (${t})`}); const mt=Math.max(...Object.keys(m.r[k]).map(Number)); const ic=fullImg(`T${mt}_${k}`,"av-ri"); c.append(ic||el("i",{class:"av-rd r-"+AV_RES[k][1]}),el("span",{class:"av-rn",text:AV_RES[k][0]}),el("b",{class:"av-rq",title:"Quantidade no mapa",text:`×${n}`})); rs.append(c); }
  if(!rs.children.length) rs.append(el("span",{class:"muted small",text:"Sem recursos"}));
  card.append(el("div",{class:"av-rt",text:"Recursos no mapa (quantidade)"}),rs);
  const ft=el("div",{class:"av-ftags"}); const inf=avInfo(m); inf.forEach(x=>ft.append(avTag(x))); if(!m.s&&!m.g&&!m.e) ft.prepend(el("span",{class:"av-it none",text:"Sem dungeons"})); card.append(ft);
  card.classList.add("zoomable"); card.title="Clique para ampliar o mapa";
  card.addEventListener("click",e=>{ if(e.target.closest(".av-star")) return; avZoom(m,pic); });
  return card;
}
function avToggle(id){
  const i=AV.saved.findIndex(x=>x.i===id);
  if(i>=0) AV.saved.splice(i,1); else { if(AV.saved.length>=6){ $("avMsg").textContent="Você já salvou 6 mapas. Tire um para salvar outro."; return; } AV.saved.push({i:id,h:0}); }
  store.set("avSaved",JSON.stringify(AV.saved)); renderAv();
}
function avTzOff(ms,tz){ const p=new Intl.DateTimeFormat("en-US",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"}).formatToParts(new Date(ms)).reduce((o,x)=>(o[x.type]=x.value,o),{}); return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second)-Math.floor(ms/1000)*1000; }
function avBase(){ const v=$("avNow").value; const tz=$("avTz").value; if(!v) return Date.now(); const [d,t]=v.split("T"), [y,mo,da]=d.split("-").map(Number), [h,mi]=(t||"0:0").split(":").map(Number);
  if(tz==="local") return new Date(y,mo-1,da,h,mi).getTime(); const guess=Date.UTC(y,mo-1,da,h,mi); return guess-avTzOff(guess,tz); }
const avFull=(ms,tz)=>new Date(ms).toLocaleString("pt-BR",{timeZone:tz==="local"?undefined:tz,day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
function avRoute(){
  const tz=$("avTz").value, fmtx=$("avFmt").value, base=avBase(); const lab=tz==="local"?"horário local":(AV_TZ.find(x=>x[0]===tz)||[0,tz])[1];
  const lines=AV.saved.map((s,k)=>{ const m=AV.byId[s.i]; if(!m) return ""; let t=`${k+1}. ${m.n} (T${m.t})`; if(s.h) t+=fmtx==="rel"?` · portal fecha em ${s.h}h`:` · portal fecha ${avFull(base+s.h*3600e3,tz)}`; return t; }).filter(Boolean);
  const o=lines.join("\n"); $("avOut").value=o?o+(fmtx==="full"?`\n(${lab})`:""):"";
}
function avSavedUI(){
  const box=$("avSaved"); box.textContent=""; $("avSavedN").textContent=AV.saved.length?`(${AV.saved.length}/6)`:"";
  if(!AV.saved.length){ box.append(el("p",{class:"muted small",text:"Nenhum mapa salvo ainda."})); }
  AV.saved.forEach((s,k)=>{ const m=AV.byId[s.i]; if(!m) return; const r=el("div",{class:"av-sr"}); r.append(el("span",{class:"av-sn",text:`${k+1}. ${m.n}`}),el("span",{class:"tag t"+m.t,text:`T${m.t}`}));
    const sel=el("select",{"aria-label":`Fechamento do portal de ${m.n}`,title:"Em quanto tempo o portal fecha"}); sel.append(el("option",{value:"0",text:"sem horário"})); for(let h=1;h<=5;h++) sel.append(el("option",{value:String(h),text:`+${h}h`})); sel.value=String(s.h||0);
    sel.addEventListener("change",()=>{ s.h=+sel.value; store.set("avSaved",JSON.stringify(AV.saved)); avRoute(); });
    const up=el("button",{type:"button",class:"av-mv",title:"Subir","aria-label":"Subir",text:"↑"}), dn=el("button",{type:"button",class:"av-mv",title:"Descer","aria-label":"Descer",text:"↓"}), x=el("button",{type:"button",class:"av-mv",title:"Remover","aria-label":"Remover",text:"×"});
    const mv=(d)=>{ const j=k+d; if(j<0||j>=AV.saved.length) return; [AV.saved[k],AV.saved[j]]=[AV.saved[j],AV.saved[k]]; store.set("avSaved",JSON.stringify(AV.saved)); renderAv(); };
    up.addEventListener("click",()=>mv(-1)); dn.addEventListener("click",()=>mv(1)); x.addEventListener("click",()=>avToggle(s.i));
    r.append(sel,up,dn,x); box.append(r); });
  avRoute();
}
function avHistUI(){ const h=$("avHist"); h.textContent=""; if(!AV.hist.length) return; h.append(el("span",{class:"muted small",text:"Buscas recentes: "}));
  AV.hist.forEach(q=>{ const b=el("button",{type:"button",class:"av-chip",text:q}); b.addEventListener("click",()=>{ $("avQ").value=q; AV.qExato=false; AV.q=q; AV.shown=60; renderAv(); }); h.append(b); });
  const c=el("button",{type:"button",class:"linkbtn",text:"limpar"}); c.addEventListener("click",()=>{ AV.hist=[]; store.set("avHist","[]"); avHistUI(); }); h.append(c); }
function avInit(){
  AV.inited=true; AV.saved=avRead("avSaved",[]).filter(x=>x&&x.i); AV.hist=avRead("avHist",[]);
  const tier=$("avTier"); segButtons(tier,[[0,"Todos"],[4,"T4"],[6,"T6"],[8,"T8"]],AV.tier||0,v=>{ AV.tier=v; AV.shown=60; renderAv(); });
  const ty=$("avType"); ty.append(el("option",{value:"",text:"Todos os tipos"})); for(const [k,v] of Object.entries(AV_G_PT)) ty.append(el("option",{value:k,text:v})); ty.append(el("option",{value:"ROYAL_RED",text:"Royal (vermelho)"})); ty.addEventListener("change",()=>{ AV.type=ty.value; AV.shown=60; renderAv(); });
  const mk=(host,obj,set)=>{ for(const k in obj){ const b=el("button",{type:"button","aria-pressed":"false",text:Array.isArray(obj[k])?obj[k][0]:obj[k]}); b.addEventListener("click",()=>{ if(set.has(k)) set.delete(k); else set.add(k); b.setAttribute("aria-pressed",String(set.has(k))); AV.shown=60; renderAv(); }); host.append(b); } };
  mk($("avRes"),AV_RES,AV.res); mk($("avExtra"),AV_EXTRA,AV.extra);
  $("avSort").addEventListener("change",()=>{ AV.sort=$("avSort").value; renderAv(); });
  let tmr; $("avQ").addEventListener("input",()=>{ AV.qExato=false; AV.q=$("avQ").value; AV.shown=60; renderAv(); clearTimeout(tmr); tmr=setTimeout(()=>{ const q=AV.q.trim(); if(q.length<3) return; AV.hist=[q,...AV.hist.filter(x=>x!==q)].slice(0,15); store.set("avHist",JSON.stringify(AV.hist)); avHistUI(); },1500); });
  $("avClear").addEventListener("click",()=>{ AV.q=""; AV.qExato=false;AV.tier=0;AV.type="";AV.res.clear();AV.extra.clear();AV.shown=60; $("avQ").value=""; $("avType").value=""; document.querySelectorAll("#avTier button,#avRes button,#avExtra button").forEach((b,i)=>b.setAttribute("aria-pressed",String(b.parentElement.id==="avTier"&&b.textContent==="Todos"))); renderAv(); });
  $("avMore").addEventListener("click",()=>{ AV.shown+=60; renderAv(); });
  const tz=$("avTz"); AV_TZ.forEach(([v,t])=>tz.append(el("option",{value:v,text:t}))); tz.value=store.get("avTz")||"local"; $("avFmt").value=store.get("avFmt")||"rel";
  const setNow=()=>{ const d=new Date(), tzv=$("avTz").value, ms=d.getTime(); const o=tzv==="local"?-d.getTimezoneOffset()*60000:avTzOff(ms,tzv); $("avNow").value=new Date(ms+o).toISOString().slice(0,16); };
  setNow(); tz.addEventListener("change",()=>{ store.set("avTz",tz.value); setNow(); avRoute(); }); $("avFmt").addEventListener("change",()=>{ store.set("avFmt",$("avFmt").value); avRoute(); }); $("avNow").addEventListener("input",avRoute);
  $("avCopy").addEventListener("click",async()=>{ const t=$("avOut").value; if(!t){ $("avMsg").textContent="Salve um mapa primeiro."; return; } try{ await navigator.clipboard.writeText(t); $("avMsg").textContent="Rota copiada."; }catch(e){ $("avOut").select(); $("avMsg").textContent="Selecionei o texto: use Ctrl+C."; } });
  $("avDel").addEventListener("click",()=>{ AV.saved=[]; store.set("avSaved","[]"); $("avMsg").textContent=""; renderAv(); });
  avHistUI();
}
async function renderAv(){
  if(!AV.data){ $("avCount").textContent="Abrindo os mapas…"; try{ AV.data=await need("avalon"); }catch(e){ $("avCount").textContent="Não consegui abrir os mapas."; return; } AV.byId={}; for(const m of AV.data){ m._n=avNorm(m.n); AV.byId[m.i]=m; } }
  await avLoadVis(); if($("avLeg")) $("avLeg").hidden=!!AV.img;
  if(!AV.inited) avInit();
  let l=AV.data.filter(avMatch); const so=AV.sort;
  l.sort((a,b)=>((so==="rec"?avResTot(b)-avResTot(a):so==="dg"?avDg(b)-avDg(a):so==="tier"?b.t-a.t:0)||a.n.localeCompare(b.n,"pt")));
  $("avCount").textContent=`${l.length} ${l.length===1?"mapa":"mapas"} de ${AV.data.length}`;
  const host=$("avList"); host.textContent=""; if(!l.length) host.append(el("p",{class:"empty",text:"Nenhum mapa com esses filtros."}));
  /* nome digitado ou lido com erro: sugere os mapas de nome mais parecido */
  if(!l.length&&AV.q){ const sug=avParecidos(AV.q,3).filter(x=>x.d<=Math.max(2,0.45*avChave(AV.q).length)); if(sug.length){ const p=el("p",{class:"muted small",text:"Você quis dizer: "}); sug.forEach((x,i)=>{ const a=el("button",{class:"linkbtn",type:"button",text:x.m.n}); a.onclick=()=>{ AV.q=x.m.n; $("avQ").value=AV.q; AV.qExato=true; AV.shown=60; renderAv(); }; if(i) p.append(" · "); p.append(a); }); host.append(p); } }
  l.slice(0,AV.shown).forEach(m=>host.append(avCard(m))); $("avMore").hidden=l.length<=AV.shown; $("avMore").textContent=`Mostrar mais (${l.length-AV.shown})`;
  avSavedUI();
}

/* Albion Overlay: o cartão do site para o mapa em que o jogador está agora (o overlay chama avMapaAtual(id) em ?overlay=1&atual=1) */
async function avMapaAtual(id){
  const host=document.getElementById("avAtual"); if(!host) return false;
  if(!AV.data){ try{ AV.data=await need("avalon"); }catch(e){ return false; } AV.byId={}; for(const m of AV.data){ m._n=avNorm(m.n); AV.byId[m.i]=m; } }
  await avLoadVis();
  if(!AV.inited) AV.saved=avRead("avSaved",[]).filter(x=>x&&x.i);
  host.textContent=""; const m=AV.byId&&AV.byId[id]; if(!m) return false;
  host.append(avCard(m)); return true;
}

/* Overlay: o atalho "Ler mapa de Avalon sob o mouse" manda o nome lido; limpa os filtros e pesquisa por ele. */
window.addEventListener("message",async e=>{
  const q=e.data&&e.data.avBusca; if(typeof q!=="string"||e.origin!==location.origin||e.source!==window.parent) return;
  try{ await renderAv(); $("avClear").click(); AV.q=q.trim(); if(AV.data&&!AV.data.some(m=>m._n===avNorm(AV.q))){ const m=avOcrMapa(AV.q); if(m) AV.q=m.n; } $("avQ").value=AV.q; AV.qExato=!!(AV.data&&AV.data.some(m=>m._n===avNorm(AV.q))); AV.shown=60; await renderAv(); }catch(x){}   /* se o OCR não bater com nenhum nome inteiro, cai na busca normal pelo começo das palavras */
  try{ window.parent.postMessage({avOk:1},location.origin); }catch(x){}
});
