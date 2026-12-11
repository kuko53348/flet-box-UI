// widgets reutilizables: plantillas y fábrica para construir el widget real
// que corresponde a cada entrada del catálogo. Se usa tanto en el playground
// de edición como en el lienzo de arrastrar y soltar.
import * as fletbox from 'flet-box';
import { Button, Column, Container, Row, Text, colors } from 'flet-box';
import { WIDGET_PROPS } from './widgetProps.js';
import { reusableComponentModule } from './projects/reusableModules.js';

/** @type {(id: string | null | undefined) => any} */
let reusableComponentResolver = (_id) => null;
const NON_INSTANCE_PROPS = new Set([
    'child', 'children', 'key', 'ref', 'onClick', 'onPress', 'onChange', 'onInput',
    'onSubmit', 'onFocus', 'onBlur', '_navigationTarget', '_action', 'rightActions', 'leadingIcon'
]);

export const registerReusableComponentResolver = (resolver) => {
    reusableComponentResolver = typeof resolver === 'function' ? resolver : () => null;
};

const reusableComponentsForCode = () => {
    const components = reusableComponentResolver(null);
    return Array.isArray(components) ? components : [];
};

const reusableModuleMap = (components = reusableComponentsForCode()) => {
    const byName = new Map();
    const byPath = new Map();
    for (const [index, component] of components.entries()) {
        const module = reusableComponentModule(component, index);
        byName.set(module.exportName, component);
        byPath.set(`./reusable/${module.fileName}`, module.exportName);
        byPath.set(`./components/reusable/${module.fileName}`, module.exportName);
    }
    return { byName, byPath };
};

export const reusableComponentFields = (tree) => {
    const fields = [];
    const counts = {};
    const visit = (node, path = '') => {
        if (!node || typeof node !== 'object') return;
        const widgetName = resolveWidgetName(node.type || node.name || 'Container');
        const descriptors = WIDGET_PROPS[widgetName] || [];
        for (const [key, value] of Object.entries(node.props || {})) {
            if (NON_INSTANCE_PROPS.has(key) || typeof value === 'function' || value === undefined) continue;
            const descriptor = descriptors.find((item) =>
                item.name === key || (item.aliases || []).includes(key));
            if (!descriptor || descriptor.redundant) continue;
            if (!['string', 'number', 'boolean'].includes(typeof value) && descriptor.kind !== 'json' && descriptor.kind !== 'box') continue;
            const fieldKey = `${widgetName}.${descriptor.name}`;
            counts[fieldKey] = (counts[fieldKey] || 0) + 1;
            fields.push({
                path: `${path ? `${path}.` : ''}props.${key}`,
                key,
                widgetName,
                prop: descriptor,
                label: `${node.name || widgetName} · ${descriptor.name}${counts[fieldKey] > 1 ? ` ${counts[fieldKey]}` : ''}`,
                value
            });
        }
        (Array.isArray(node.children) ? node.children : []).forEach((child, index) =>
            visit(child, `${path ? `${path}.` : ''}children.${index}`));
    };
    visit(tree);
    return fields;
};

const setNestedNodeProp = (node, parts, value) => {
    if (!node || !parts.length) return node;
    if (parts[0] === 'props' && parts.length === 2) {
        return { ...node, props: { ...(node.props || {}), [parts[1]]: value } };
    }
    if (parts.length < 4 || parts[0] !== 'children') return node;
    const index = Number(parts[1]);
    if (!Number.isInteger(index)) return node;
    const children = Array.isArray(node.children) ? [...node.children] : [];
    if (!children[index]) return node;
    if (parts[2] === 'props' && parts.length === 4) {
        children[index] = { ...children[index], props: { ...(children[index].props || {}), [parts[3]]: value } };
    } else {
        children[index] = setNestedNodeProp(children[index], parts.slice(2), value);
    }
    return { ...node, children };
};

export const applyReusableComponentProps = (tree, values = {}) => Object.entries(values || {}).reduce(
    (current, [path, value]) => setNestedNodeProp(current, path.split('.'), value),
    tree
);

export const resolveReusableInstanceTree = (instance) => {
    const definition = reusableComponentResolver(instance?.componentId);
    const tree = definition?.tree;
    if (!tree || typeof tree !== 'object') return null;
    return {
        ...tree,
        id: instance.id,
        name: tree.name || definition.name || 'Component',
        type: tree.type || tree.name || 'Container',
        icon: definition.icon || tree.icon || 'widgets',
        family: 'Mis componentes',
        props: { ...(tree.props || {}), ...(instance.props || {}) },
        children: Array.isArray(tree.children) ? tree.children : []
    };
};

const label = (text) => Text({ text, size: 14, color: colors.text });

// Los mismos conjuntos que usa el lienzo para decidir si un nodo admite
// `children` (lista) o `child` (uno). El serializador los reutiliza para que el
// código generado respete exactamente el árbol que se ve en pantalla.
export const CHILDREN_TYPES = new Set(['Row', 'Column', 'Stack', 'GridView', 'Tabs', 'BlurContainer', 'CollapsibleSideBar', 'ThemeProvider', 'ListView']);
export const CHILD_TYPES = new Set(['Container', 'Card', 'Badge', 'Tooltip', 'DraggBox', 'DroppBox', 'AnimatedBox', 'ParallaxBox', 'AnimatedText', 'Stepper']);

// Widgets whose framework content slot is NOT child/children: canvas children
// land in the slot the framework actually reads, or they vanish (Modal and
// BottomSheet read `content`, Accordion `children`, Carousel `items`).
export const CONTENT_SLOTS = {
    Accordion: 'children',
    Modal: 'content',
    BottomSheet: 'content',
    Carousel: 'items',
    ListTile: 'slots',
    Drawer: 'body',
    Inspector: 'widget'
};

// The one place that decides that mapping — canvas edit, canvas preview and
// (by the same table) the serializer must all agree or what you see is not
// what exports. With no canvas children, slot widgets keep their base
// content instead of being emptied.
export const childPropsFor = (requested, children = [], props = {}) => {
    // Stepper steps carry their content as canvas children by index: the
    // plain step fields come from props, the content widget from the child.
    if (requested === 'Stepper') {
        if (!children.length) return {};
        const base = Array.isArray(props.steps) ? props.steps : [];
        const count = Math.max(base.length, children.length);
        const steps = Array.from({ length: count }, (_, index) => {
            const plain = { ...(base[index] && typeof base[index] === 'object' ? base[index] : {}) };
            delete plain.content;
            if (children[index]) plain.content = children[index];
            else if (base[index]?.content) plain.content = base[index].content;
            return plain;
        });
        return { steps };
    }
    // Modal/BottomSheet footers are widget lists too: the first canvas
    // child is the content, every child after it is a footer action
    // (usually a Button dragged onto the overlay).
    if ((requested === 'Modal' || requested === 'BottomSheet') && children.length > 1) {
        return { content: children[0], actions: children.slice(1) };
    }
    const slot = CONTENT_SLOTS[requested];
    if (slot) {
        if (!children.length) return {};
        if (slot === 'slots') {
            const props = {};
            if (children[0]) props.leftItem = children[0];
            if (children[1]) props.rightItem = children[1];
            return props;
        }
        if (slot === 'body') return { body: children };
        if (slot === 'widget') return { widget: children[0] };
        if (slot === 'items') return { items: children };
        if (slot === 'children') return { children };
        return { content: children.length === 1 ? children[0] : Column({ gap: 8, children }) };
    }
    if (requested === 'AppBar' && children.length) return { leading: children[0] };
    if (CHILDREN_TYPES.has(requested)) return { children };
    if (CHILD_TYPES.has(requested)) {
        // Sin hijos NO se pisa el child base: un `child: null` aquí hacía
        // que Tooltip devolviera null y el null reventara en el padre.
        if (!children.length) return {};
        return { child: children.length === 1 ? children[0] : Column({ gap: 8, children }) };
    }
    return {};
};

// Widgets whose content is a list of canvas children. Dropping onto them
// nests the widget but the result is hard to read in place (a slide, a tab
// pane, a dialog body), so the Studio offers a dedicated blank canvas for
// that content: enter it from the inspector's Datos card (or automatically
// when a new widget is dropped on one of these).
export const SLOT_CONTENT_TYPES = new Set([
    ...CHILDREN_TYPES,
    ...CHILD_TYPES,
    ...Object.keys(CONTENT_SLOTS),
    // Tabs and Stepper keep labels/steps beside the panes: their children
    // are structured content too, not free-flowing layers.
    'Tabs',
    'Stepper'
]);
export const canEditContent = (type = '') => SLOT_CONTENT_TYPES.has(String(type || ''));
// Dropping on one of these switches the canvas to the slot editor: the
// content of a carousel, a tab strip or a dialog is edited alone, full size.
export const ENTER_CONTENT_ON_DROP = new Set([
    ...Object.keys(CONTENT_SLOTS),
    'Tabs',
    'Stepper'
]);

export const WIDGET_ALIASES = {
    Box: 'Container',
    FAB: 'FloatingActionButton',
    BottomNav: 'BottomNavigation',
    // El chrome del proyecto guarda la navbar como `Navbar`, no como su widget.
    Navbar: 'BottomNavigation',
    Sidebar: 'CollapsibleSideBar',
    Chart: 'Chart'
};

// Las vistas previas son widgets, y construirlos necesita un DOM. El objeto
// se arma en el primer acceso en vez de al importar, para que el serializador
// (y su verificación de código generado) se pueda importar en Node.
let previewBaseCache = null;
const buildPreviewBase = () => ({

    Accordion: { title: 'Sección', children: [label('Contenido')] },
    AdaptiveScaffold: { routes: { '/': label('Inicio') } },
    AnimatedBox: {},
    AnimatedText: { child: label('Texto animado') },
    AdMob: { label: 'Vista previa de AdMob' },
    AdSense: { label: 'Vista previa de AdSense' },
    AlertDialog: { title: 'Título', content: label('Contenido') },
    AppBar: { title: 'AppBar' },
    Audio: { src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', controls: true },
    Avatar: { name: 'Ana', size: 64 },
    Badge: { value: 3, child: label('Mensajes') },
    BottomNavigation: { items: [{ icon: 'home', label: 'Inicio' }] },
    BottomSheet: { title: 'Título', content: label('Contenido') },
    BlurContainer: {},
    Button: { text: 'Guardar' },
    ButtonGroup: { items: [{ value: 'uno', label: 'Uno' }, { value: 'dos', label: 'Dos' }], value: 'uno' },
    Card: {},
    Carousel: { items: [fletbox.Image({ src: '', alt: '' }), fletbox.Image({ src: '', alt: '' })] },
    Chart: { type: 'line', data: [18, 42, 30, 55, 46], labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'], height: 220 },
    Checkbox: { label: 'Aceptar' },
    Chip: { label: 'Chip' },
    CodeEditor: { code: 'const x = 1;', value: 'const x = 1;' },
    CodeViewer: { code: 'const x = 1;' },
    CircularBar: { value: 72, label: 'Progreso' },
    CircularChart: { data: [
        { value: 60, label: 'Directo', color: colors.primary },
        { value: 40, label: 'Referidos', color: colors.success }
    ] },
    CollapsibleSideBar: {},
    // Vacío por defecto: un Row/Column/Container/Card recién soltado no trae
    // widgets internos; el usuario mete dentro lo que quiera.
    Column: { gap: 8 },
    Container: { padding: 16, borderRadius: 16 },
    DataTable: { columns: ['A', 'B'], rows: [{ A: '1', B: '2' }] },
    Divider: {},
    DraggBox: { child: label('Arrastra') },
    Drawer: { header: label('Drawer'), body: [] },
    DrawerItem: { label: 'Inicio', icon: 'home' },
    DroppBox: { child: label('Suelta') },
    Dropdown: { label: 'Opciones', options: ['Uno', 'Dos'] },
    FloatingActionButton: { icon: 'add' },
    Gauge: { value: 72, min: 0, max: 100, size: 96 },
    GridView: { columns: 2, spacing: 8, itemAspectRatio: 1 },
    Icon: { name: 'star', size: 32 },
    Image: { src: '', width: 200, height: 144, borderRadius: 32, alt: '' },
    Input: { label: 'Nombre', placeholder: 'Escribe aquí' },
    Inspector: { widget: label('Vista previa'), indent: 0 },
    InstallButton: { text: 'Instalar app' },
    KanbanBoard: { columns: [{ title: 'Por hacer', items: ['Tarea 1'] }, { title: 'Hecho', items: [] }] },
    ListTile: { title: 'Título', subtitle: 'Subtítulo' },
    ListView: { data: [] },
    Maps: {},
    Markdown: { text: '# Título' },
    Menu: { items: [{ text: 'Uno', icon: 'edit' }, { text: 'Dos', icon: 'delete' }] },
    MiniBars: { data: [5, 9, 4, 12, 7], height: 64 },
    Modal: { title: 'Título', content: label('Contenido') },
    NavigationRail: { items: [{ icon: 'home', label: 'Inicio' }, { icon: 'person', label: 'Perfil' }], selectedIndex: 0 },
    Pagination: { totalItems: 50, pageSize: 10 },
    ParallaxBox: {},
    ProgressBar: { value: 60 },
    QRCode: { value: 'https://example.com' },
    Radio: { label: 'Opción' },
    Rating: { value: 4 },
    Rings: { data: [{ value: 70, label: 'Directo' }, { value: 45, label: 'Referidos' }], size: 120 },
    Row: { gap: 8 },
    Scaffold: { body: label('Contenido') },
    Skeleton: { variant: 'card', height: 120 },
    Slider: { value: 40 },
    SnackBar: { message: 'Mensaje' },
    Sparkline: { data: [3, 7, 4, 9, 6], height: 48 },
    Stack: {},
    Stepper: { steps: [{ label: 'Uno', content: label('Paso uno') }, { label: 'Dos', content: label('Paso dos') }] },
    Switch: { label: 'Activo', value: true },
    Tabs: { tabs: ['Uno', 'Dos'], children: [label('Uno'), label('Dos')] },
    Text: { text: 'Hola FletBox', size: 24, weight: 'bold', color: colors.primary },
    ThemePicker: {},
    ThemeProvider: { theme: 'dark' },
    ThemeToggle: {},
    Tooltip: { text: 'Ayuda', child: label('Pasa el cursor') },
    TreeView: { nodes: [{ id: 'nodo-1', label: 'Nodo' }] },
    Video: { src: 'https://youtu.be/NWoesrlpb34', width: '100%', height: 180, controls: true, muted: true, poster: './src/assets/icon-192.png' }

});

export const PREVIEW_BASE = new Proxy(
    {},
    {
        get: (_target, key) =>
            typeof key === 'string'
                ? (previewBaseCache ??= buildPreviewBase())[key]
                : undefined,
        has: (_target, key) =>
            typeof key === 'string' && key in (previewBaseCache ??= buildPreviewBase()),
        ownKeys: () => Reflect.ownKeys((previewBaseCache ??= buildPreviewBase())),
        getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true })
    }
);

export const resolveWidgetName = (name) => WIDGET_ALIASES[name] || name;

// Las props de un nodo jamás guardan elementos DOM vivos: en cuanto el
// lienzo los monta quedan con referencias circulares y cualquier
// JSON.stringify del estado (guardar, snapshot) revienta; y al recargar
// llegarían como {} inservibles. La base con elementos solo se usa al
// renderizar (createRealWidget la repone); en el nodo se amputa.
const WITHOUT_ELEMENTS = Symbol('withoutElements');
const stripElements = (value) => {
    if (value && typeof value === 'object' && value.nodeType === 1) return WITHOUT_ELEMENTS;
    if (Array.isArray(value)) {
        const cleaned = value.map(stripElements);
        return cleaned.includes(WITHOUT_ELEMENTS) ? WITHOUT_ELEMENTS : cleaned;
    }
    if (value && typeof value === 'object') {
        const out = {};
        for (const [key, entry] of Object.entries(value)) {
            const cleaned = stripElements(entry);
            if (cleaned !== WITHOUT_ELEMENTS) out[key] = cleaned;
        }
        return out;
    }
    return value;
};

export const basePropsFor = (name, { forNode = false } = {}) => {
    const resolved = resolveWidgetName(name);
    const base = PREVIEW_BASE[resolved] || { text: 'Vista previa' };
    if (!forNode) return { ...base };
    const out = {};
    for (const [key, value] of Object.entries(base)) {
        const cleaned = stripElements(value);
        if (cleaned !== WITHOUT_ELEMENTS) out[key] = cleaned;
    }
    return out;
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
        props: basePropsFor(name, { forNode: true }),
        children: []
    };
};

// Starter page built from ordinary canvas nodes so every section remains
// selectable, nestable, editable, and exportable like a widget dropped by hand.
export const createMobileScreenTemplate = () => {
    const node = (name, icon, props = {}, children = []) => {
        const entry = createNode({ name, icon });
        return {
            ...entry,
            props: { ...entry.props, ...props },
            children
        };
    };

    const appBar = node('AppBar', 'web_asset', {
        title: 'Mi aplicación',
        showBackButton: false,
        elevation: 0
    });
    const body = node('Container', 'crop_square', {
            width: '100%',
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
        }, [
            node('Column', 'view_stream', {
                width: '100%',
                flex: 1,
                minHeight: 0,
                gap: 16,
                padding: 16,
                overflow: 'auto'
            }, [
                node('Column', 'view_stream', { width: '100%', gap: 4 }, [
                    node('Text', 'text_fields', { text: 'Bienvenido', type: 'h1', size: 24, weight: 700, color: colors.text }),
                    node('Text', 'text_fields', { text: 'Organiza aquí el contenido de tu aplicación.', type: 'p', size: 14, weight: 400, color: colors.textSecondary })
                ]),
                node('Card', 'view_agenda', { padding: 16, borderRadius: 16 }, [
                    node('Column', 'view_stream', { width: '100%', gap: 8 }, [
                        node('Text', 'text_fields', { text: 'Contenido principal', type: 'h2', size: 18, weight: 600, color: colors.text }),
                        node('Text', 'text_fields', { text: 'Suelta componentes aquí para empezar a construir.', type: 'p', size: 14, weight: 400, color: colors.textSecondary })
                    ])
                ])
            ])
        ]);
    const bottomNav = node('BottomNavigation', 'navigation', {
            items: [
                { icon: 'home', label: 'Inicio', route: '/home' },
                { icon: 'search', label: 'Explorar', route: '/about' },
                { icon: 'person', label: 'Perfil', route: '/profile' }
            ],
            currentIndex: 0,
            showLabels: true,
            height: 65,
            margin: 0
        });
    return [appBar, body, bottomNav];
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

// Tabs panes and tab labels are two views of one list: dropping a pane in
// earns it a label, removing one loses it, so the count never desyncs.
const syncTabsPanes = (item) => {
    if (item.type !== 'Tabs') return item;
    const kids = Array.isArray(item.children) ? item.children : [];
    // With no panes on canvas the labels are the only content there is
    // (a freshly dropped Tabs): never trim them away.
    if (!kids.length) return item;
    const tabs = Array.isArray(item.props?.tabs) ? [...item.props.tabs] : [];
    while (tabs.length < kids.length) {
        const kid = kids[tabs.length];
        tabs.push(String(kid?.props?.text || kid?.name || `Pestaña ${tabs.length + 1}`));
    }
    if (tabs.length > kids.length) tabs.length = kids.length;
    return { ...item, props: { ...(item.props || {}), tabs } };
};

const syncStepperSteps = (item) => {
    if (item.type !== 'Stepper') return item;
    const kids = Array.isArray(item.children) ? item.children : [];
    if (!kids.length) return item;
    const steps = Array.isArray(item.props?.steps) ? [...item.props.steps] : [];
    while (steps.length < kids.length) {
        const kid = kids[steps.length];
        steps.push({ label: String(kid?.props?.text || kid?.name || `Paso ${steps.length + 1}`) });
    }
    if (steps.length > kids.length) steps.length = kids.length;
    return { ...item, props: { ...(item.props || {}), steps } };
};

export const appendNode = (nodes = [], parentId = null, node = {}) => {
    const current = Array.isArray(nodes) ? nodes : [];
    if (!parentId) return [...current, node];
    return current.map((item) => item.id === parentId
        ? syncStepperSteps(syncTabsPanes({ ...item, children: [...(Array.isArray(item.children) ? item.children : []), node] }))
        : { ...item, children: appendNode(item.children || [], parentId, node) });
};

export const removeNode = (nodes = [], id = '') =>
    (Array.isArray(nodes) ? nodes : [])
        .filter((item) => item.id !== id)
        .map((item) => syncStepperSteps(syncTabsPanes({ ...item, children: removeNode(item.children || [], id) })));

// Duplica un nodo (deep clone) con ids nuevos; inserta la copia justo después.
const freshIds = (node) => ({
    ...node,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    props: { ...(node?.props || {}) },
    children: (Array.isArray(node?.children) ? node.children : []).map(freshIds)
});
const cloneNode = (node) => {
    try { return JSON.parse(JSON.stringify(node)); } catch { return { ...node, props: { ...(node?.props || {}) }, children: [] }; }
};
export const duplicateNode = (nodes = [], id = '') => {
    const current = Array.isArray(nodes) ? nodes : [];
    const out = [];
    for (const item of current) {
        out.push({ ...item, children: duplicateNode(item.children || [], id) });
        if (item.id === id) out.push(freshIds(cloneNode(item)));
    }
    return out;
};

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

// Reordena un grupo entero (multiselección) conservando su orden interno:
// los ids deben ser hermanos; el bloque se inserta donde caería el primero
// si se moviera solo (antes del destino una vez retirado el grupo). Devuelve
// null si el grupo no comparte padre o el destino está dentro del grupo.
export const reorderGroup = (nodes = [], ids = [], targetId = '') => {
    const groupIds = (Array.isArray(ids) ? ids : []).filter(Boolean);
    if (groupIds.length < 2 || !targetId || groupIds.includes(targetId)) return null;
    let done = false;
    const tryList = (list) => {
        if (!groupIds.every((id) => list.some((item) => item.id === id))) return null;
        const group = groupIds.map((id) => list.find((item) => item.id === id));
        const rest = list.filter((item) => !groupIds.includes(item.id));
        const to = rest.findIndex((item) => item.id === targetId);
        if (to < 0) return null;
        rest.splice(to, 0, ...group);
        done = true;
        return rest;
    };
    const walk = (list) => {
        const direct = tryList(list);
        if (direct) return direct;
        return list.map((item) => ({ ...item, children: walk(item.children || []) }));
    };
    const next = walk(Array.isArray(nodes) ? nodes : []);
    return done ? next : null;
};

// Una prop puede leer el diccionario de variables del gestor de eventos:
// rows: "{{vars.pokemones.results}}" llega al widget como el array real. Un
// placeholder de cadena entera conserva el tipo (array, objeto, número) y uno
// incrustado se escribe dentro del texto.
// Los datasets guardados del proyecto activo, leídos del store (importar la
// capa de proyectos aquí sería un ciclo: ella ya importa este módulo).
const activeDatasets = () => {
    try {
        const projects = fletbox.getRam('builder.projects') || [];
        const activeId = fletbox.getRam('builder.activeProject');
        const project = projects.find((entry) => entry.id === activeId) || projects[0];
        const map = {};
        for (const dataset of project?.datasets || []) {
            map[dataset.name] = { keys: dataset.keys || [], rows: dataset.rows || [] };
        }
        return map;
    } catch (error) {
        return {};
    }
};

const liveScope = (scope = {}) => ({ datasets: activeDatasets(), ...scope });

// El mismo resolvedor para una prop y para la fuente de un repeat: si el
// repeat leyera con otro scope, `{{datasets.x}}` funcionaría en un Text y no
// en el bucle que lo repite.
const resolveLive = (value, scope = {}) =>
    typeof value === 'string' && value.includes('{{')
        ? fletbox.interpolate(value, liveScope(scope))
        : value;

const resolveLiveProps = (value, scope = {}) => {
    if (typeof value === 'string' && value.includes('{{')) {
        return resolveLive(value, scope);
    }
    if (Array.isArray(value)) return value.map((entry) => resolveLiveProps(entry, scope));
    if (value && typeof value === 'object' && value.nodeType === undefined) {
        return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, resolveLiveProps(entry, scope)]));
    }
    return value;
};

// El src que las primeras versiones del catálogo daban a una Image recién
// soltada: un icono de app de 64px que no es una imagen elegida por nadie.
// Se pinta como placeholder (solo el icono de foto, sin caja) hasta que el
// usuario pone una src de verdad en el inspector o la galería.
const LEGACY_IMAGE_PLACEHOLDER_SRC = './src/assets/icon-192.png';

export const isPlaceholderImageNode = (node) => {
    if ((node?.type || node?.name) !== 'Image') return false;
    const src = node?.props?.src;
    return src == null || String(src).trim() === '' || src === LEGACY_IMAGE_PLACEHOLDER_SRC;
};

// Controladores reales de overlays en preview, por id de nodo: una acción
// openOverlay los abre y closeOverlay los cierra. Al re-renderizar el mismo
// id se destruye el controlador anterior para no apilar overlays en el body.
const overlayInstances = new Map();
export const registerOverlay = (id, controller) => {
    if (!id || !controller) return;
    const previous = overlayInstances.get(id);
    if (previous && previous !== controller && typeof previous.destroy === 'function') {
        try { previous.destroy(); } catch (e) {}
    }
    overlayInstances.set(id, controller);
};
export const openOverlayById = (id) => {
    const controller = overlayInstances.get(String(id || ''));
    // Modal/BottomSheet/AlertDialog abren con open(); SnackBar, con show().
    if (controller?.open) controller.open();
    else controller?.show?. ();
};
export const closeOverlayById = (id) => { overlayInstances.get(String(id || ''))?.close?. (); };

// Construye el widget real. Si una entrada del catálogo no se puede crear con
// sus props base, degrada a un contenedor legible en lugar de romper el lienzo.
export const createRealWidget = (name, overrides = {}, scope = {}, factoryOptions = {}) => {
    const resolved = resolveWidgetName(name);
    const make = fletbox[resolved];
    if (typeof make !== 'function') {
        return Container({ child: label(`Widget no disponible: ${name}`) });
    }
    try {
        const { _action, _navigationTarget, _overlayName, rightActions, leadingIcon, ...safeOverrides } = overrides || {};
        const base = basePropsFor(name);
        const merged = { ...base, ...resolveLiveProps(safeOverrides, scope) };
        // Sesiones anteriores pudieron persistir {} donde vivía un elemento
        // base (los elementos no sobreviven al JSON): toda prop cuya base
        // contiene elementos y que llega sin ninguno real se repone desde
        // la base (Drawer.header, Accordion.children, Carousel.items…).
        const isElementValue = (value) => Boolean(value && typeof value === 'object' && value.nodeType === 1);
        const baseHasElement = (value) => isElementValue(value)
            || (Array.isArray(value) && value.some(isElementValue))
            || Boolean(value && typeof value === 'object' && !Array.isArray(value) && Object.values(value).some(isElementValue));
        for (const key of Object.keys(merged)) {
            if (!(key in base) || !baseHasElement(base[key])) continue;
            const value = merged[key];
            const junk = Array.isArray(value)
                ? !value.some(isElementValue)
                : Boolean(value && typeof value === 'object' && !isElementValue(value));
            if (junk) merged[key] = base[key];
        }
        // A data-driven list dropped on the canvas has no row renderer (that
        // is code, and the inspector cannot write it): preview each row as
        // its label/text so the data is visible and editable. Preview-only —
        // merged.renderItem never reaches node props or the exporter.
        if ((resolved === 'ListView' || resolved === 'GridView')
            && Array.isArray(merged.data) && merged.data.length
            && typeof merged.renderItem !== 'function'
            && !merged.children) {
            merged.renderItem = (item) => label(String(item?.label ?? item?.title ?? item?.name ?? item ?? ''));
        }
        // SnackBar and AlertDialog return controllers, not elements: on
        // canvas they show a faithful static representative instead of a
        // toast/dialog hijacking the real document body. Preview only —
        // the exporter prints the real calls from node props.
        if (resolved === 'SnackBar' && !factoryOptions.realOverlay) {
            return Container({
                padding: 12,
                borderRadius: 16,
                backgroundColor: merged.backgroundColor || merged.bgColor || colors.secondary,
                child: label(String(merged.message ?? 'SnackBar'))
            });
        }
        if (resolved === 'AlertDialog' && !factoryOptions.realOverlay) {
            return Container({
                padding: 16,
                borderRadius: 16,
                backgroundColor: colors.card,
                child: Column({
                    gap: 8,
                    children: [
                        Text({ text: String(merged.title ?? 'AlertDialog'), size: 18, weight: 'bold', color: colors.text }),
                        label(String(merged.message ?? '')),
                        Row({
                            gap: 8,
                            justifyContent: 'flex-end',
                            children: [
                                ...(merged.cancelText ? [label(String(merged.cancelText))] : []),
                                label(String(merged.confirmText ?? 'Accept'))
                            ]
                        })
                    ]
                })
            });
        }
        // Modal and BottomSheet also return controllers (open/close/...),
        // not elements: putting the instance into a Container's children
        // throws "parameter 1 is not of type 'Node'" on canvas. Same
        // static-representative treatment as SnackBar/AlertDialog above —
        // preview only; the exporter prints the real calls from node props.
        if ((resolved === 'Modal' || resolved === 'BottomSheet') && !factoryOptions.realOverlay) {
            const isElement = (value) => Boolean(value && typeof value === 'object' && value.nodeType === 1);
            const actions = (Array.isArray(merged.actions) ? merged.actions : []).filter(isElement);
            const contentEl = isElement(merged.content)
                ? merged.content
                : label(merged.content ? String(merged.content) : 'Contenido');
            return Container({
                padding: 16,
                borderRadius: 16,
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                child: Column({
                    gap: 12,
                    alignItems: 'stretch',
                    children: [
                        ...(resolved === 'BottomSheet' ? [Row({ justifyContent: 'center', children: [Container({ width: 40, height: 4, borderRadius: 999, bgColor: colors.border })] })] : []),
                        ...(merged.title ? [Text({ text: String(merged.title), size: 18, weight: 'bold', color: colors.text })] : []),
                        contentEl,
                        ...(actions.length ? [Row({ gap: 8, justifyContent: 'flex-end', children: actions })] : [])
                    ]
                })
            });
        }
        // Preview real mode: the factory returns the controller itself
        // (hidden by default); renderNodeWidget registers it by node id.
        if ((resolved === 'Modal' || resolved === 'BottomSheet' || resolved === 'AlertDialog' || resolved === 'SnackBar') && factoryOptions.realOverlay) {
            return make(merged);
        }
        // InstallButton is display:none until the browser offers the PWA
        // install, which never reaches the edit canvas: show its button
        // statically so it can be seen, selected and edited. Preview only.
        if (resolved === 'InstallButton') {
            return Container({
                width: '100%',
                alignItems: 'center',
                children: [Button({
                    text: String(merged.text ?? 'Install'),
                    icon: merged.icon || 'get_app',
                    variant: merged.variant || 'filled',
                    size: merged.size || 'medium',
                    bgColor: merged.backgroundColor || merged.bgColor,
                    color: merged.color,
                    borderRadius: merged.borderRadius ?? 16
                })]
            });
        }
        if (resolved === 'Image' && (merged.src == null || String(merged.src).trim() === '' || merged.src === LEGACY_IMAGE_PLACEHOLDER_SRC)) {
            merged.src = '';
        }
        const made = make(merged);
        // Backstop: a factory that returns a controller (or anything that
        // is not an element) must never reach a parent's children list.
        if (!made || typeof made !== 'object' || made.nodeType !== 1) {
            return Container({ child: label(`${name}`) });
        }
        return made;
    } catch (error) {
        return Container({ child: label(`No se pudo crear ${name}`) });
    }
};

// Dibuja un árbol guardado (por ejemplo, un componente del marketplace) con
// los mismos widgets reales que el lienzo. Respeta `children`/`child` según el
// tipo, igual que el serializador, para que la vista previa coincida con el
// código generado.
export const renderNodeWidget = (node, overrides = {}, scope = {}, options = {}) => {
    if (!node || typeof node !== 'object') return label('Sin vista previa');
    if (node.componentId) {
        const tree = resolveReusableInstanceTree(node);
        if (!tree) return Container({ child: label('Componente reutilizable no disponible') });
        const withValues = applyReusableComponentProps(tree, node.componentProps);
        return renderNodeWidget({
            ...withValues,
            componentId: null,
            props: { ...(withValues.props || {}), ...(node.props || {}) }
        }, overrides);
    }
    const requested = node.type || node.name || 'Widget';

    // `repeat` is the loop the event manager's data needs: the node renders
    // once per entry, and inside it `{{item.x}}` and `{{index}}` resolve.
    // `{{number}}` is the 1-based position, which is what a sprite URL wants.
    const repeatSource = (node.props || {}).repeat;
    if (repeatSource !== undefined && repeatSource !== null && repeatSource !== '') {
        const resolved = resolveLive(repeatSource, scope);
        const list = Array.isArray(resolved) ? resolved : resolved ? [resolved] : [];
        const { repeat, repeatAs, ...restProps } = node.props || {};
        void repeat;
        void repeatAs;
        return Column({
            gap: 8,
            children: list.map((item, index) => {
                // Iteration levels like nested loops: item is the current
                // entry, nested the parent repeat's, subnested the
                // grandparent's. Entering a level shifts every name down.
                const parentScope = scope || {};
                return renderNodeWidget(
                    { ...node, props: restProps },
                    overrides,
                    {
                        ...parentScope,
                        subnested: parentScope.nested,
                        nested: parentScope.item,
                        item,
                        subnestedIndex: parentScope.nestedIndex,
                        nestedIndex: parentScope.index,
                        index,
                        subnestedNumber: parentScope.nestedNumber,
                        nestedNumber: parentScope.number,
                        number: index + 1
                    },
                    options
                );
            })
        });
    }

    const children = (Array.isArray(node.children) ? node.children : [])
        .map((child) => renderNodeWidget(child, {}, scope, options));
    const childProps = childPropsFor(requested, children, node.props || {});
    // In the app preview, a widget's saved event chain runs on press with the
    // repeat scope in context, so a pressed row knows which item it is.
    const actions = Array.isArray(node.props?._actions)
        ? node.props._actions
        : node.props?._action ? [node.props._action] : [];
    const actionProps = options.runActions && actions.length
        ? {
            onPress: () => {
                fletbox.runActions(actions, {
                    onNavigate: (path) => fletbox.goTo(path),
                    onSnack: (message) => fletbox.SnackBar({ message }).show(),
                    onOpenOverlay: (id) => openOverlayById(id),
                    onCloseOverlay: (id) => closeOverlayById(id),
                    context: scope
                });
            }
        }
        : {};
    // En preview el overlay es el real: nace oculto y lo abre una acción
    // openOverlay sobre el id del nodo. En edición queda el representante.
    if ((requested === 'Modal' || requested === 'BottomSheet' || requested === 'AlertDialog' || requested === 'SnackBar') && options?.runActions) {
        const controller = createRealWidget(node.name || requested, { ...(node.props || {}), ...overrides, ...childProps }, scope, { realOverlay: true });
        if (controller && (typeof controller.open === 'function' || typeof controller.show === 'function')) {
            registerOverlay(node.id, controller);
            return Container({ width: 0, height: 0 });
        }
    }
    return createRealWidget(node.name || requested, { ...(node.props || {}), ...overrides, ...childProps, ...actionProps }, scope);
};

// Marketplace entries imported from older catalogs may only contain source code,
// not a saved widget tree. Read the declarative FletBox subset without executing
// that source so those entries can still show a real, safe widget preview.
const tokenizeWidgetCode = (source) => {
    const tokens = [];
    let index = 0;
    while (index < source.length) {
        const rest = source.slice(index);
        const whitespace = rest.match(/^\s+/);
        if (whitespace) { index += whitespace[0].length; continue; }
        if (rest.startsWith('//')) {
            const end = source.indexOf('\n', index);
            index = end < 0 ? source.length : end + 1;
            continue;
        }
        if (rest.startsWith('/*')) {
            const end = source.indexOf('*/', index + 2);
            index = end < 0 ? source.length : end + 2;
            continue;
        }
        const string = rest.match(/^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)/);
        if (string) {
            const raw = string[0];
            let value = raw.slice(1, -1);
            if (raw[0] === '"') {
                try { value = JSON.parse(raw); } catch { /* keep source text */ }
            } else if (raw[0] === "'") {
                value = value.replace(/\\(['\\])/g, '$1').replace(/\\n/g, '\n').replace(/\\t/g, '\t');
            } else if (value.includes('${')) {
                value = '';
            }
            tokens.push({ type: 'string', value, index });
            index += raw.length;
            continue;
        }
        const identifier = rest.match(/^[A-Za-z_$][\w$]*/);
        if (identifier) {
            tokens.push({ type: 'identifier', value: identifier[0], index });
            index += identifier[0].length;
            continue;
        }
        const number = rest.match(/^-?(?:\d+\.?\d*|\.\d+)/);
        if (number) {
            tokens.push({ type: 'number', value: Number(number[0]), index });
            index += number[0].length;
            continue;
        }
        const operator = ['...', '=>', '?.', '??'].find((item) => rest.startsWith(item));
        if (operator) {
            tokens.push({ type: 'punctuation', value: operator, index });
            index += operator.length;
            continue;
        }
        tokens.push({ type: 'punctuation', value: source[index], index });
        index += 1;
    }
    return tokens;
};

const widgetTreeFromCode = (source, onDiagnostic = null, reusableComponents = reusableComponentsForCode()) => {
    if (typeof source !== 'string' || !source.trim()) return null;
    const report = (message, index = source.length, severity = 'error') => {
        onDiagnostic?. ({ message, index, severity });
    };
    const tokens = tokenizeWidgetCode(source);
    const reusableByName = reusableModuleMap(reusableComponents).byName;
    const delimiters = [];
    const closes = { ')': '(', ']': '[', '}': '{' };
    for (const token of tokens) {
        if (token.type !== 'punctuation') continue;
        if (['(', '[', '{'].includes(token.value)) delimiters.push(token.value);
        else if (token.value in closes && delimiters.pop() !== closes[token.value]) {
            report(`El símbolo «${token.value}» no tiene una apertura correspondiente.`, token.index);
            return null;
        }
    }
    if (delimiters.length) {
        const opener = delimiters[delimiters.length - 1];
        report(`Falta cerrar «${opener}» antes del final del código.`, source.length);
        return null;
    }
    const defaultExport = tokens.findIndex((token, index) =>
        token.value === 'default' && tokens[index - 1]?.value === 'export');
    if (defaultExport < 0) {
        report('Falta «export default» para indicar qué pantalla debe mostrar el lienzo.', 0);
        return null;
    }
    let cursor = defaultExport + 1;
    let hasUnsupportedExpression = false;
    let unsupportedIndex = source.length;
    const markUnsupported = (message, token = tokens[cursor], severity = 'error') => {
        hasUnsupportedExpression = true;
        if (unsupportedIndex === source.length) {
            unsupportedIndex = token?.index ?? source.length;
            report(message, unsupportedIndex, severity);
        }
    };
    const isWidgetCall = (token, offset = 0) => token?.type === 'identifier'
        && (typeof fletbox[token.value] === 'function' || reusableByName.has(token.value))
        && tokens[cursor + offset + 1]?.value === '(';

    const skipExpression = () => {
        let depth = 0;
        while (cursor < tokens.length) {
            const value = tokens[cursor].value;
            if (depth === 0 && (value === ',' || value === '}' || value === ']' || value === ')')) break;
            if (value === '(' || value === '[' || value === '{') depth += 1;
            else if (value === ')' || value === ']' || value === '}') {
                if (depth === 0) break;
                depth -= 1;
            }
            cursor += 1;
        }
    };

    const parseObject = () => {
        const object = {};
        cursor += 1;
        while (cursor < tokens.length && tokens[cursor].value !== '}') {
            if (tokens[cursor].value === ',' || tokens[cursor].value === ';') { cursor += 1; continue; }
            if (tokens[cursor].value === '...') {
                markUnsupported('La expansión «...» no se puede convertir en props editables del lienzo.');
                cursor += 1;
                skipExpression();
                continue;
            }
            const key = tokens[cursor];
            if (!['identifier', 'string', 'number'].includes(key.type)) {
                markUnsupported('La propiedad debe tener un nombre seguido de «: valor».', key);
                skipExpression();
                break;
            }
            cursor += 1;
            if (tokens[cursor]?.value !== ':') {
                markUnsupported(`Falta «:» después de la propiedad «${key.value}».`, key);
                skipExpression();
                continue;
            }
            cursor += 1;
            object[String(key.value)] = parseValue();
            if (tokens[cursor]?.value === ',' || tokens[cursor]?.value === ';') cursor += 1;
            else if (tokens[cursor]?.value !== '}') {
                markUnsupported(`Falta una coma después de «${String(key.value)}».`);
                skipExpression();
                break;
            }
        }
        if (tokens[cursor]?.value === '}') cursor += 1;
        return object;
    };

    const parseArray = () => {
        const values = [];
        cursor += 1;
        while (cursor < tokens.length && tokens[cursor].value !== ']') {
            if (tokens[cursor].value === ',' || tokens[cursor].value === ';') { cursor += 1; continue; }
            values.push(parseValue());
            if (tokens[cursor]?.value === ',' || tokens[cursor]?.value === ';') cursor += 1;
            else if (tokens[cursor]?.value !== ']') {
                markUnsupported('Falta una coma entre los widgets de «children».');
                skipExpression();
                break;
            }
        }
        if (tokens[cursor]?.value === ']') cursor += 1;
        return values;
    };

    const parseWidget = () => {
        const name = tokens[cursor++].value;
        cursor += 1; // opening parenthesis
        const props = tokens[cursor]?.value === '{' ? parseObject() : {};
        let depth = 0;
        while (cursor < tokens.length) {
            const value = tokens[cursor++].value;
            if (value === '(') depth += 1;
            else if (value === ')') {
                if (depth === 0) break;
                depth -= 1;
            }
        }
        return { __widget: true, name, props, reusableDefinition: reusableByName.get(name) || null };
    };

    const parseValue = () => {
        const token = tokens[cursor];
        if (!token) return undefined;
        if (token.type === 'string' || token.type === 'number') { cursor += 1; return token.value; }
        if (token.value === '{') return parseObject();
        if (token.value === '[') return parseArray();
        if (token.value === '(') {
            let close = cursor + 1;
            let depth = 1;
            while (close < tokens.length && depth) {
                if (tokens[close].value === '(') depth += 1;
                if (tokens[close].value === ')') depth -= 1;
                close += 1;
            }
            if (tokens[close]?.value === '=>') {
                markUnsupported('La función es válida para exportar, pero el lienzo no puede previsualizarla.', token, 'warning');
                skipExpression();
                return undefined;
            }
            cursor += 1;
            const value = parseValue();
            if (tokens[cursor]?.value === ')') cursor += 1;
            return value;
        }
        if (token.value === 'true' || token.value === 'false' || token.value === 'null') {
            cursor += 1;
            return token.value === 'null' ? null : token.value === 'true';
        }
        if (token.value === 'colors' && tokens[cursor + 1]?.value === '.') {
            const color = colors[tokens[cursor + 2]?.value];
            cursor += 3;
            if (color === undefined) markUnsupported(`No existe el color de tema «${tokens[cursor - 1]?.value}».`, token);
            return color;
        }
        if (isWidgetCall(token)) return parseWidget();
        if (token.type === 'identifier' && /^[A-Z]/.test(token.value) && tokens[cursor + 1]?.value === '(') {
            markUnsupported(`No existe el widget «${token.value}» en FletBox. Revisa el nombre.`, token);
            skipExpression();
            return undefined;
        }
        markUnsupported(`«${String(token.value)}» no es un valor literal ni un widget FletBox anidado.`, token, 'warning');
        skipExpression();
        return undefined;
    };

    let root = null;
    for (; cursor < tokens.length; cursor += 1) {
        if (isWidgetCall(tokens[cursor])) {
            root = parseWidget();
            break;
        }
    }
    if (!root && !hasUnsupportedExpression) {
        const unknown = tokens.slice(defaultExport + 1).find((token, index) =>
            token.type === 'identifier' && /^[A-Z]/.test(token.value) && tokens[defaultExport + 2 + index]?.value === '('
                && typeof fletbox[token.value] !== 'function');
        report(unknown
            ? `No existe el widget «${unknown.value}» en FletBox. Revisa el nombre.`
            : 'No encontré una llamada a un widget FletBox para dibujar la pantalla.', unknown?.index ?? source.length);
        return null;
    }
    if (!root || hasUnsupportedExpression) return null;

    const toNode = (widget) => {
        if (!widget?.__widget) return null;
        if (widget.reusableDefinition) {
            const values = { ...(widget.props || {}) };
            const componentProps = values.__content && typeof values.__content === 'object' ? values.__content : {};
            delete values.__content;
            const tree = widget.reusableDefinition.tree || {};
            return {
                name: widget.reusableDefinition.name || widget.name,
                type: resolveWidgetName(tree.type || tree.name || 'Container'),
                props: values,
                children: [],
                componentId: widget.reusableDefinition.id,
                componentProps
            };
        }
        const props = {};
        const children = [];
        for (const [key, value] of Object.entries(widget.props)) {
            if (key === 'child' || key === 'children') {
                const entries = Array.isArray(value) ? value : [value];
                for (const entry of entries) {
                    const child = toNode(entry);
                    if (child) children.push(child);
                }
            } else if (value !== undefined) {
                props[key] = value;
            }
        }
        return { name: widget.name, type: resolveWidgetName(widget.name), props, children };
    };
    return toNode(root);
};

// Traduce un módulo declarativo de pantalla al mismo formato de nodos que usa
// el lienzo. El código no se ejecuta: solo se aceptan llamadas estáticas a
// widgets exportados por FletBox y valores literales.
export const parseWidgetTreeFromCode = (source) => {
    try {
        const parsed = widgetTreeFromCode(source);
        if (!parsed) return null;
        const toCanvasNode = (node) => ({
            id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: node.name,
            type: resolveWidgetName(node.type || node.name),
            icon: 'widgets',
            family: 'Código',
            props: { ...(node.props || {}) },
            children: (node.children || []).map(toCanvasNode),
            ...(node.componentId ? { componentId: node.componentId, componentProps: { ...(node.componentProps || {}) } } : {})
        });
        return toCanvasNode(parsed);
    } catch {
        return null;
    }
};

export const getWidgetCodeDiagnostic = (source, reusableComponents = reusableComponentsForCode()) => {
    const code = String(source || '');
    if (!code.trim()) {
        return {
            severity: 'error',
            message: 'El código está vacío. Escribe una pantalla con «export default» y un widget de FletBox.',
            index: 0,
            line: 1,
            column: 1
        };
    }
    const { byPath } = reusableModuleMap(reusableComponents);
    const validReusableImports = new Set([...code.matchAll(/\bimport\s+([A-Za-z_$][\w$]*)\s+from\s*(['"])([^'"]+)\2/g)]
        .filter((match) => byPath.get(match[3]) === match[1])
        .map((match) => match[3]));
    const unsupportedImport = [
        ...code.matchAll(/\bfrom\s*(['"])([^'"]+)\1/g),
        ...code.matchAll(/\bimport\s*(['"])([^'"]+)\1/g)
    ].find((match) => match[2] !== 'flet-box' && !validReusableImports.has(match[2]));
    if (unsupportedImport) {
        const issue = {
            severity: 'error',
            message: `El import «${unsupportedImport[2]}» no está disponible en el proyecto exportado. Usa widgets de «flet-box».`,
            index: unsupportedImport.index
        };
        const before = code.slice(0, issue.index);
        issue.line = before.split('\n').length;
        issue.column = before.length - before.lastIndexOf('\n');
        return issue;
    }
    let diagnostic = null;
    const tree = widgetTreeFromCode(code, (issue) => {
        if (!diagnostic) diagnostic = issue;
    }, reusableComponents);
    if (!diagnostic && tree) {
        const inspect = (node) => {
            if (!node || diagnostic) return;
            if (node.componentId) return;
            const name = resolveWidgetName(node.type || node.name || 'Container');
            const descriptors = WIDGET_PROPS[name] || [];
            const known = new Set(['child', 'children', '_navigationTarget', '_action', 'rightActions', 'leadingIcon']);
            for (const descriptor of descriptors) {
                known.add(descriptor.name);
                for (const alias of descriptor.aliases || []) known.add(alias);
            }
            const invalid = Object.keys(node.props || {}).find((key) => !known.has(key));
            if (invalid) {
                const searchFrom = Math.max(0, code.indexOf(`${node.name}(`));
                const index = code.indexOf(`${invalid}:`, searchFrom);
                diagnostic = {
                    severity: 'error',
                    message: `«${invalid}» no es una prop válida de ${name}. Revisa el nombre o consulta sus props.`,
                    index: index < 0 ? searchFrom : index
                };
                return;
            }
            (node.children || []).forEach(inspect);
        };
        inspect(tree);
        if (!diagnostic) {
            const imported = new Set([...code.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]flet-box['"]/g)]
                .flatMap((match) => match[1].split(',').map((name) => name.trim().split(/\s+as\s+/)[0])));
            const missing = [];
            const collect = (node) => {
                if (!node || node.componentId) return;
                const name = resolveWidgetName(node.type || node.name);
                if (!imported.has(name) && !missing.includes(name)) missing.push(name);
                (node.children || []).forEach(collect);
            };
            collect(tree);
            if (missing.length) {
                const widget = missing[0];
                const index = code.indexOf(`${widget}(`);
                diagnostic = {
                    severity: 'warning',
                    message: `Falta importar ${missing.join(', ')} desde «flet-box». Al guardar, el editor generará los imports correctos.`,
                    index: index < 0 ? 0 : index
                };
            }
        }
    }
    if (!diagnostic) return null;
    const before = code.slice(0, diagnostic.index);
    diagnostic.line = before.split('\n').length;
    diagnostic.column = before.length - before.lastIndexOf('\n');
    return diagnostic;
};

export const renderComponentCode = (source) => {
    try {
        const tree = widgetTreeFromCode(source, null, reusableComponentsForCode());
        return tree ? renderNodeWidget(tree) : null;
    } catch {
        return null;
    }
};
