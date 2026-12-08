# Plan CRUD por widget: del drawer al lienzo

**What:** every catalog widget gets four checks — **C**rear (tile in the
drawer, drops on canvas), **R**ead (canvas shows its real content),
**U**pdate (content edited in inspector or by dragging inside it),
**D**elete (widget removed from canvas/layers; list items removed from
their editors). ✅ done, ◐ partial (see note), ☐ missing.
**Why:** the audits showed content editing was the broken axis — widgets
dropped fine but their data often could not be added/changed/deleted.
**How to apply:** work the ☐/◐ rows first (Stepper U, Inspector slot,
then the ◐ notes); tick a cell only after the app `verify` passes, in
the same commit as the fix. Created 2026-12-08 after blocks 1–5.
The data CRUD of every widget lives in the inspector's **Datos** card
(right panel, first after Frecuentes): list/data props and main content
scalars are routed there regardless of their descriptor group.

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
| SnackBar | C✅ R◐ U◐ D✅ | es un controlador, no un elemento: presencia en lienzo limitada |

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
| AppBar | C✅ R✅ U◐ D✅ | chrome completo; como nodo genérico: título y `leading` por arrastre |
| Drawer | C✅ R✅ U◐ D✅ | chrome completo; como nodo genérico sin editor de cabecera/cuerpo |
| BottomNav | C✅ R✅ U◐ D✅ | chrome completo; como nodo genérico sin editor de ítems |
| Tabs | C✅ R✅ U✅ D✅ | etiquetas ↔ paneles sincronizados |
| Sidebar | C✅ R✅ U✅ D✅ | hijos por arrastre |
| NavigationRail | C✅ R✅ U✅ D✅ | `items` como lista |
| DrawerItem | C✅ R✅ U✅ D✅ | ruta como texto fuera del chrome |
| Menu | C✅ R✅ U◐ D✅ | `items` como lista; el `onPress` por ítem no es editable |

## Media

| Widget | CRUD | Nota |
|---|---|---|
| Audio | C✅ R✅ U✅ D✅ | `src` con galería |
| Video | C✅ R✅ U✅ D✅ | `src`/`poster` con galería |
| CodeViewer | C✅ R✅ U✅ D✅ | código multilínea |
| CodeEditor | C✅ R✅ U✅ D✅ | código multilínea |
| Carousel | C✅ R✅ U✅ D✅ | slides = widgets arrastrados dentro |
| Maps | C✅ R✅ U◐ D✅ | marcadores como lista; el centro es texto libre |
| QRCode | C✅ R✅ U✅ D✅ | |
| InstallButton | C✅ R✅ U✅ D✅ | |
| BlurContainer | C✅ R✅ U✅ D✅ | hijos por arrastre |
| AnimatedBox | C✅ R✅ U✅ D✅ | hijo por arrastre |
| AnimatedText | C✅ R✅ U✅ D✅ | hijo (Text) por arrastre |
| ParallaxBox | C✅ R✅ U✅ D✅ | hijo por arrastre |

## Feedback & Overlays

| Widget | CRUD | Nota |
|---|---|---|
| Modal | C✅ R✅ U◐ D✅ | contenido/título por arrastre e inspector; `actions` sin editor |
| BottomSheet | C✅ R✅ U◐ D✅ | idem Modal |
| AlertDialog | C✅ R◐ U✅ D✅ | título/mensaje/botones sí; en lienzo es controlador |
| Tooltip | C✅ R✅ U✅ D✅ | texto e hijo |
| ProgressBar | C✅ R✅ U✅ D✅ | |
| Skeleton | C✅ R✅ U✅ D✅ | variante/animación como opciones |

## Advanced

| Widget | CRUD | Nota |
|---|---|---|
| Accordion | C✅ R✅ U✅ D✅ | título en inspector, cuerpo por arrastre |
| Inspector | C✅ R✅ U☐ D✅ | **falta**: el slot `widget` no tiene vía de edición (herramienta de depuración) |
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

- ✅ CRUD completo: **61** de 74 piezas.
- ◐ Parcial (funciona, con una limitación apuntada): **12** — Chip, FAB, SnackBar, TreeView, AppBar, Drawer, BottomNav, Menu, Maps, Modal, BottomSheet, AlertDialog.
- ☐ Falta un eje: **1** — Inspector (Update: slot `widget` sin vía; herramienta de depuración).
