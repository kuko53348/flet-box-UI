// components/editors/ActionEditor.js
// Editor de acciones para onPress/onClick: navegación, UI, estado, custom.
import { Button, Column, Container, Dropdown, Icon, Input, Row, Text, colors, useState, goTo, openDrawer, closeDrawer, SnackBar, Stepper } from 'flet-box';
import { getScreens, getActiveScreen } from '../../database/projects/index.js';

const ACTION_TYPES = [
    { value: 'none', label: 'Sin acción', icon: 'block', desc: 'No hace nada al pulsar' },
    { value: 'navigate', label: 'Ir a pantalla', icon: 'arrow_forward', desc: 'Navega a otra pantalla del proyecto' },
    { value: 'back', label: 'Volver atrás', icon: 'arrow_back', desc: 'Retrocede en el historial' },
    { value: 'openDrawer', label: 'Abrir Drawer', icon: 'menu_open', desc: 'Abre el menú lateral (izquierdo o derecho)' },
    { value: 'closeDrawer', label: 'Cerrar Drawer', icon: 'close', desc: 'Cierra cualquier drawer abierto' },
    { value: 'snackbar', label: 'Mostrar SnackBar', icon: 'announcement', desc: 'Muestra un mensaje temporal' },
    { value: 'setState', label: 'Cambiar estado', icon: 'toggle_on', desc: 'Modifica una variable de estado' },
    { value: 'custom', label: 'Código personalizado', icon: 'code', desc: 'Ejecuta código JS arbitrario' }
];

const DRAWER_SIDES = [
    { value: 'left', label: 'Izquierdo' },
    { value: 'right', label: 'Derecho' }
];

const SNACKBAR_TYPES = [
    { value: 'success', label: 'Éxito', color: 'success' },
    { value: 'error', label: 'Error', color: 'danger' },
    { value: 'warning', label: 'Advertencia', color: 'warning' },
    { value: 'info', label: 'Info', color: 'primary' }
];

export const ActionEditor = ({
    widgetName,
    currentAction,
    onChange,
    stateKey = 'action',
    availableScreens = []
}) => {
    const [actionType, setActionType] = useState(`${stateKey}.type`, currentAction?.type || 'none');
    const [config, setConfig] = useState(`${stateKey}.config`, currentAction?.config || {});
    const [step, setStep] = useState(`${stateKey}.step`, 0);

    const typeInfo = ACTION_TYPES.find(t => t.value === actionType.valueOf()) || ACTION_TYPES[0];
    const screens = availableScreens.length > 0 ? availableScreens : getScreens();

    const steps = [
        { title: 'Tipo', subtitle: '¿Qué hace el botón?' },
        { title: 'Config', subtitle: 'Parámetros de la acción' },
        { title: 'Preview', subtitle: 'Código generado' }
    ];

    const updateAction = (patch = {}) => {
        const newConfig = { ...config.valueOf(), ...patch };
        setConfig(newConfig);
        const newAction = { type: actionType.valueOf(), config: newConfig };
        onChange?. (newAction);
    };

    const handleTypeChange = (newType) => {
        setActionType(newType);
        // Reset config when type changes
        const defaults = getDefaultConfig(newType);
        setConfig(defaults);
        onChange?. ({ type: newType, config: defaults });
    };

    const getDefaultConfig = (type) => {
        switch (type) {
            case 'navigate': return { screenId: '', transition: 'slide' };
            case 'openDrawer': return { side: 'left' };
            case 'snackbar': return { message: 'Acción realizada', type: 'success', duration: 3000 };
            case 'setState': return { key: '', value: '' };
            case 'custom': return { code: 'console.log("Acción personalizada");' };
            default: return {};
        }
    };

    const renderConfigFields = () => {
        switch (actionType.valueOf()) {
            case 'navigate': {
                const screenOptions = [
                    { label: 'Seleccionar pantalla...', value: '' },
                    ...screens.map(s => ({ label: s.name, value: s.id }))
                ];
                return Column({
                    gap: 12,
                    children: [
                        Dropdown({
                            label: 'Pantalla destino',
                            placeholder: 'Elige una pantalla',
                            value: config.valueOf()?.screenId || '',
                            options: screenOptions,
                            onPress: (value) => updateAction({ screenId: value })
                        }),
                        Dropdown({
                            label: 'Transición',
                            value: config.valueOf()?.transition || 'slide',
                            options: [
                                { label: 'Slide (por defecto)', value: 'slide' },
                                { label: 'Fade', value: 'fade' },
                                { label: 'Instant', value: 'none' }
                            ],
                            onPress: (value) => updateAction({ transition: value })
                        })
                    ]
                });
            }
            case 'openDrawer': {
                return Column({
                    gap: 12,
                    children: [
                        Dropdown({
                            label: 'Lado del Drawer',
                            value: config.valueOf()?.side || 'left',
                            options: DRAWER_SIDES,
                            onPress: (value) => updateAction({ side: value })
                        })
                    ]
                });
            }
            case 'snackbar': {
                return Column({
                    gap: 12,
                    children: [
                        Input({
                            label: 'Mensaje',
                            placeholder: 'Texto a mostrar',
                            value: config.valueOf()?.message || '',
                            onChange: (value) => updateAction({ message: value })
                        }),
                        Dropdown({
                            label: 'Tipo',
                            value: config.valueOf()?.type || 'success',
                            options: SNACKBAR_TYPES,
                            onPress: (value) => updateAction({ type: value })
                        }),
                        Input({
                            label: 'Duración (ms)',
                            type: 'number',
                            value: String(config.valueOf()?.duration || 3000),
                            onChange: (value) => updateAction({ duration: Number(value) })
                        })
                    ]
                });
            }
            case 'setState': {
                return Column({
                    gap: 12,
                    children: [
                        Input({
                            label: 'Clave de estado',
                            placeholder: 'ej: user.isLoggedIn',
                            value: config.valueOf()?.key || '',
                            onChange: (value) => updateAction({ key: value })
                        }),
                        Input({
                            label: 'Valor',
                            placeholder: 'true, false, "texto", 123, {json}',
                            value: String(config.valueOf()?.value || ''),
                            onChange: (value) => updateAction({ value })
                        }),
                        Text({
                            text: 'Soporta: true/false, números, "strings", {objetos}, [arrays]',
                            size: 12,
                            color: colors.textSecondary
                        })
                    ]
                });
            }
            case 'custom': {
                return Column({
                    gap: 12,
                    children: [
                        Input({
                            label: 'Código JavaScript',
                            placeholder: 'goTo("/home"); SnackBar({message:"Hola"}).show();',
                            value: config.valueOf()?.code || '',
                            onChange: (value) => updateAction({ code: value }),
                            multiline: true,
                            rows: 4
                        }),
                        Text({
                            text: 'Disponible: goTo, openDrawer, closeDrawer, SnackBar, setState, getState, colors, etc.',
                            size: 12,
                            color: colors.textSecondary
                        })
                    ]
                });
            }
            case 'back':
            case 'closeDrawer':
            case 'none':
            default:
                return Text({
                    text: typeInfo.desc,
                    size: 14,
                    color: colors.textSecondary,
                    align: 'center'
                });
        }
    };

    return Stepper({
        steps,
        activeStep: step.valueOf(),
        onStepChange: setStep,
        children: [
            // Paso 1: Tipo de acción
            Column({
                gap: 16,
                children: [
                    Text({ text: '¿Qué debe hacer este botón al pulsarse?', size: 14, color: colors.textSecondary }),
                    Dropdown({
                        label: 'Tipo de acción',
                        value: actionType.valueOf(),
                        options: ACTION_TYPES.map(t => ({
                            label: t.label,
                            value: t.value
                        })),
                        onPress: handleTypeChange,
                        fullWidth: true
                    })
                ]
            }),

            // Paso 2: Configuración según el tipo
            Column({
                gap: 16,
                children: [
                    Container({
                        padding: 12,
                        borderRadius: 8,
                        backgroundColor: colors.background,
                        border: `1px solid ${colors.border}`,
                        child: renderConfigFields()
                    })
                ]
            }),

            // Paso 3: Preview del código generado
            Column({
                gap: 8,
                children: [
                    Text({ text: 'Código generado:', size: 12, weight: 600, color: colors.textSecondary }),
                    Container({
                        padding: 12,
                        borderRadius: 8,
                        backgroundColor: colors.surface,
                        border: `1px solid ${colors.border}`,
                        child: Text({
                            text: generateActionCode({ type: actionType.valueOf(), config: config.valueOf() }),
                            size: 12,
                            color: colors.text,
                            fontFamily: 'monospace',
                            whiteSpace: 'pre-wrap'
                        })
                    })
                ]
            })
        ]
    });
};

// Genera el código que se ejecutará en onPress
export const generateActionCode = (action) => {
    const { type, config } = action;
    switch (type) {
        case 'navigate':
            return config.screenId ? `goTo("${config.screenId}");` : '// Selecciona una pantalla';
        case 'back':
            return 'goBack();';
        case 'openDrawer':
            return `openDrawer("${config.side || 'left'}");`;
        case 'closeDrawer':
            return 'closeDrawer();';
        case 'snackbar':
            return `SnackBar({ message: "${config.message}", type: "${config.type}", duration: ${config.duration} }).show();`;
        case 'setState':
            let val = config.value;
            try { val = JSON.parse(val); } catch { /* string */ }
            return `setState("${config.key}", ${JSON.stringify(val)});`;
        case 'custom':
            return config.code || '// Código personalizado';
        default:
            return '// Sin acción';
    }
};

// Hook para ejecutar la acción (usar en onPress del widget)
export const useActionHandler = (action) => {
    return () => {
        if (!action || action.type === 'none') return;

        const { type, config } = action;

        try {
            switch (type) {
                case 'navigate':
                    if (config.screenId) goTo(config.screenId);
                    break;
                case 'back':
                    // goBack no existe expuesto, usar history.back()
                    if (typeof window !== 'undefined') window.history.back();
                    break;
                case 'openDrawer':
                    openDrawer(config.side || 'left');
                    break;
                case 'closeDrawer':
                    closeDrawer();
                    break;
                case 'snackbar':
                    SnackBar({
                        message: config.message,
                        type: config.type,
                        duration: config.duration
                    }).show();
                    break;
                case 'setState':
                    // setState global no expuesto directamente, usar el hook del builder
                    console.warn('setState requiere integración con el store del builder');
                    break;
                case 'custom':
                    // eslint-disable-next-line no-eval
                    eval(config.code);
                    break;
            }
        } catch (error) {
            console.error('Error ejecutando acción:', error);
            SnackBar({ message: 'Error en la acción: ' + error.message, type: 'error' }).show();
        }
    };
};

export default ActionEditor;
