// screens/EventScreen.js
// El gestor de eventos y datos: la cadena de acciones del widget seleccionado,
// su ejecución real (runActions del framework) y el diccionario de variables
// que esas acciones producen. Pantalla completa, sin paneles laterales.
import { Button, Card, Chip, CodeViewer, Column, Container, Dropdown, Input, Row, SnackBar, Text, clearVars, colors, getVars, goTo, interpolate, runActions, useState } from 'flet-box';
import { getActiveScreen, getCanvasFor, getProjectDatasets, getSelectedNode, updateSelectedNodeProps } from '../database/projects/index.js';

const ACTION_TYPES = [
    { value: 'request', label: 'Petición HTTP' },
    { value: 'setVar', label: 'Crear / setear variable' },
    { value: 'deleteVar', label: 'Eliminar variable' },
    { value: 'navigate', label: 'Cambiar pantalla' },
    { value: 'snackbar', label: 'Mostrar mensaje' }
];

// Los campos que pide cada tipo de acción. La clave es la del config.
const ACTION_FIELDS = {
    request: [
        { key: 'url', label: 'URL (GET)', placeholder: 'https://pokeapi.co/api/v2/pokemon?limit=6' },
        { key: 'saveAs', label: 'Guardar respuesta en', placeholder: 'datos' }
    ],
    setVar: [
        { key: 'key', label: 'Variable', placeholder: 'datos.total' },
        { key: 'value', label: 'Valor (admite {{vars.x}})', placeholder: '{{last.length}}' }
    ],
    deleteVar: [{ key: 'key', label: 'Variable a borrar', placeholder: 'datos.tmp' }],
    navigate: [{ key: 'screenId', label: 'Ruta', placeholder: '/home' }],
    snackbar: [{ key: 'message', label: 'Mensaje', placeholder: 'Datos cargados' }]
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
    const setStatus = statusHook[1];
    const setTick = tickHook[1];
    const setUrl = urlHook[1];
    const setSave = saveHook[1];
    const status = statusHook.value;
    const tick = tickHook.value;
    const quickUrl = urlHook.value;
    const quickSave = saveHook.value;

    const selected = getSelectedNode();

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
            { value : '{{item}}', label: 'el elemento completo' },
            ...(repeatItem && typeof repeatItem === 'object'
                ? Object.keys(repeatItem).map((key) => ({ value : `{{item.${key}}}`, label: `item.${key}` }))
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
    const write = (next) => updateSelectedNodeProps({ _actions: next });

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
                { token : "item", preview: "la entrada actual del repeat" },
                ...(repeatItem && typeof repeatItem === "object"
                    ? Object.keys(repeatItem).slice(0, 8).map((key) => ({
                        token : `item.${key}`,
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
                gap : 8,
                wrap: true,
                alignItems: "center",
                children: tokens.flatMap((entry) => [
                    Chip({ label: entry.token, size: 10, onPress: () => insertToken(entry.token) }),
                    Text({ text: entry.preview, size: 12, color: colors.textSecondary })
                ])
            })
            : null;

    const run = async(list) => {
        const result = await runActions(list, {
            onNavigate: (path) => goTo(path),
            onSnack: (message) => SnackBar({ message, type: 'info' }).show()
        });
        const summary = result.results
            .map((entry) => `${entry.type}: ${entry.ok ? 'ok' : `error (${entry.error?.message || 'falló'})`}`)
            .join(' · ');
        setStatus(summary || 'Sin acciones que ejecutar');
        setTick(tickHook.value + 1);
        return result;
    };

    const actionRow = (action, index) => {
        const type = action?.type || 'request';
        const config = action?.config || {};
        const changeType = (next) =>
            write(actions.map((entry, i) => (i === index ? { type : next, config: {} } : entry)));
        const changeField = (key, value) =>
            write(actions.map((entry, i) => (i === index ? { ...entry, config : { ...entry.config, [key]: value } } : entry)));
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
                                        label: 'Tipo de acción',
                                        options: ACTION_TYPES,
                                        value: type,
                                        onPress: changeType,
                                        width: 200,
                                        size: 'small'
                                    })
                                ]
                            }),
                            Button({
                                text: 'Quitar',
                                icon: 'delete',
                                variant: 'outlined',
                                size: 'small',
                                onPress: () => write(actions.filter((_, i) => i !== index))
                            })
                        ]
                    }),
                    ...(ACTION_FIELDS[type] || []).map((field) =>
                        type === 'setVar' && field.key === 'value' && itemFields.length
                            ? Dropdown({
                                label : 'Qué guardar en la variable',
                                options: itemFields,
                                value: config.value ?? '',
                                onPress: (value) => changeField('value', value),
                                fullWidth: true
                            })
                            : Input({
                            id: `event-${index}-${field.key}`,
                            label: field.label,
                            placeholder: field.placeholder,
                            value: config[field.key] ?? '',
                            onChange: (value) => changeField(field.key, value),
                            fullWidth: true
                        })
                    ),
                    tokenRow()
                ]
            })
        });
    };

    const quickRequest = async() => {
        setStatus('Pidiendo datos…');
        await run([{ type: 'request', config: { url: quickUrl, saveAs: quickSave } }]);
    };

    return Container({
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
                        Text({ text: 'Eventos y datos', size: 24, weight: 700, color: colors.text }),
                        Text({
                            text: 'Una cadena de acciones por widget y el diccionario que produce: pide, guarda, borra y navega.',
                            size: 14,
                            color: colors.textSecondary
                        })
                    ]
                }),
                Panel(
                    'Acciones del widget',
                    selected
                        ? `Editando: ${selected.name || selected.type} (${selected.id})`
                        : 'Selecciona un widget en el lienzo para darle eventos.',
                    Column({
                        gap: 12,
                        alignItems: 'stretch',
                        children: [
                            ...(actions.length
                                ? actions.map(actionRow)
                                : [
                                    Text({
                                        text: 'Sin acciones todavía.',
                                        size: 14,
                                        color: colors.textSecondary
                                    })
                                ]),
                            Row({
                                gap: 8,
                                wrap: true,
                                children: [
                                    Button({
                                        text: 'Añadir acción',
                                        iconLeft: 'add',
                                        variant: 'outlined',
                                        disabled: !selected,
                                        onPress: () => write([...actions, { type: 'request', config: {} }])
                                    }),
                                    Button({
                                        text: 'Ejecutar cadena',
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
                    'Petición rápida',
                    'Prueba una API sin tocar ningún widget: la respuesta entra en las variables.',
                    Row({
                        gap: 12,
                        wrap: true,
                        alignItems: 'flex-end',
                        children: [
                            Input({
                                id: 'events-quick-url',
                                label: 'URL',
                                value: quickUrl,
                                onChange: setUrl,
                                flex: 1,
                                minWidth: 280
                            }),
                            Input({
                                id: 'events-quick-save',
                                label: 'Guardar en',
                                value: quickSave,
                                onChange: setSave,
                                width: 160
                            }),
                            Button({ text: 'Pedir datos', iconLeft: 'cloud_download', onPress: quickRequest })
                        ]
                    })
                ),
                Panel(
                    'Datos (variables)',
                    'Las claves anidadas que las acciones han creado. Una app las lee con {{vars.clave}}.',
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
                                        text: 'Vaciar',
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
                    ? Text({ text : status, size: 14, color: colors.textSecondary })
                    : Container({ height: 0 })
            ]
        })
    });
};

export default EventScreen;
