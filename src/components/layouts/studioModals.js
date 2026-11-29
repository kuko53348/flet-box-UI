// components/layouts/studioModals.js
// Los overlays del Studio viven en document.body y no se desmontan al cambiar
// de ruta. Este registro pequeño evita que queden dos modales abiertos a la vez
// y da un único punto para abrirlos o cerrarlos.
const registry = new Map();

export const registerStudioModal = (name, instance) => {
    registry.set(name, instance);
    return instance;
};

export const openStudioModal = (name) => {
    registry.forEach((modal, key) => {
        if (key !== name && modal && modal.isOpen) modal.close();
    });
    const modal = registry.get(name);
    if (modal) modal.open();
    return modal;
};

export const closeStudioModal = (name) => {
    const modal = registry.get(name);
    if (modal && modal.isOpen) modal.close();
};
