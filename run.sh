#!/bin/bash
set -e

# El Studio necesita API y fallback de SPA. `flet-box-UI-server` sirve las dos
# cosas en :8787, así que es el modo por defecto. En un repo aislado (o con
# --static) se usa el servidor estático de siempre: sin API, el marketplace
# cae a sus dos ejemplos y los proyectos viven solo en memoria.
ROOT="$(cd "$(dirname "$0")" && pwd)"
SERVER="$ROOT/../flet-box-UI-server/server.js"

if [[ "$1" != "--static" && -f "$SERVER" ]] && command -v node >/dev/null 2>&1; then
    echo "🚀 Starting FletBox full-stack server..."
    echo "📡 http://localhost:8787  (SPA + /api/state + /api/components)"
    echo ""
    exec node "$SERVER"
fi

if [[ "$1" != "--static" ]]; then
    echo "⚠️  flet-box-UI-server no encontrado; arranco en modo estático."
    echo "    Marketplace: 2 ejemplos locales. Proyectos: solo en memoria."
fi

PORT=8000
BIND="localhost"
echo "🚀 Starting FletBox static server..."
echo "📡 http://$BIND:$PORT"
echo ""
echo "Press Ctrl+C to stop"
exec python3 -m http.server "$PORT" --bind "$BIND"
