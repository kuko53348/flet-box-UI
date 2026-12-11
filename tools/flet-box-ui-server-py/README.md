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

1. **Clona los repos** en tu cuenta (consola *Bash* de PythonAnywhere):

   ```bash
   cd ~
   git clone https://github.com/kuko53348/flet-box-UI.git
   mkdir -p framework
   git clone https://github.com/kuko53348/flet-box-server.git framework/flet-box-server
   git clone https://github.com/kuko53348/flet-box.git framework/flet-box
   ```

2. **Entorno virtual** e instala dependencias:

   ```bash
   mkvirtualenv --python=python3.12 fletbox
   pip install -r ~/flet-box-UI/tools/flet-box-ui-server-py/requirements.txt
   ```

3. **Web app** (pestaña *Web* → *Add a new web app*):
   - Dominio: el que te dé PythonAnywhere (`<tu-usuario>.pythonanywhere.com`).
   - Framework: **Manual configuration**, Python **3.12**.
   - **Virtualenv**: `/home/<tu-usuario>/.virtualenvs/fletbox`
   - **Source directory**: `/home/<tu-usuario>/flet-box-UI/flet-box-ui-server-py`
   - **WSGI configuration file**: edítalo y déjalo así:

     ```python
     import sys
     path = '/home/<tu-usuario>/flet-box-UI/tools/flet-box-ui-server-py'
     if path not in sys.path:
         sys.path.insert(0, path)
     from wsgi import application
     ```

4. **Reload** en la pestaña Web. Tu Studio queda en
   `https://<tu-usuario>.pythonanywhere.com/` con la API funcionando;
   los datos (`projects/`, `components/`, `templates/`) persisten en tu
   carpeta home entre recargas.

Notas:
- El plan gratuito permite **una** web app y se duerme tras un rato sin
  visitas (la primera petición después de despertar tarda unos segundos).
- Para actualizar: `git pull` en cada repo clonado y *Reload* en la
  pestaña Web.
- `/api/export-scaffold` necesita Node.js para llamar al CLI del
  framework (`framework/flet-box/bin/cli.js`); si Node no está
  disponible en el entorno, ese endpoint devuelve `{"error": ...}` y el
  resto del servidor funciona igual.
