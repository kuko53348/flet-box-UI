// screens/DatasetScreen.js
// Un dataset es dato, no UI: se pega JSON, la app detecta las claves y los
// tipos, y desde aquí se guarda en el proyecto o se inserta como tabla en el
// lienzo. Es lo que hace que una app generada pueda tener datos reales.
import { Button, Chip, CodeEditor, Column, Container, DataTable, Dropdown, Input, Row, Text, colors, goTo, httpGet, useState } from 'flet-box';
import { t } from '../database/i18n.js';
import { addComponentToCanvas, deleteProjectDataset, getProjectDatasets, saveProjectDataset } from '../database/projects/index.js';
import { rememberInspector, restoreInspector } from '../components/layouts/inspectorScroll.js';

const SAMPLE = `[
  { "id": 1, "nombre": "Ana", "plan": "pro", "gasto": 120 },
  { "id": 2, "nombre": "Luis", "plan": "free", "gasto": 0 },
  { "id": 3, "nombre": "Marta", "plan": "pro", "gasto": 85 }
]`;

/**
 * Reads pasted data as rows of objects. Arrays of objects keep their keys; an
 * array of primitives or a single object is wrapped so every row is an object.
 * @param {string} text
 */
const parseDataset = (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed) return { rows: [], keys: [], error: null };
    try {
        const parsed = JSON.parse(trimmed);
        // A typical API answers with one envelope around the list
        // ({ data: [...] }, { users: [...] }): unwrap it instead of
        // turning the whole envelope into a single row.
        const soleArray = parsed && !Array.isArray(parsed) && typeof parsed === 'object'
            ? Object.values(parsed).filter((value) => Array.isArray(value))
            : [];
        // One array among the fields is the data, whatever the envelope
        // calls it: PokeAPI ships { count, next, previous, results }, and
        // keeping the scalar fields would make the whole answer one row.
        const list = Array.isArray(parsed)
            ? parsed
            : soleArray.length === 1
                ? soleArray[0]
                : [parsed];
        const rows = list.map((item) =>
            item && typeof item === 'object' && !Array.isArray(item) ? item : { valor: item }
        );
        const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
        return { rows, keys, error: null };
    } catch (error) {
        return { rows: [], keys: [], error: String(error?.message || error) };
    }
};

const typeOf = (value) =>
    value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;

// Ejemplos de una pulsación: rellenan la URL y el nombre sin inventar
// una API. El mismo error técnico se traduce igual que en Eventos.
const API_EXAMPLES = [
    { value: 'pokemon', label: 'Pokémon (ejemplo)', url: 'https://pokeapi.co/api/v2/pokemon?limit=6', name: 'pokemon' },
    { value: 'usuarios', label: 'Usuarios (ejemplo)', url: 'https://jsonplaceholder.typicode.com/users', name: 'usuarios' },
    { value: 'publicaciones', label: 'Publicaciones (ejemplo)', url: 'https://jsonplaceholder.typicode.com/posts', name: 'publicaciones' }
];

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

const ScreenCard = (title, description, child) => Container({
    width: '100%',
    padding: 16,
    borderRadius: 16,
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.card,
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

export const DatasetScreen = () => {
    const draftHook = useState('dataset.draft', SAMPLE);
    const nameHook = useState('dataset.name', 'ventas');
    const apiHook = useState('dataset.apiUrl', '');
    const statusHook = useState('dataset.apiStatus', '');
    const setDraft = draftHook[1];
    const setName = nameHook[1];
    const setApiUrl = apiHook[1];
    const setStatus = statusHook[1];
    const draft = draftHook.value;
    const name = nameHook.value;
    const apiUrl = apiHook.value;
    const status = statusHook.value;
    const parsed = parseDataset(draft);
    const saved = getProjectDatasets();
    const types = parsed.keys.map((key) => {
        const sample = parsed.rows.find((row) => row[key] !== undefined)?.[key];
        return `${key}: ${typeOf(sample)}`;
    });

    // Mientras se escribe no se repinta: el editor conserva su texto y el botón
    // de procesar es el que publica el borrador al estado (un repintado por
    // tecla movería el cursor, que es justo el bug que arreglamos en el inspector).
    // Nombre y URL siguen la misma regla: borrador local, commit al salir/Enter.
    let draftText = draft;
    let nameDraft = name;
    let apiDraft = apiUrl;
    const editor = CodeEditor({
        value: draft,
        onChange: (value) => {
            draftText = value;
        },
        label: t('dsPaste'),
        height: 220,
        showSnippets: false,
        syntaxHighlight: false,
        formatOnSave: false,
        onSave: (value) => {
            draftText = value;
            setDraft(value);
        }
    });

    // Commitear sin perder el sitio: el repintado recrea la pantalla y el
    // scroll volvería arriba (mismo problema que el inspector, ya resuelto allí).
    const withScrollKept = (fn) => { rememberInspector(); fn(); restoreInspector(); };

    const process = () => withScrollKept(() => setDraft(draftText));

    // La fuente puede ser una API: se trae el JSON con el cliente HTTP del
    // framework y cae en el mismo editor y el mismo procesamiento que pegar a
    // mano. Una API de otro dominio necesita CORS; el mensaje lo dice.
    const loadFromApi = async() => {
        const url = String(apiDraft || apiUrl || '').trim();
        if (!url) return;
        rememberInspector();
        setStatus(t('dsLoading'));
        try {
            const payload = await httpGet(url, { timeout: 15000 });
            setDraft(typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2));
            setStatus(`Cargado desde ${url}. Revisa las filas y pulsa «Guardar».`);
        } catch (error) {
            setStatus(`No se pudo cargar: ${friendlyError(error)}.`);
        }
        restoreInspector();
    };
    // Guardar/insertar leen el borrador del editor, no el último estado
    // procesado: teclear y pulsar Guardar sin pasar por «Procesar» guardaba
    // los datos anteriores con el nombre nuevo.
    const save = () => withScrollKept(() => {
        const next = parseDataset(draftText);
        if (next.error || !next.rows.length) {
            setDraft(draftText);
            return;
        }
        if (saveProjectDataset({ name: String(nameDraft || name || '').trim(), keys: next.keys, rows: next.rows })) {
            setDraft(draftText);
        }
    });
    const insertTable = () => {
        const next = parseDataset(draftText);
        if (next.error || !next.rows.length) return;
        addComponentToCanvas({
            id: `datatable-${Date.now()}`,
            type: 'DataTable',
            name: 'DataTable',
            icon: 'table_chart',
            family: 'Data',
            props: { columns: next.keys, rows: next.rows.slice(0, 200) },
            children: []
        });
        goTo('/home');
    };

    return Container({
        id: 'dataset-screen-root',
        width: '100%',
        minHeight: '100%',
        padding: 24,
        overflow: 'auto',
        backgroundColor: colors.background,
        child: Column({
            width: '100%',
            maxWidth: 960,
            margin: '0 auto',
            gap: 16,
            alignItems: 'stretch',
            children: [
                Column({
                    gap: 4,
                    children: [
                        Text({ text: 'Datasets', size: 24, weight: 700, color: colors.text }),
                        Text({
                            text: t('dsPasteHint'),
                            size: 14,
                            color: colors.textSecondary
                        })
                    ]
                }),
                ScreenCard(
                    t('dsNew'),
                    t('dsAccepts'),
                    Column({
                        gap: 12,
                        alignItems: 'stretch',
                        children: [
                            Row({
                                gap: 12,
                                wrap: true,
                                alignItems: 'flex-end',
                                children: [
                                    Input({
                                        id: 'dataset-name',
                                        label: t('dsName'),
                                        value: name,
                                        onChange: (value) => { nameDraft = value; },
                                        onEnter: (value) => { nameDraft = value; withScrollKept(() => setName(value)); },
                                        onBlur: () => withScrollKept(() => setName(nameDraft)),
                                        width: 240
                                    }),
                                    Button({ text: t('dsProcess'), iconLeft: 'play_arrow', onPress: process }),
                                    Button({
                                        text: t('dsSave'),
                                        iconLeft: 'save',
                                        onPress: save,
                                        disabled: !!parsed.error || !parsed.rows.length
                                    }),
                                    Button({
                                        text: t('dsInsertTable'),
                                        iconLeft: 'table_chart',
                                        variant: 'outlined',
                                        onPress: insertTable,
                                        disabled: !!parsed.error || !parsed.rows.length
                                    })
                                ]
                            }),
                            Row({
                                gap: 12,
                                wrap: true,
                                alignItems: 'flex-end',
                                children: [
                                    Dropdown({
                                        label: 'Ejemplo rápido (opcional)',
                                        options: API_EXAMPLES.map((example) => ({ value: example.value, label: example.label })),
                                        value: '',
                                        onPress: (value) => {
                                            const example = API_EXAMPLES.find((entry) => entry.value === value);
                                            if (example) withScrollKept(() => {
                                                setApiUrl(example.url);
                                                setName(example.name);
                                            });
                                        },
                                        width: 200
                                    }),
                                    Input({
                                        id: 'dataset-api-url',
                                        label: t('dsUrl'),
                                        placeholder: 'https://api.ejemplo.com/ventas',
                                        value: apiUrl,
                                        onChange: (value) => { apiDraft = value; },
                                        onEnter: (value) => { apiDraft = value; withScrollKept(() => setApiUrl(value)); },
                                        onBlur: () => withScrollKept(() => setApiUrl(apiDraft)),
                                        flex: 1,
                                        minWidth: 260
                                    }),
                                    Button({ text: t('dsLoadApi'), iconLeft: 'cloud_download', variant: 'outlined', onPress: loadFromApi })
                                ]
                            }),
                            status
                                ? Text({ text: status, size: 14, color: colors.textSecondary })
                                : null,
                            editor,
                            parsed.error
                                ? Text({ text: `JSON inválido: ${parsed.error}`, size: 14, color: colors.dangerStrong })
                                : Text({
                                    text: parsed.rows.length
                                        ? `${parsed.rows.length} fila(s) · ${parsed.keys.length} clave(s) · ${types.join(' · ')}`
                                        : t('dsNoData'),
                                    size: 14,
                                    color: colors.textSecondary
                                }),
                            parsed.rows.length
                                ? DataTable({ columns: parsed.keys, rows: parsed.rows.slice(0, 20) })
                                : null
                        ]
                    })
                ),
                ScreenCard(
                    t('dsTitle'),
                    t('dsSubtitle'),
                    Row({
                        gap: 8,
                        wrap: true,
                        children: saved.length
                            ? saved.map((dataset) => Chip({
                                label: `${dataset.name} · ${dataset.rows.length} fila(s)`,
                                onDelete: () => withScrollKept(() => deleteProjectDataset(dataset.name))
                            }))
                            : [Text({ text: t('dsNoSaved'), size: 14, color: colors.textSecondary })]
                    })
                )
            ]
        })
    });
};

export default DatasetScreen;
