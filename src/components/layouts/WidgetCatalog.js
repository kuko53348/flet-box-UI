// components/layouts/WidgetCatalog.js
import { Container, DraggBox, Column, Row, Text, Icon, colors, useState } from 'flet-box';
import { createNode } from '../../database/widgetPreview.js';

// WidgetCatalog muestra TODOS los widgets disponibles en el framework FletBox,
// organizados en 10 familias con sus íconos y nombre. Cada familia es una fila
// de `Row({wrap:true,gap:8})` con tiles 64×64 bordeados. El catálogo se usa
// tanto en el drawer izquierdo (móvil) como en el SidePanel (escritorio).
//
// La lista cubre los 54 widgets exportados por node_modules/flet-box/src/widgets/index.js.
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
      { icon: 'view_column', label: 'Column' },
      { icon: 'view_stream', label: 'Row' },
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
      { icon: 'text_fields', label: 'Input' }, // reuse icon, label distinct
      { icon: 'check_box', label: 'Checkbox' },
      { icon: 'radio', label: 'Radio' },
      { icon: 'toggle_on', label: 'Switch' },
      { icon: 'arrow_drop_down_circle', label: 'Dropdown' },
      { icon: 'tune', label: 'Slider' },
      { icon: 'memory', label: 'Chip' },
      { icon: 'format_list_numbered', label: 'Stepper' },
    ]
  },
  {
    title: 'Display',
    // Superficies interactivas y de acción
    items: [
      { icon: 'smart_button', label: 'Button' },
      { icon: 'add_circle', label: 'FAB' },
      { icon: 'keyboard_arrow_down', label: 'Dropdown' }, // alternative
      { icon: 'star', label: 'Rating' },
      { icon: 'emoji_emotions', label: 'SnackBar' }, // approximate
    ]
  },
  {
    title: 'Data',
    // Listas, tablas y estructura de datos
    items: [
      { icon: 'list', label: 'ListView' },
      { icon: 'grid_view', label: 'GridView' }, // alternative grid
      { icon: 'table_chart', label: 'DataTable' },
      { icon: 'last_page', label: 'Pagination' },
      { icon: 'account_tree', label: 'TreeView' },
      { icon: 'list_alt', label: 'ListTile' },
      { icon: 'bar_chart', label: 'Chart' },
    ]
  },
  {
    title: 'Navigation',
    // Superficies de navegación y overlay
    items: [
      { icon: 'web_asset', label: 'AppBar' },
      { icon: 'menu_open', label: 'Drawer' },
      { icon: 'navigation', label: 'BottomNav' },
      { icon: 'tab', label: 'Tabs' },
      { icon: 'view_sidebar', label: 'Sidebar' },
      { icon: 'menu', label: 'Menu' },
    ]
  },
  {
    title: 'Media',
    // Audio, video, mapas y elementos rich
    items: [
      { icon: 'audiotrack', label: 'Audio' },
      { icon: 'video_library', label: 'Video' },
      { icon: 'image', label: 'Image' }, // duplicate ok, different family
      { icon: 'format_paint', label: 'CodeViewer' },
      { icon: 'view_carousel', label: 'Carousel' },
      { icon: 'map', label: 'Maps' },
      { icon: 'qr_code', label: 'QRCode' },
      { icon: 'download', label: 'InstallButton' },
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
      { icon: 'hourglass_empty', label: 'ProgressBar' },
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
  cloneOnDrag: true,
  opacity: 0.5,
  dragBorderColor: colors.primary,
  dragOverlayColor: colors.primaryBg,
  onDragStart: () => {
    onDragState(true);
    onPick();
  },
  onDragEnd: () => onDragState(false),
  child: Container({
    width: 64,
    height: 64,
    padding: 8,
    borderRadius: 8,
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.card,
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
        Icon({ name: item.icon, size: 20, color: colors.textSecondary }),
        Text({ text: item.label, size: 12, color: colors.textSecondary, align: 'center' })
      ]
    })
  })
});

export const WidgetCatalog = ({ onPick = () => {} } = {}) => {
  const [, setItems] = useState('builder.canvas', []);
  const [, setSelected] = useState('builder.selected', null);
  const [, setDragging] = useState('builder.dragging', false);

  const addWidget = (item, family) => {
    const entry = createNode({ name: item.label, icon: item.icon, family: family || '' });
    setItems((previous) => [...( /** @type {any} */ (previous) || []), entry]);
    setSelected(entry.id);
  };

  return Container({
    padding: 16,
    child: Column({
      gap: 16,
      alignItems: 'stretch',
      children: FAMILIES.map((group) => Column({
        gap: 8,
        alignItems: 'stretch',
        children: [
          Text({ text: group.title, size: 12, weight: 'bold', color: colors.textSecondary }),
          Row({
            wrap: true,
            gap: 8,
            children: group.items.map((item) => WidgetTile(item, addWidget, setDragging, group.title, onPick))
          })
        ]
      }))
    })
  });
};
