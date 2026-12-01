// components/WidgetPlayground.js
// Live preview of one widget plus the editing controls generated from its props.
// Every control stores its value and recreates the preview so widget-specific props work too.
import { Container, Column, Row, Text, colors, atLeast, useState } from 'flet-box';
import { editablePropsFor } from '../database/widgetEditorProps.js';
import { basePropsFor, createRealWidget, resolveWidgetName } from '../database/widgetPreview.js';
import { PropControl } from './PropControl.js';

const GROUP_ORDER = [
    'Position', 'Size', 'Constraints', 'Spacing', 'Flex', 'Alignment', 'Overflow',
    'Background', 'Borders', 'Border Radius', 'Shadows', 'Effects',
    'Visibility', 'Interactions', 'Navigation', 'Content', 'Data', 'Binding',
    'Typography', 'Icons', 'Images', 'Transform', 'Animation',
    'Identity', 'Accessibility', 'Custom', 'Advanced'
];
const GROUP_LABELS = {
    Position: 'Posición', Size: 'Tamaño', Constraints: 'Restricciones', Spacing: 'Espaciado',
    Flex: 'Flex', Alignment: 'Alineación', Overflow: 'Desbordamiento', Background: 'Fondo',
    Borders: 'Bordes', 'Border Radius': 'Esquinas', Shadows: 'Sombras', Effects: 'Efectos',
    Visibility: 'Visibilidad', Interactions: 'Interacciones', Navigation: 'Navegación',
    Content: 'Contenido', Data: 'Datos', Binding: 'Vinculación', Typography: 'Tipografía',
    Icons: 'Iconos', Images: 'Imágenes', Transform: 'Transformación', Animation: 'Animación',
    Identity: 'Identidad', Accessibility: 'Accesibilidad', Custom: 'Personalizadas', Advanced: 'Avanzado'
};

// The controls start from what the preview actually carries, not from the
// descriptor default (many framework defaults are `null` and only resolved at
// paint time). `visible` reads true when nothing set it to false.
const seedFor = (prop, current) => {
    if (prop.kind === 'box') {
        const raw = current[prop.name];
        if (typeof raw === 'number') return prop.sides.map(() => raw);
        if (Array.isArray(raw)) return raw;
        return prop.values;
    }
    if (current[prop.name] !== undefined) return current[prop.name];
    if (prop.name === 'visible') return true;
    return prop.value;
};

export const WidgetPlayground = (name) => {
    const resolved = resolveWidgetName(name);
    const props = editablePropsFor(resolved);
    const [overrides, setOverrides] = useState(`editor.preview.${resolved}`, {});
    const storedOverrides = overrides.valueOf();
    const current = {
        ...basePropsFor(name),
        ...(storedOverrides && typeof storedOverrides === 'object' ? storedOverrides : {})
    };
    const preview = createRealWidget(name, current);
    const edit = (patch) => setOverrides(previous => ({ ...(previous || {}), ...patch }));

    const controlFor = (prop) => PropControl({
        widgetName: name,
        prop,
        value: seedFor(prop, current),
        onEdit: edit
    });

    // Box editors own a full row; the rest sit in two equal cells so a single
    // control never leaves a 240px hole in the card.
    const controlRows = (items) => {
        const rows = [];
        let pair = [];
        const flush = () => {
            if (pair.length === 0) return;
            rows.push(Row({
                gap: 32,
                wrap: true,
                alignItems: 'center',
                justifyContent: 'space-between',
                children: pair.map(prop => Container({
                    flex: 1,
                    maxWidth: 160,
                    alignItems: 'center',
                    child: controlFor(prop)
                }))
            }));
            pair = [];
        };
        for (const prop of items) {
            if (prop.kind === 'box') {
                flush();
                rows.push(controlFor(prop));
            } else {
                pair.push(prop);
                if (pair.length === 2) flush();
            }
        }
        flush();
        return rows;
    };

    const isWide = atLeast('md');
    const groups = GROUP_ORDER
        .map(group => ({
            group,
            items: props.filter(prop => prop.group === group)
        }))
        .filter(group => group.items.length)
        .map(group => Container({
            width: isWide ? 'calc(50% - 6px)' : '100%',
            minWidth: 0,
            padding: 16,
            borderRadius: 16,
            border: `1px solid ${colors.border}`,
            backgroundColor: colors.card,
            boxSizing: 'border-box',
            child: Column({
                gap: 16,
                alignItems: 'stretch',
                children: [
                    Row({
                        gap: 8,
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        children: [
                            Text({
                                text: GROUP_LABELS[group.group] || group.group,
                                size: 16,
                                weight: 600,
                                color: colors.text
                            }),
                            Container({
                                padding: 8,
                                borderRadius: 999,
                                backgroundColor: colors.surface,
                                child: Text({
                                    text: String(group.items.length),
                                    size: 12,
                                    weight: 600,
                                    color: colors.textSecondary
                                })
                            })
                        ]
                    }),
                    Column({
                        gap: 24,
                        alignItems: 'stretch',
                        children: controlRows(group.items)
                    })
                ]
            })
        }));

    return Column({
        gap: 24,
        alignItems: 'stretch',
        children: [
            Container({
                width: '100%',
                padding: 16,
                borderRadius: 16,
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.card,
                child: Column({
                    gap: 8,
                    alignItems: 'stretch',
                    children: [
                        Text({ text: name, size: 24, weight: 700, color: colors.text }),
                        Row({
                            gap: 8,
                            wrap: true,
                            alignItems: 'baseline',
                            children: [
                                Text({ text: String(props.length), size: 40, weight: 700, color: colors.text }),
                                Text({ text: 'props reales', size: 14, color: colors.textSecondary })
                            ]
                        }),
                        Text({
                            text: 'Cambia un control y la vista previa se actualiza al instante.',
                            size: 14,
                            color: colors.textSecondary
                        })
                    ]
                })
            }),
            Container({
                width: '100%',
                padding: 16,
                minHeight: 96,
                borderRadius: 16,
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.surface,
                child: Column({
                    gap: 16,
                    alignItems: 'stretch',
                    children: [
                        Row({
                            gap: 8,
                            alignItems: 'center',
                            children: [
                                Container({
                                    width: 8,
                                    height: 8,
                                    borderRadius: 999,
                                    backgroundColor: colors.success
                                }),
                                Text({
                                    text: 'Vista previa en vivo',
                                    size: 12,
                                    weight: 500,
                                    color: colors.textSecondary
                                })
                            ]
                        }),
                        preview
                    ]
                })
            }),
            Row({
                width: '100%',
                gap: 12,
                wrap: true,
                alignItems: 'stretch',
                children: groups
            })
        ]
    });
};
