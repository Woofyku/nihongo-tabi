#!/usr/bin/env bash
# Le site complet avec les vraies leçons, prêt à copier sur un serveur : private/hiori-serveur.tar.gz
#   tools/serveur.sh [private/cours.tabi.json]
set -euo pipefail
cd "$(dirname "$0")/.."
npx tsc --noEmit
PACK="${1:-private/cours.tabi.json}" npx vite build --logLevel warn
cp deploy/entrer.html private/serveur/site/
cp deploy/Caddyfile deploy/nginx.conf deploy/docker/compose.yaml deploy/LISEZ-MOI.md private/serveur/
mkdir -p private/serveur/defi
cp deploy/defi/relais.mjs deploy/defi/hiori-defi.service private/serveur/defi/
tar -czf private/hiori-serveur.tar.gz -C private --transform 's,^serveur,hiori,' serveur
ls -lh private/hiori-serveur.tar.gz
