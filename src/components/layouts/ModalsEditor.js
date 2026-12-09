// components/layouts/ModalsEditor.js
// Tab «Modals» del drawer derecho: todos los overlays (Modal/BottomSheet) de
// TODAS las pantallas del proyecto, en un solo sitio. Un modal nace oculto y
// no se ve en el lienzo, así que sin esta lista había que cazarlo entre capas
// para modificarlo; desde aquí se crea uno nuevo en la pantalla activa o se
// entra directo a su lienzo de contenido a retocarlo.
import { Button, Card, Column, Container, Icon, Row, Text, colors, closeDrawer, goTo, useState } from 'flet-box';
import { t } from '../../database/i18n.js';
import {
    addComponentToCanvas,
    getActiveScreen,
    getCanvasFor,
    getScreens,
    openScreen,
    setContentTarget
} from '../../database/projects/index.js';
import { createNode } from '../../database/widgetPreview.js';

const OVERLAY_TYPES = new Set(['Modal', 'BottomSheet']);

const collectOverlays = () => {
    const found = [];
    for (const screen of getScreens()) {
        const walk = (nodes) => (Array.isArray(nodes) ? nodes : []).forEach((node) => {
            const type = String(node?.type || node?.name || '');
            if (OVERLAY_TYPES.has(type)) found.push({ node, screen });
            walk(node?.children);
        });
        walk(getCanvasFor(screen));
    }
    return found;
};

const friendlyName = (node, counts) => {
    const type = String(node.type || node.name || '');
    counts[type] = (counts[type] || 0) + 1;
    return node.props?._overlayName || node.props?.title || `${type} ${counts[type]}`;
};

export const ModalsEditor = () => {
    const [, setSelected] = useState('builder.selected', null);
    const overlays = collectOverlays();
    const counts = {};

    const openOverlay = ({ node, screen }, withContent) => {
        // Primero se carga su pantalla (openScreen limpia el destino de
        // contenido), luego se selecciona y, si toca, se abre su lienzo.
        if (getActiveScreen()?.id !== screen.id) openScreen(screen.id);
        setSelected(node.id);
        if (withContent) setContentTarget(String(node.id));
        closeDrawer();
        goTo('/home');
    };

    const createOverlay = (name, icon) => {
        const added = addComponentToCanvas(createNode({ name, icon }));
        if (!added) return;
        setContentTarget(String(added.id));
        closeDrawer();
        goTo('/home');
    };

    return Column({
        gap: 12,
        alignItems: 'stretch',
        padding: 12,
        children: [
            Row({
                gap: 8,
                children: [
                    Container({
                        flex: 1,
                        child: Button({
                            text: t('newModal'),
                            iconLeft: 'add',
                            variant: 'filled',
                            size: 'small',
                            fullWidth: true,
                            onPress: () => createOverlay('Modal', 'open_in_full')
                        })
                    }),
                    Container({
                        flex: 1,
                        child: Button({
                            text: t('newSheet'),
                            iconLeft: 'vertical_align_bottom',
                            variant: 'outlined',
                            size: 'small',
                            fullWidth: true,
                            onPress: () => createOverlay('BottomSheet', 'keyboard_arrow_up')
                        })
                    })
                ]
            }),
            Text({
                text: t('modalsHint'),
                size: 12,
                color: colors.textSecondary
            }),
            ...(overlays.length ? overlays.map((item) => {
                const { node, screen } = item;
                const type = String(node.type || node.name || '');
                return Card({
                    padding: 12,
                    borderRadius: 16,
                    bgColor: colors.card,
                    borderColor: colors.border,
                    elevation: 0,
                    child: Row({
                        gap: 8,
                        alignItems: 'center',
                        children: [
                            Icon({
                                name: type === 'Modal' ? 'open_in_full' : 'vertical_align_bottom',
                                size: 20,
                                color: colors.primary
                            }),
                            Column({
                                flex: 1,
                                gap: 4,
                                alignItems: 'stretch',
                                children: [
                                    Text({
                                        text: friendlyName(node, counts),
                                        size: 14,
                                        weight: '600',
                                        color: colors.text,
                                        lineClamp: 1
                                    }),
                                    Text({
                                        text: `${type} · ${screen.name}`,
                                        size: 12,
                                        color: colors.textSecondary
                                    })
                                ]
                            }),
                            Button({
                                text: t('weEditContent'),
                                iconLeft: 'dashboard_customize',
                                variant: 'outlined',
                                size: 'small',
                                onPress: () => openOverlay(item, true)
                            }),
                            Button({
                                icon: 'tune',
                                'aria-label': t('properties'),
                                variant: 'text',
                                size: 'small',
                                onPress: () => openOverlay(item, false)
                            })
                        ]
                    })
                });
            }) : [Text({
                text: t('modalsEmpty'),
                size: 12,
                color: colors.textSecondary
            })])
        ]
    });
};
