# Proyectos en disco (flet-box-UI-server)

El Studio ya no es «solo memoria». La app mantiene una copia de trabajo en
RamStore (`builder.projects`, `builder.activeProject`, `builder.canvas`) y la
sincroniza con un servidor aparte construido con **`flet-box-server`**.

## Dónde vive

- Servidor: `~/Desktop/web UI widget/flet-box-UI-server`
- Paquete: `flet-box-server` enlazado desde `~/Desktop/framework/flet-box-server`
- Proyectos: `flet-box-UI-server/projects/<id>/`
  - `project.json`: proyecto completo, screens y canvas serializados.
  - `screens/<screenId>-<slug>.js`: módulo ESM generado para cada pantalla.
  - `projects/index.json`: orden de proyectos y proyecto activo.

## Arrancar

```bash
cd ~/Desktop/web\ UI\ widget/flet-box-UI-server
npm run dev
# http://127.0.0.1:8787
```

El servidor sirve la SPA desde `../flet-box-UI`, así que las rutas como `/home`
también funcionan con recarga directa. Expone:

- `GET /api/state` → `{ activeProject, projects }`
- `PUT /api/state` → guarda `project.json` y los módulos `screens/*.js`
- `GET /api/health` y `GET /docs` (documentación generada por flet-box-server)

`cleanInput` está en `false` en `runServer`: el sanitizador del framework quita
llaves, paréntesis y comillas, y destruiría el código JS que viaja en el PUT.

## Cómo se usa desde la app

- `hydrate()` se llama al arrancar `app.js`; lee `/api/state` y carga el proyecto
  activo. Si no hay servidor, la app sigue en memoria con los proyectos por
  defecto (`Mi app`: Home/About/Profile).
- Un subscribe en `src/database/projects/index.js` agrupa los cambios de
  proyecto, screen activo y lienzo en un único `PUT /api/state` (debounce 250 ms).
- `src/database/projects/serialize.js` convierte cada screen en un módulo:
  `import { ... } from 'flet-box'` y `export default () => Column({ children })`.
  Respeta `child`/`children` según `CHILD_TYPES`/`CHILDREN_TYPES` de
  `widgetPreview.js`, y vuelve a escribir los tokens `colors.*`.
- El botón «Ver código» del AppBar abre `CodeModal.js`, que muestra
  `getScreenCode()` con **`CodeViewer`** (`code`, `title`, `showLineNumbers`).
  El modal se cierra al salir de la ruta.
- «Screens» sigue siendo un modal (`ScreenManagerModal.js`); al abrir un screen
  se cierra y se navega al lienzo.

## Marketplace

La ruta `/marketplace` es una pantalla aparte, accesible desde el icono
`storefront` del AppBar y desde un botón en `RootScreen`. Publica el widget
seleccionado (o el screen activo) con el mismo serializador que `CodeViewer`, y
guarda el resultado en `flet-box-UI-server/components/`:

- `components/index.json`: metadatos, `tree` y contador de `downloads`.
- `components/<id>.js`: módulo ESM con el código copiable.

Cada tarjeta permite **Visualizar** (`renderNodeWidget` dentro de un modal),
**Copiar** (`clipboard.copy` + `POST .../copy`), **Ver código** (`CodeViewer` en
un modal único) y **Usar** (inyecta el árbol en `builder.canvas` y vuelve a
`/home`). El cliente usa `httpGet`/`httpPost`/
`httpDelete` de flet-box; sin servidor caen dos componentes de ejemplo.

## RAG

El corpus trae la documentación general en `docs/server/START_HERE.md` y
`docs/server/api.md`. Las tres particularidades que descubrimos al cablear el
Studio se añadieron a `rag/verified/discrepancias_verificadas.md` y se
reindexaron: el body se reparte en el contexto del handler (no hay `body`
suelto), `cleanInput: false` para no corromper el código JS generado, y un
handler `(req, res)` asíncrono debe devolver su promesa para evitar
`ERR_HTTP_HEADERS_SENT`. `rag_verify` queda en verde.

## Verificación

- `flet-box verify` en la app: 0 errores.
- CDP en `:8787`: crear proyecto/screen, soltar un widget, abrir CodeViewer y
  recargar conserva proyecto, screen activo y canvas. `ERRORS []`.
- Los `projects/*/screens/*.js` generados pasan `node --check`.
- CDP en `/marketplace`: publicar, ver código, copiar (contador +1), usar en
  lienzo (vuelve a `/home` y añade el nodo) y limpiar. `ERRORS []`.
