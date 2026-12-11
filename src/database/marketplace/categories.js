// Categorías compartidas por el marketplace y el modal de publicación.
// La categoría se guarda con el componente; si un componente antiguo no la
// trae, se infiere de su nombre y etiquetas para que no quede fuera del menú.
export const CATEGORIES = [
    { id: 'all', label: 'Todos', icon: 'apps' },
    { id: 'layout', label: 'Diseños', icon: 'dashboard' },
    { id: 'component', label: 'Componentes', icon: 'widgets' },
    { id: 'input', label: 'Entradas', icon: 'text_fields' },
    { id: 'navigation', label: 'Navegación', icon: 'menu' },
    { id: 'data', label: 'Datos', icon: 'table_chart' },
    { id: 'feedback', label: 'Notificaciones', icon: 'notifications' },
    { id: 'other', label: 'Otros', icon: 'more_horiz' }
];

export const CATEGORY_OPTIONS = CATEGORIES
    .filter((category) => category.id !== 'all')
    .map(({ id, label }) => ({ value: id, label }));

// Las plantillas son pantallas completas: se agrupan por tipo de app, no por
// el widget protagonista. `labelKey` apunta al diccionario de la app para que
// la sección se traduzca con el resto del Studio.
export const TEMPLATE_CATEGORIES = [
    { id: 'all', labelKey: 'tplCatAll', icon: 'apps' },
    { id: 'finanzas', labelKey: 'tplCatFinance', icon: 'account_balance_wallet' },
    { id: 'salud', labelKey: 'tplCatHealth', icon: 'favorite' },
    { id: 'viajes', labelKey: 'tplCatTravel', icon: 'flight' },
    { id: 'comercio', labelKey: 'tplCatCommerce', icon: 'storefront' },
    { id: 'social', labelKey: 'tplCatSocial', icon: 'people' },
    { id: 'trabajo', labelKey: 'tplCatWork', icon: 'work' },
    { id: 'multimedia', labelKey: 'tplCatMedia', icon: 'play_circle' },
    { id: 'acceso', labelKey: 'tplCatAccess', icon: 'login' }
];

export const templateCategoryOf = (item) => {
    const declared = String(item?.category || '').toLowerCase();
    return TEMPLATE_CATEGORIES.some((category) => category.id === declared)
        ? declared
        : 'all';
};

const RULES = [
    { id: 'layout', pattern: /(layout|row|column|grid|stack|container|card|divider|panel)/ },
    { id: 'input', pattern: /(input|field|form|select|checkbox|switch|search|text)/ },
    { id: 'navigation', pattern: /(nav|menu|tab|breadcrumb|drawer)/ },
    { id: 'data', pattern: /(chart|table|list|data|badge|chip|avatar)/ },
    { id: 'feedback', pattern: /(snack|dialog|modal|toast|alert|progress|loading)/ }
];

const guessCategory = (item) => {
    const text = [item?.name, item?.description, item?.type, ...(Array.isArray(item?.tags) ? item.tags : [])]
        .join(' ')
        .toLowerCase();
    const match = RULES.find((rule) => rule.pattern.test(text));
    return match ? match.id : 'component';
};

export const categoryOf = (item) => {
    const declared = String(item?.category || '').toLowerCase();
    return CATEGORIES.some((category) => category.id === declared)
        ? declared
        : guessCategory(item);
};

export default CATEGORIES;
