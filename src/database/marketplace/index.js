// database/marketplace/index.js
// Cliente del marketplace que vive en flet-box-UI-server. Los componentes se
// guardan en components/<id>.js junto a un índice con metadatos y el árbol del
// widget. Si el servidor no está levantado, la pantalla sigue mostrando dos
// ejemplos para que se pueda explorar sin red.
import { httpDelete, httpGet, httpPost } from 'flet-box';

const API = '/api/components';
const TEMPLATES_API = '/api/templates';

const FALLBACK = [
    {
        id: 'component-seed-button',
        name: 'Botón principal',
        description: 'Botón filled con icono, listo para acciones de guardado.',
        tags: ['button', 'primary'],
        category: 'component',
        author: 'FletBox',
        downloads: 0,
        code: [
            "import { Button, colors } from 'flet-box';",
            '',
            'export default () => Button({',
            "    text: 'Guardar',",
            "    iconLeft: 'check',",
            '    bgColor: colors.primary,',
            '    color: colors.onPrimary',
            '});',
            ''
        ].join('\n'),
        tree: {
            id: 'seed-button', name: 'Button', type: 'Button', icon: 'smart_button', family: '',
            props: { text: 'Guardar', iconLeft: 'check' }, children: []
        }
    },
    {
        id: 'component-seed-search',
        name: 'Campo de búsqueda',
        description: 'Input de búsqueda con icono y botón para limpiar.',
        tags: ['input', 'search'],
        category: 'input',
        author: 'FletBox',
        downloads: 0,
        code: [
            "import { Input } from 'flet-box';",
            '',
            'export default () => Input({',
            "    placeholder: 'Buscar...',",
            "    iconLeft: 'search',",
            '    clearable: true,',
            "    type: 'search'",
            '});',
            ''
        ].join('\n'),
        tree: {
            id: 'seed-search', name: 'Input', type: 'Input', icon: 'search', family: '',
            props: { placeholder: 'Buscar...', iconLeft: 'search', clearable: true, type: 'search' }, children: []
        }
    }
];

export const listComponents = async() => {
    try {
        const data = await httpGet(API, { timeout: 4000 });
        if (!Array.isArray(data?.items)) throw new Error('Respuesta del marketplace no válida');
        return { items: data.items, offline: false };
    } catch (error) {
        // Sin servidor (p. ej. el sitio estático en GitHub Pages) el
        // catálogo se sirve como snapshot estático en api-data/, generado
        // en el build desde los mismos datos que lee el servidor Node.
        try {
            const res = await fetch('./api-data/components.json');
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data?.items)) return { items: data.items, offline: true };
            }
        } catch {
            // Sin snapshot tampoco: ejemplos locales de abajo.
        }
        if (error?.response && error.response.status !== 404) throw error;
        return { items: FALLBACK, offline: true };
    }
};

export const publishComponent = (payload) =>
    httpPost(API, {
        body: payload,
        headers: { 'Content-Type': 'application/json' },
        timeout: 8000
    });

export const registerCopy = (id) =>
    httpPost(`${API}/${encodeURIComponent(id)}/copy`, { timeout: 4000 });

export const deleteComponent = (id) =>
    httpDelete(`${API}/${encodeURIComponent(id)}`, { timeout: 4000 });

// Las plantillas viven en su propia ruta: son pantallas completas (árbol + código),
// no piezas sueltas, y aplicarlas crea un screen nuevo en vez de soltar un nodo.
export const listTemplates = async() => {
    try {
        const data = await httpGet(TEMPLATES_API, { timeout: 4000 });
        if (!Array.isArray(data?.items)) throw new Error('Respuesta de plantillas no válida');
        return { items: data.items, offline: false };
    } catch (error) {
        // Igual que el marketplace: sin servidor, el snapshot estático
        // publicado en api-data/ (build de Pages) alimenta la sección.
        try {
            const res = await fetch('./api-data/templates.json');
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data?.items)) return { items: data.items, offline: true };
            }
        } catch {
            // Sin snapshot tampoco: lista vacía.
        }
        if (error?.response && error.response.status !== 404) throw error;
        return { items: [], offline: true };
    }
};

export const publishTemplate = (payload) =>
    httpPost(TEMPLATES_API, {
        body: payload,
        headers: { 'Content-Type': 'application/json' },
        timeout: 8000
    });

export const registerTemplateUse = (id) =>
    httpPost(`${TEMPLATES_API}/${encodeURIComponent(id)}/copy`, { timeout: 4000 });

export const deleteTemplate = (id) =>
    httpDelete(`${TEMPLATES_API}/${encodeURIComponent(id)}`, { timeout: 4000 });

export default listComponents;
