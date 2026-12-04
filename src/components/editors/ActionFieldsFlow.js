// components/editors/ActionFieldsFlow.js
// Campos de configuración para acciones de flujo: navegación, drawer, snackbar.
// Vive fuera del shell del editor para mantener cada archivo en 3–7 campos
// (regla CROWDED_FORM). Sin acción → solo se muestra la descripción del tipo.
import { Column, Container, Dropdown, Input, Text, colors } from 'flet-box';
import { DRAWER_SIDES, SNACKBAR_TYPES } from './ActionFieldsMeta.js';

export const ActionFieldsFlow = ({ type, config, updateAction, typeInfo, screens = [] }) => {
    const cfg = config || {};
    let body;
    switch (type) {
        case 'navigate': {
            const screenOptions = [
                { label: 'Seleccionar pantalla...', value: '' },
                ...screens.map(s => ({ label: s.name, value: s.id }))
            ];
            body = Column({
                gap: 12,
                children: [
                    Dropdown({
                        label: 'Pantalla destino',
                        placeholder: 'Elige una pantalla',
                        value: cfg.screenId || '',
                        options: screenOptions,
                        onPress: (value) => updateAction({ screenId: value })
                    }),
                    Dropdown({
                        label: 'Transición',
                        value: cfg.transition || 'slide',
                        options: [
                            { label: 'Slide (por defecto)', value: 'slide' },
                            { label: 'Fade', value: 'fade' },
                            { label: 'Instant', value: 'none' }
                        ],
                        onPress: (value) => updateAction({ transition: value })
                    })
                ]
            });
            break;
        }
        case 'openDrawer': {
            body = Column({
                gap: 12,
                children: [
                    Dropdown({
                        label: 'Lado del Drawer',
                        value: cfg.side || 'left',
                        options: DRAWER_SIDES,
                        onPress: (value) => updateAction({ side: value })
                    })
                ]
            });
            break;
        }
        case 'snackbar': {
            body = Column({
                gap: 12,
                children: [
                    Input({
                        label: 'Mensaje',
                        placeholder: 'Texto a mostrar',
                        value: cfg.message || '',
                        onChange: (value) => updateAction({ message: value })
                    }),
                    Dropdown({
                        label: 'Tipo',
                        value: cfg.type || 'success',
                        options: SNACKBAR_TYPES,
                        onPress: (value) => updateAction({ type: value })
                    }),
                    Input({
                        label: 'Duración (ms)',
                        type: 'number',
                        value: String(cfg.duration || 3000),
                        onChange: (value) => updateAction({ duration: Number(value) })
                    })
                ]
            });
            break;
        }
        case 'back':
        case 'closeDrawer':
        case 'none':
        default:
            body = Text({
                text: typeInfo?.desc || 'Sin acción',
                size: 14,
                color: colors.textSecondary,
                align: 'center'
            });
    }

    return Container({
        padding: 12,
        borderRadius: 8,
        backgroundColor: colors.background,
        border: `1px solid ${colors.border}`,
        child: body
    });
};
