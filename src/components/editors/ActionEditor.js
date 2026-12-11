// components/editors/ActionEditor.js
// Editor de acciones para onPress/onClick, en 3 pasos (Stepper):
//   1. Tipo de acción   2. Configuración   3. Preview del código generado
// Los campos de configuración viven en módulos propios (ActionFieldsFlow /
// ActionFieldsData) para mantener este shell en un solo campo (CROWDED_FORM).
import { Column, Container, Dropdown, Text, colors, useState, goTo, openDrawer, closeDrawer, SnackBar, Stepper } from 'flet-box';
import { getScreens, openScreen } from '../../database/projects/index.js';
import { ACTION_TYPES, getDefaultConfig } from './ActionFieldsMeta.js';
import { ActionFieldsFlow } from './ActionFieldsFlow.js';
import { ActionFieldsData } from './ActionFieldsData.js';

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

    const type = actionType.valueOf();
    const cfg = config.valueOf() || {};
    const typeInfo = ACTION_TYPES.find(t => t.value === type) || ACTION_TYPES[0];
    const screens = availableScreens.length > 0 ? availableScreens : getScreens();

    const updateAction = (patch = {}) => {
        const newConfig = { ...cfg, ...patch };
        setConfig(newConfig);
        onChange?. ({ type, config: newConfig });
    };

    const handleTypeChange = (newType) => {
        setActionType(newType);
        // Reset config when type changes
        const defaults = getDefaultConfig(newType);
        setConfig(defaults);
        onChange?. ({ type: newType, config: defaults });
    };

    const renderConfigFields = () => {
        if (type === 'setState' || type === 'custom') {
            return ActionFieldsData({ type, config: cfg, updateAction });
        }
        return ActionFieldsFlow({ type, config: cfg, updateAction, typeInfo, screens });
    };

    return Stepper({
        steps: [
            // Paso 1: Tipo de acción
            {
                label: 'Tipo',
                content: Column({
                    gap: 16,
                    children: [
                        Text({ text: '¿Qué debe hacer este botón al pulsarse?', size: 14, color: colors.textSecondary }),
                        Dropdown({
                            label: 'Tipo de acción',
                            value: type,
                            options: ACTION_TYPES.map(t => ({ label: t.label, value: t.value })),
                            onPress: handleTypeChange,
                            fullWidth: true
                        })
                    ]
                })
            },
            // Paso 2: Configuración según el tipo
            {
                label: 'Config',
                content: Column({
                    gap: 16,
                    children: [renderConfigFields()]
                })
            },
            // Paso 3: Preview del código generado
            {
                label: 'Preview',
                content: Column({
                    gap: 8,
                    children: [
                        Text({ text: 'Código generado:', size: 12, weight: 600, color: colors.textSecondary }),
                        Container({
                            padding: 12,
                            borderRadius: 8,
                            backgroundColor: colors.surface,
                            border: `1px solid ${colors.border}`,
                            child: Text({
                                text: generateActionCode({ type, config: cfg }),
                                size: 12,
                                color: colors.text,
                                styles: ['code'],
                                whiteSpace: 'pre-wrap'
                            })
                        })
                    ]
                })
            }
        ],
        activeStep: step.valueOf(),
        onStepChange: setStep,
        // labels que consumen los botones Back/Next/Finish del Stepper
        backLabel: 'Atrás',
        nextLabel: 'Siguiente',
        finishLabel: 'Listo',
        onFinish: () => setStep(0)
    });
};

// Genera el código que se ejecutará en onPress
export const generateActionCode = (action) => {
    const { type, config } = action;
    const cfg = config || {};
    switch (type) {
        case 'navigate':
            return cfg.screenId ? `goTo("${cfg.screenId}");` : '// Selecciona una pantalla';
        case 'back':
            return 'goBack();';
        case 'openDrawer':
            return `openDrawer("${cfg.side || 'left'}");`;
        case 'closeDrawer':
            return 'closeDrawer();';
        case 'snackbar':
            return `SnackBar({ message: "${cfg.message}", type: "${cfg.type}", duration: ${cfg.duration} }).show();`;
        case 'setState': {
            let val = cfg.value;
            try { val = JSON.parse(val); } catch { /* string */ }
            return `setState("${cfg.key}", ${JSON.stringify(val)});`;
        }
        case 'custom':
            return cfg.code || '// Código personalizado';
        default:
            return '// Sin acción';
    }
};

// Hook para ejecutar la acción (usar en onPress del widget)
export const useActionHandler = (action) => {
    return () => {
        if (!action || action.type === 'none') return;

        const { type, config } = action;
        const cfg = config || {};

        try {
            switch (type) {
                case 'navigate':
                    if (cfg.screenId) {
                        if (getScreens().some((screen) => screen.id === cfg.screenId)) openScreen(cfg.screenId);
                        else goTo(cfg.screenId);
                    }
                    break;
                case 'back':
                    // goBack no existe expuesto, usar history.back()
                    if (typeof window !== 'undefined') window.history.back();
                    break;
                case 'openDrawer':
                    // openDrawer() abre el drawer más reciente; no acepta lado.
                    openDrawer();
                    break;
                case 'closeDrawer':
                    closeDrawer();
                    break;
                case 'snackbar':
                    SnackBar({
                        message: cfg.message,
                        type: cfg.type,
                        duration: cfg.duration
                    }).show();
                    break;
                case 'setState':
                    // setState global no expuesto directamente, usar el hook del builder
                    console.warn('setState requiere integración con el store del builder');
                    break;
                case 'custom': {
                    // Sin eval directo (esbuild lo marca y el bundler puede
                    // romperlo): el código del usuario corre en un ámbito
                    // explícito con las utilidades del builder, no en el
                    // del módulo. Lo que no esté en `scope` cae al global.
                    const runCustom = new Function('scope', `with (scope) {\n${cfg.code || ''}\n}`);
                    runCustom({ cfg, config: cfg, action, type, goTo, openScreen, getScreens, SnackBar, openDrawer, closeDrawer, window, console });
                    break;
                }
            }
        } catch (error) {
            console.error('Error ejecutando acción:', error);
            SnackBar({ message: 'Error en la acción: ' + error.message, type: 'error' }).show();
        }
    };
};

export default ActionEditor;
