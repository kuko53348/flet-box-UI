// components/editors/ActionFieldsMeta.js
// Catálogos compartidos de acciones del ActionEditor: tipos, lados de drawer,
// tipos de snackbar y config por defecto. Viven aparte para que los módulos de
// campos (ActionFields*) no arrastren el shell del editor y cada archivo del
// editor quede con 3–7 campos por paso (regla CROWDED_FORM).
export const ACTION_TYPES = [
    { value: 'none', label: 'Sin acción', icon: 'block', desc: 'No hace nada al pulsar' },
    { value: 'navigate', label: 'Ir a pantalla', icon: 'arrow_forward', desc: 'Navega a otra pantalla del proyecto' },
    { value: 'back', label: 'Volver atrás', icon: 'arrow_back', desc: 'Retrocede en el historial' },
    { value: 'openDrawer', label: 'Abrir Drawer', icon: 'menu_open', desc: 'Abre el menú lateral (izquierdo o derecho)' },
    { value: 'closeDrawer', label: 'Cerrar Drawer', icon: 'close', desc: 'Cierra cualquier drawer abierto' },
    { value: 'snackbar', label: 'Mostrar SnackBar', icon: 'announcement', desc: 'Muestra un mensaje temporal' },
    { value: 'setState', label: 'Cambiar estado', icon: 'toggle_on', desc: 'Modifica una variable de estado' },
    { value: 'custom', label: 'Código personalizado', icon: 'code', desc: 'Ejecuta código JS arbitrario' }
];

export const DRAWER_SIDES = [
    { value: 'left', label: 'Izquierdo' },
    { value: 'right', label: 'Derecho' }
];

export const SNACKBAR_TYPES = [
    { value: 'success', label: 'Éxito', color: 'success' },
    { value: 'error', label: 'Error', color: 'danger' },
    { value: 'warning', label: 'Advertencia', color: 'warning' },
    { value: 'info', label: 'Info', color: 'primary' }
];

export const getDefaultConfig = (type) => {
    switch (type) {
        case 'navigate': return { screenId: '', transition: 'slide' };
        case 'openDrawer': return { side: 'left' };
        case 'snackbar': return { message: 'Acción realizada', type: 'success', duration: 3000 };
        case 'setState': return { key: '', value: '' };
        case 'custom': return { code: 'console.log("Acción personalizada");' };
        default: return {};
    }
};
