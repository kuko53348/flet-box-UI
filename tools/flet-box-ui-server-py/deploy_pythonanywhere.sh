#!/usr/bin/env bash
# Despliega el servidor del Studio (FastAPI) en PythonAnywhere.
#
# Deja en tu cuenta los tres repos con el mismo layout que en local:
#   ~/flet-box-UI            (este repo: la app + tools/flet-box-ui-server-py)
#   ~/framework/flet-box-server
#   ~/framework/flet-box     (solo para /api/export-scaffold)
# crea/actualiza el virtualenv, guarda la configuración privada en .env
# (permisos 600) y crea o recarga el sitio ASGI (uvicorn por socket Unix,
# el modo experimental que documenta PythonAnywhere).
#
# Opcionales: FLETBOX_REPO_URL, FLETBOX_FRAMEWORK_URL, FLETBOX_SERVER_URL,
# FLETBOX_BRANCH, FLETBOX_APP_DIR, FLETBOX_VENV_DIR.
set -Eeuo pipefail

readonly APP_DIR="${FLETBOX_APP_DIR:-$HOME/flet-box-UI}"
readonly SERVER_DIR="$APP_DIR/tools/flet-box-ui-server-py"
readonly FRAMEWORK_SERVER_DIR="${FLETBOX_FRAMEWORK_SERVER_DIR:-$HOME/framework/flet-box-server}"
readonly FRAMEWORK_DIR="${FLETBOX_FRAMEWORK_DIR:-$HOME/framework/flet-box}"
readonly VENV_DIR="${FLETBOX_VENV_DIR:-$HOME/.virtualenvs/fletbox-studio}"
readonly ENV_FILE="$SERVER_DIR/.env"
readonly REPO_URL="${FLETBOX_REPO_URL:-https://github.com/kuko53348/flet-box-UI.git}"
readonly SERVER_REPO_URL="${FLETBOX_SERVER_URL:-https://github.com/kuko53348/flet-box-server.git}"
readonly FRAMEWORK_REPO_URL="${FLETBOX_FRAMEWORK_URL:-https://github.com/kuko53348/flet-box.git}"
readonly BRANCH="${FLETBOX_BRANCH:-main}"

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
  printf 'Uso: bash deploy_pythonanywhere.sh\n'
  printf 'Opcionales: FLETBOX_REPO_URL, FLETBOX_FRAMEWORK_URL, FLETBOX_SERVER_URL, FLETBOX_BRANCH, FLETBOX_APP_DIR, FLETBOX_VENV_DIR\n'
  exit 0
fi

fail() {
  printf 'Error: %s\n' "$*" >&2
  exit 1
}

command -v git >/dev/null || fail "git no está instalado."
command -v curl >/dev/null || fail "curl no está instalado."
[[ -n "${HOME:-}" ]] || fail "No se pudo determinar HOME."

clone_or_update() {
  local url="$1" branch="$2" dir="$3" label="$4"
  if [[ -d "$dir/.git" ]]; then
    printf 'Actualizando %s...\n' "$label"
    git -C "$dir" fetch origin "$branch"
    git -C "$dir" pull --ff-only origin "$branch"
  elif [[ -e "$dir" ]]; then
    fail "$dir existe pero no es un repositorio Git; muévelo o cambia su ruta."
  else
    printf 'Clonando %s...\n' "$label"
    mkdir -p "$(dirname "$dir")"
    git clone --branch "$branch" --single-branch "$url" "$dir" ||
      fail "No se pudo clonar $label ($url). Si el repo es privado, configura antes una clave SSH de GitHub."
  fi
}

printf '== Despliegue del servidor del Studio en PythonAnywhere ==\n\n'
clone_or_update "$REPO_URL" "$BRANCH" "$APP_DIR" "Studio (app + servidor)"
clone_or_update "$SERVER_REPO_URL" main "$FRAMEWORK_SERVER_DIR" "flet-box-server"
clone_or_update "$FRAMEWORK_REPO_URL" refactory "$FRAMEWORK_DIR" "framework flet-box"

if [[ ! -x "$VENV_DIR/bin/python" ]]; then
  command -v python3 >/dev/null || fail "python3 no está disponible."
  mkdir -p "$(dirname "$VENV_DIR")"
  python3 -m venv "$VENV_DIR" ||
    fail "No se pudo crear el virtualenv. Comprueba que venv esté disponible para tu versión de Python (se recomienda 3.12)."
fi

printf '\nInstalando dependencias...\n'
"$VENV_DIR/bin/python" -m pip install --upgrade pip
"$VENV_DIR/bin/python" -m pip install -r "$SERVER_DIR/requirements.txt"

printf '\nComprobando sintaxis...\n'
(cd "$SERVER_DIR" && "$VENV_DIR/bin/python" -m py_compile app.py pythonanywhere.py)

if ! command -v pa >/dev/null 2>&1; then
  printf '\nInstalando la herramienta oficial de PythonAnywhere (pa)...\n'
  "$VENV_DIR/bin/python" -m pip install --upgrade pythonanywhere
  export PATH="$VENV_DIR/bin:$PATH"
fi
command -v pa >/dev/null || fail "No se encontró el comando pa tras instalar pythonanywhere."

while true; do
  read -r -p "Dominio de la API (ej. usuario.pythonanywhere.com): " domain
  if [[ "$domain" =~ ^[A-Za-z0-9.-]+$ && "$domain" == *.* ]]; then
    break
  fi
  printf 'Dominio no válido.\n' >&2
done

while true; do
  read -r -p "Origen(es) HTTPS de la SPA, separados por coma [https://kuko53348.github.io]: " cors_origins
  cors_origins="${cors_origins:-https://kuko53348.github.io}"
  if [[ "$cors_origins" == https://* && "$cors_origins" != *$'\n'* ]]; then
    break
  fi
  printf 'Indica al menos un origen que comience con https://.\n' >&2
done

printf '\nGuardando configuración privada en %s...\n' "$ENV_FILE"
umask 077
export FLETBOX_INSTALL_ENV_FILE="$ENV_FILE"
export FLETBOX_INSTALL_CORS_ORIGINS="$cors_origins"
export FLETBOX_INSTALL_FRAMEWORK_ROOT="$FRAMEWORK_DIR"
"$VENV_DIR/bin/python" <<'PY'
import os
from dotenv import set_key

env_file = os.environ["FLETBOX_INSTALL_ENV_FILE"]
settings = {
    "CORS_ORIGINS": os.environ["FLETBOX_INSTALL_CORS_ORIGINS"],
    "FLETBOX_FRAMEWORK_ROOT": os.environ["FLETBOX_INSTALL_FRAMEWORK_ROOT"],
}
for key, value in settings.items():
    set_key(env_file, key, value, quote_mode="always")
os.chmod(env_file, 0o600)
PY
unset FLETBOX_INSTALL_ENV_FILE FLETBOX_INSTALL_CORS_ORIGINS FLETBOX_INSTALL_FRAMEWORK_ROOT

uvicorn_command="$VENV_DIR/bin/uvicorn --app-dir $SERVER_DIR --uds \${DOMAIN_SOCKET} pythonanywhere:app"
if site_info="$(pa website get --domain "$domain" 2>/dev/null)"; then
  if [[ "$site_info" != *"$SERVER_DIR"* || "$site_info" != *"$VENV_DIR"* || "$site_info" != *"pythonanywhere:app"* ]]; then
    fail "Ya existe un sitio en $domain con otro comando/ruta. No lo borraré ni reemplazaré; revisa 'pa website get --domain $domain' antes de cambiarlo."
  fi
  printf '\nEl sitio existe; solicitando recarga...\n'
  pa website reload --domain "$domain"
else
  printf '\nCreando el sitio ASGI...\n'
  pa website create --domain "$domain" --command "$uvicorn_command"
fi

printf '\nComprobando https://%s/api/health ...\n' "$domain"
healthy=0
for attempt in {1..12}; do
  if health_response="$(curl --silent --fail "https://$domain/api/health")" &&
    [[ "$health_response" == *'"ok":true'* ]]; then
    printf '%s\n' "$health_response"
    healthy=1
    break
  fi
  sleep 5
done

if [[ "$healthy" -ne 1 ]]; then
  printf 'El sitio se instaló, pero no respondió a la comprobación. Revisa los logs de PythonAnywhere (pestaña Web).\n' >&2
  exit 1
fi

printf '\nInstalación completada.\n'
printf 'API: https://%s\nStudio (misma URL): https://%s/\n' "$domain" "$domain"
printf 'Para actualizar: vuelve a ejecutar este script (clona/actualiza repos, reinstala y recarga).\n'
