// database/pieces/index.js
// El catálogo de piezas prefabricadas del Studio: todo lo que FletBox ya trae
// hecho (chrome, bloques compuestos, layout, contenido, entradas, feedback,
// datos y media) agrupado por categoría, tal como vive en
// flet-box-widgets-exemples. La pantalla "Piezas" lo muestra por categorías.
//
// Cada pieza es un nodo del lienzo, no una copia de código: la misma pieza se
// dibuja con renderNodeWidget (vista previa real) y se suelta con
// addComponentToCanvas. El texto de código sale de nodeModule, así que lo que
// se ve y lo que se inserta son el mismo árbol.
import { Column, Container, Icon, Row, Text, colors } from 'flet-box';

let pieceSeq = 0;

/**
 * Un nodo de pieza. Los ids son solo para la vista previa: el lienzo regenera
 * los ids al soltar la pieza, así que una misma pieza se puede usar mil veces.
 * @param {string} name
 * @param {Record<string, any>} props
 * @param {any[]} children
 * @param {string} icon
 */
const node = (name, props = {}, children = [], icon = 'widgets') => ({
    id: 'piece-' + (++pieceSeq),
    name,
    type: name,
    icon,
    family: 'Piezas',
    props,
    children
});

const text = (value, props = {}) => node('Text', { text: value, size: 14, color: colors.text, ...props }, [], 'text_fields');
const icon = (name, props = {}) => node('Icon', { name, size: 22, color: colors.primary, ...props }, [], 'star');
const box = (props = {}, children = []) => node('Container', { padding: 12, borderRadius: 12, backgroundColor: colors.background, ...props }, children, 'crop_square');

export const PIECE_CATEGORIES = [
    {
        id: 'appBar', label: 'AppBar', icon: 'web_asset', hint: 'Tipos de barra superior.'
    },
    {
        id: 'bottomNav', label: 'Navbar', icon: 'dock', hint: 'Tipos de navegación inferior.'
    },
    {
        id: 'fab', label: 'FAB', icon: 'add_circle', hint: 'Tipos de botón de acción flotante.'
    },
    {
        id: 'drawer', label: 'Drawer', icon: 'menu_open', hint: 'Tipos de menú lateral.'
    }
];

const chromePiece = (piece) => ({ ...piece, category: piece.slot, chrome: true });
const drawerPiece = ({ id, name, hint, icon, drawerConfig }) => ({
    id,
    name,
    hint,
    icon,
    category: 'drawer',
    chrome: true,
    slot: 'drawer',
    drawerConfig,
    code: [
        "import { Drawer, DrawerItem } from 'flet-box';",
        '',
        'Drawer({',
        `    position: ${JSON.stringify(drawerConfig.position)},`,
        `    width: ${drawerConfig.width},`,
        `    blur: ${drawerConfig.blur},`,
        '    body: [',
        ...drawerConfig.items.map((item) => `        DrawerItem({ icon: ${JSON.stringify(item.icon)}, label: ${JSON.stringify(item.label)}, route: ${JSON.stringify(item.route)} }),`),
        '    ]',
        '})'
    ].join('\n'),
    preview: () => Container({
        width: drawerConfig.width > 260 ? 210 : 170,
        padding: 12,
        borderRadius: 12,
        backgroundColor: colors.surface,
        child: Column({
            gap: 8,
            width: '100%',
            children: drawerConfig.items.slice(0, 3).map((item, index) => Row({
                width: '100%',
                alignItems: 'center',
                gap: 12,
                padding: 8,
                borderRadius: 8,
                backgroundColor: index === 0 ? colors.background : 'transparent',
                children: [
                    Icon({ name: item.icon, size: 16, color: index === 0 ? colors.primary : colors.textSecondary }),
                    Text({ text: item.label, size: 14, color: index === 0 ? colors.text : colors.textSecondary })
                ]
            }))
        })
    })
});

const sampleDrawerItems = [
    { icon: 'home', label: 'Inicio', route: '/home' },
    { icon: 'search', label: 'Explorar', route: '/explore' },
    { icon: 'person', label: 'Perfil', route: '/profile' },
    { icon: 'settings', label: 'Ajustes', route: '/settings' }
];

const PIECE_LIBRARY = [
    // ---------------------------------------------------------------- chrome: AppBar
    chromePiece({
        id: 'appbar-basic',
        name: 'AppBar básica',
        hint: 'Barra superior simple con título.',
        icon: 'web_asset',
        slot: 'appBar',
        node: node('AppBar', { title: 'Mi App' }, [], 'web_asset')
    }),
    chromePiece({
        id: 'appbar-back',
        name: 'AppBar con volver',
        hint: 'Barra de detalle con botón de retroceso.',
        icon: 'arrow_back',
        slot: 'appBar',
        node: node('AppBar', { title: 'Detalle', showBackButton: true }, [], 'arrow_back')
    }),
    chromePiece({
        id: 'appbar-centered',
        name: 'AppBar título centrado',
        hint: 'Título centrado, ideal para pantallas de sección.',
        icon: 'format_align_center',
        slot: 'appBar',
        node: node('AppBar', { title: 'Perfil', centerTitle: true, titleWeight: 'bold' }, [], 'format_align_center')
    }),
    chromePiece({
        id: 'appbar-gradient',
        name: 'AppBar degradada',
        hint: 'Fondo con gradiente y título blanco.',
        icon: 'gradient',
        slot: 'appBar',
        node: node('AppBar', { title: 'Explorar', gradient: 'linear-gradient(120deg, #4338ca, #7c3aed)', titleColor: '#ffffff', iconColor: '#ffffff', elevation: 0 }, [], 'gradient')
    }),
    chromePiece({
        id: 'appbar-left-icon',
        name: 'AppBar icono izquierda',
        hint: 'Botón de menú a la izquierda, título a la derecha.',
        icon: 'menu',
        slot: 'appBar',
        node: node('AppBar', { title: 'Mi App' }, [
            node('Icon', { name: 'menu', size: 24, 'aria-label': 'Abrir menú', slot: 'leading', onPress: () => { /* acción personalizada */ } }, [], 'menu')
        ], 'menu')
    }),
    chromePiece({
        id: 'appbar-left-right',
        name: 'AppBar dos iconos',
        hint: 'Botón atrás a la izquierda y acción a la derecha.',
        icon: 'chevron_left',
        slot: 'appBar',
        node: node('AppBar', { title: 'Detalle', centerTitle: true }, [
            node('Icon', { name: 'arrow_back', size: 24, slot: 'leading', 'aria-label': 'Volver', onPress: () => { /* goBack */ } }, [], 'arrow_back'),
            node('Icon', { name: 'more_vert', size: 24, slot: 'action', 'aria-label': 'Más opciones', onPress: () => { /* showMenu */ } }, [], 'more_vert')
        ], 'chevron_left')
    }),
    chromePiece({
        id: 'appbar-search',
        name: 'AppBar con búsqueda',
        hint: 'Barra con campo de búsqueda integrado.',
        icon: 'search',
        slot: 'appBar',
        node: node('AppBar', { title: 'Buscar', centerTitle: false }, [
            node('Icon', { name: 'search', size: 24, slot: 'action', 'aria-label': 'Buscar', onPress: () => { /* openSearch */ } }, [], 'search'),
            node('Icon', { name: 'tune', size: 24, slot: 'action', 'aria-label': 'Filtros', onPress: () => { /* openFilters */ } }, [], 'tune')
        ], 'search')
    }),
    chromePiece({
        id: 'appbar-profile',
        name: 'AppBar perfil',
        hint: 'Avatar y nombre a la derecha, título centrado.',
        icon: 'account_circle',
        slot: 'appBar',
        node: node('AppBar', { title: 'Perfil', centerTitle: true }, [
            node('Icon', { name: 'notifications_none', size: 24, slot: 'action', 'aria-label': 'Notificaciones' }, [], 'notifications'),
            node('Icon', { name: 'account_circle', size: 28, slot: 'action', 'aria-label': 'Mi perfil' }, [], 'account_circle')
        ], 'account_circle')
    }),
    chromePiece({
        id: 'appbar-tabs',
        name: 'AppBar con tabs',
        hint: 'Barra con pestañas integradas para navegación interna.',
        icon: 'tab',
        slot: 'appBar',
        node: node('AppBar', { title: 'Sección', centerTitle: true, bottom: node('Tabs', { tabs: ['Todos', 'Activos', 'Archivados'] }, [], 'tab') }, [], 'tab')
    }),

    // ---------------------------------------------------------------- chrome: Bottom Navigation
    chromePiece({
        id: 'bottom-nav-3',
        name: 'Navbar 3 destinos',
        hint: 'Tres secciones principales con etiquetas.',
        icon: 'dock',
        slot: 'bottomNav',
        node: node('BottomNavigation', {
            items: [
                { icon: 'home', label: 'Inicio', route: '/home' },
                { icon: 'explore', label: 'Explorar', route: '/explore' },
                { icon: 'person', label: 'Perfil', route: '/profile' }
            ],
            currentIndex: 0,
            height: 65,
            margin: 0
        }, [], 'dock')
    }),
    chromePiece({
        id: 'bottom-nav-4',
        name: 'Navbar 4 destinos',
        hint: 'Cuatro secciones con etiquetas.',
        icon: 'apps',
        slot: 'bottomNav',
        node: node('BottomNavigation', {
            items: [
                { icon: 'home', label: 'Inicio', route: '/home' },
                { icon: 'favorite', label: 'Guardados', route: '/saved' },
                { icon: 'notifications', label: 'Avisos', route: '/notifications' },
                { icon: 'person', label: 'Perfil', route: '/profile' }
            ],
            currentIndex: 0,
            height: 65,
            margin: 0
        }, [], 'apps')
    }),
    chromePiece({
        id: 'bottom-nav-5',
        name: 'Navbar 5 destinos',
        hint: 'Cinco secciones (máximo recomendado).',
        icon: 'view_module',
        slot: 'bottomNav',
        node: node('BottomNavigation', {
            items: [
                { icon: 'home', label: 'Inicio', route: '/home' },
                { icon: 'search', label: 'Buscar', route: '/search' },
                { icon: 'add_circle', label: 'Crear', route: '/create' },
                { icon: 'favorite', label: 'Favoritos', route: '/favorites' },
                { icon: 'person', label: 'Perfil', route: '/profile' }
            ],
            currentIndex: 0,
            height: 65,
            margin: 0
        }, [], 'view_module')
    }),
    chromePiece({
        id: 'bottom-nav-icons-only',
        name: 'Navbar solo iconos',
        hint: 'Navegación compacta sin etiquetas.',
        icon: 'more_horiz',
        slot: 'bottomNav',
        node: node('BottomNavigation', {
            items: [
                { icon: 'home', label: 'Inicio', route: '/home' },
                { icon: 'explore', label: 'Explorar', route: '/explore' },
                { icon: 'notifications', label: 'Avisos', route: '/notifications' },
                { icon: 'person', label: 'Perfil', route: '/profile' }
            ],
            currentIndex: 0,
            showLabels: false,
            height: 65,
            margin: 0
        }, [], 'more_horiz')
    }),
    chromePiece({
        id: 'bottom-nav-fab-center',
        name: 'Navbar con FAB central',
        hint: 'Navegación inferior con acción principal flotante en el centro.',
        icon: 'add_circle_outline',
        slot: 'bottomNav',
        node: node('BottomNavigation', {
            items: [
                { icon: 'home', label: 'Inicio', route: '/home' },
                { icon: 'explore', label: 'Explorar', route: '/explore' },
                { icon: 'notifications', label: 'Avisos', route: '/notifications' },
                { icon: 'person', label: 'Perfil', route: '/profile' }
            ],
            currentIndex: 0,
            height: 65,
            margin: 0
        }, [], 'add_circle_outline')
    }),

    // ---------------------------------------------------------------- chrome: FAB
    chromePiece({
        id: 'fab',
        name: 'FAB redondo',
        hint: 'La acción principal flotante.',
        icon: 'add_circle',
        slot: 'fab',
        node: node('FloatingActionButton', { icon: 'add', label: 'Crear' }, [], 'add_circle')
    }),
    chromePiece({
        id: 'fab-extended',
        name: 'FAB extendido',
        hint: 'Acción principal con texto.',
        icon: 'add_box',
        slot: 'fab',
        node: node('FloatingActionButton', { icon: 'add', label: 'Nuevo pedido', extended: true }, [], 'add_box')
    }),
    chromePiece({
        id: 'fab-mini',
        name: 'FAB mini',
        hint: 'Acción secundaria compacta.',
        icon: 'radio_button_unchecked',
        slot: 'fab',
        node: node('FloatingActionButton', { icon: 'edit', label: 'Editar', mini: true }, [], 'radio_button_unchecked')
    }),
    chromePiece({
        id: 'fab-speed-dial',
        name: 'FAB radial',
        hint: 'Botón que despliega acciones alrededor.',
        icon: 'apps',
        slot: 'fab',
        node: node('FloatingActionButton', {
            icon: 'grid_view',
            label: 'Acciones',
            actions: [
                { icon: 'edit', label: 'Editar' },
                { icon: 'share', label: 'Compartir' },
                { icon: 'delete', label: 'Eliminar' }
            ]
        }, [], 'apps')
    }),

    // ---------------------------------------------------------------- chrome: Drawer
    drawerPiece({
        id: 'drawer-left',
        name: 'Drawer izquierdo',
        hint: 'Menú lateral de navegación desde la izquierda.',
        icon: 'dock_to_left',
        drawerConfig: { position: 'left', width: 280, blur: true, blurIntensity: 4, items: sampleDrawerItems }
    }),
    drawerPiece({
        id: 'drawer-right',
        name: 'Drawer derecho',
        hint: 'Menú lateral que entra desde la derecha.',
        icon: 'dock_to_right',
        drawerConfig: { position: 'right', width: 280, blur: true, blurIntensity: 4, items: sampleDrawerItems }
    }),
    drawerPiece({
        id: 'drawer-compact',
        name: 'Drawer compacto',
        hint: 'Panel angosto con navegación breve.',
        icon: 'view_sidebar',
        drawerConfig: { position: 'left', width: 232, blur: false, blurIntensity: 0, items: sampleDrawerItems.slice(0, 3) }
    }),
    drawerPiece({
        id: 'drawer-wide',
        name: 'Drawer amplio',
        hint: 'Panel ancho con más espacio para secciones.',
        icon: 'menu_open',
        drawerConfig: { position: 'left', width: 320, blur: true, blurIntensity: 8, items: sampleDrawerItems }
    }),
    {
        id: 'tabs',
        category: 'layout',
        name: 'Tabs',
        hint: 'Vistas hermanas en una sola pantalla, sin cambiar de ruta.',
        icon: 'tab',
        node: node('Tabs', { tabs: ['Resumen', 'Detalle'] }, [
            text('Contenido del resumen', { size: 14, color: colors.textSecondary }),
            text('Contenido del detalle', { size: 14, color: colors.textSecondary })
        ], 'tab')
    },

    // ---------------------------------------------------------------- bloques
    {
        id: 'card-product',
        category: 'blocks',
        name: 'Card de producto',
        hint: 'Imagen, título, precio y botón: el bloque clásico de catálogo.',
        icon: 'shopping_bag',
        node: node('Card', { padding: 12, borderRadius: 16, elevation: 2 }, [
            node('Image', { src: './src/assets/icon-192.png', width: '100%', height: 84, fit: 'cover', borderRadius: 12 }, [], 'image'),
            text('Producto de ejemplo', { size: 14, weight: '600' }),
            text('$ 12.000', { size: 16, weight: 'bold', color: colors.primary }),
            node('Button', { text: 'Agregar', iconLeft: 'add_shopping_cart', fullWidth: true }, [], 'smart_button')
        ], 'view_agenda')
    },
    {
        id: 'card-stat',
        category: 'blocks',
        name: 'Card de métrica',
        hint: 'Un número grande con su etiqueta y su variación.',
        icon: 'insights',
        node: node('Card', { padding: 16, borderRadius: 16, elevation: 2 }, [
            text('Ventas de hoy', { size: 14, color: colors.textSecondary }),
            text('$ 48.900', { size: 24, weight: 'bold' }),
            text('+12% vs ayer', { size: 14, color: colors.success, weight: '600' })
        ], 'insights')
    },
    {
        id: 'profile-header',
        category: 'blocks',
        name: 'Cabecera de perfil',
        hint: 'Avatar, nombre y correo en una fila, con su acción a la derecha.',
        icon: 'account_circle',
        node: node('Row', { gap: 12, alignItems: 'center', width: '100%' }, [
            node('Avatar', { name: 'Ana', size: 48 }, [], 'account_circle'),
            node('Column', { gap: 4, flex: 1 }, [
                text('Ana Torres', { size: 15, weight: '600' }),
                text('ana@correo.com', { size: 14, color: colors.textSecondary })
            ], 'view_column'),
            node('Button', { text: 'Editar', variant: 'outlined', color: colors.primary }, [], 'smart_button')
        ], 'view_stream')
    },
    {
        id: 'list-menu',
        category: 'blocks',
        name: 'Lista de menú',
        hint: 'Tres filas con título y subtítulo, dentro de una card.',
        icon: 'list',
        node: node('Card', { padding: 8, borderRadius: 16, elevation: 1 }, [
            node('Column', { gap: 0 }, [
                node('ListTile', { title: 'Mi cuenta', subtitle: 'Datos y seguridad', divider: true }, [], 'list'),
                node('ListTile', { title: 'Notificaciones', subtitle: 'Avisos y recordatorios', divider: true }, [], 'list'),
                node('ListTile', { title: 'Idioma', subtitle: 'Español' }, [], 'list')
            ], 'view_column')
        ], 'view_agenda')
    },

    // ----------------------------------------------------------------- layout
    {
        id: 'container-panel',
        category: 'layout',
        name: 'Container',
        hint: 'La caja base: color, padding y radio. Todo lo demás vive dentro.',
        icon: 'crop_square',
        node: box({ padding: 16 }, [text('Contenido del panel', { size: 14 })])
    },
    {
        id: 'row-actions',
        category: 'layout',
        name: 'Row de acciones',
        hint: 'Coloca hijos de izquierda a derecha.',
        icon: 'view_stream',
        node: node('Row', { gap: 8 }, [
            icon('favorite', { size: 20 }),
            icon('bookmark', { size: 20, color: colors.textSecondary }),
            icon('share', { size: 20, color: colors.textSecondary })
        ], 'view_stream')
    },
    {
        id: 'column-list',
        category: 'layout',
        name: 'Column',
        hint: 'Coloca hijos de arriba a abajo, con su separación.',
        icon: 'view_column',
        node: node('Column', { gap: 8, width: '100%' }, [
            text('Primera línea', { size: 14 }),
            text('Segunda línea', { size: 14, color: colors.textSecondary }),
            text('Tercera línea', { size: 14, color: colors.textSecondary })
        ], 'view_column')
    },
    {
        id: 'stack-badge',
        category: 'layout',
        name: 'Stack',
        hint: 'Apila hijos uno sobre otro: fondo, contenido y una marca encima.',
        icon: 'layers',
        node: node('Stack', { width: 140, height: 92 }, [
            box({ width: 140, height: 92, backgroundColor: colors.surface }, []),
            icon('bolt', { size: 28, color: colors.primary })
        ], 'layers')
    },
    {
        id: 'card-simple',
        category: 'layout',
        name: 'Card',
        hint: 'Una superficie con elevación para agrupar contenido.',
        icon: 'view_agenda',
        node: node('Card', { padding: 16, borderRadius: 16, elevation: 2 }, [
            text('Título de la card', { size: 14, weight: '600' }),
            text('Una línea de apoyo.', { size: 14, color: colors.textSecondary })
        ], 'view_agenda')
    },
    {
        id: 'list-tile',
        category: 'layout',
        name: 'ListTile',
        hint: 'Una fila completa: título, subtítulo y un extremo libre.',
        icon: 'list',
        node: node('ListTile', { title: 'Título', subtitle: 'Subtítulo' }, [], 'list')
    },
    {
        id: 'grid-icons',
        category: 'layout',
        name: 'GridView',
        hint: 'Una cuadrícula de columnas fijas.',
        icon: 'grid_view',
        node: node('GridView', { columns: 3, spacing: 8 }, [
            icon('home'), icon('search'), icon('star'),
            icon('bolt'), icon('favorite'), icon('settings')
        ], 'grid_view')
    },
    {
        id: 'divider',
        category: 'layout',
        name: 'Divider',
        hint: 'La línea fina que separa dos bloques.',
        icon: 'horizontal_rule',
        node: node('Divider', {}, [], 'horizontal_rule')
    },

    // -------------------------------------------------------------- contenido
    {
        id: 'text-title',
        category: 'content',
        name: 'Título',
        hint: 'Un encabezado de sección.',
        icon: 'title',
        node: text('Título de sección', { size: 22, weight: 'bold' })
    },
    {
        id: 'text-body',
        category: 'content',
        name: 'Párrafo',
        hint: 'Texto corrido en el color secundario.',
        icon: 'notes',
        node: text('Un párrafo de apoyo que explica lo que la pantalla muestra.', { size: 14, color: colors.textSecondary })
    },
    {
        id: 'icon',
        category: 'content',
        name: 'Icon',
        hint: 'Un símbolo de Material con su tamaño y color.',
        icon: 'star',
        node: icon('star', { size: 32 })
    },
    {
        id: 'avatar',
        category: 'content',
        name: 'Avatar',
        hint: 'La imagen de una persona, o sus iniciales.',
        icon: 'account_circle',
        node: node('Avatar', { name: 'Ana', size: 48 }, [], 'account_circle')
    },
    {
        id: 'badge',
        category: 'content',
        name: 'Badge',
        hint: 'Un contador encima de otro widget.',
        icon: 'notifications',
        node: node('Badge', { value: 3 }, [icon('notifications', { size: 26, color: colors.textSecondary })], 'notifications')
    },
    {
        id: 'chip',
        category: 'content',
        name: 'Chip',
        hint: 'Una etiqueta corta, filtro o estado.',
        icon: 'label',
        node: node('Chip', { label: 'Nuevo', icon: 'bolt' }, [], 'label')
    },

    // ---------------------------------------------------------------- entradas
    {
        id: 'button-filled',
        category: 'inputs',
        name: 'Button relleno',
        hint: 'La acción principal: un botón con icono a la izquierda.',
        icon: 'smart_button',
        node: node('Button', { text: 'Guardar', iconLeft: 'check' }, [], 'smart_button')
    },
    {
        id: 'button-outlined',
        category: 'inputs',
        name: 'Button contorneado',
        hint: 'La acción secundaria, sin competir con la principal.',
        icon: 'smart_button',
        node: node('Button', { text: 'Cancelar', variant: 'outlined', color: colors.primary }, [], 'smart_button')
    },
    {
        id: 'button-text',
        category: 'inputs',
        name: 'Button de texto',
        hint: 'Una acción terciaria: se lee como un enlace.',
        icon: 'link',
        node: node('Button', { text: 'Ver más', variant: 'text', color: colors.primary, iconRight: 'arrow_forward' }, [], 'link')
    },
    {
        id: 'input',
        category: 'inputs',
        name: 'Input',
        hint: 'El campo de texto: etiqueta, placeholder e icono.',
        icon: 'input',
        node: node('Input', { label: 'Correo', placeholder: 'tu@correo.com', iconLeft: 'mail', fullWidth: true }, [], 'input')
    },
    {
        id: 'checkbox',
        category: 'inputs',
        name: 'Checkbox',
        hint: 'Un sí o no con su etiqueta.',
        icon: 'check_box',
        node: node('Checkbox', { label: 'Acepto los términos' }, [], 'check_box')
    },
    {
        id: 'switch',
        category: 'inputs',
        name: 'Switch',
        hint: 'Un interruptor de encendido y apagado.',
        icon: 'toggle_on',
        node: node('Switch', { label: 'Notificaciones', value: true }, [], 'toggle_on')
    },
    {
        id: 'slider',
        category: 'inputs',
        name: 'Slider',
        hint: 'Un valor dentro de un rango, con su número visible.',
        icon: 'tune',
        node: node('Slider', { value: 40, showValue: true }, [], 'tune')
    },
    {
        id: 'dropdown',
        category: 'inputs',
        name: 'Dropdown',
        hint: 'Elegir una opción de una lista que se abre.',
        icon: 'arrow_drop_down_circle',
        node: node('Dropdown', { label: 'Ciudad', options: ['Madrid', 'Bogotá', 'Lima'], width: '100%' }, [], 'arrow_drop_down_circle')
    },
    {
        id: 'rating',
        category: 'inputs',
        name: 'Rating',
        hint: 'Las estrellas de una valoración.',
        icon: 'star',
        node: node('Rating', { value: 4 }, [], 'star')
    },

    // ---------------------------------------------------------------- feedback
    {
        id: 'progress',
        category: 'feedback',
        name: 'ProgressBar',
        hint: 'Progreso lineal con su etiqueta y su porcentaje.',
        icon: 'linear_scale',
        node: node('ProgressBar', { value: 60, showValue: true, label: 'Subiendo' }, [], 'linear_scale')
    },
    {
        id: 'circular',
        category: 'feedback',
        name: 'CircularBar',
        hint: 'Progreso en anillo.',
        icon: 'donut_large',
        node: node('CircularBar', { value: 72, label: 'Progreso' }, [], 'donut_large')
    },
    {
        id: 'skeleton',
        category: 'feedback',
        name: 'Skeleton',
        hint: 'El hueco que se muestra mientras carga.',
        icon: 'hourglass_empty',
        node: node('Skeleton', { variant: 'card', height: 110 }, [], 'hourglass_empty')
    },
    {
        id: 'tooltip',
        category: 'feedback',
        name: 'Tooltip',
        hint: 'Un aviso al pasar el cursor o mantener pulsado.',
        icon: 'chat_bubble',
        node: node('Tooltip', { text: 'Eliminar para siempre' }, [icon('delete', { size: 24, color: colors.danger })], 'chat_bubble')
    },

    // ------------------------------------------------------------------- datos
    {
        id: 'table',
        category: 'data',
        name: 'DataTable',
        hint: 'Una tabla con cabecera y filas.',
        icon: 'table_chart',
        node: node('DataTable', {
            columns: ['Nombre', 'Total'],
            rows: [
                { Nombre: 'Ana', Total: '12' },
                { Nombre: 'Luis', Total: '8' }
            ]
        }, [], 'table_chart')
    },
    {
        id: 'chart',
        category: 'data',
        name: 'Chart',
        hint: 'Barras, línea, área o velas, con sus etiquetas.',
        icon: 'bar_chart',
        node: node('Chart', {
            type: 'bar',
            data: [18, 42, 30, 55, 46],
            labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'],
            height: 150
        }, [], 'bar_chart')
    },
    {
        id: 'markdown',
        category: 'data',
        name: 'Markdown',
        hint: 'Texto con formato escrito en markdown.',
        icon: 'article',
        node: node('Markdown', { text: '## Título\nUn párrafo con **negrita** y una lista.' }, [], 'article')
    },
    {
        id: 'qrcode',
        category: 'data',
        name: 'QRCode',
        hint: 'Un código QR generado desde un texto.',
        icon: 'qr_code',
        node: node('QRCode', { value: 'https://fletbox.dev', size: 96 }, [], 'qr_code')
    },
    {
        id: 'sparkline',
        category: 'data',
        name: 'Sparkline',
        hint: 'Una tendencia minúscula para una tarjeta o una tabla.',
        icon: 'show_chart',
        node: node('Sparkline', { data: [4, 7, 5, 9, 6, 11, 8], smooth: true, width: 160, height: 40 }, [], 'show_chart')
    },
    {
        id: 'minibars',
        category: 'data',
        name: 'MiniBars',
        hint: 'Barras proporcionales en una tira compacta.',
        icon: 'bar_chart',
        node: node('MiniBars', { data: [4, 8, 3, 9, 6], width: 140, height: 36, highlightColor: colors.secondary }, [], 'bar_chart')
    },
    {
        id: 'gauge',
        category: 'data',
        name: 'Gauge',
        hint: 'Un dial de progreso con su valor en el centro.',
        icon: 'speed',
        node: node('Gauge', { value: 62, size: 120, suffix: '%', label: 'CPU' }, [], 'speed')
    },
    {
        id: 'rings',
        category: 'data',
        name: 'Rings',
        hint: 'Anillos concéntricos de progreso.',
        icon: 'donut_large',
        node: node('Rings', {
            data: [
                { value: 55, label: 'A' },
                { value: 34, label: 'B' },
                { value: 8, label: 'C' }
            ],
            size: 150
        }, [], 'donut_large')
    },
    {
        id: 'navigationRail',
        category: 'layout',
        name: 'NavigationRail',
        hint: 'Navegación lateral vertical con píldora activa.',
        icon: 'view_sidebar',
        node: node('NavigationRail', {
            items: [
                { icon: 'home', label: 'Inicio' },
                { icon: 'payments', label: 'Dinero' },
                { icon: 'settings', label: 'Ajustes' }
            ],
            selectedIndex: 0
        }, [], 'view_sidebar')
    },
    {
        id: 'kanban',
        category: 'layout',
        name: 'KanbanBoard',
        hint: 'Tablero de columnas conectado: arrastra una tarjeta de una a otra.',
        icon: 'view_kanban',
        node: node('KanbanBoard', {
            columns: [
                { id: 'in', title: 'Entrada', items: [{ title: 'Pedido #1' }] },
                { id: 'out', title: 'Entregado', items: [] }
            ],
            columnWidth: 200
        }, [], 'view_kanban')
    },
    {
        id: 'themeToggle',
        category: 'inputs',
        name: 'ThemeToggle',
        hint: 'Interruptor animado de tema claro/oscuro.',
        icon: 'dark_mode',
        node: node('ThemeToggle', { size: 40 }, [], 'dark_mode')
    },

    // ------------------------------------------------------------------- media
    {
        id: 'image',
        category: 'media',
        name: 'Image',
        hint: 'Una imagen con su ajuste y su radio.',
        icon: 'image',
        node: node('Image', { src: './src/assets/icon-192.png', width: 96, height: 96, fit: 'cover', borderRadius: 12 }, [], 'image')
    },
    {
        id: 'draggbox',
        category: 'media',
        name: 'DraggBox',
        hint: 'Una caja que la persona puede arrastrar.',
        icon: 'open_with',
        node: node('DraggBox', { data: { pieza: 'draggable' } }, [text('Arrástrame', { size: 14 })], 'open_with')
    },
    {
        id: 'droppbox',
        category: 'media',
        name: 'DroppBox',
        hint: 'El destino que recibe una DraggBox.',
        icon: 'file_download',
        node: node('DroppBox', {}, [text('Suelta aquí', { size: 14, color: colors.textSecondary })], 'file_download')
    }
];

// Tools queda dedicado a la configuración de página. El resto de las piezas
// ya no aparece mezclado con AppBar, navbar, FAB y drawer.
export const PIECES = PIECE_LIBRARY.filter((piece) =>
    PIECE_CATEGORIES.some((category) => category.id === piece.category));

export const PIECE_COUNT = PIECES.length;

export const piecesOfCategory = (categoryId) => PIECES.filter((piece) => piece.category === categoryId);

export const getPiece = (id) => PIECES.find((piece) => piece.id === id);

export const countOfCategory = (categoryId) => piecesOfCategory(categoryId).length;

export const filterPieces = ({ category = 'all', query = '' } = {}) => {
    const term = String(query || '').trim().toLowerCase();
    return PIECES.filter((piece) => {
        const inCategory = category === 'all' || piece.category === category;
        const haystack = [piece.name, piece.hint, piece.category].join(' ').toLowerCase();
        return inCategory && haystack.includes(term);
    });
};

export default PIECES;
