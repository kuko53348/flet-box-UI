# flet-box-ui-server-py — el servidor del Studio en FastAPI

Espejo fiel de `../flet-box-ui-server/server.js` (Node): mismas rutas
(`/api/health`, `/api/state`, `/api/export-scaffold`, `/api/components*`,
`/api/templates*`, `/docs`) y el mismo formato de datos en disco
(`projects/`, `components/`, `templates/` junto a esta carpeta), para que
el Studio funcione igual contra cualquiera de los dos servidores.

## En local

```bash
cd tools/flet-box-ui-server-py
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --port 8787
```

Abre http://127.0.0.1:8787/ — sirve la SPA de `../flet-box-UI` y la API.
Si quieres compartir los datos con el servidor Node, sustituye las
carpetas `projects/`, `components/` y `templates/` por enlaces simbólicos
a las suyas; el formato en disco es idéntico.

Variables de entorno opcionales:
- `FLETBOX_APP_ROOT`: carpeta de la app (por defecto sedetecta sola:
  `../flet-box-UI` junto a este servidor, o la carpeta padre si el
  servidor vive dentro del repo).
- `FLETBOX_FRAMEWORK_ROOT`: checkout del framework para
  `/api/export-scaffold` (por defecto `../../framework/flet-box`).

## En PythonAnywhere (gratis)

La vía rápida es el script de despliegue (mismo patrón que usa la API de
Gasco: uvicorn por socket Unix vía `pa website create`):

1. Desde la pestaña **Files** de PythonAnywhere, sube
   `deploy_pythonanywhere.sh` a tu directorio home. Después, en una
   consola **Bash**:

   ```bash
   chmod 700 ~/deploy_pythonanywhere.sh
   bash ~/deploy_pythonanywhere.sh
   ```

   El script clona/actualiza los tres repos con el layout local
   (`~/flet-box-UI`, `~/framework/flet-box-server`, `~/framework/flet-box`),
   crea el virtualenv e instala dependencias, guarda `.env` privado
   (600) con `CORS_ORIGINS` (por defecto `https://kuko53348.github.io`)
   y `FLETBOX_FRAMEWORK_ROOT`, crea o recarga el sitio ASGI con
   `uvicorn --uds ${DOMAIN_SOCKET} pythonanywhere:app` y comprueba
   `/api/health` al final. Te preguntará el dominio (p. ej.
   `tu-usuario.pythonanywhere.com`) y el origen HTTPS de la SPA.
   Opcionales: `FLETBOX_REPO_URL`, `FLETBOX_FRAMEWORK_URL`,
   `FLETBOX_SERVER_URL`, `FLETBOX_BRANCH`, `FLETBOX_APP_DIR`,
   `FLETBOX_VENV_DIR`.

2. Tu Studio queda en `https://<tu-usuario>.pythonanywhere.com/` con la
   API funcionando; los datos (`projects/`, `components/`,
   `templates/`) persisten en tu carpeta home entre recargas.

Notas:
- El plan gratuito permite **una** web app y se duerme tras un rato sin
  visitas (la primera petición después de despertar tarda unos segundos).
- Para actualizar: vuelve a ejecutar el script (clona/actualiza,
  reinstala y recarga) o haz `git pull` en cada repo y *Reload* en la
  pestaña Web.
- `/api/export-scaffold` necesita Node.js para llamar al CLI del
  framework (`framework/flet-box/bin/cli.js`); si Node no está
  disponible en el entorno, ese endpoint devuelve `{"error": ...}` y el
  resto del servidor funciona igual.
- La función ASGI de PythonAnywhere es experimental según su
  documentación; si tu cuenta no la tiene habilitada, el script te lo
  dirá al crear el sitio y habrá que usar la vía WSGI manual.
