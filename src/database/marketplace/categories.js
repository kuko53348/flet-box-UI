// Categorías compartidas por el marketplace y el modal de publicación.
// La categoría se guarda con el componente; si un componente antiguo no la
// trae, se infiere de su nombre y etiquetas para que no quede fuera del menú.
export const CATEGORIES = [
    { id: 'all', label: 'Todos', icon: 'apps' },
    { id: 'layout', label: 'Layouts', icon: 'dashboard' },
    { id: 'component', label: 'Components', icon: 'widgets' },
    { id: 'input', label: 'Inputs', icon: 'text_fields' },
    { id: 'navigation', label: 'Navigation', icon: 'menu' },
    { id: 'data', label: 'Data display', icon: 'table_chart' },
    { id: 'feedback', label: 'Feedback', icon: 'notifications' },
    { id: 'other', label: 'Otros', icon: 'more_horiz' }
];

export const CATEGORY_OPTIONS = CATEGORIES
    .filter((category) => category.id !== 'all')
    .map(({ id, label }) => ({ value: id, label }));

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
