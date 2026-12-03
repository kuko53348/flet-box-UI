// components/studioPanels.js
// Los dos paneles del Studio: navegación/catálogo a la izquierda e inspector
// con pestañas a la derecha.
import {
    Container,
    DraggBox,
    Row,
    Column,
    Text,
    Icon,
    Button,
    Divider,
    Input,
    Slider,
    Switch,
    Tabs,
    colors,
    toggleTheme,
    Stepper
} from 'flet-box';

import {
    actionRow,
    propRow,
    sectionLabel,
    studioChip,
    swatches,
    widgetTile,
    widgetTree
} from './studioParts.js';

export const PAGES = [
    { name: 'Inicio', icon: 'home' },
    { name: 'Perfil', icon: 'person' },
    { name: 'Carrito', icon: 'shopping_cart' },
    { name: 'Ajustes', icon: 'settings' }
];

export const CATEGORIES = [
    {
        name: 'Layout',
        icon: 'dashboard',
        widgets: [
            { name: 'Container', icon: 'crop_square' },
            { name: 'Column', icon: 'view_agenda' },
            { name: 'Row', icon: 'view_week' },
            { name: 'Stack', icon: 'layers' },
            { name: 'GridView', icon: 'grid_view' },
            { name: 'Divider', icon: 'horizontal_rule' }
        ]
    },
    {
        name: 'Contenido',
        icon: 'text_fields',
        widgets: [
            { name: 'Text', icon: 'text_fields' },
            { name: 'Image', icon: 'image' },
            { name: 'Icon', icon: 'emoji_emotions' },
            { name: 'Avatar', icon: 'account_circle' },
            { name: 'Card', icon: 'credit_card' },
            { name: 'Badge', icon: 'label' }
        ]
    },
    {
        name: 'Entradas',
        icon: 'edit',
        widgets: [
            { name: 'Input', icon: 'edit' },
            { name: 'Checkbox', icon: 'check_box' },
            { name: 'Switch', icon: 'toggle_on' },
            { name: 'Slider', icon: 'tune' },
            { name: 'Dropdown', icon: 'arrow_drop_down_circle' }
        ]
    },
    {
        name: 'Media',
        icon: 'movie',
        widgets: [
            { name: 'Video', icon: 'movie' },
            { name: 'Audio', icon: 'audiotrack' },
            { name: 'Carousel', icon: 'view_carousel' },
            { name: 'Maps', icon: 'map' },
            { name: 'QRCode', icon: 'qr_code' }
        ]
    },
    {
        name: 'Datos',
        icon: 'bar_chart',
        widgets: [
            { name: 'ListView', icon: 'list' },
            { name: 'DataTable', icon: 'table_chart' },
            { name: 'Chart', icon: 'bar_chart' },
            { name: 'TreeView', icon: 'account_tree' }
        ]
    },
    {
        name: 'Acciones',
        icon: 'smart_button',
        widgets: [
            { name: 'Button', icon: 'smart_button' },
            { name: 'FloatingActionButton', icon: 'add_circle' },
            { name: 'SnackBar', icon: 'announcement' },
            { name: 'Modal', icon: 'web_asset' },
            { name: 'BottomSheet', icon: 'vertical_align_bottom' }
        ]
    }
];

const pageRow = (item, active, onPress) =>
    Container({
        width: '100%',
        padding: 8,
        gap: 8,
        borderRadius: 8,
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        bgColor: active ? colors.primaryBg : colors.background,
        onClick: onPress,
        children: [
            Icon({ name: item.icon, size: 18, color: active ? colors.primary : colors.textSecondary }),
            Text({ text: item.name, size: 12, weight: active ? 700 : 500, color: colors.text })
        ]
    });

export const buildLeftPanel = ({ page, setPage, category, setCategory, onAdd = (data) => {}, onDragState = (value) => {} }) => {
    const current = CATEGORIES.find((item) => item.name === category) || CATEGORIES[0];

    return Column({
        width: '100%',
        padding: 16,
        gap: 8,
        bgColor: colors.surface,
        children: [
            sectionLabel('PROYECTO'),
            Text({ text: 'FlowBuilder', size: 16, weight: 700, color: colors.text }),
            Text({ text: 'App de viajes · borrador', size: 12, color: colors.textSecondary }),
            Column({
                width: '100%',
                gap: 4,
                children: PAGES.map((item) =>
                    pageRow(item, page === item.name, () => setPage(item.name))
                )
            }),
            Button({
                text: 'Nueva página',
                icon: 'add',
                variant: 'outlined',
                color: colors.primary,
                size: 'small',
                height: 40,
                fullWidth: true,
                onPress: () => {}
            }),
            Divider({ thickness: 1, color: colors.textSecondary }),
            sectionLabel('WIDGETS'),
            Row({
                wrap: true,
                gap: 8,
                children: CATEGORIES.map((item) =>
                    studioChip({
                        label: item.name,
                        icon: item.icon,
                        active: category === item.name,
                        onPress: () => setCategory(item.name)
                    })
                )
            }),
            Text({
                text: `${current.widgets.length} widgets · arrastra al teléfono o pulsa para añadir`,
                size: 12,
                color: colors.textSecondary
            }),
            Column({
                width: '100%',
                gap: 8,
                children: current.widgets.map((item) =>
                    DraggBox({
                        group: 'studio-widgets',
                        data: { name: item.name, icon: item.icon, category: category },
                        cloneOnDrag: true,
                        opacity: 0.5,
                        dragBorderColor: colors.primary,
                        dragOverlayColor: colors.primaryBg,
                        onDragStart: () => onDragState(true),
                        onDragEnd: () => onDragState(false),
                        child: widgetTile({
                            icon: item.icon,
                            name: item.name,
                            onPress: () => onAdd({ name: item.name, icon: item.icon, category: category })
                        })
                    })
                )
            })
        ]
    });
};

const weightChips = () =>
    Row({
        gap: 4,
        children: ['400', '600', '700'].map((value) =>
            studioChip({ label: value, size: 12 })
        )
    });

const alignIcons = () =>
    Row({
        gap: 8,
        children: ['format_align_left', 'format_align_center', 'format_align_right'].map((name) =>
            Icon({ name: name, size: 16, color: colors.textSecondary })
        )
    });

const propsPane = (items = []) => {
    const steps = [
        // Step 1: Widget selection and basic text
        {
            title: 'Widget',
            children: [
                sectionLabel('WIDGET SELECCIONADO'),
                widgetTree(items),
                Divider({ thickness: 1, color: colors.textSecondary }),
            ]
        },
        // Step 2: Text properties
        {
            title: 'Texto',
            children: [
                sectionLabel('PROPIEDADES DE TEXTO'),
                propRow('Texto', Input({ value: 'Explora Chile', placeholder: 'Texto', variant: 'filled', width: 120 })),
                propRow('Tamaño', Input({ value: '18', placeholder: 'Tamaño', variant: 'filled', width: 64 })),
                propRow('Peso', weightChips()),
            ]
        },
        // Step 3: Alignment and color
        {
            title: 'Estilo',
            children: [
                sectionLabel('ESTILO ADICIONAL'),
                propRow('Alinear', alignIcons()),
                propRow('Color', swatches([colors.primary, colors.text, colors.textSecondary, colors.card])),
                propRow('Visible', Switch({ label: 'Visible', value: true, activeColor: colors.primary })),
            ]
        }
    ];

    return Stepper({
        steps,
        activeStep: 0,
        onStepChange: (stepIndex) => {}
    });
};

const stylePane = () =>
    Column({
        width: '100%',
        gap: 8,
        paddingTop: 12,
        children: [
            sectionLabel('ESTILO'),
            propRow('Radio', Slider({
                value: 12,
                min: 0,
                max: 32,
                step: 2,
                width: 120,
                thumbColor: colors.primary,
                showValue: true
            })),
            propRow('Padding', Slider({
                value: 16,
                min: 0,
                max: 48,
                step: 2,
                width: 120,
                thumbColor: colors.primary,
                showValue: true
            })),
            propRow('Elevación', Slider({
                value: 2,
                min: 0,
                max: 5,
                step: 1,
                width: 120,
                thumbColor: colors.primary,
                showValue: true
            })),
            propRow('Borde', Switch({ label: 'Borde', value: true, activeColor: colors.primary })),
            propRow('Modo oscuro', Switch({
                label: 'Modo oscuro',
                value: false,
                activeColor: colors.primary,
                onPress: () => toggleTheme()
            })),
            Divider({ thickness: 1, color: colors.textSecondary }),
            sectionLabel('PALETA'),
            Container({
                width: '100%',
                padding: 8,
                gap: 8,
                borderRadius: 8,
                border: `1px solid ${colors.border}`,
                children: [
                    Text({ text: 'Tema teal', size: 12, weight: 600, color: colors.text }),
                    swatches([
                        colors.primary,
                        colors.secondary,
                        colors.primaryBg,
                        colors.border,
                        colors.background
                    ]),
                    Text({
                        text: 'Acento de FletBox · claro y oscuro',
                        size: 12,
                        color: colors.textSecondary
                    })
                ]
            })
        ]
    });

const actionsPane = () =>
    Column({
        width: '100%',
        gap: 8,
        paddingTop: 12,
        children: [
            sectionLabel('ACCIONES'),
            actionRow('touch_app', 'onTap → Ir a Perfil'),
            actionRow('data_object', 'setState() → destino'),
            actionRow('cloud_sync', 'Llamar API /viajes'),
            actionRow('animation', 'Animación → deslizar'),
            Button({
                text: 'Añadir acción',
                icon: 'add',
                variant: 'outlined',
                color: colors.primary,
                size: 'small',
                height: 40,
                fullWidth: true,
                onPress: () => {}
            })
        ]
    });

const dataPane = () =>
    Column({
        width: '100%',
        gap: 8,
        paddingTop: 12,
        children: [
            sectionLabel('DATOS'),
            propRow('Colección', studioChip({ label: 'destinos', size: 12 })),
            propRow('Campo', studioChip({ label: 'nombre', size: 12 })),
            propRow('Filtro', studioChip({ label: 'activo = true', size: 12 })),
            Button({
                text: 'Conectar colección',
                icon: 'database',
                variant: 'outlined',
                color: colors.primary,
                size: 'small',
                height: 40,
                fullWidth: true,
                onPress: () => {}
            })
        ]
    });

export const buildRightPanel = ({ items = [], selected = null } = {}) =>
    Column({
        width: '100%',
        padding: 16,
        gap: 8,
        bgColor: colors.surface,
        children: [
            sectionLabel('INSPECTOR'),
            Text({
                text: selected ? `Seleccionado: ${selected.name}` : 'Sin selección en el lienzo',
                size: 12,
                color: colors.textSecondary
            }),
            Tabs({
                tabs: ['Props', 'Estilo', 'Acciones', 'Datos'],
                variant: 'underline',
                size: 'small',
                color: colors.primary,
                textColor: colors.textSecondary,
                children: [propsPane(items), stylePane(), actionsPane(), dataPane()]
            })
        ]
    });
