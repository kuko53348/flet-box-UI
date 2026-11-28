// components/layouts/WidgetEditor.js
// Inspector del widget real seleccionado en el lienzo: muestra sus props
// verdaderas y cada control escribe de vuelta en el estado compartido.
import { Container, Column, Row, Text, Icon, Button, colors, useState } from 'flet-box';
import { WIDGET_PROPS } from '../../database/widgetProps.js';
import { findNode, resolveWidgetName } from '../../database/widgetPreview.js';
import { PropControl } from '../PropControl.js';

const Tab = (label, active) => Container({
    width: 96,
    height: 40,
    borderBottom: active ? `2px solid ${colors.primary}` : `2px solid ${colors.border}`,
    justifyContent: 'center',
    alignItems: 'center',
    child: Text({
        text: label,
        size: 12,
        weight: active ? 'bold' : 'normal',
        color: active ? colors.primary : colors.textSecondary
    })
});

const Section = (title, children) => Column({
    gap: 8,
    alignItems: 'stretch',
    children: [
        Text({ text: title, size: 12, weight: 'bold', color: colors.textSecondary }),
        ...children
    ]
});

const SelectedWidget = (current) => Container({
    padding: 16,
    borderRadius: 12,
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.card,
    child: Column({
        gap: 4,
        alignItems: 'stretch',
        children: [
            Text({
                text: current ? current.name : 'Sin selección',
                size: 16,
                weight: 'bold',
                color: colors.text
            }),
            Text({
                text: current ? current.type || resolveWidgetName(current.name) : 'Suelta un widget en el teléfono',
                size: 12,
                color: colors.textSecondary
            })
        ]
    })
});

export const WidgetEditor = () => {
    const [selected, setSelected] = useState('builder.selected', null);
    const [items, setItems] = useState('builder.canvas', []);
    const selectedId = String( /** @type {any} */ (selected.valueOf()) || '');
    const list = /** @type {any[]} */ (Array.isArray(items.valueOf()) ? items.valueOf() : []);
    const current = findNode(list, selectedId);

    const patchProps = (nodes, patch) =>
        (nodes || []).map((item) => item.id === selectedId
            ? { ...item, props : { ...(item.props || {}), ...patch } }
            : { ...item, children: patchProps(item.children || [], patch) });

    const updateProps = (patch) => {
        if (!current) return;
        setItems((previous) => patchProps(Array.isArray(previous) ? previous : [], patch));
    };

    const removeSelected = (nodes) =>
        (nodes || [])
            .filter((item) => item.id !== selectedId)
            .map((item) => ({ ...item, children: removeSelected(item.children || []) }));

    const deleteSelected = () => {
        if (!selectedId) return;
        setItems((previous) => removeSelected(Array.isArray(previous) ? previous : []));
        setSelected(null);
    };

    const sectionOrder = { Content: 0, Layout: 1, Appearance: 2, Style: 3, Events: 4 };
    const descriptors = current
        ? (WIDGET_PROPS[resolveWidgetName(current.name)] || [])
            .filter((prop) => prop.own)
            .sort((a, b) => (sectionOrder[a.section] ?? 9) - (sectionOrder[b.section] ?? 9))
            .slice(0, 12)
        : [];

    const propControls = descriptors.map((prop) => {
        const props = current.props || {};
        const value = prop.kind === 'box'
            ? (Array.isArray(props[prop.name]) ? props[prop.name] : (prop.values || []))
            : (props[prop.name] !== undefined ? props[prop.name] : prop.value);
        return PropControl({
            widgetName: resolveWidgetName(current.name),
            stateKey: `builder.${current.id}.${prop.name}`,
            prop,
            value,
            onEdit: updateProps
        });
    });

    return Container({
        padding: 16,
        child: Column({
            gap: 16,
            alignItems: 'stretch',
            children: [
                Row({
                    width: '100%',
                    gap: 8,
                    children: [
                        Tab('Properties', true),
                        Tab('Style', false),
                        Tab('Actions', false)
                    ]
                }),
                SelectedWidget(current),
                Section('Props', propControls.length
                    ? propControls
                    : [Text({ text: 'Sin props propias', size: 12, color: colors.textSecondary })]),
                Button({
                    text: 'Eliminar widget',
                    variant: 'outlined',
                    color: colors.dangerStrong,
                    fullWidth: true,
                    disabled: !current,
                    onPress: deleteSelected
                }),
                Container({
                    padding: 16,
                    borderRadius: 12,
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.background,
                    child: Column({
                        gap: 8,
                        alignItems: 'center',
                        children: [
                            Icon({ name: 'auto_awesome', size: 24, color: colors.primary }),
                            Text({ text: 'Clean, production-ready code', size: 12, weight: 'bold', color: colors.text, align: 'center' }),
                            Text({ text: 'Generate, customize and export your code with one click.', size: 12, color: colors.textSecondary, align: 'center' }),
                            Button({
                                text: 'Export',
                                variant: 'outlined',
                                color: colors.primary,
                                fullWidth: true,
                                onPress: () => {}
                            })
                        ]
                    })
                })
            ]
        })
    });
};
