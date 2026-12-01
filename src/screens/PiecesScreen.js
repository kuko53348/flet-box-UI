// screens/PiecesScreen.js
// "Herramientas": el catálogo de piezas prefabricadas del Studio, por
// categorías. Cada tarjeta dibuja la pieza real (renderNodeWidget) y la suelta
// en el lienzo activo con addComponentToCanvas; el código que se muestra es el
// que genera nodeModule, así que vista previa, inserción y código coinciden.
//
// Las piezas de chrome (AppBar, navbar, drawer, FAB) viven en la pantalla como
// chrome, no dentro del cuerpo: la tarjeta lo dice y el código enseña cómo se
// arma. Es la misma ley que gobierna el exportador.
import {
    Button,
    Card,
    Chip,
    Column,
    Container,
    GridView,
    Icon,
    Input,
    Row,
    SnackBar,
    Text,
    atLeast,
    colors,
    goTo,
    onBreakpointChange,
    useState
} from 'flet-box';
import { addComponentToCanvas, getActiveScreen } from '../database/projects/index.js';
import { PIECES, PIECE_CATEGORIES, PIECE_COUNT, countOfCategory, filterPieces } from '../database/pieces/index.js';
import { renderNodeWidget } from '../database/widgetPreview.js';
import { nodeModule } from '../database/projects/serialize.js';
import { showComponentCode } from '../components/layouts/MarketplaceCodeModal.js';

let breakpointListenerInstalled = false;

const notify = (message, type = 'success') =>
    SnackBar({ message, type, duration: 2400 }).show();

const codeOf = (piece) => piece.code || nodeModule(piece.node, piece.name);

const previewOf = (piece) => {
    if (typeof piece.preview === 'function') return piece.preview();
    return renderNodeWidget(piece.node);
};

const categoryOf = (id) => PIECE_CATEGORIES.find((entry) => entry.id === id);

export const PiecesScreen = () => {
    const [query, setQuery] = useState('pieces.query', '');
    const [category, setCategory] = useState('pieces.category', 'all');
    const [wide, setWide] = useState('pieces.wide', atLeast('md'));
    if (!breakpointListenerInstalled) {
        onBreakpointChange(() => setWide(atLeast('md')));
        breakpointListenerInstalled = true;
    }

    const isWide = !!wide.valueOf();
    const term = String(query.valueOf() || '');
    const selected = PIECE_CATEGORIES.some((entry) => entry.id === category.valueOf())
        ? String(category.valueOf())
        : 'all';
    const visible = filterPieces({ category: selected, query: term });
    const currentCategory = categoryOf(selected);

    const useInCanvas = (piece) => {
        if (piece.insertable === false || !piece.node) {
            notify('Esta pieza se arma como chrome de la pantalla, no dentro del cuerpo', 'info');
            return;
        }
        const node = addComponentToCanvas(piece.node);
        if (!node) {
            notify('No se pudo soltar la pieza en el lienzo', 'error');
            return;
        }
        notify('"' + piece.name + '" añadida a ' + (getActiveScreen()?.name || 'la screen'));
        goTo('/home');
    };

    const showCode = (piece) => showComponentCode({ name: piece.name, code: codeOf(piece) });

    const card = (piece) => {
        const pieceCategory = categoryOf(piece.category);
        return Card({
            padding: 12,
            borderRadius: 16,
            elevation: 2,
            height: 348,
            backgroundColor: colors.surface,
            child: Column({
                height: '100%',
                gap: 8,
                children: [
                    Row({
                        width: '100%',
                        alignItems: 'center',
                        gap: 8,
                        children: [
                            Container({
                                width: 28,
                                height: 28,
                                borderRadius: 8,
                                backgroundColor: colors.background,
                                alignItems: 'center',
                                justifyContent: 'center',
                                child: Icon({ name: piece.icon, size: 16, color: colors.primary })
                            }),
                            Column({
                                flex: 1,
                                gap: 0,
                                children: [
                                    Text({
                                        text: piece.name,
                                        size: 14,
                                        weight: '600',
                                        color: colors.text,
                                        lineClamp: 1,
                                        overflow: 'hidden'
                                    }),
                                    Text({
                                        text: piece.chrome
                                            ? (pieceCategory?.label || 'Chrome') + ' · se enciende por pantalla'
                                            : (pieceCategory?.label || 'Pieza') + ' · se suelta en el lienzo',
                                        size: 12,
                                        color: colors.textSecondary,
                                        lineClamp: 1,
                                        overflow: 'hidden'
                                    })
                                ]
                            }),
                            piece.chrome
                                ? Chip({ label : 'Chrome', size: 12, variant: 'outlined', color: colors.textSecondary, borderColor: colors.border })
                                : null
                        ]
                    }),
                    Container({
                        width: '100%',
                        flex: 1,
                        minHeight: 130,
                        padding: 8,
                        borderRadius: 12,
                        backgroundColor: colors.background,
                        overflow: 'hidden',
                        display: 'flex',
                        // Las barras de chrome se leen desde arriba, como en la
                        // pantalla real; el resto se centra en su marco.
                        alignItems: piece.chrome ? 'flex-start' : 'center',
                        justifyContent: 'center',
                        child: previewOf(piece)
                    }),
                    Text({
                        text: piece.hint,
                        size: 12,
                        color: colors.textSecondary,
                        lineClamp: 2,
                        overflow: 'hidden'
                    }),
                    Row({
                        width: '100%',
                        wrap: true,
                        gap: 4,
                        children: [
                            Chip({
                                label: 'Código',
                                icon: 'code',
                                size: 12,
                                variant: 'outlined',
                                color: colors.textSecondary,
                                textColor: colors.text,
                                borderColor: colors.border,
                                onPress: () => showCode(piece)
                            }),
                            piece.insertable === false
                                ? Chip({
                                    label : 'Ver cómo se arma',
                                    icon: 'info',
                                    size: 12,
                                    variant: 'outlined',
                                    color: colors.textSecondary,
                                    textColor: colors.textSecondary,
                                    borderColor: colors.border,
                                    onPress: () => showCode(piece)
                                })
                                : Chip({
                                    label: 'Usar',
                                    icon: 'add',
                                    size: 12,
                                    variant: 'filled',
                                    color: colors.primary,
                                    textColor: colors.onPrimary,
                                    onPress: () => useInCanvas(piece)
                                })
                        ]
                    })
                ]
            })
        });
    };

    const countText = term
        ? visible.length + ' de ' + PIECE_COUNT + ' piezas'
        : selected === 'all'
            ? PIECE_COUNT + ' piezas listas, por categoría'
            : countOfCategory(selected) + ' piezas · ' + (currentCategory?.hint || '');

    return Container({
        flex: 1,
        width: '100%',
        height: '100vh',
        minHeight: '100%',
        overflow: 'hidden',
        padding: isWide ? 16 : 10,
        backgroundColor: colors.background,
        child: Column({
            gap: 12,
            height: '100%',
            children: [
                Row({
                    width: '100%',
                    alignItems: 'center',
                    gap: 12,
                    children: [
                        Button({
                            text: isWide ? 'Lienzo' : '',
                            iconLeft: 'arrow_back',
                            variant: 'text',
                            color: colors.textSecondary,
                            height: 40,
                            onPress: () => goTo('/home')
                        }),
                        Column({
                            flex: 1,
                            gap: 4,
                            alignItems: 'flex-start',
                            children: [
                                Text({
                                    text: 'Herramientas',
                                    size: isWide ? 24 : 20,
                                    weight: 'bold',
                                    color: colors.text
                                }),
                                Text({
                                    text: countText,
                                    size: 12,
                                    color: colors.textSecondary,
                                    lineClamp: 1,
                                    overflow: 'hidden'
                                })
                            ]
                        }),
                        isWide
                            ? Input({
                                value : term,
                                placeholder: 'Buscar pieza',
                                iconLeft: 'search',
                                clearable: true,
                                width: 260,
                                height: 40,
                                borderRadius: 12,
                                onChange: (value) => setQuery(value)
                            })
                            : null
                    ]
                }),
                isWide
                    ? null
                    : Input({
                        value: term,
                        placeholder: 'Buscar pieza',
                        iconLeft: 'search',
                        clearable: true,
                        fullWidth: true,
                        height: 40,
                        borderRadius: 12,
                        onChange: (value) => setQuery(value)
                    }),
                Row({
                    width: '100%',
                    wrap: true,
                    gap: 8,
                    children: [
                        Chip({
                            label: 'Todas · ' + PIECE_COUNT,
                            icon: 'apps',
                            size: 12,
                            variant: selected === 'all' ? 'filled' : 'outlined',
                            color: selected === 'all' ? colors.primary : colors.textSecondary,
                            bgColor: selected === 'all' ? colors.primary : undefined,
                            textColor: selected === 'all' ? colors.onPrimary : colors.textSecondary,
                            borderColor: colors.border,
                            onPress: () => setCategory('all')
                        }),
                        ...PIECE_CATEGORIES.map((entry) => {
                            const active = selected === entry.id;
                            return Chip({
                                label: entry.label + ' · ' + countOfCategory(entry.id),
                                icon: entry.icon,
                                size: 12,
                                variant: active ? 'filled' : 'outlined',
                                color: active ? colors.primary : colors.textSecondary,
                                bgColor: active ? colors.primary : undefined,
                                textColor: active ? colors.onPrimary : colors.textSecondary,
                                borderColor: colors.border,
                                onPress: () => setCategory(entry.id)
                            });
                        })
                    ]
                }),
                visible.length
                    ? GridView({
                        width : '100%',
                        height: '100%',
                        flex: 1,
                        expand: true,
                        data: visible,
                        columns: isWide ? 2 : 1,
                        itemHeight: 358,
                        spacing: 12,
                        bufferSize: 2,
                        renderItem: (piece) => card(piece)
                    })
                    : Container({
                        width: '100%',
                        flex: 1,
                        borderRadius: 16,
                        backgroundColor: colors.surface,
                        padding: 32,
                        child: Column({
                            gap: 12,
                            alignItems: 'center',
                            justifyContent: 'center',
                            children: [
                                Icon({ name: 'search_off', size: 40, color: colors.textSecondary }),
                                Text({
                                    text: 'No hay piezas que coincidan',
                                    size: 16,
                                    weight: '600',
                                    color: colors.text,
                                    align: 'center'
                                }),
                                Text({
                                    text: 'Prueba con otra búsqueda o vuelve a ver todas las categorías.',
                                    size: 14,
                                    color: colors.textSecondary,
                                    align: 'left'
                                }),
                                Button({
                                    text: 'Limpiar filtros',
                                    iconLeft: 'filter_alt_off',
                                    variant: 'outlined',
                                    color: colors.primary,
                                    onPress: () => {
                                        setQuery('');
                                        setCategory('all');
                                    }
                                })
                            ]
                        })
                    })
            ]
        })
    });
};

export default PiecesScreen;
