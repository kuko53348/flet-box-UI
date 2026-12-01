import { Button, Column, Container, Row, Text, colors, goTo, useState } from 'flet-box';
import { screenControls } from '../components/studioParts.js';
import { addScreen, getScreens } from '../database/projects/index.js';
import { createMobileScreenTemplate } from '../database/widgetPreview.js';

const SettingsCard = (title, description, child) => Container({
    width: '100%',
    padding: 16,
    borderRadius: 16,
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.card,
    child: Column({
        gap: 12,
        alignItems: 'stretch',
        children: [
            Column({
                gap: 4,
                children: [
                    Text({ text: title, size: 18, weight: 600, color: colors.text }),
                    Text({ text: description, size: 14, color: colors.textSecondary })
                ]
            }),
            child
        ]
    })
});

export const SettingsScreen = () => {
    const [items, setItems] = useState('builder.canvas', []);
    const [, setSelected] = useState('builder.selected', null);
    const stored = items.value;
    const list = Array.isArray(stored) ? stored : [];

    const createMobileTemplate = () => {
        const existingTemplate = list.length === 1 && (
            list[0]?.template === 'mobile-screen' ||
            (list[0]?.name === 'Column' && list[0]?.children?.some(child => child.name === 'AppBar') &&
                list[0]?.children?.some(child => child.name === 'BottomNavigation'))
        );
        if (list.length && !existingTemplate) {
            let name = 'Inicio móvil';
            let suffix = 2;
            const screens = getScreens();
            while (screens.some((screen) => screen.name === name)) name = `Inicio móvil ${suffix++}`;
            addScreen(name);
        }
        const template = createMobileScreenTemplate();
        setItems([template]);
        setSelected(template.id);
        goTo('/home');
    };

    return Container({
        width: '100%',
        minHeight: '100%',
        padding: 24,
        overflow: 'auto',
        backgroundColor: colors.background,
        child: Column({
            width: '100%',
            maxWidth: 720,
            margin: '0 auto',
            gap: 24,
            alignItems: 'stretch',
            children: [
                Row({
                    gap: 12,
                    wrap: true,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    children: [
                        Column({
                            gap: 4,
                            children: [
                                Text({ text: 'Configuración', size: 24, weight: 700, color: colors.text }),
                                Text({ text: 'Ajusta el lienzo y prepara nuevas pantallas.', size: 14, color: colors.textSecondary })
                            ]
                        }),
                        Button({ text: 'Volver al lienzo', iconLeft: 'arrow_back', variant: 'outlined', onPress: () => goTo('/home') })
                    ]
                }),
                SettingsCard(
                    'Vista del lienzo',
                    'Dispositivo, zoom, cuadrícula e historial de edición.',
                    screenControls()
                ),
                SettingsCard(
                    'Plantilla móvil',
                    'Crea una pantalla completa con encabezado, contenido y navegación inferior. Si el lienzo actual ya tiene widgets, se conserva en otra pantalla.',
                    Button({
                        text: 'Crear pantalla móvil',
                        iconLeft: 'phone_iphone',
                        onPress: createMobileTemplate
                    })
                )
            ]
        })
    });
};

export default SettingsScreen;
