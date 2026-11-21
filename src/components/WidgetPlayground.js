// components/WidgetPlayground.js
// Live preview of one widget plus the editing controls generated from its props.
// Every control writes straight back to the preview through widget.update().
import * as fletbox from 'flet-box';
import { Container, Column, Row, Text, colors } from 'flet-box';
import { WIDGET_PROPS } from '../database/widgetProps.js';
import { PropControl } from './PropControl.js';

const label = (text) => Text({ text, size: 16, color: colors.text });

const PREVIEW_BASE = {
    Text: { text: 'Hola FletBox', size: 24, weight: 'bold', color: colors.primary },
    Button: { text: 'Guardar' },
    FloatingActionButton: { icon: 'add' },
    Icon: { name: 'star', size: 32 },
    Image: { src: './src/assets/icon-192.png', width: 64, height: 64, alt: '' },
    Avatar: { name: 'Ana' },
    Badge: { label: '3', child: label('Mensajes') },
    Container: { padding: 16, margin: 16, borderRadius: 16, child: label('Container') },
    Card: { child: label('Card') },
    Row: { gap: 8, children: [label('Uno'), label('Dos')] },
    Column: { gap: 8, children: [label('Uno'), label('Dos')] },
    Stack: { children: [label('Fondo'), label('Frente')] },
    GridView: { children: [label('Uno'), label('Dos'), label('Tres'), label('Cuatro')] },
    ListView: { children: [label('Uno'), label('Dos')] },
    ListTile: { title: 'Título', subtitle: 'Subtítulo' },
    Input: { label: 'Nombre', placeholder: 'Escribe aquí' },
    Checkbox: { label: 'Aceptar' },
    Radio: { label: 'Opción' },
    Switch: { label: 'Activo', value: true },
    Dropdown: { label: 'Opciones', options: ['Uno', 'Dos'] },
    Slider: { value: 40 },
    Rating: { value: 4 },
    ProgressBar: { value: 60 },
    Chip: { label: 'Chip' },
    SnackBar: { text: 'Mensaje' },
    AlertDialog: { title: 'Título', content: label('Contenido') },
    Tooltip: { message: 'Ayuda', child: label('Pasa el cursor') },
    Accordion: { title: 'Sección', child: label('Contenido') },
    Carousel: { children: [label('Uno'), label('Dos')] },
    QRCode: { value: 'https://example.com' },
    Markdown: { text: '# Título' },
    CodeViewer: { code: 'const x = 1;' },
    Menu: { items: [{ label: 'Uno' }, { label: 'Dos' }] },
    Stepper: { steps: ['Uno', 'Dos'] },
    DraggBox: { child: label('Arrastra') },
    DroppBox: { child: label('Suelta') },
    Modal: { child: label('Modal') },
    BottomSheet: { child: label('Bottom sheet') },
    CircularBar: { value: 60 },
    CircularChart: { value: 60 },
    Pagination: { total: 10 },
    TreeView: { items: [{ label: 'Nodo' }] },
    DataTable: { columns: ['A', 'B'], rows: [['1', '2']] }
};

const SECTION_ORDER = ['Layout', 'Appearance', 'Content', 'Visibility'];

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
    const props = WIDGET_PROPS[name] || [];
    const make = fletbox[name];
    const preview = typeof make === 'function'
        ? make(PREVIEW_BASE[name] || { text : 'Vista previa' })
        : Text({ text: 'Vista previa no disponible' });

    const current = typeof preview.getProps === 'function' ? preview.getProps() : {};
    const edit = (patch) => preview.update(patch);

    const sections = SECTION_ORDER
        .map(section => ({
            section,
            items: props.filter(p => p.section === section)
        }))
        .filter(group => group.items.length > 0)
        .map(group => Container({
            width: '100%',
            maxWidth: 400,
            padding: 16,
            borderRadius: 12,
            border: `1px solid ${colors.border}`,
            backgroundColor: colors.card,
            child: Column({
                gap: 16,
                alignItems: 'stretch',
                children: [
                    Text({
                        text: group.section,
                        size: 18,
                        weight: 'bold',
                        color: colors.text
                    }),
                    Row({
                        gap: 32,
                        wrap: true,
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        children: group.items.map(prop => PropControl({
                            widgetName: name,
                            prop,
                            value: seedFor(prop, current),
                            onEdit: edit
                        }))
                    })
                ]
            })
        }));

    return Column({
        gap: 24,
        alignItems: 'stretch',
        children: [
            Container({
                padding: 16,
                minHeight: 96,
                borderRadius: 12,
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.background,
                child: Column({
                    gap: 8,
                    alignItems: 'stretch',
                    children: [
                        Text({
                            text: `Vista previa · ${name}`,
                            size: 12,
                            weight: 500,
                            color: colors.textSecondary
                        }),
                        preview
                    ]
                })
            }),
            Row({
                gap: 8,
                alignItems: 'center',
                children: [
                    Text({
                        text: String(props.length),
                        size: 24,
                        weight: 700,
                        color: colors.primary
                    }),
                    Text({
                        text: 'propiedades editables',
                        size: 14,
                        color: colors.textSecondary
                    })
                ]
            }),
            Row({
                gap: 16,
                wrap: true,
                alignItems: 'flex-start',
                children: sections
            })
        ]
    });
};
