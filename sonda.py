import json, time, urllib.request, urllib.error, collections, datetime
B="https://gameinfo.albiononline.com/api/gameinfo"
UA={"User-Agent":"BalcaoDoFumaca/1.0 (+https://github.com/KVNr2/balcao-de-negocios-do-fumaca)","Accept":"application/json"}
prox=[0]; ST=collections.Counter()
def get(p,n=3):
    for i in range(n):
        d=prox[0]-time.time()
        if d>0: time.sleep(d)
        prox[0]=time.time()+0.6
        try:
            with urllib.request.urlopen(urllib.request.Request(B+p,headers=UA),timeout=40) as r: raw=r.read(); ST["ok"]+=1; return json.loads(raw),len(raw)
        except urllib.error.HTTPError as e: ST[e.code]+=1; cod=e.code; time.sleep(3+3*i)
        except Exception as e: ST[type(e).__name__]+=1; cod=type(e).__name__; time.sleep(3)
    return cod,0
def nota(s): print("::notice::"+s)
np=lambda b: len(b.get("players") or {})
out=[]
for rg in ("day","week"):
    for s in ("recent","totalfame"):
        d,k=get(f"/battles?range={rg}&offset=0&limit=51&sort={s}")
        if not isinstance(d,list): out.append(f"{rg}/{s}: {d}"); continue
        out.append(f"{rg}/{s}: {len(d)} KB{k//1024} 120+={sum(np(b)>=120 for b in d)} de {min(b['startTime'] for b in d)[:16]} ate {max(b['startTime'] for b in d)[:16]} jog {sorted((np(b) for b in d),reverse=True)[:5]}..{min(map(np,d))}")
nota(" || ".join(out)); out=[]
for off in (51,510,1020,2040,5100,9945,10200):
    d,k=get(f"/battles?range=day&offset={off}&limit=51&sort=recent",2)
    out.append(f"{off}: "+(f"{len(d)} {min([b['startTime'] for b in d] or ['-'])[:16]}" if isinstance(d,list) else str(d)))
nota("recent por offset: "+" || ".join(out))
t0=time.time(); g={}; pg=0; ult=""
while pg<260 and time.time()-t0<330:
    d,k=get(f"/battles?range=day&offset={pg*51}&limit=51&sort=recent")
    if not isinstance(d,list) or not d: nota(f"parou na pagina {pg}: {d if not isinstance(d,list) else 'vazia'}"); break
    ult=min(b["startTime"] for b in d)
    for b in d:
        if np(b)>=60: g[b["id"]]=(b["startTime"],np(b),b["totalKills"])
    pg+=1
c=lambda n: sum(v[1]>=n for v in g.values())
nota(f"varredura: {pg} paginas em {time.time()-t0:.0f}s ate {ult[:16]}; 60+={c(60)} 80+={c(80)} 100+={c(100)} 120+={c(120)} 150+={c(150)} 200+={c(200)}; http {dict(ST)}")
gr=sorted([(v[0],v[1],v[2],i) for i,v in g.items() if v[1]>=120],reverse=True)[:6]
nota("lista 120+: "+" | ".join(f"{i} {t[:16]} {n}j {m}k" for t,n,m,i in gr))
if not gr:
    d,k=get("/battles?range=week&offset=0&limit=51&sort=totalfame")
    gr=sorted([(b["startTime"],np(b),b["totalKills"],b["id"]) for b in d if np(b)>=120],reverse=True)[:6]
for t,n,m,bid in gr:
    t1=time.time(); ev=[]; off=0; fim=""
    while off<2000:
        d,k=get(f"/events/battle/{bid}?offset={off}&limit=51")
        if not isinstance(d,list): fim=str(d); break
        ev+=d
        if len(d)<51: break
        off+=51
    f=collections.defaultdict(set)
    for e in ev:
        for nome,l in (("kv",[e.get("Killer"),e.get("Victim")]),("part",e.get("Participants") or []),("grupo",e.get("GroupMembers") or [])):
            for x in l:
                if x and ((x.get("Equipment") or {}).get("MainHand") or {}).get("Type"): f[nome].add(x["Id"])
    a=f["kv"]; b=a|f["part"]; c3=b|f["grupo"]
    nota(f"luta {bid}: {n} jog, {m} mortes, eventos {len(ev)} fim={fim or 'ok'} em {time.time()-t1:.0f}s; com arma: mata/morre {len(a)} +participantes {len(b)} +grupo {len(c3)}")
