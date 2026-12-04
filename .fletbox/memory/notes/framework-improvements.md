# Mejoras del framework (npm link)

El paquete `flet-box` está enlazado con `npm link` a
`~/Desktop/framework/flet-box`. Los cambios se hacen en esa fuente y se ven en
la app sin reinstalar: `node_modules/flet-box` es un symlink al paquete local.

Cambios compatibles hacia atrás aplicados al framework:

1. **Estado sin trampa `valueOf()`**
   - `useState(key, initial)` sigue devolviendo `[valor, setter, subscribe]`, pero
     la tupla y el valor reactivo exponen un getter público `.value`.
   - `getState(key)` se exporta desde `flet-box` como alias explícito de `getRam`.
   - `Object.keys(tupla)` sigue siendo `['0', '1', '2']`: los getters no son
     enumerables, así que destructurar y propagar no cambia.

2. **Rutas dinámicas**
   - `registerRoute(path, component)` registra/reemplaza rutas en runtime y
     devuelve una función para desregistrarlas.
   - `unregisterRoute(path)` y `getRoutes()` completan la API. Son útiles para
     creadores de apps: un screen puede tener su propia ruta real.

3. **Drag & drop anidado**
   - `DroppBox` consume el evento en la zona más interna por defecto
     (`stopPropagation: true`); `false` recupera el burbujeo anterior.
   - `DraggBox` hace configurable el ghost de arrastre:
     `dragTransform` (default `"none"`), `dragBackground` (default
     `"transparent"`), `dragOpacity`, `dragBorderWidth`, `dragBorderStyle`,
     `dragBorderRadius`, `dragOffsetX` y `dragOffsetY`. Ya no hace falta parchear
     `node_modules` para quitar rotación ni fondo.

4. **`BottomNavigation` con pestañas de acción**
   - `route: null` crea una pestaña que solo ejecuta `onPress`: no navega y no
     le roba el resaltado a la ruta activa. La barra inferior del Studio usa
     esto para «Screen» y «Screens» (ambos abren modales).

5. **`Input`**
   - `onValueChange` es alias de `onChange`, para nombrar igual el manejador en
     todos los controles de formulario.

6. **`Modal` con scrim blur**
    - Nuevo prop `backdropFilter` (string CSS, ej. `"blur(8px)"`, default
      `"blur(8px)"`) en `Modal` y en el overlay interno. El engine ya ruta
      `backdropFilter` → `backdrop-filter` (con `-webkit-` para Safari 18+); el
      overlay lo consume como prop, no con asignación post-hoc.
    - El CodeModal del Studio lo usa por defecto: al abrir «Código» el scrim se
      ve con blur, leyendo lo que hay detrás (AppBar, canvas, pantallas).
    - Contratos actualizados: `src/index.d.ts`, `docs/widget/Modal.md`,
      `api.json`/`cheatsheet` (`flet-box check-api --emit-api`).

Contratos actualizados: `src/index.d.ts`, páginas de docs de `DraggBox`,
`DroppBox` e `Input`, `api.json`/`cheatsheet`, snippets (los cuatro exports
nuevos están cubiertos), contador de helpers (123 → 124) y baseline del bundle.

Verificación: `npm test` del framework sale 0; `flet-box verify` de la app da
0 errores; prueba CDP confirma `.value`/`getState`, rutas dinámicas, pestaña de
acción y el aislamiento de lienzos entre screens.
