// widgets reutilizables: plantillas y fábrica para construir el widget real
// que corresponde a cada entrada del catálogo. Se usa tanto en el playground
// de edición como en el lienzo de arrastrar y soltar.
import * as fletbox from 'flet-box';
import { Column, Container, Text, colors } from 'flet-box';

const label = (text) => Text({ text, size: 14, color: colors.text });

// Los mismos conjuntos que usa el lienzo para decidir si un nodo admite
// `children` (lista) o `child` (uno). El serializador los reutiliza para que el
// código generado respete exactamente el árbol que se ve en pantalla.
export const CHILDREN_TYPES = new Set(['Row', 'Column', 'Stack', 'GridView', 'ListView', 'Carousel', 'Menu', 'Stepper', 'Tabs']);
export const CHILD_TYPES = new Set(['Container', 'Card', 'Badge', 'Tooltip', 'Accordion', 'Modal', 'BottomSheet', 'DraggBox', 'DroppBox']);

export const WIDGET_ALIASES = {
    Box: 'Container',
    FAB: 'FloatingActionButton',
    BottomNav: 'BottomNavigation',
    Sidebar: 'CollapsibleSideBar',
    Chart: 'Chart'
};

export const PREVIEW_BASE = {
    Accordion: { title: 'Sección', child: label('Contenido') },
    AdMob: {},
    AdSense: {},
    AlertDialog: { title: 'Título', content: label('Contenido') },
    AppBar: { title: 'AppBar' },
    Audio: {},
    Avatar: { name: 'Ana' },
    Badge: { label: '3', child: label('Mensajes') },
    BottomNavigation: { items: [{ icon: 'home', label: 'Inicio' }] },
    BottomSheet: { title: 'Título', content: label('Contenido') },
    Button: { text: 'Guardar' },
    Card: { child: label('Card') },
    Carousel: { children: [label('Uno'), label('Dos')] },
    Chart: {},
    Checkbox: { label: 'Aceptar' },
    Chip: { label: 'Chip' },
    CodeViewer: { code: 'const x = 1;' },
    CollapsibleSideBar: { child: label('Sidebar') },
    Column: { gap: 8, children: [label('Uno'), label('Dos')] },
    Container: { padding: 16, borderRadius: 16, child: label('Container') },
    DataTable: { columns: ['A', 'B'], rows: [['1', '2']] },
    Divider: {},
    DraggBox: { child: label('Arrastra') },
    Drawer: { title: 'Drawer' },
    DroppBox: { child: label('Suelta') },
    Dropdown: { label: 'Opciones', options: ['Uno', 'Dos'] },
    FloatingActionButton: { icon: 'add' },
    GridView: { children: [label('Uno'), label('Dos'), label('Tres'), label('Cuatro')] },
    Icon: { name: 'star', size: 32 },
    Image: { src: './src/assets/icon-192.png', width: 64, height: 64, alt: '' },
    Input: { label: 'Nombre', placeholder: 'Escribe aquí' },
    Inspector: {},
    InstallButton: {},
    ListTile: { title: 'Título', subtitle: 'Subtítulo' },
    ListView: { children: [label('Uno'), label('Dos')] },
    Maps: {},
    Markdown: { text: '# Título' },
    Menu: { items: [{ label: 'Uno' }, { label: 'Dos' }] },
    Modal: { title: 'Título', content: label('Contenido') },
    Pagination: { total: 10 },
    ProgressBar: { value: 60 },
    QRCode: { value: 'https://example.com' },
    Radio: { label: 'Opción' },
    Rating: { value: 4 },
    Row: { gap: 8, children: [label('Uno'), label('Dos')] },
    Skeleton: {},
    Slider: { value: 40 },
    SnackBar: { text: 'Mensaje' },
    Stack: { children: [label('Fondo'), label('Frente')] },
    Stepper: { steps: ['Uno', 'Dos'] },
    Switch: { label: 'Activo', value: true },
    Tabs: { tabs: ['Uno', 'Dos'], children: [label('Uno'), label('Dos')] },
    Text: { text: 'Hola FletBox', size: 24, weight: 'bold', color: colors.primary },
    TextInputValidator: {},
    ThemePicker: {},
    Tooltip: { message: 'Ayuda', child: label('Pasa el cursor') },
    TreeView: { items: [{ label: 'Nodo' }] },
    Video: {}
};

export const resolveWidgetName = (name) => WIDGET_ALIASES[name] || name;

export const basePropsFor = (name) => {
    const resolved = resolveWidgetName(name);
    return { ...(PREVIEW_BASE[resolved] || { text: 'Vista previa' }) };
};

// Un nodo del lienzo es un widget real + sus propiedades + los widgets soltados
// dentro de él. Los hijos se guardan como datos, no como HTMLElement, para poder
// reordenarlos y editarlos más tarde.
export const createNode = (data = {}) => {
    const name = data.name || 'Widget';
    return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        type: resolveWidgetName(name),
        icon: data.icon || 'widgets',
        family: data.family || '',
        props: basePropsFor(name),
        children: []
    };
};

export const findNode = (nodes = [], id = '') => {
    if (!id) return null;
    for (const node of nodes || []) {
        if (node.id === id) return node;
        const nested = findNode(node.children || [], id);
        if (nested) return nested;
    }
    return null;
};

export const countNodes = (nodes = []) =>
    (nodes || []).reduce((total, node) => total + 1 + countNodes(node.children || []), 0);

export const appendNode = (nodes = [], parentId = null, node = {}) => {
    const current = Array.isArray(nodes) ? nodes : [];
    if (!parentId) return [...current, node];
    return current.map((item) => item.id === parentId
        ? { ...item, children : [...(Array.isArray(item.children) ? item.children : []), node] }
        : { ...item, children: appendNode(item.children || [], parentId, node) });
};

export const removeNode = (nodes = [], id = '') =>
    (Array.isArray(nodes) ? nodes : [])
        .filter((item) => item.id !== id)
        .map((item) => ({ ...item, children: removeNode(item.children || [], id) }));

const containsNode = (nodes = [], ancestorId = '', candidateId = '') => {
    const ancestor = findNode(nodes, ancestorId);
    return ancestor ? !!findNode(ancestor.children || [], candidateId) : false;
};

// Mueve un nodo ya soltado a otro contenedor. Sin la guardia de descendencia
// se podría soltar un padre dentro de su propio hijo y el árbol se haría
// circular al volver a dibujarlo.
export const moveNode = (nodes = [], sourceId = '', targetId = null) => {
    const current = Array.isArray(nodes) ? nodes : [];
    if (!sourceId || sourceId === targetId) return current;
    if (targetId && containsNode(current, sourceId, targetId)) return current;
    const source = findNode(current, sourceId);
    if (!source) return current;
    return appendNode(removeNode(current, sourceId), targetId, source);
};

export const reorderNode = (nodes = [], sourceId = '', targetId = '') => {
    const current = Array.isArray(nodes) ? nodes : [];
    const from = current.findIndex((item) => item.id === sourceId);
    const to = current.findIndex((item) => item.id === targetId);
    if (from >= 0 && to >= 0 && from !== to) {
        const next = [...current];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return next;
    }
    return current.map((item) => ({ ...item, children: reorderNode(item.children || [], sourceId, targetId) }));
};

// Construye el widget real. Si una entrada del catálogo no se puede crear con
// sus props base, degrada a un contenedor legible en lugar de romper el lienzo.
export const createRealWidget = (name, overrides = {}) => {
    const resolved = resolveWidgetName(name);
    const make = fletbox[resolved];
    if (typeof make !== 'function') {
        return Container({ child: label(`Widget no disponible: ${name}`) });
    }
    try {
        return make({ ...basePropsFor(name), ...overrides });
    } catch (error) {
        return Container({ child: label(`No se pudo crear ${name}`) });
    }
};

// Dibuja un árbol guardado (por ejemplo, un componente del marketplace) con
// los mismos widgets reales que el lienzo. Respeta `children`/`child` según el
// tipo, igual que el serializador, para que la vista previa coincida con el
// código generado.
export const renderNodeWidget = (node) => {
    if (!node || typeof node !== 'object') return label('Sin vista previa');
    const requested = node.type || node.name || 'Widget';
    const children = (Array.isArray(node.children) ? node.children : [])
        .map((child) => renderNodeWidget(child));
    const childProps = CHILDREN_TYPES.has(requested)
        ? { children }
        : CHILD_TYPES.has(requested)
            ? { child : children.length === 1 ? children[0] : (children.length ? Column({ gap : 8, children }): null) }
            : {};
    return createRealWidget(node.name || requested, { ...(node.props || {}), ...childProps });
};
