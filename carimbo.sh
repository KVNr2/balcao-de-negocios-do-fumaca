#!/bin/bash
# Carimbo de versão do site, em duas partes (26/12/2026, Pedro: atualizar em silêncio):
#  - CÓDIGO (css/ e js/): vai no ?v= de todos os CSS e JS do index.html e no data-v da tag <html>; versao.txt e versao.json "v".
#    Mudou o código = a página aberta precisa recarregar (em silêncio num momento seguro, ou com o aviso; js/versao.js).
#  - DADOS (data/*.json): vai no data-d da tag <html> e em versao.json "d". Os robôs (PvP, ZvZ, builds, composições, patch) só
#    mudam dados: a página aberta passa a buscar os arquivos novos sem recarregar e sem aviso.
# Rode depois de qualquer mudança em css/, js/ ou data/. Só mexe no <html data-v/data-d>: os botões da calculadora também usam data-v.
set -e
cd "$(dirname "$0")"
V=$(cat css/*.css js/*.js | sha1sum | cut -c1-8)
D=$(cat data/*.json | sha1sum | cut -c1-8)
sed -i -E "s/\?v=[0-9a-f]{8}/?v=$V/g; s/(<html[^>]*data-v=\")[0-9a-f]{8}\"/\1$V\"/" index.html
if grep -qE '<html[^>]*data-d="' index.html; then
  sed -i -E "s/(<html[^>]*data-d=\")[0-9a-f]{8}\"/\1$D\"/" index.html
else
  sed -i -E "s/(<html[^>]*data-v=\"[0-9a-f]{8}\")/\1 data-d=\"$D\"/" index.html
fi
echo "$V" > versao.txt
# versao.json: v = código (hora em que foi gerado e as últimas 60 versões, para a aba Versão saber quais novidades vieram
# depois da versão que o visitante está usando); d = dados (e a hora em que mudaram)
python3 - "$V" "$D" <<'PY'
import json, sys, datetime
v, d = sys.argv[1], sys.argv[2]
try: ant = json.load(open("versao.json"))
except Exception: ant = {}
agora = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
novo = dict(ant)
if ant.get("v") != v:
    hist = ant.get("hist") or ([{"v": ant["v"], "t": ant["publicado"]}] if ant.get("v") else [])
    hist = [h for h in hist if h["v"] != v] + [{"v": v, "t": agora}]
    novo.update({"v": v, "publicado": agora, "hist": hist[-60:]})
if ant.get("d") != d:
    novo.update({"d": d, "dados": agora})
if novo != ant:
    ordem = {k: novo[k] for k in ("v", "publicado", "d", "dados", "hist") if k in novo}
    open("versao.json", "w").write(json.dumps(ordem, separators=(",", ":")) + "\n")
PY
echo "versão $V (dados $D)"
