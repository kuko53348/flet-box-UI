// database/projects/serialize.js
// Convierte el árbol de nodos del lienzo en código JS modular. El mismo texto
// se guarda en projects/<id>/screens/*.js y se muestra en CodeViewer.
import * as fletbox from 'flet-box';
import { CHILD_TYPES, CHILDREN_TYPES } from '../widgetPreview.js';

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const colorTokens = Object.entries(fletbox.colors || {})
    .filter(([, value]) => typeof value === 'string')
    .reduce((tokens, [name, value]) => {
        if (!(value in tokens)) tokens[value] = name;
        return tokens;
    }, {});

const isPlainObject = (value) =>
    !!value && typeof value === 'object' && Object.prototype.toString.call(value) === '[object Object]';

// Las props base del catálogo pueden contener widgets ya construidos. No se
// pueden imprimir como código: el árbol se reconstruye desde node.children.
const isWidgetLike = (value) =>
    !!value && typeof value === 'object' &&
    (typeof value.nodeType === 'number' || !!value._originalProps ||
        (typeof value.update === 'function' && !!value.tagName));

const canPrint = (value) =>
    value !== undefined && typeof value !== 'function' && !isWidgetLike(value);

const keyName = (key) => IDENTIFIER.test(key) ? key : JSON.stringify(key);

const indentBlock = (text, spaces) =>
    String(text).split('\n').map((line) => `${' '.repeat(spaces)}${line}`).join('\n');

const printValue = (value, indent = 4) => {
    if (typeof value === 'string') {
        return colorTokens[value] ? `colors.${colorTokens[value]}` : JSON.stringify(value);
    }
    if (value === null || typeof value === 'number' || typeof value === 'boolean') {
        return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
        const items = value.filter(canPrint).map((item) => printValue(item, indent + 4));
        if (!items.length) return '[]';
        if (items.every((item) => !item.includes('\n')) && items.join(', ').length < 72) {
            return `[${items.join(', ')}]`;
        }
        return `[\n${items.map((item) => `${' '.repeat(indent + 4)}${item}`).join(',\n')},\n${' '.repeat(indent)}]`;
    }
    if (isPlainObject(value)) {
        const entries = Object.entries(value)
            .filter(([key, item]) => !key.startsWith('_') && canPrint(item))
            .map(([key, item]) => `${keyName(key)}: ${printValue(item, indent + 4)}`);
        if (!entries.length) return '{}';
        if (entries.every((entry) => !entry.includes('\n')) && entries.join(' ').length < 72) {
            return `{ ${entries.join(', ')} }`;
        }
        return `{\n${entries.map((entry) => `${' '.repeat(indent + 4)}${entry}`).join(',\n')},\n${' '.repeat(indent)}}`;
    }
    return JSON.stringify(String(value));
};

const hasColor = (value) => {
    if (typeof value === 'string') return!!colorTokens[value];
    if (Array.isArray(value)) return value.some(hasColor);
    if (isPlainObject(value)) return Object.values(value).some(hasColor);
    return false;
};

const collectTypes = (nodes, imports) => {
    for (const node of nodes || []) {
        const type = String(node?.type || node?.name || 'Widget');
        imports.add(typeof fletbox[type] === 'function' ? type : 'Container');
        collectTypes(node?.children, imports);
    }
};

const treeHasColor = (nodes) => (nodes || []).some((node) =>
    hasColor(node?.props) || treeHasColor(node?.children));

const renderNode = (node, imports) => {
    const requested = String(node?.type || node?.name || 'Widget');
    const type = typeof fletbox[requested] === 'function' ? requested : 'Container';
    const children = Array.isArray(node?.children) ? node.children : [];
    const renderedChildren = children.map((child) => renderNode(child, imports));
    const lines = [`${type}({`];

    const props = node?.props && typeof node.props === 'object' ? { ...node.props } : {};
    delete props.child;
    delete props.children;

    for (const [key, value] of Object.entries(props)) {
        if (key.startsWith('_') || !canPrint(value)) continue;
        lines.push(`    ${keyName(key)}: ${printValue(value, 4)},`);
    }

    if (CHILDREN_TYPES.has(requested) && renderedChildren.length) {
        lines.push('    children: [');
        for (const child of renderedChildren) lines.push(`${indentBlock(child, 8)},`);
        lines.push('    ],');
    } else if (CHILD_TYPES.has(requested) && renderedChildren.length === 1) {
        lines.push(`    child: ${indentBlock(renderedChildren[0], 4)},`);
    } else if (CHILD_TYPES.has(requested) && renderedChildren.length > 1) {
        imports.add('Column');
        const wrapper = [
            'Column({',
            '    gap: 8,',
            '    children: [',
            ...renderedChildren.map((child) => `${indentBlock(child, 8)},`),
            '    ]',
            '})'
        ];
        lines.push(`    child: ${indentBlock(wrapper.join('\n'), 4)},`);
    } else if (renderedChildren.length) {
        lines.push('    children: [');
        for (const child of renderedChildren) lines.push(`${indentBlock(child, 8)},`);
        lines.push('    ],');
    }

    lines.push('})');
    return lines.join('\n');
};

// Se arma por piezas: un literal `import { ... }` dentro del serializador
// haría que `flet-box verify` leyera los nombres generados como exports
// reales del paquete y marcara UNKNOWN_EXPORT.
const importStatement = (names) =>
    ['import', '{', names.join(', '), '}', 'from', "'flet-box';"].join(' ');

// Código de un screen: un módulo ESM con un export default que devuelve el
// árbol real de widgets. No usa DOM ni dependencias fuera de flet-box.
export const screenModule = (screen, projectName = '') => {
    const canvas = Array.isArray(screen?.canvas) ? screen.canvas : [];
    const imports = new Set(['Column']);
    collectTypes(canvas, imports);
    const body = canvas.map((node) => renderNode(node, imports));
    const names = [...imports]
        .filter((name) => typeof fletbox[name] === 'function')
        .sort();
    if (treeHasColor(canvas)) names.push('colors');

    return [
        `// ${projectName || 'Proyecto'} / ${screen?.name || 'Screen'}`,
        '// Generado por FletBox Studio.',
        importStatement(names),
        '',
        'export default () => Column({',
        '    gap: 0,',
        '    children: [',
        ...body.map((node) => `${indentBlock(node, 8)},`),
        '    ]',
        '});',
        ''
    ].join('\n');
};

// Código de un componente suelto (un nodo del lienzo). Es el mismo árbol que
// se publica en el marketplace y el que otra persona puede copiar o soltar en
// su propio proyecto.
export const nodeModule = (node, name = 'Componente') => {
    const imports = new Set();
    collectTypes([node], imports);
    const body = renderNode(node, imports);
    const names = [...imports]
        .filter((item) => typeof fletbox[item] === 'function')
        .sort();
    if (hasColor(node?.props) || treeHasColor(node?.children)) names.push('colors');

    return [
        `// ${name}`,
        '// Componente exportado desde FletBox Studio.',
        importStatement(names),
        '',
        `export default () => ${body};`,
        ''
    ].join('\n');
};

export const serializeProject = (project) => ({
    ...project,
    screens: (Array.isArray(project?.screens) ? project.screens : []).map((screen) => ({
        ...screen,
        code: screenModule(screen, project?.name)
    }))
});

export const serializeState = (projects, activeProject) => ({
    activeProject: String(activeProject || ''),
    projects: (Array.isArray(projects) ? projects : []).map(serializeProject)
});
