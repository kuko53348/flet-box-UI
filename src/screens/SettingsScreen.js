import { Avatar, Button, Column, Container, QRCode, Row, Text, clipboard, colors, formatErrorReport, getErrors, goTo, setBaseFontSize, ThemeSystem, useState } from 'flet-box';
import { t } from '../database/i18n.js';
import { screenControls } from '../components/studioParts.js';
import { addScreen, getScreens, setActiveChromeWidget } from '../database/projects/index.js';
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

const SUPPORT_WHATSAPP = 'https://chat.whatsapp.com/Jqo7fxMOXXj5bcXpVd8SIE?mode=gi_t';
const SUPPORT_EMAIL = 'fletboxstudio@gmail.com';

const openExternal = (url) => {
    if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
};

const ErrorReportCard = () => {
    const errors = getErrors();
    const latest = errors.slice(-5).reverse();
    const report = () => formatErrorReport({ app: 'FletBox Studio' });
    return SettingsCard(
        t('errorsSupport'),
        t('errorsHint'),
        Column({
            gap: 12,
            alignItems: 'stretch',
            children: [
                Text({
                    text: errors.length
                        ? `${errors.length} error(es) registrados en esta sesión`
                        : t('noErrors'),
                    size: 14,
                    weight: 600,
                    color: errors.length ? colors.dangerStrong : colors.textSecondary
                }),
                ...latest.map((error) => Container({
                    padding: 8,
                    borderRadius: 8,
                    backgroundColor: colors.gray100,
                    child: Column({
                        gap: 4,
                        children: [
                            Text({ text: error.message, size: 12, weight: 600, color: colors.text }),
                            Text({
                                text: `${error.phase}${error.widgetName ? ` · ${error.widgetName}` : ''} · ${error.when}`,
                                size: 12,
                                color: colors.textSecondary
                            })
                        ]
                    })
                })),
                Row({
                    gap: 16,
                    wrap: true,
                    alignItems: 'center',
                    children: [
                        // El QR del grupo: se genera desde la URL, no es un asset.
                        Column({
                            gap: 8,
                            alignItems: 'center',
                            children: [
                                QRCode({ value: SUPPORT_WHATSAPP, size: 112 }),
                                Text({ text: t('scanToReport'), size: 12, color: colors.textSecondary })
                            ]
                        }),
                        Column({
                            gap: 8,
                            children: [
                        Button({ text: t('copyIssue'), iconLeft: 'content_copy', onPress: () => clipboard.copy(report()) }),
                        Button({ text: 'WhatsApp', variant: 'outlined', iconLeft: 'chat', onPress: () => openExternal(SUPPORT_WHATSAPP) }),
                        Button({
                            text: 'Email',
                            variant: 'outlined',
                            iconLeft: 'mail',
                            onPress: () => openExternal(
                                `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t('stErrorsSubject'))}&body=${encodeURIComponent(report())}`
                            )
                        })
                            ]
                        })
                    ]
                })
            ]
        })
    );
};

export const SettingsScreen = () => {
    const [items, setItems] = useState('builder.canvas', []);
    const [, setSelected] = useState('builder.selected', null);
    // `items` es el valor reactivo (una función), no el array: sin valueOf()
    // la lista era siempre [] y la plantilla pisaba la pantalla actual en
    // vez de abrir una nueva conservando la que había.
    const storedItems = items.valueOf();
    const list = Array.isArray(storedItems) ? storedItems : [];

    const createMobileTemplate = () => {
        const existingTemplate = list[0]?.type === 'AppBar' && list[list.length - 1]?.type === 'BottomNavigation';
        if (list.length && !existingTemplate) {
            let name = t('mobileHomeName');
            let suffix = 2;
            const screens = getScreens();
            while (screens.some((screen) => screen.name === name)) name = `Inicio móvil ${suffix++}`;
            addScreen(name);
        }
        const template = createMobileScreenTemplate();
        setItems([template[1]]);
        setSelected(template[1]?.id || null);
        setActiveChromeWidget('appBar', template[0]);
        setActiveChromeWidget('bottomNav', template[2]);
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
                                Text({ text: t('settingsTitle'), size: 24, weight: 700, color: colors.text }),
                                Text({ text: t('settingsSubtitle'), size: 14, color: colors.textSecondary })
                            ]
                        })
                    ]
                }),
                // Usuario arriba, con avatar, como una config real.
                Container({
                    width: '100%',
                    padding: 16,
                    borderRadius: 16,
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    child: Row({
                        gap: 16,
                        alignItems: 'center',
                        children: [
                            // avatar cuadrado 4x4
                            Container({
                                width: 64,
                                height: 64,
                                borderRadius: 16,
                                child: Avatar({ name: t('user'), size: 64, shape: 'rounded' })
                            }),
                            Column({
                                gap: 4,
                                children: [
                                    Text({ text: t('user'), size: 18, weight: 600, color: colors.text }),
                                    Text({ text: t('userData'), size: 12, color: colors.textSecondary }),
                                    Text({ text: t('noSession'), size: 14, color: colors.textSecondary })
                                ]
                            })
                        ]
                    })
                }),
                // 'Apariencia' eliminada: duplicaba 'Modo oscuro'; vive en t('colors').
                SettingsCard(
                    t('colors'),
                    t('colorsSubtitle'),
                    ThemeSystem()
                ),
                SettingsCard(
                    t('font'),
                    t('fontSubtitle'),
                    Row({
                        gap: 8,
                        children: [
                            Button({ text: '14', variant: 'outlined', onPress: () => setBaseFontSize(14) }),
                            Button({ text: '16', variant: 'outlined', onPress: () => setBaseFontSize(16) }),
                            Button({ text: '18', variant: 'outlined', onPress: () => setBaseFontSize(18) }),
                            Button({ text: '20', variant: 'outlined', onPress: () => setBaseFontSize(20) })
                        ]
                    })
                ),
                ErrorReportCard(),
                SettingsCard(
                    t('mobileTemplate'),
                    t('mobileTemplateHint'),
                    Button({
                        text: t('createMobileScreen'),
                        iconLeft: 'phone_iphone',
                        onPress: createMobileTemplate
                    })
                )
            ]
        })
    });
};

export default SettingsScreen;
