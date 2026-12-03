// widgets reutilizables: plantillas y fábrica para construir el widget real
// que corresponde a cada entrada del catálogo. Se usa tanto en el playground
// de edición como en el lienzo de arrastrar y soltar.
import * as fletbox from 'flet-box';
import { Column, Container, Text, colors } from 'flet-box';

let reusableComponentResolver = () => null;
const INSTANCE_PROP_LABELS = {
    text: 'Texto',
    title: 'Título',
    subtitle: 'Subtítulo',
    label: 'Etiqueta',
    placeholder: 'Placeholder',
    src: 'Imagen (URL)',
    alt: 'Texto alternativo'
};

export const registerReusableComponentResolver = (resolver) => {
    reusableComponentResolver = typeof resolver === 'function' ? resolver : () => null;
};

export const reusableComponentFields = (tree) => {
    const fields = [];
    const counts = {};
    const visit = (node, path = '', depth = 0) => {
        if (!node || typeof node !== 'object') return;
        if (depth > 0) {
            for (const [key, value] of Object.entries(node.props || {})) {
                if (!(key in INSTANCE_PROP_LABELS) || !['string', 'number'].includes(typeof value)) continue;
                counts[key] = (counts[key] || 0) + 1;
                fields.push({
                    path: `${path}.props.${key}`,
                    key,
                    label: `${INSTANCE_PROP_LABELS[key]}${counts[key] > 1 ? ` ${counts[key]}` : ''}`,
                    value
                });
            }
        }
        (Array.isArray(node.children) ? node.children : []).forEach((child, index) =>
            visit(child, `${path ? `${path}.` : ''}children.${index}`, depth + 1));
    };
    visit(tree);
    return fields;
};

const setNestedNodeProp = (node, parts, value) => {
    if (!node || parts.length < 4 || parts[0] !== 'children') return node;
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
    AdMob: { label: 'Vista previa de AdMob' },
    AdSense: { label: 'Vista previa de AdSense' },
    AlertDialog: { title: 'Título', content: label('Contenido') },
    AppBar: { title: 'AppBar' },
    Audio: { controls: true, muted: true },
    Avatar: { name: 'Ana' },
    Badge: { label: '3', child: label('Mensajes') },
    BottomNavigation: { items: [{ icon: 'home', label: 'Inicio' }] },
    BottomSheet: { title: 'Título', content: label('Contenido') },
    Button: { text: 'Guardar' },
    Card: { child: label('Card') },
    Carousel: { children: [label('Uno'), label('Dos')] },
    Chart: { type: 'line', data: [18, 42, 30, 55, 46], labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'], height: 220 },
    Checkbox: { label: 'Aceptar' },
    Chip: { label: 'Chip' },
    CodeViewer: { code: 'const x = 1;' },
    CircularBar: { value: 72, label: 'Progreso' },
    CircularChart: { data: [
        { value: 60, label: 'Directo', color: colors.primary },
        { value: 40, label: 'Referidos', color: colors.success }
    ] },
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
    Inspector: { widget: label('Vista previa'), indent: 0 },
    InstallButton: { text: 'Instalar app' },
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
    Skeleton: { variant: 'card', height: 120 },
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
    Video: { width: '100%', height: 180, controls: true, muted: true, poster: './src/assets/icon-192.png' }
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
export const renderNodeWidget = (node, overrides = {}) => {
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
    const children = (Array.isArray(node.children) ? node.children : [])
        .map((child) => renderNodeWidget(child));
    const childProps = requested === 'AppBar' && children.length
        ? { leading: children[0] }
        : CHILDREN_TYPES.has(requested)
        ? { children }
        : CHILD_TYPES.has(requested)
            ? { child : children.length === 1 ? children[0] : (children.length ? Column({ gap : 8, children }): null) }
            : {};
    return createRealWidget(node.name || requested, { ...(node.props || {}), ...overrides, ...childProps });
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
            tokens.push({ type: 'string', value });
            index += raw.length;
            continue;
        }
        const identifier = rest.match(/^[A-Za-z_$][\w$]*/);
        if (identifier) {
            tokens.push({ type: 'identifier', value: identifier[0] });
            index += identifier[0].length;
            continue;
        }
        const number = rest.match(/^-?(?:\d+\.?\d*|\.\d+)/);
        if (number) {
            tokens.push({ type: 'number', value: Number(number[0]) });
            index += number[0].length;
            continue;
        }
        const operator = ['...', '=>', '?.', '??'].find((item) => rest.startsWith(item));
        if (operator) {
            tokens.push({ type: 'punctuation', value: operator });
            index += operator.length;
            continue;
        }
        tokens.push({ type: 'punctuation', value: source[index] });
        index += 1;
    }
    return tokens;
};

const widgetTreeFromCode = (source) => {
    if (typeof source !== 'string' || !source.trim()) return null;
    const tokens = tokenizeWidgetCode(source);
    const defaultExport = tokens.findIndex((token, index) =>
        token.value === 'default' && tokens[index - 1]?.value === 'export');
    if (defaultExport < 0) return null;
    let cursor = defaultExport + 1;
    const isWidgetCall = (token, offset = 0) => token?.type === 'identifier'
        && typeof fletbox[token.value] === 'function'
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
            if (tokens[cursor].value === ',') { cursor += 1; continue; }
            if (tokens[cursor].value === '...') { cursor += 1; skipExpression(); continue; }
            const key = tokens[cursor];
            if (!['identifier', 'string', 'number'].includes(key.type)) { skipExpression(); break; }
            cursor += 1;
            if (tokens[cursor]?.value !== ':') { skipExpression(); continue; }
            cursor += 1;
            object[String(key.value)] = parseValue();
            if (tokens[cursor]?.value === ',') cursor += 1;
            else if (tokens[cursor]?.value !== '}') { skipExpression(); break; }
        }
        if (tokens[cursor]?.value === '}') cursor += 1;
        return object;
    };

    const parseArray = () => {
        const values = [];
        cursor += 1;
        while (cursor < tokens.length && tokens[cursor].value !== ']') {
            if (tokens[cursor].value === ',') { cursor += 1; continue; }
            values.push(parseValue());
            if (tokens[cursor]?.value === ',') cursor += 1;
            else if (tokens[cursor]?.value !== ']') { skipExpression(); break; }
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
        return { __widget: true, name, props };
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
            if (tokens[close]?.value === '=>') { skipExpression(); return undefined; }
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
            return color;
        }
        if (isWidgetCall(token)) return parseWidget();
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
    if (!root) return null;

    const toNode = (widget) => {
        if (!widget?.__widget) return null;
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

export const renderComponentCode = (source) => {
    try {
        const tree = widgetTreeFromCode(source);
        return tree ? renderNodeWidget(tree) : null;
    } catch {
        return null;
    }
};
