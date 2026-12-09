# Plan CRUD por widget: del drawer al lienzo

**What:** every catalog widget gets four checks — **C**rear (tile in the
drawer, drops on canvas), **R**ead (canvas shows its real content),
**U**pdate (content edited in inspector or by dragging inside it),
**D**elete (widget removed from canvas/layers; list items removed from
their editors). ✅ done, ◐ partial (see note), ☐ missing.
**Why:** the audits showed content editing was the broken axis — widgets
dropped fine but their data often could not be added/changed/deleted.
**How to apply:** work the ◐ rows first (Chip `onDelete`, FAB/Menu
per-item `onPress`, TreeView nested nodes, SnackBar representative);
tick a cell only after the app `verify` passes, in the same commit as
the fix. Created 2026-12-08 after blocks 1–5.
The data CRUD of every widget lives in the inspector's **Datos** card
(right panel, first after Frecuentes): list/data props and main content
scalars are routed there regardless of their descriptor group.
Node props never hold live DOM elements (`basePropsFor(name, {forNode:true})`
strips them at creation; the renderer re-supplies base elements and
restores them when persisted `{}` placeholders arrive) — elements in props
break JSON saves with circular references and render back as empty slots.
Widgets whose content is structured (Carousel, Tabs, Stepper, Accordion,
Modal, BottomSheet, Drawer, Inspector, ListTile, Card/Container…) also get
a **content canvas**: the Datos card opens a blank canvas holding only that
widget's children (`builder.contentTarget`), so a slide or a dialog body is
edited full size instead of inside a tiny nested frame. Dropping a new
widget straight onto one of the "complex" ones opens that canvas
automatically with the widget already inside; the floating **Listo** bar
(closing the editor) returns to the screen with the parent selected, the
catalog inserts into the isolated widget while it is open, and the canvas
clear action empties only the slot.
A new screen's canvas layout defaults to `flex-start`/`flex-start`
(top-left, never centered) in `defaultScreenLayout` and in both export
roots; the screen inspector (`SCREEN_PROP_NAMES`) shows the Column surface
props by default — background/image, borders, radius, opacity, overflow —
and the Distribución card is open by default, so nothing needs a search
before it is visible.
Navigation pieces (AppBar, Drawer, BottomNav, Tabs, Sidebar,
NavigationRail, DrawerItem, Menu) are no longer in the left catalog:
they are created/listed/removed from the right drawer's **Navegación**
tab (`NavigationEditor`), and clicking one on canvas or in Capas opens
that tab; content editing still happens in Propiedades → Datos.

## Basic

| Widget | CRUD | Nota |
|---|---|---|
| Text | C✅ R✅ U✅ D✅ | texto con botón Variables; doble clic enfoca el campo |
| Image | C✅ R✅ U✅ D✅ | galería de imágenes en `src` |
| Avatar | C✅ R✅ U✅ D✅ | |
| Badge | C✅ R✅ U✅ D✅ | `value` en inspector; hijo por arrastre |
| Box (Container) | C✅ R✅ U✅ D✅ | alias de Container |
| Divider | C✅ R✅ U✅ D✅ | sin contenido propio |
| Icon | C✅ R✅ U✅ D✅ | nombre como texto libre con ayuda |

## Layout

| Widget | CRUD | Nota |
|---|---|---|
| Column | C✅ R✅ U✅ D✅ | hijos por arrastre; Repeat para listas |
| Row | C✅ R✅ U✅ D✅ | |
| Stack | C✅ R✅ U✅ D✅ | hijos con posición libre |
| Container | C✅ R✅ U✅ D✅ | |
| Card | C✅ R✅ U✅ D✅ | |
| GridView | C✅ R✅ U✅ D✅ | hijos por arrastre o `data` con filas de texto en preview |
| DraggBox | C✅ R✅ U✅ D✅ | payload como texto en inspector |
| DroppBox | C✅ R✅ U✅ D✅ | |

## Form Controls

| Widget | CRUD | Nota |
|---|---|---|
| Input | C✅ R✅ U✅ D✅ | error sí/no o texto según su tipo |
| Checkbox | C✅ R✅ U✅ D✅ | label/checked/disabled vivos |
| Radio | C✅ R✅ U✅ D✅ | grupo por `name` |
| Switch | C✅ R✅ U✅ D✅ | |
| Dropdown | C✅ R✅ U✅ D✅ | `options` como lista de filas |
| Slider | C✅ R✅ U✅ D✅ | `marks` como lista |
| Chip | C✅ R✅ U◐ D✅ | `onDelete` solo vía pantalla de Eventos |
| ButtonGroup | C✅ R✅ U✅ D✅ | `items` como lista |
| Stepper | C✅ R✅ U✅ D✅ | `steps` como lista (etiqueta/descripción/icono); el contenido son hijos del lienzo, sincronizados por índice |

## Display

| Widget | CRUD | Nota |
|---|---|---|
| Button | C✅ R✅ U✅ D✅ | texto/iconos/variante vivos |
| FAB | C✅ R✅ U◐ D✅ | acciones como lista; el `onPress` por acción no es editable |
| Rating | C✅ R✅ U✅ D✅ | `max` reconstruye las estrellas |
| SnackBar | C✅ R◐ U◐ D✅ | controlador: el lienzo muestra un representante con su `message`; los callbacks van por Eventos |

## Data

| Widget | CRUD | Nota |
|---|---|---|
| ListView | C✅ R✅ U✅ D✅ | `data` como filas; filas ricas vía Column+Repeat |
| DataTable | C✅ R✅ U✅ D✅ | rejilla de columnas/filas + token de dataset |
| Pagination | C✅ R✅ U✅ D✅ | números en inspector |
| TreeView | C✅ R✅ U◐ D✅ | `nodes` como lista; hijos anidados vía mini-JSON |
| KanbanBoard | C✅ R✅ U✅ D✅ | `columns` como lista |
| ListTile | C✅ R✅ U✅ D✅ | textos en inspector; laterales arrastrando |
| Chart | C✅ R✅ U✅ D✅ | `data`/`labels`/`series` como listas |
| Sparkline | C✅ R✅ U✅ D✅ | números por fila |
| MiniBars | C✅ R✅ U✅ D✅ | números por fila |
| Gauge | C✅ R✅ U✅ D✅ | |
| Rings | C✅ R✅ U✅ D✅ | `data` como lista |

## Navigation

| Widget | CRUD | Nota |
|---|---|---|
| AppBar | C✅ R✅ U✅ D✅ | como nodo genérico: título, `leading` por arrastre y `rightActions` como lista en Datos |
| Drawer | C✅ R✅ U✅ D✅ | cuerpo por arrastre (slot `body`); cabecera/pie en el editor de chrome |
| BottomNav | C✅ R✅ U✅ D✅ | `items` como lista en Datos (o en el editor de chrome) |
| Tabs | C✅ R✅ U✅ D✅ | etiquetas ↔ paneles sincronizados |
| Sidebar | C✅ R✅ U✅ D✅ | hijos por arrastre |
| NavigationRail | C✅ R✅ U✅ D✅ | `items` como lista |
| DrawerItem | C✅ R✅ U✅ D✅ | ruta como texto fuera del chrome |
| Menu | C✅ R✅ U◐ D✅ | `items` como lista; el `onPress` por ítem no es editable |

## Media

| Widget | CRUD | Nota |
|---|---|---|
| Audio | C✅ R✅ U✅ D✅ | cae con MP3 de internet por defecto (SoundHelix); `src` como enlace editable |
| Video | C✅ R✅ U✅ D✅ | cae con YouTube por defecto (`youtu.be/NWoesrlpb34`); `src` como enlace editable (archivo o YouTube), `poster` con galería |
| CodeViewer | C✅ R✅ U✅ D✅ | código multilínea |
| CodeEditor | C✅ R✅ U✅ D✅ | código multilínea |
| Carousel | C✅ R✅ U✅ D✅ | slides = widgets arrastrados dentro |
| Maps | C✅ R✅ U✅ D✅ | marcadores como lista; el centro con editor lat/lng (conserva forma array/objeto) |
| QRCode | C✅ R✅ U✅ D✅ | |
| InstallButton | C✅ R✅ U✅ D✅ | oculto por diseño hasta que el navegador ofrece instalar: representante visible en el lienzo; `color` editable |
| BlurContainer | C✅ R✅ U✅ D✅ | hijos por arrastre |
| AnimatedBox | C✅ R✅ U✅ D✅ | hijo por arrastre |
| AnimatedText | C✅ R✅ U✅ D✅ | hijo (Text) por arrastre |
| ParallaxBox | C✅ R✅ U✅ D✅ | hijo por arrastre |

## Feedback & Overlays

| Widget | CRUD | Nota |
|---|---|---|
| Modal | C✅ R✅ U✅ D✅ | oculto por defecto en preview/export: lo abre una acción `openOverlay` (botón → Eventos → Mostrar ventana); en edición, representante para arrastrar contenido (1er hijo) y botones de pie (resto = `actions`) |
| BottomSheet | C✅ R✅ U✅ D✅ | idem Modal (con su tirador en el representante de edición) |
| AlertDialog | C✅ R✅ U✅ D✅ | título/mensaje/botones en inspector; representante estático fiel en lienzo (el controlador real va en el export) |
| Tooltip | C✅ R✅ U✅ D✅ | texto e hijo |
| ProgressBar | C✅ R✅ U✅ D✅ | |
| Skeleton | C✅ R✅ U✅ D✅ | variante/animación como opciones |

## Advanced

| Widget | CRUD | Nota |
|---|---|---|
| Accordion | C✅ R✅ U✅ D✅ | título en inspector, cuerpo por arrastre |
| Inspector | C✅ R✅ U✅ D✅ | el widget inspeccionado es su hijo en el lienzo (slot `widget`) |
| ThemePicker | C✅ R✅ U✅ D✅ | `accents` como lista |
| ThemeToggle | C✅ R✅ U✅ D✅ | |
| CircularBar | C✅ R✅ U✅ D✅ | valor/etiqueta/subtítulo |
| CircularChart | C✅ R✅ U✅ D✅ | `data` como lista |
| Markdown | C✅ R✅ U✅ D✅ | texto multilínea |

## Ads

| Widget | CRUD | Nota |
|---|---|---|
| AdMob | C✅ R✅ U✅ D✅ | ids como texto |
| AdSense | C✅ R✅ U✅ D✅ | cliente/slot/formato como texto |

## Fuera del drawer por diseño

- **Scaffold / AdaptiveScaffold**: son el shell de la app; el chrome se edita desde NavigationEditor, no como nodo.
- **ThemeProvider**: concepto de shell (el tema vive en `database/themes.js` y el chrome), no una pieza de lienzo.
- **TextInputValidator**: no es un widget (utilidad de validación); retirado del catálogo.

## Resumen

- ✅ CRUD completo: **69** de 74 piezas.
- ◐ Parcial (funciona, con una limitación apuntada): **5** — Chip, FAB, SnackBar, TreeView, Menu.
- ☐ Falta un eje: **0**.
