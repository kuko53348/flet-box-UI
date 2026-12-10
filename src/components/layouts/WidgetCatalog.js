// components/layouts/WidgetCatalog.js
import { Accordion, Button, Container, DraggBox, Column, Row, Text, Icon, colors, useState } from 'flet-box';
import { appendNode, createNode, findNode } from '../../database/widgetPreview.js';
import { recordUndo } from '../../database/projects/history.js';
import { setContentTarget } from '../../database/projects/index.js';
import { rememberInspector, restoreInspector } from './inspectorScroll.js';
import { openProjectComponentsModal } from './ProjectComponentsModal.js';

// WidgetCatalog muestra los widgets disponibles en el framework FletBox,
// organizados en 9 familias con sus íconos y nombre. Cada familia es una fila
// de `Row({wrap:true,gap:8})` con tiles 64×64 bordeados. El catálogo se usa
// tanto en el drawer izquierdo (móvil) como en el SidePanel (escritorio).
//
// La navegación NO vive aquí: AppBar, BottomNav, Drawer, Tabs, Sidebar,
// NavigationRail, DrawerItem y Menu se crean y gestionan desde el tab
// Navegación del drawer derecho (NavigationEditor), que se especializa en
// chrome y piezas de navegación. El resto suma 66 tiles.
// Los íconos vienen de Material Symbols (nombre exacto según la fuente).
// Si algún nombre no aparece como glifo, se ignora silenciosamente: la etiqueta
// con el nombre del widget siempre queda visible.

const FAMILIES = [
  {
    title: 'Basic',
    // Widgets fundamentales: entrada, display, elemento simple
    items: [
      { icon: 'text_fields', label: 'Text' },
      { icon: 'image', label: 'Image' },
      { icon: 'account_circle', label: 'Avatar' },
      { icon: 'badge', label: 'Badge' },
      { icon: 'crop_square', label: 'Box' },
      { icon: 'horizontal_rule', label: 'Divider' },
      { icon: 'widgets', label: 'Icon' },
    ]
  },
  {
    title: 'Layout',
    // Disposición y contenedores
    items: [
      { icon: 'view_stream', label: 'Column' },
      { icon: 'view_column', label: 'Row' },
      { icon: 'layers', label: 'Stack' },
      { icon: 'crop_square', label: 'Container' },
      { icon: 'view_agenda', label: 'Card' },
      { icon: 'grid_view', label: 'GridView' },
      { icon: 'open_with', label: 'DraggBox' },
      { icon: 'file_download', label: 'DroppBox' },
    ]
  },
  {
    title: 'Form Controls',
    // Entradas y controles de usuario
    items: [
      { icon: 'input', label: 'Input' },
      { icon: 'check_box', label: 'Checkbox' },
      { icon: 'radio', label: 'Radio' },
      { icon: 'toggle_on', label: 'Switch' },
      { icon: 'arrow_drop_down_circle', label: 'Dropdown' },
      { icon: 'tune', label: 'Slider' },
      { icon: 'label', label: 'Chip' },
      { icon: 'segment', label: 'ButtonGroup' },
      { icon: 'format_list_numbered', label: 'Stepper' },
    ]
  },
  {
    title: 'Display',
    // Superficies interactivas y de acción
    items: [
      { icon: 'smart_button', label: 'Button' },
      { icon: 'add_circle', label: 'FAB' },
      { icon: 'star', label: 'Rating' },
      { icon: 'notifications', label: 'SnackBar' },
    ]
  },
  {
    title: 'Data',
    // Listas, tablas y estructura de datos
    items: [
      { icon: 'list', label: 'ListView' },
      { icon: 'table_chart', label: 'DataTable' },
      { icon: 'last_page', label: 'Pagination' },
      { icon: 'account_tree', label: 'TreeView' },
      { icon: 'view_kanban', label: 'KanbanBoard' },
      { icon: 'list_alt', label: 'ListTile' },
      { icon: 'bar_chart', label: 'Chart' },
      { icon: 'show_chart', label: 'Sparkline' },
      { icon: 'equalizer', label: 'MiniBars' },
      { icon: 'speed', label: 'Gauge' },
      { icon: 'donut_small', label: 'Rings' },
    ]
  },
  {
    title: 'Media',
    // Audio, video, mapas y elementos rich
    items: [
      { icon: 'audiotrack', label: 'Audio' },
      { icon: 'video_library', label: 'Video' },
      { icon: 'code', label: 'CodeViewer' },
      { icon: 'terminal', label: 'CodeEditor' },
      { icon: 'view_carousel', label: 'Carousel' },
      { icon: 'map', label: 'Maps' },
      { icon: 'qr_code', label: 'QRCode' },
      { icon: 'download', label: 'InstallButton' },
      { icon: 'blur_on', label: 'BlurContainer' },
      { icon: 'animation', label: 'AnimatedBox' },
      { icon: 'abc', label: 'AnimatedText' },
      { icon: 'parallax', label: 'ParallaxBox' },
    ]
  },
  {
    title: 'Feedback & Overlays',
    // Diálogos, cargas y superficies temporales
    items: [
      { icon: 'open_in_full', label: 'Modal' },
      { icon: 'keyboard_arrow_up', label: 'BottomSheet' },
      { icon: 'error_outline', label: 'AlertDialog' },
      { icon: 'help_outline', label: 'Tooltip' },
      { icon: 'linear_scale', label: 'ProgressBar' },
      { icon: 'layers', label: 'Skeleton' },
    ]
  },
  {
    title: 'Advanced',
    // Utilidades, temas y visualizaciones circulares
    items: [
      { icon: 'expand_more', label: 'Accordion' },
      { icon: 'visibility', label: 'Inspector' },
      { icon: 'palette', label: 'ThemePicker' },
      { icon: 'dark_mode', label: 'ThemeToggle' },
      { icon: 'donut_large', label: 'CircularBar' },
      { icon: 'pie_chart', label: 'CircularChart' },
      { icon: 'article', label: 'Markdown' },
    ]
  },
  {
    title: 'Ads',
    // Monetización
    items: [
      { icon: 'ads_click', label: 'AdMob' },
      { icon: 'monetization_on', label: 'AdSense' },
    ]
  },
];

const WidgetTile = (item, onAdd, onDragState, family, onPick) => DraggBox({
  group: 'studio-widgets',
  data: { name: item.label, icon: item.icon, family: family || '' },
  // En táctil el tile agarra al mover (sin esperar el long-press) y no
  // cede el gesto al scroll del panel: al levantar, onPick cierra el
  // cajón y el lienzo queda a la vista para soltar.
  longPressMs: 0,
  touchAction: 'none',
  cloneOnDrag: true,
  opacity: 0.5,
  dragBorderColor: colors.primary,
  dragOverlayColor: colors.primaryBg,
  onDragStart: () => {
    rememberInspector();
    onDragState(true);
    restoreInspector();
    onPick();
  },
  onDragEnd: () => {
    rememberInspector();
    onDragState(false);
    restoreInspector();
  },
  child: Container({
    width: 80,
    height: 72,
    padding: 8,
    boxSizing: 'border-box',
    borderRadius: 12,
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.card,
    boxShadow: `0 2px 6px ${colors.shadow}`,
    cursor: 'pointer',
    onClick: () => {
      onAdd(item, family);
      onPick();
    },
    child: Column({
      gap: 4,
      alignItems: 'center',
      justifyContent: 'center',
      children: [
        Icon({ name: item.icon, size: 24, color: colors.textSecondary }),
        Text( /** @type {any} */ ({
          text: item.label,
          width: '100%',
          maxWidth: 64,
          lineClamp: 2,
          overflow: 'hidden',
          whiteSpace: 'normal',
          wordBreak: 'break-word',
          size: 12,
          color: colors.textSecondary,
          align: 'center'
        }))
      ]
    })
  })
});

// Grupos abiertos del catálogo, recordados por título: un repintado (tocar
// un widget del lienzo cambia la selección y reconstruye el drawer) no debe
// cerrarlo todo y dejar solo el primero abierto.
const openCatalogGroups = new Set(['Basic']);

export const WidgetCatalog = ({ onPick = () => {}, query = '' } = {}) => {
  const [, setItems] = useState('builder.canvas', []);
  const [, setSelected] = useState('builder.selected', null);
  const [, setDragging] = useState('builder.dragging', false);
  // En el editor de contenido la raíz del lienzo es el widget aislado: un
  // clic en una pieza del catálogo la agrega DENTRO de ese widget, no a la
  // pantalla.
  const [contentTarget] = useState('builder.contentTarget', '');
  const targetId = String(contentTarget.valueOf() || '');

  const addWidget = (item, family) => {
    const entry = createNode({ name: item.label, icon: item.icon, family: family || '' });
    setItems((previous) => {
      const current = /** @type {any[]} */ (previous || []);
      recordUndo(current);
      if (targetId && findNode(current, targetId)) {
        return appendNode(current, targetId, entry);
      }
      return [...current, entry];
    });
    setSelected(entry.id);
    // Un overlay recién creado no se ve en el lienzo: el modal/hoja abre su
    // lienzo de contenido y el aviso/mensaje su inspector (mismo gesto que
    // soltarlo arrastrando, en HomeScreen.addWidget).
    if (entry.type === 'Modal' || entry.type === 'BottomSheet') {
        setContentTarget(String(entry.id));
    } else if (entry.type === 'AlertDialog' || entry.type === 'SnackBar') {
        requestAnimationFrame(() => setTimeout(() => { /** @type {any} */ (window).__openWidgetEditor?. (); }, 0));
    }
  };

  const term = String(query || '').trim().toLowerCase();
  const families = FAMILIES.map((group) => ({
    ...group,
    items: term ? group.items.filter((item) => `${item.label} ${item.icon} ${group.title}`.toLowerCase().includes(term)) : group.items
  })).filter((group) => group.items.length > 0);

  return Container({
    padding: 16,
    child: Column({
      gap: '0.1875rem',
      alignItems: 'stretch',
      width: '100%',
      children: [Button({
        text: 'Mis componentes',
        iconLeft: 'widgets',
        variant: 'outlined',
        fullWidth: true,
        onPress: openProjectComponentsModal
      }), ...(families.length ? families.map((group) => Accordion({
        title: group.title,
        // Con búsqueda se abren los grupos con coincidencias; sin ella, se
        // recuerda dónde estaba cada grupo antes del repintado.
        expanded: term ? true : openCatalogGroups.has(group.title),
        onPress: (expanded) => {
          if (term) return;
          if (expanded) openCatalogGroups.add(group.title);
          else openCatalogGroups.delete (group.title);
        },
        variant: 'outlined',
        borderRadius: 16,
        borderColor: colors.border,
        bgColor: colors.card,
        titleColor: colors.textSecondary,
        titleSize: 12,
        titleWeight: '700',
        titlePadding: '10px 12px',
        contentPadding: '8px 12px 12px',
        iconColor: colors.textSecondary,
        children: Row({
          width: '100%',
          wrap: true,
          gap: 8,
          alignItems: 'flex-start',
          justifyContent: 'center',
          children: group.items.map((item) => WidgetTile(item, addWidget, setDragging, group.title, onPick))
        })
      })) : [Text({ text: 'Sin resultados', size: 12, color: colors.textSecondary, align: 'center' })])]
    })
  });
};
