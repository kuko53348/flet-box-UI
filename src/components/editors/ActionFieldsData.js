// components/editors/ActionFieldsData.js
// Campos de configuración para acciones de estado y código: setState / custom.
// Vive fuera del shell del editor para mantener cada archivo en 3–7 campos
// (regla CROWDED_FORM).
import { Column, Container, Input, Text, colors } from 'flet-box';

export const ActionFieldsData = ({ type, config, updateAction }) => {
    const cfg = config || {};
    let body;
    if (type === 'setState') {
        body = Column({
            gap: 12,
            children: [
                Input({
                    label: 'Clave de estado',
                    placeholder: 'ej: user.isLoggedIn',
                    value: cfg.key || '',
                    onChange: (value) => updateAction({ key: value })
                }),
                Input({
                    label: 'Valor',
                    placeholder: 'true, false, "texto", 123, {json}',
                    value: String(cfg.value || ''),
                    onChange: (value) => updateAction({ value })
                }),
                Text({
                    text: 'Soporta: true/false, números, "strings", {objetos}, [arrays]',
                    size: 12,
                    color: colors.textSecondary
                })
            ]
        });
    } else {
        body = Column({
            gap: 12,
            children: [
                Input({
                    label: 'Código JavaScript',
                    placeholder: 'goTo("/home"); SnackBar({message:"Hola"}).show();',
                    value: cfg.code || '',
                    onChange: (value) => updateAction({ code: value })
                }),
                Text({
                    text: 'Disponible: goTo, openDrawer, closeDrawer, SnackBar, setState, getState, colors, etc.',
                    size: 12,
                    color: colors.textSecondary
                })
            ]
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
