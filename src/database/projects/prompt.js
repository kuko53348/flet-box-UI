// database/projects/prompt.js
// Describe el proyecto como un prompt que una IA puede ejecutar: qué app es,
// qué pantallas tiene, qué widgets y acciones, qué datos y qué reglas respetar.

const MAX_DEPTH = 6;

/** Una línea por nodo, con lo que un modelo necesita para reconstruirlo. */
const describeNode = (node, depth = 0) => {
    if (!node || depth > MAX_DEPTH) return [];
    const type = node.type || node.name || 'Widget';
    const props = node.props || {};
    const interesting = [];
    for (const key of ['text', 'label', 'title', 'value', 'placeholder', 'repeat', 'href', 'src', 'route']) {
        const value = props[key];
        if (value !== undefined && value !== null && typeof value !== 'object' && String(value).trim()) {
            interesting.push(`${key}: ${JSON.stringify(String(value)).slice(0, 80)}`);
        }
    }
    if (props._navigationTarget) interesting.push(`navega a: ${props._navigationTarget}`);
    const actions = Array.isArray(props._actions) ? props._actions : props._action ? [props._action] : [];
    if (actions.length) interesting.push(`acciones: ${actions.map((action) => action.type).join(' -> ')}`);
    const extra = interesting.length ? ` (${interesting.join('; ')})` : '';
    const lines = [`${'  '.repeat(depth)}- ${type}${extra}`];
    for (const child of Array.isArray(node.children) ? node.children : []) {
        lines.push(...describeNode(child, depth + 1));
    }
    return lines;
};

/**
 * El prompt del proyecto entero.
 * @param {any} project
 * @param {{ appName?: string }} [options]
 * @returns {string}
 */
export const projectPrompt = (project, options = {}) => {
    const name = options.appName || project?.name || 'Mi app';
    const screens = Array.isArray(project?.screens) ? project.screens : [];
    const datasets = Array.isArray(project?.datasets) ? project.datasets : [];
    const lines = [
        `# Construye la app "${name}" con FletBox`,
        '',
        'FletBox es un framework de UI en JavaScript vanilla (ESM, sin dependencias de runtime).',
        'Un widget es una función que devuelve un HTMLElement: Widget({ ...props }).',
        '',
        '## Pantallas',
        ''
    ];
    for (const screen of screens) {
        lines.push(`### ${screen.name}`);
        const canvas = Array.isArray(screen.canvas) ? screen.canvas : [];
        if (!canvas.length) lines.push('- (vacía)');
        for (const node of canvas) lines.push(...describeNode(node));
        lines.push('');
    }
    if (datasets.length) {
        lines.push('## Datos', '');
        for (const dataset of datasets) {
            lines.push(`- ${dataset.name}: ${(dataset.rows || []).length} fila(s), claves: ${(dataset.keys || []).join(', ')}`);
        }
        lines.push('');
    }
    lines.push(
        '## Reglas obligatorias',
        '',
        '- JavaScript ESM, imports con extensión: import { Text } from "flet-box";',
        '- Sin React/Vue/Svelte/jQuery/Tailwind/CDN ni dependencias en runtime.',
        '- Props planas, nunca un objeto style. Hijos en child/children.',
        '- Colores solo con tokens colors.* (nunca hexadecimal en una pantalla).',
        '- Sin argumentos posicionales: Widget({ ... }).',
        '- Las listas se repiten con repeat: "{{datasets.x.rows}}" y dentro {{item.campo}}, {{index}}, {{number}}.',
        '- Las acciones de un widget son _actions: [{ type: "request" | "setVar" | "deleteVar" | "navigate" | "snackbar", config }].',
        '',
        '## Entrega',
        '',
        'Implementa cada pantalla como una función FletBox, con datos de ejemplo cuando no haya API, y un runApp(App).'
    );
    return lines.join('\n');
};

export default projectPrompt;
