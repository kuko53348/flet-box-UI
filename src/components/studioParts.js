// components/studioParts.js
// Piezas reutilizables del Studio: chips, filas de propiedades, árbol de
// widgets y la maqueta del teléfono. Todo usa tokens del tema y un recurso
// local, así que la pantalla funciona sin red.
import {
    Container,
    Row,
    Text,
    Icon,
    Image,
    Chip,
    Input,
    BottomNavigation,
    colors
} from 'flet-box';

const ARTWORK = './src/assets/icon-192.png';

export const studioChip = ({ label, icon = null, active = false, size = 12, onPress = null }) =>
    Chip({
        label: label,
        icon: icon,
        size: size,
        onPress: onPress,
        variant: active ? 'filled' : 'outlined',
        bgColor: active ? colors.primaryBg : colors.card,
        color: active ? colors.primary : colors.textSecondary,
        textColor: active ? colors.primary : colors.textSecondary,
        borderColor: colors.border
    });

export const sectionLabel = (text) =>
    Text({ text: text, size: 12, weight: 700, color: colors.textSecondary });

export const hint = (text) =>
    Text({ text: text, size: 12, color: colors.textSecondary });

export const swatches = (list) =>
    Row({
        gap: 8,
        children: list.map((swatch) => Container({
            width: 16,
            height: 16,
            borderRadius: 8,
            bgColor: swatch,
            border: `1px solid ${colors.border}`
        }))
    });

export const propRow = (title, control) =>
    Row({
        width: '100%',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        children: [
            Text({ text: title, size: 12, color: colors.textSecondary }),
            control
        ]
    });

export const widgetTile = ({ icon, name, active = false, onPress = null }) =>
    Container({
        width: '100%',
        padding: 8,
        gap: 8,
        borderRadius: 8,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        cursor: 'pointer',
        bgColor: active ? colors.primaryBg : colors.surface,
        border: `1px solid ${active ? colors.primary : colors.border}`,
        onClick: onPress,
        children: [
            Icon({ name: icon, size: 18, color: active ? colors.primary : colors.textSecondary }),
            Text({ text: name, size: 12, weight: 600, color: colors.text })
        ]
    });

export const actionRow = (icon, text) =>
    Container({
        width: '100%',
        padding: 8,
        gap: 8,
        borderRadius: 8,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        bgColor: colors.primaryBg,
        children: [
            Icon({ name: icon, size: 16, color: colors.primary }),
            Text({ text: text, size: 12, color: colors.text })
        ]
    });

const treeRow = (icon, text, depth = 0) =>
    Container({
        width: '100%',
        paddingTop: 4,
        paddingBottom: 4,
        paddingLeft: depth,
        gap: 8,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        children: [
            Icon({ name: icon, size: 16, color: colors.textSecondary }),
            Text({ text: text, size: 12, color: colors.text })
        ]
    });

export const widgetTree = () =>
    Container({
        width: '100%',
        padding: 8,
        gap: 4,
        borderRadius: 8,
        border: `1px solid ${colors.border}`,
        bgColor: colors.surface,
        children: [
            treeRow('smartphone', 'Pantalla · Inicio'),
            treeRow('crop_square', 'Container', 8),
            treeRow('view_agenda', 'Column', 16),
            treeRow('text_fields', 'Text · Explora Chile', 24),
            treeRow('image', 'Image · hero', 24),
            treeRow('smart_button', 'ElevatedButton', 24)
        ]
    });

const destinationCard = (title, meta) =>
    Container({
        flex: 1,
        padding: 8,
        gap: 4,
        borderRadius: 12,
        border: `1px solid ${colors.border}`,
        bgColor: colors.card,
        children: [
            Image({ src: ARTWORK, width: '100%', height: 48, borderRadius: 8, fit: 'cover', alt: '' }),
            Text({ text: title, size: 12, weight: 700, color: colors.text }),
            Text({ text: meta, size: 12, color: colors.textSecondary })
        ]
    });

export const phoneScreen = () =>
    Container({
        width: 306,
        maxWidth: '100%',
        padding: 8,
        height: 540,
        borderRadius: 24,
        bgColor: colors.gray900,
        child: Container({
            width: '100%',
            height: '100%',
            borderRadius: 20,
            overflow: 'hidden',
            bgColor: colors.card,
            display: 'flex',
            flexDirection: 'column',
            children: [
                Image({ src: ARTWORK, width: '100%', height: 128, fit: 'cover', alt: '' }),
                Container({
                    padding: 12,
                    gap: 8,
                    flex: 1,
                    overflow: 'hidden',
                    children: [
                        Text({ text: 'Explora Chile', size: 18, weight: 700, color: colors.text }),
                        Text({ text: '6 destinos cerca de ti', size: 12, color: colors.textSecondary }),
                        Input({ placeholder: 'Buscar destino', iconLeft: 'search', variant: 'filled', width: '100%' }),
                        Row({
                            gap: 8,
                            children: ['Montaña', 'Playa', 'Bosque'].map((label, index) =>
                                studioChip({ label: label, active: index === 0 })
                            )
                        }),
                        Row({
                            gap: 8,
                            children: [
                                destinationCard('Valle Nevado', 'Nieve · 2 h'),
                                destinationCard('Lago Ranco', 'Bosque · 4 h')
                            ]
                        })
                    ]
                }),
                BottomNavigation({
                    items: [
                        { icon: 'home', label: 'Inicio' },
                        { icon: 'search', label: 'Buscar' },
                        { icon: 'person', label: 'Perfil' }
                    ],
                    useRouter: false,
                    selectedColor: colors.primary,
                    unselectedColor: colors.textSecondary,
                    iconSize: 20,
                    height: 48
                })
            ]
        })
    });

export const canvasToolbar = () =>
    Row({
        width: '100%',
        maxWidth: 640,
        wrap: true,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        children: [
            Row({
                gap: 8,
                children: ['Móvil', 'Tablet', 'Escritorio'].map((label, index) =>
                    studioChip({ label: label, active: index === 0 })
                )
            }),
            Row({
                gap: 4,
                children: ['undo', 'redo', 'grid_on', 'zoom_out', 'zoom_in', 'play_circle'].map((name) =>
                    Icon({ name: name, size: 20, color: colors.textSecondary })
                )
            })
        ]
    });
