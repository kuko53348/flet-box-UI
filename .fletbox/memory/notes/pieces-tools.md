---
name: pieces-tools
description: Pantalla Herramientas (/pieces) - catalogo de piezas prefabricadas por categoria
metadata:
  type: project
priority: medium
---

# Herramientas (/pieces)

Pantalla del Studio que muestra **todo lo que FletBox ya trae hecho**, agrupado
por categoría. Es la semilla de la biblioteca de componentes: el catálogo del
marketplace, pero local y siempre disponible.

- Ruta: `/pieces` (`src/screens/PiecesScreen.js`), sin chrome de la app.
- Entrada: speed-dial del FAB de Home, acción **Herramientas** (`build`).
- Datos: `src/database/pieces/index.js` — 46 piezas, 8 categorías:
  Chrome (8), Bloques (4), Layout (8), Contenido (6), Entradas (9),
  Feedback (4), Datos (4), Media (3).

## Cómo está armada una pieza

Cada pieza es **un nodo del lienzo**, no código copiado:

```js
{ id, name, hint, icon, category, node: { name, type, props, children } }
```

- La vista previa es real: `renderNodeWidget(piece.node)`.
- "Usar" la suelta con `addComponentToCanvas(piece.node)` y vuelve a `/home`.
- "Código" abre el modal del marketplace con `nodeModule(piece.node)`.
  Lo que se ve, lo que se suelta y el código son el mismo árbol.
- El lienzo regenera los ids al soltar (`cloneTree`), así que una pieza se
  puede insertar muchas veces.

## Chrome

Las piezas de chrome (AppBar, navbar, FAB, Drawer, Tabs) van marcadas y lo
dicen en la tarjeta: en la app exportada eso **se enciende por pantalla**, no se
mete en el cuerpo de la screen. El Drawer no es insertable (`insertable: false`)
porque se monta en `document.body`; su tarjeta muestra un mock y el código real
(`Drawer({ body: [DrawerItem...] })`).

## Reglas que respeta

- Solo widgets y props verificados (`npx flet-box check` limpio).
- Escala de spacing/tipo/radio de la app (`npm run ui` sin hallazgos en estos
  archivos).
- Colores solo con tokens: ninguna pieza imprime hex.
