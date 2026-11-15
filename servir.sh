#!/usr/bin/env bash
# Sobe um servidor local para o painel e abre no navegador.
# Uso: ./servir.sh [porta]   (padrão 8765; precisa de python3)
set -euo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORTA="${1:-8765}"
URL="http://localhost:${PORTA}/"
echo "Estoque do Solo em ${URL}  (Ctrl+C para parar)"
( sleep 1 && (xdg-open "$URL" 2>/dev/null || open "$URL" 2>/dev/null || true) ) &
exec python3 -m http.server "$PORTA" --directory "$RAIZ/dashboard"
