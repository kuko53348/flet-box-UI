// components/layouts/WidgetEditor.js
import { Container, Column, Row, Text, Icon, Button, colors } from 'flet-box';

// The right panel: the properties of the widget selected in the catalog.
// Inspector shape — tabs, selected-widget identity, Layout / Appearance /
// Visibility sections and a production-code call to action at the bottom.
// Static values for now; wire them to the selected widget when the builder grows.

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

const Field = (label, value) => Row({
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    children: [
        Text({ text: label, size: 12, color: colors.textSecondary }),
        Container({
            flex: 1,
            padding: 8,
            borderRadius: 8,
            border: `1px solid ${colors.border}`,
            backgroundColor: colors.background,
            child: Text({ text: value, size: 12, color: colors.text, align: 'right' })
        })
    ]
});

const Section = (title, fields) => Column({
    gap: 8,
    alignItems: 'stretch',
    children: [
        Text({ text: title, size: 12, weight: 'bold', color: colors.textSecondary }),
        ...fields
    ]
});

const SelectedWidget = () => Container({
    padding: 16,
    borderRadius: 12,
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.card,
    child: Column({
        gap: 4,
        alignItems: 'stretch',
        children: [
            Text({ text: 'Container', size: 16, weight: 'bold', color: colors.text }),
            Text({ text: '# container_1', size: 12, color: colors.textSecondary })
        ]
    })
});

export const WidgetEditor = () => Container({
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
            SelectedWidget(),
            Section('Layout', [
                Field('Width', 'Fill'),
                Field('Height', 'Hug'),
                Field('Padding', '16 16 16 16'),
                Field('Margin', '0')
            ]),
            Section('Appearance', [
                Field('Background', '#1F2937'),
                Field('Border', '#334155 Solid'),
                Field('Radius', '16'),
                Field('Shadow', '000000 Blur 24 Spread 0')
            ]),
            Section('Visibility', [
                Field('Visible', 'On'),
                Field('Opacity', '100%')
            ]),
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
