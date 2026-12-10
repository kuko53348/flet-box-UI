// screens/EventScreen.js
// El gestor de eventos y datos: la cadena de acciones del widget seleccionado,
// su ejecución real (runActions del framework) y el diccionario de variables
// que esas acciones producen. Pantalla completa, sin paneles laterales.
import { Button, Card, Chip, CodeViewer, Column, Container, Dropdown, Input, Row, SnackBar, Text, clearVars, colors, getVars, goTo, interpolate, runActions, useState } from 'flet-box';
import { t } from '../database/i18n.js';
import { getActiveScreen, getCanvasFor, getProjectDatasets, getScreens, getSelectedNode, openScreen, updateSelectedNodeProps } from '../database/projects/index.js';
import { closeOverlayById, openOverlayById } from '../database/widgetPreview.js';
import { rememberInspector, restoreInspector } from '../components/layouts/inspectorScroll.js';

const ACTION_TYPES = [
    { value: 'request', label: t('evHttpRequest') },
    { value: 'setVar', label: t('evCreateVar') },
    { value: 'deleteVar', label: t('evDeleteVar') },
    { value: 'navigate', label: t('evChangeScreen') },
    { value: 'snackbar', label: t('evShowMessage') },
    { value: 'openOverlay', label: t('evOpenOverlay') },
    { value: 'closeOverlay', label: t('evCloseOverlay') }
];

// Los campos que pide cada tipo de acción. La clave es la del config.
const ACTION_FIELDS = {
    request: [
        { key: 'url', label: t('evUrlGet'), placeholder: 'https://pokeapi.co/api/v2/pokemon?limit=6' },
        { key: 'saveAs', label: t('evSaveResponseIn'), placeholder: 'datos' },
        { key: 'unwrapList', label: 'Qué guardar' }
    ],
    setVar: [
        { key: 'key', label: 'Variable', placeholder: 'datos.total' },
        { key: 'value', label: 'Valor (admite {{vars.x}})', placeholder: '{{last.length}}' }
    ],
    deleteVar: [{ key: 'key', label: 'Variable a borrar', placeholder: 'datos.tmp' }],
    navigate: [{ key: 'screenId', label: t('evRoute'), placeholder: '/home' }],
    snackbar: [{ key: 'message', label: t('evMessage'), placeholder: t('evVarsLoaded') }],
    openOverlay: [{ key: 'target', label: t('evOverlayTarget'), placeholder: '' }],
    closeOverlay: [{ key: 'target', label: t('evOverlayTarget'), placeholder: '' }]
};

// Ejemplos de una pulsación: rellenan la URL y el nombre de la variable
// sin tener que inventar una API ni escribir la dirección a mano.
const QUICK_EXAMPLES = [
  { value: 'pokemon', label: 'Pokémon (ejemplo)', url: 'https://pokeapi.co/api/v2/pokemon?limit=6', saveAs: 'pokemon' },
  { value: 'usuarios', label: 'Usuarios (ejemplo)', url: 'https://jsonplaceholder.typicode.com/users', saveAs: 'usuarios' },
  { value: 'publicaciones', label: 'Publicaciones (ejemplo)', url: 'https://jsonplaceholder.typicode.com/posts', saveAs: 'publicaciones' }
];

// El error técnico de fetch no le dice nada a quien no programa: se
// traduce a la causa probable y qué revisar.
const friendlyError = (error) => {
    const message = String(error?.message || error || '');
    if (/timeout/i.test(message)) return 'la API no respondió a tiempo (revisa la dirección o tu conexión)';
    if (/failed to fetch|networkerror|load failed/i.test(message)) return 'no se pudo conectar (si la API es de otro sitio web, puede bloquear el acceso: CORS)';
    const http = /HTTP (\d{3})/.exec(message);
    if (http) {
        const code = http[1];
        const hint = code === '404' ? ' (dirección no encontrada)' : code.startsWith('5') ? ' (fallo del servidor de la API)' : code.startsWith('4') ? ' (la API no acepta la petición)' : '';
        return `la API respondió ${code}${hint}`;
    }
    return message || 'algo salió mal';
};

// Recorre el diccionario y devuelve cada hoja como token (`vars.a.b`), con su
// valor en texto: el chip dice qué vas a leer y qué hay ahí ahora mismo.
const flattenVars = (value, prefix = "vars", depth = 0, out = []) => {
    if (out.length >= 24 || depth > 4) return out;
    if (value && typeof value === "object" && !Array.isArray(value)) {
        for (const [key, entry] of Object.entries(value)) {
            flattenVars(entry, `${prefix}.${key}`, depth + 1, out);
        }
        return out;
    }
    if (Array.isArray(value)) {
        out.push({ token: prefix, preview: `${value.length} item(s)` });
        if (value[0] && typeof value[0] === "object") {
            for (const key of Object.keys(value[0]).slice(0, 6)) {
                out.push({ token: `${prefix}.0.${key}`, preview: String(value[0][key]).slice(0, 32) });
            }
        }
        return out;
    }
    out.push({ token: prefix, preview: String(value).slice(0, 40) });
    return out;
};

const Panel = (title, description, child) => Card({
    width: '100%',
    padding: 16,
    borderRadius: 16,
    bgColor: colors.card,
    border: `1px solid ${colors.border}`,
    child: Column({
        gap: 12,
        alignItems: 'stretch',
        children: [
            Column({
                gap: 4,
                children: [
                    Text({ text: title, size: 18, weight: 600, color: colors.text }),
                    Text({ text: description, size: 14, color: colors.textSecondary })
                ]
            }),
            child
        ]
    })
});

export const EventScreen = () => {
    const statusHook = useState('events.status', '');
    const tickHook = useState('events.tick', 0);
    const urlHook = useState('events.quickUrl', 'https://pokeapi.co/api/v2/pokemon?limit=6');
    const saveHook = useState('events.quickSave', 'pokemon');
    const unwrapHook = useState('events.quickUnwrap', '');
    const setStatus = statusHook[1];
    const setTick = tickHook[1];
    const setUrl = urlHook[1];
    const setSave = saveHook[1];
    const setUnwrap = unwrapHook[1];
    const status = statusHook.value;
    const tick = tickHook.value;
    const quickUrl = urlHook.value;
    const quickSave = saveHook.value;
    const quickUnwrap = unwrapHook.value;
    // Borradores locales de la petición rápida: commitean al salir/Enter, no
    // por tecla (un repintado por carácter perdía el foco y el sitio).
    let urlDraft = quickUrl;
    let saveDraft = quickSave;

    const selected = getSelectedNode();

    // Modales y hojas de la pantalla activa: el destino de open/closeOverlay
    // se elige de la lista, nunca tecleando un id.
    const overlayOptions = () => {
        const found = [];
        const walk = (nodes) => (Array.isArray(nodes) ? nodes : []).forEach((node) => {
            const type = String(node?.type || node?.name || '');
            if (type === 'Modal' || type === 'BottomSheet' || type === 'AlertDialog' || type === 'SnackBar') found.push(node);
            walk(node?.children);
        });
        walk(getCanvasFor(getActiveScreen()));
        const counts = {};
        return found.map((node) => {
            const type = String(node.type || node.name || '');
            counts[type] = (counts[type] || 0) + 1;
            const friendly = node.props?._overlayName || node.props?.title || node.props?.message?.toString().slice(0, 28);
            return {
                label: friendly ? `${type}: ${friendly}` : `${type} ${counts[type]}`,
                value: node.id
            };
        });
    };

    // La repetición más cercana decide qué nombres puede usar una acción:
    // dentro de un repeat existen item/index/number.
    const nearestRepeat = (nodes, id, inherited = null) => {
        for (const node of nodes || []) {
            const repeat = node?.props?.repeat ?? inherited;
            if (node?.id === id) return repeat;
            const found = nearestRepeat(node?.children, id, repeat);
            if (found) return found;
        }
        return null;
    };
    const repeatSource = nearestRepeat(getCanvasFor(getActiveScreen()), selected?.id);
    let repeatItem = null;
    if (repeatSource) {
        const resolved = typeof repeatSource === 'string' ? interpolate(repeatSource) : repeatSource;
        repeatItem = Array.isArray(resolved) ? resolved[0] : resolved;
    }
    const itemFields = repeatSource
        ? [
            { value: '{{item}}', label: 'el elemento completo' },
            ...(repeatItem && typeof repeatItem === 'object'
                ? Object.keys(repeatItem).map((key) => ({ value: `{{item.${key}}}`, label: `item.${key}` }))
                : []),
            { value: '{{index}}', label: 'index (posición)' },
            { value: '{{number}}', label: 'number (posición + 1)' }
        ]
        : [];
    const legacy = selected?.props?._action;
    const actions = Array.isArray(selected?.props?._actions)
        ? selected.props._actions
        : legacy
            ? [legacy]
            : [];
    const write = (next) => {
        rememberInspector();
        updateSelectedNodeProps({ _actions: next });
        restoreInspector();
    };

    // `tick` no se usa: es la dependencia que fuerza el repintado cuando las
    // variables cambian fuera de esta pantalla.
    void tick;
    const vars = getVars();
    const varsJson = JSON.stringify(vars, null, 2);
    const tokens = [
        ...flattenVars(vars),
        // Los datasets guardados son otra fuente: el chip escribe
        // {{datasets.x.rows}} y el export los lleva como constante.
        ...getProjectDatasets().flatMap((dataset) => [
            { token: `datasets.${dataset.name}.rows`, preview: `${dataset.rows.length} fila(s)` },
            ...(dataset.keys || []).slice(0, 4).map((key) => ({
                token: `datasets.${dataset.name}.rows.0.${key}`,
                preview: String(dataset.rows?.[0]?.[key] ?? '').slice(0, 24)
            }))
        ]),
        ...(repeatSource
            ? [
                { token: "item", preview: "la entrada actual del repeat" },
                ...(repeatItem && typeof repeatItem === "object"
                    ? Object.keys(repeatItem).slice(0, 8).map((key) => ({
                        token: `item.${key}`,
                        preview: String(repeatItem[key]).slice(0, 32)
                    }))
                    : []),
                { token: "index", preview: "posición 0-based" },
                { token: "number", preview: "posición + 1" }
            ]
            : [])
    ];

    // El chip no pide escribir llaves: inserta {{token}} en el campo enfocado,
    // en el cursor, y dispara el mismo evento que escribir a mano.
    const insertToken = (token) => {
        /** @type {HTMLInputElement|null} */
        const el = document.activeElement instanceof HTMLInputElement ? document.activeElement : null;
        if (!el || !/^event-\d+-/.test(el.id || "")) return;
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? start;
        el.value = `${el.value.slice(0, start)}{{${token}}}${el.value.slice(end)}`;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.focus();
        try { el.setSelectionRange(start + token.length + 4, start + token.length + 4); } catch (e) {}
    };

    const tokenRow = () =>
        tokens.length
            ? Row({
                gap: 8,
                wrap: true,
                alignItems: "center",
                children: tokens.flatMap((entry) => [
                    Chip({ label: entry.token, size: 10, onPress: () => insertToken(entry.token) }),
                    Text({ text: entry.preview, size: 12, color: colors.textSecondary })
                ])
            })
            : null;

    const run = async(list) => {
        // La prueba corre con el mismo scope que la vista previa y el
        // export: datasets del proyecto y, si hay repeat, la primera
        // entrada como muestra (los chips la anuncian como tal). Sin
        // esto, {{datasets.x}} e {{item.x}} resolvían vacío aquí y
        // funcionaban en el lienzo.
        const datasets = Object.fromEntries(
            getProjectDatasets().map((dataset) => [dataset.name, { keys: dataset.keys || [], rows: dataset.rows || [] }])
        );
        const result = await runActions(list, {
            // screenId guarda el id de la pantalla (como el editor del
            // inspector): si coincide con una del proyecto se abre como
            // pantalla del Studio; si es una ruta tecleada, goTo directo.
            onNavigate: (target) => {
                if (getScreens().some((screen) => screen.id === target)) openScreen(target);
                else goTo(target);
            },
            onSnack: (message) => SnackBar({ message, type: 'info' }).show(),
            onOpenOverlay: (id) => openOverlayById(id),
            onCloseOverlay: (id) => closeOverlayById(id),
            context: {
                datasets,
                ...(repeatSource ? { item: repeatItem, index: 0, number: 1 } : {})
            }
        });
        const summary = result.results
            .map((entry) => `${entry.type}: ${entry.ok ? 'hecho' : `falló (${friendlyError(entry.error)})`}`)
            .join(' · ');
        setStatus(summary || t('evNoActionsRun'));
        setTick(tickHook.value + 1);
        return result;
    };

    const actionRow = (action, index) => {
        const type = action?.type || 'request';
        const config = action?.config || {};
        const changeType = (next) =>
            write(actions.map((entry, i) => (i === index ? { type: next, config: {} } : entry)));
        const changeField = (key, value) =>
            write(actions.map((entry, i) => (i === index ? { ...entry, config: { ...entry.config, [key]: value } } : entry)));
        return Card({
            padding: 12,
            borderRadius: 12,
            bgColor: colors.surface,
            border: `1px solid ${colors.border}`,
            child: Column({
                gap: 8,
                alignItems: 'stretch',
                children: [
                    Row({
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        children: [
                            Row({
                                gap: 8,
                                alignItems: 'center',
                                children: [
                                    Chip({ label: String(index + 1), size: 10 }),
                                    Dropdown({
                                        label: t('evActionType'),
                                        options: ACTION_TYPES,
                                        value: type,
                                        onPress: changeType,
                                        width: 200,
                                        size: 'small'
                                    })
                                ]
                            }),
                            Button({
                                icon: 'play_arrow',
                                'aria-label': 'Probar solo esta acción',
                                variant: 'outlined',
                                size: 'small',
                                onPress: () => run([action])
                            }),
                            Button({
                                text: t('evRemove'),
                                icon: 'delete',
                                variant: 'outlined',
                                size: 'small',
                                onPress: () => write(actions.filter((_, i) => i !== index))
                            })
                        ]
                    }),
                    ...(ACTION_FIELDS[type] || []).map((field) =>
                        type === 'request' && field.key === 'unwrapList'
                            ? Dropdown({
                                label: field.label,
                                options: [
                                    { value: '', label: 'La respuesta completa' },
                                    { value: '1', label: 'Solo la lista (si la API la envía dentro de un sobre)' }
                                ],
                                value: config.unwrapList ? '1' : '',
                                onPress: (value) => changeField('unwrapList', value === '1'),
                                fullWidth: true
                            })
                            : type === 'setVar' && field.key === 'value' && itemFields.length
                            ? Dropdown({
                                label: t('evWhatToSave'),
                                options: itemFields,
                                value: config.value ?? '',
                                onPress: (value) => changeField('value', value),
                                fullWidth: true
                            })
                            : type === 'navigate' && field.key === 'screenId'
                            ? Dropdown({
                                label: field.label,
                                options: getScreens().map((screen) => ({ label: screen.name, value: screen.id })),
                                value: config.screenId || '',
                                onPress: (value) => changeField('screenId', value),
                                fullWidth: true
                            })
                            : (type === 'openOverlay' || type === 'closeOverlay') && field.key === 'target'
                            ? overlayOptions().length
                                ? Dropdown({
                                    label: field.label,
                                    options: overlayOptions(),
                                    value: config.target || '',
                                    onPress: (value) => changeField('target', value),
                                    fullWidth: true
                                })
                                : Text({ text: t('evNoOverlays'), size: 12, color: colors.textSecondary })
                            : Input({
                            id: `event-${index}-${field.key}`,
                            label: field.label,
                            placeholder: field.placeholder,
                            value: config[field.key] ?? '',
                            onChange: (value) => changeField(field.key, value),
                            fullWidth: true
                        })
                    ),
                    type === 'request'
                        ? Text({
                            text: config.saveAs
                                ? `La respuesta se guarda en \u00ab${config.saveAs}\u00bb: luego un repeat puede leer {{vars.${config.saveAs}}}.`
                                : 'Escribe dónde guardar la respuesta y luego un repeat podrá leer esos datos.',
                            size: 12,
                            color: colors.textSecondary
                        })
                        : null,
                    tokenRow()
                ]
            })
        });
    };

    const quickRequest = async() => {
        setStatus(t('evRequesting'));
        await run([{ type: 'request', config: { url: urlDraft || quickUrl, saveAs: saveDraft || quickSave, ...(quickUnwrap === '1' ? { unwrapList: true } : {}) } }]);
    };

    return Container({
        id: 'events-screen-root',
        width: '100%',
        minHeight: '100%',
        padding: 24,
        overflow: 'auto',
        backgroundColor: colors.background,
        child: Column({
            width: '100%',
            maxWidth: 1080,
            margin: '0 auto',
            gap: 16,
            alignItems: 'stretch',
            children: [
                Column({
                    gap: 4,
                    children: [
                        Text({ text: t('evTitle'), size: 24, weight: 700, color: colors.text }),
                        Text({
                            text: t('evSubtitle'),
                            size: 14,
                            color: colors.textSecondary
                        })
                    ]
                }),
                Panel(
                    'Cómo funciona (sin programar)',
                    'Tres pasos: elige un widget, añade qué debe hacer al pulsarlo y mira aquí mismo el resultado.',
                    Row({
                        gap: 16,
                        wrap: true,
                        alignItems: 'flex-start',
                        children: [
                            Column({ gap: 4, width: 300, children: [
                                Chip({ label: 'Paso 1', size: 10 }),
                                Text({ text: 'En el lienzo, elige un widget (por ejemplo, un botón) y pulsa «Añadir acción».', size: 12, color: colors.textSecondary })
                            ] }),
                            Column({ gap: 4, width: 300, children: [
                                Chip({ label: 'Paso 2', size: 10 }),
                                Text({ text: 'Elige qué hacer: pedir datos a una API, guardarlos en una variable, mostrar un mensaje o cambiar de pantalla.', size: 12, color: colors.textSecondary })
                            ] }),
                            Column({ gap: 4, width: 300, children: [
                                Chip({ label: 'Paso 3', size: 10 }),
                                Text({ text: 'Pulsa «Ejecutar cadena» (o el play de una sola acción) y comprueba el resultado en Datos, aquí abajo.', size: 12, color: colors.textSecondary })
                            ] })
                        ]
                    })
                ),
                Panel(
                    t('evWidgetActions'),
                    selected
                        ? `Editando: ${selected.name || selected.type} (${selected.id})`
                        : t('evSelectWidget'),
                    Column({
                        gap: 12,
                        alignItems: 'stretch',
                        children: [
                            ...(actions.length
                                ? actions.map(actionRow)
                                : [
                                    Text({
                                        text: t('evNoActionsYet'),
                                        size: 14,
                                        color: colors.textSecondary
                                    })
                                ]),
                            Row({
                                gap: 8,
                                wrap: true,
                                children: [
                                    Button({
                                        text: t('evAddAction'),
                                        iconLeft: 'add',
                                        variant: 'outlined',
                                        disabled: !selected,
                                        onPress: () => write([...actions, { type: 'request', config: {} }])
                                    }),
                                    Button({
                                        text: t('evRunChain'),
                                        iconLeft: 'play_arrow',
                                        variant: 'outlined',
                                        disabled: !actions.length,
                                        onPress: () => run(actions)
                                    })
                                ]
                            })
                        ]
                    })
                ),
                Panel(
                    t('evQuickRequest'),
                    t('evTryApiHint'),
                    Column({
                        gap: 12,
                        alignItems: 'stretch',
                        children: [
                            Dropdown({
                                label: 'Ejemplo rápido (opcional)',
                                options: QUICK_EXAMPLES.map((example) => ({ value: example.value, label: example.label })),
                                value: '',
                                onPress: (value) => {
                                    const example = QUICK_EXAMPLES.find((entry) => entry.value === value);
                                    if (example) {
                                        setUrl(example.url);
                                        setSave(example.saveAs);
                                    }
                                },
                                fullWidth: true
                            }),
                            Row({
                                gap: 12,
                                wrap: true,
                                alignItems: 'flex-end',
                                children: [
                                    Input({
                                        id: 'events-quick-url',
                                        label: 'URL',
                                        value: quickUrl,
                                        onChange: (value) => { urlDraft = value; },
                                        onEnter: (value) => { urlDraft = value; rememberInspector(); setUrl(value); restoreInspector(); },
                                        onBlur: () => { rememberInspector(); setUrl(urlDraft); restoreInspector(); },
                                        flex: 1,
                                        minWidth: 280
                                    }),
                                    Input({
                                        id: 'events-quick-save',
                                        label: t('evSaveIn'),
                                        value: quickSave,
                                        onChange: (value) => { saveDraft = value; },
                                        onEnter: (value) => { saveDraft = value; rememberInspector(); setSave(value); restoreInspector(); },
                                        onBlur: () => { rememberInspector(); setSave(saveDraft); restoreInspector(); },
                                        width: 160
                                    }),
                                    Dropdown({
                                        label: 'Qué guardar',
                                        options: [
                                            { value: '', label: 'La respuesta completa' },
                                            { value: '1', label: 'Solo la lista' }
                                        ],
                                        value: quickUnwrap,
                                        onPress: setUnwrap,
                                        width: 200
                                    }),
                                    Button({ text: t('evRequestData'), iconLeft: 'cloud_download', onPress: quickRequest })
                                ]
                            })
                        ]
                    })
                ),
                Panel(
                    t('evVarsData'),
                    t('evEmptyHint'),
                    Column({
                        gap: 12,
                        alignItems: 'stretch',
                        children: [
                            Row({
                                gap: 8,
                                wrap: true,
                                children: [
                                    Button({
                                        text: 'Actualizar',
                                        iconLeft: 'refresh',
                                        variant: 'outlined',
                                        size: 'small',
                                        onPress: () => setTick(tickHook.value + 1)
                                    }),
                                    Button({
                                        text: t('evClear'),
                                        iconLeft: 'delete_sweep',
                                        variant: 'outlined',
                                        size: 'small',
                                        onPress: () => {
                                            clearVars();
                                            setTick(tickHook.value + 1);
                                        }
                                    }),
                                    Chip({ label: `${Object.keys(vars).length} clave(s) raíz`, size: 10 })
                                ]
                            }),
                            CodeViewer({
                                code: varsJson === '{}' ? '// Todavía no hay datos. Ejecuta una petición.' : varsJson,
                                showHeader: false,
                                showLineNumbers: true,
                                fontSize: 12,
                                maxHeight: 320,
                                backgroundColor: colors.surface,
                                borderRadius: 12,
                                padding: 12
                            })
                        ]
                    })
                ),
                status
                    ? Text({ text: status, size: 14, color: colors.textSecondary })
                    : Container({ height: 0 })
            ]
        })
    });
};

export default EventScreen;
