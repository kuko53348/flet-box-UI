// Nombre y archivo únicos para cada componente reutilizable exportado.
export const reusableComponentIdentifier = (component, index) => {
    const words = String(component?.name || 'Component').normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '').match(/[a-zA-Z0-9]+/g) || ['Component'];
    return `Reusable${words.map((word) => word[0].toUpperCase() + word.slice(1)).join('')}${index + 1}`;
};

export const reusableComponentModule = (component, index) => {
    const exportName = reusableComponentIdentifier(component, index);
    return { exportName, fileName: `${exportName}.js` };
};
