// screens/PiecesScreen.js
// Navegación de página: variantes de AppBar, navbar, FAB y drawer que se
// aplican al chrome de la pantalla activa.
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
    Stack,
    Switch,
    Text,
    atLeast,
    colors,
    goTo,
    onBreakpointChange,
    stackPosition,
    useState
} from 'flet-box';
import { activeScreenChrome, addComponentToCanvas, getActiveProjectId, getActiveScreen, setActiveChromeVisibility, setActiveChromeWidget } from '../database/projects/index.js';
import { PIECES, PIECE_CATEGORIES, PIECE_COUNT, countOfCategory, filterPieces } from '../database/pieces/index.js';
import { renderNodeWidget } from '../database/widgetPreview.js';
import { nodeModule } from '../database/projects/serialize.js';
import { showComponentCode } from '../components/layouts/MarketplaceCodeModal.js';

let breakpointListenerInstalled = false;

const notify = (message, type = 'success') =>
    SnackBar({ message, type: /** @type {any} */ (type), duration: 2400 }).show();

const codeOf = (piece) => piece.code || nodeModule(piece.node, piece.name);

const previewOf = (piece) => {
    if (typeof piece.preview === 'function') return piece.preview();
    return renderNodeWidget(piece.node);
};

const categoryOf = (id) => PIECE_CATEGORIES.find((entry) => entry.id === id);

export const PiecesScreen = () => {
    const [query, setQuery] = useState('pieces.query', '');
    const [category, setCategory] = useState('pieces.category.v3', 'appBar');
    const [projectsState] = useState('builder.projects', []);
    const [wide, setWide] = useState('pieces.wide', atLeast('md'));
    if (!breakpointListenerInstalled) {
        onBreakpointChange(() => setWide(atLeast('md')));
        breakpointListenerInstalled = true;
    }

    const isWide = !!wide.valueOf();
    const term = String(query.valueOf() || '');
    const selected = PIECE_CATEGORIES.some((entry) => entry.id === category.valueOf())
        ? String(category.valueOf())
        : 'appBar';
    const visible = filterPieces({ category: selected, query: term });
    const currentCategory = categoryOf(selected);
    const projects = Array.isArray(projectsState) ? projectsState : [];
    const activeProject = projects.find((entry) => entry.id === getActiveProjectId());
    const activeScreen = activeProject?.screens?.find((entry) => entry.id === activeProject.activeScreen);
    const screenChrome = activeScreen?.chrome || {};
    const chromeOptions = [
        { slot: 'appBar', label: 'AppBar', configured: Boolean(activeProject?.chrome?.appBar), value: screenChrome.showAppBar === true },
        { slot: 'bottomNav', label: 'Navbar', configured: Boolean(activeProject?.chrome?.bottomNav || screenChrome.bottomNav), value: screenChrome.showBottomNav === true },
        { slot: 'fab', label: 'FAB', configured: Boolean(screenChrome.fab), value: screenChrome.showFab ?? Boolean(screenChrome.fab) },
        { slot: 'drawer', label: 'Drawer', configured: Boolean(screenChrome.drawer), value: screenChrome.showDrawer ?? Boolean(screenChrome.drawer) }
    ];

    const useInCanvas = (piece) => {
        if (piece.chrome && piece.slot) {
            const config = piece.slot === 'drawer' ? piece.drawerConfig : piece.node;
            if (!config || !setActiveChromeWidget(piece.slot, config)) {
                notify('No se pudo aplicar esta configuración', 'error');
                return;
            }
            notify(piece.name + ' aplicado a ' + (getActiveScreen()?.name || 'la pantalla'));
            goTo('/home');
            return;
        }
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

    const toggleChrome = (option, visible) => {
        const current = activeScreenChrome();
        // Obtenemos el valor actual del slot correspondiente
        let currentValue;
        if (option.slot === 'appBar') {
            currentValue = current.appBar ? typeof current.appBar === 'boolean' ? current.appBar : true : false;
        } else if (option.slot === 'bottomNav') {
            currentValue = current.bottomNav ? typeof current.bottomNav === 'boolean' ? current.bottomNav : true : false;
        } else {
            currentValue = current[option.slot];
        }

        // Lógica: si visible es true y el valor actual es false/inexistente, creamos la configuración por defecto
        if (visible && !currentValue) {
            const defaultPiece = PIECES.find((piece) => piece.slot === option.slot);
            const config = defaultPiece?.slot === 'drawer' ? defaultPiece.drawerConfig : defaultPiece?.node || { type: 'AppBar', props: {}, children: [] };
            if (setActiveChromeWidget(option.slot, config)) {
                setActiveChromeVisibility(option.slot, true);
                return;
            }
        }
        setActiveChromeVisibility(option.slot, visible);
    };

    const pageSwitch = (option) => {
        return Switch({
            label: option.label,
            value: option.value,
            onPress: (visible) => {
                toggleChrome(option, visible);
            }
        });
    };

    const showCode = (piece) => showComponentCode({ name: piece.name, code: codeOf(piece) });

    const card = (piece) => {
        return Card({
            padding: 4,
            borderRadius: 12,
            elevation: 2,
            height: 142,
            backgroundColor: colors.surface,
            child: Stack({
                width: '100%',
                height: '100%',
                overflow: 'hidden',
                children: [
                    Container({
                        width: '100%',
                        height: '100%',
                        padding: 8,
                        borderRadius: 8,
                        backgroundColor: colors.background,
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        child: previewOf(piece)
                    }),
                    stackPosition(Row({
                        width: 'auto',
                        justifyContent: 'flex-end',
                        gap: 8,
                        children: [
                            Chip({
                                label: 'Código', icon: 'code', size: 12,
                                variant: 'outlined', color: colors.textSecondary,
                                textColor: colors.text, borderColor: colors.border,
                                onPress: () => showCode(piece)
                            }),
                            Chip({
                                label: 'Aplicar', icon: 'check', size: 12,
                                variant: 'filled', color: colors.primary,
                                textColor: colors.onPrimary,
                                onPress: () => useInCanvas(piece)
                            })
                        ]
                    }), { position: 'stack', top: 8, right: 8 })
                ]
            })
        });
    };

    const countText = term
        ? visible.length + ' de ' + PIECE_COUNT + ' variantes de navegación'
        : countOfCategory(selected) + ' variantes de ' + (currentCategory?.label || 'navegación');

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
                                    text: 'Page Config',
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
                    wrap: false,
                    justifyContent: 'center',
                    gap: 8,
                    children: [
                        ...PIECE_CATEGORIES.map((entry) => {
                            const active = selected === entry.id;
                            return Chip({
                                label: entry.label + ' ' + countOfCategory(entry.id),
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
                Row({
                    width: '100%',
                    wrap: false,
                    gap: 8,
                    children: chromeOptions.map((option) => Container({
                        flex: 1,
                        minWidth: 0,
                        padding: 12,
                        borderRadius: 8,
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.surface,
                        child: Row({
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                            children: [
                                Text({ text: option.label, size: 14, weight: 600, color: colors.text }),
                                pageSwitch(option)
                            ]
                        })
                    }))
                }),
                visible.length
                    ? GridView({
                        width : '100%',
                        height: '100%',
                        flex: 1,
                        expand: true,
                        data: visible,
                        columns: isWide ? 2 : 1,
                        itemHeight: 150,
                        spacing: 8,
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
                            gap: 16,
                            alignItems: 'center',
                            justifyContent: 'center',
                            children: [
                                Icon({ name: 'search_off', size: 48, color: colors.textSecondary }),
                                Text({
                                    text: 'No hay piezas que coincidan',
                                    size: 18,
                                    weight: 600,
                                    color: colors.text,
                                    align: 'center'
                                }),
                                Text({
                                    text: 'Prueba con otra búsqueda o vuelve a ver todas las categorías.',
                                    size: 16,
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
