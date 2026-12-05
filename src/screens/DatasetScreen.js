// screens/DatasetScreen.js
// Un dataset es dato, no UI: se pega JSON, la app detecta las claves y los
// tipos, y desde aquí se guarda en el proyecto o se inserta como tabla en el
// lienzo. Es lo que hace que una app generada pueda tener datos reales.
import { Button, Chip, CodeEditor, Column, Container, DataTable, Input, Row, Text, colors, goTo, httpGet, useState } from 'flet-box';
import { addComponentToCanvas, deleteProjectDataset, getProjectDatasets, saveProjectDataset } from '../database/projects/index.js';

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
    let draftText = draft;
    const editor = CodeEditor({
        value: draft,
        onChange: (value) => {
            draftText = value;
        },
        label: 'Pega el JSON del dataset',
        height: 220,
        showSnippets: false,
        syntaxHighlight: false,
        formatOnSave: false,
        onSave: (value) => {
            draftText = value;
            setDraft(value);
        }
    });

    const process = () => setDraft(draftText);

    // La fuente puede ser una API: se trae el JSON con el cliente HTTP del
    // framework y cae en el mismo editor y el mismo procesamiento que pegar a
    // mano. Una API de otro dominio necesita CORS; el mensaje lo dice.
    const loadFromApi = async() => {
        const url = String(apiUrl || '').trim();
        if (!url) return;
        setStatus('Cargando…');
        try {
            const payload = await httpGet(url, { timeout: 15000 });
            setDraft(typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2));
            setStatus(`Cargado desde ${url}`);
        } catch (error) {
            setStatus(`No se pudo cargar: ${error?.message || error}. Si la API está en otro dominio, necesita CORS.`);
        }
    };
    const save = () => {
        if (saveProjectDataset({ name, keys: parsed.keys, rows: parsed.rows })) {
            setDraft(draft);
        }
    };
    const insertTable = () => {
        if (!parsed.rows.length) return;
        addComponentToCanvas({
            id: `datatable-${Date.now()}`,
            type: 'DataTable',
            name: 'DataTable',
            icon: 'table_chart',
            family: 'Data',
            props: { columns: parsed.keys, rows: parsed.rows.slice(0, 200) },
            children: []
        });
        goTo('/home');
    };

    return Container({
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
                            text: 'Pega tus datos, la app detecta las claves y puedes insertarlos en el lienzo o guardarlos en el proyecto.',
                            size: 14,
                            color: colors.textSecondary
                        })
                    ]
                }),
                ScreenCard(
                    'Nuevo dataset',
                    'Acepta un array de objetos, un objeto suelto o una lista de valores.',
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
                                        label: 'Nombre del dataset',
                                        value: name,
                                        onChange: setName,
                                        width: 240
                                    }),
                                    Button({ text: 'Procesar', iconLeft: 'play_arrow', onPress: process }),
                                    Button({
                                        text: 'Guardar en el proyecto',
                                        iconLeft: 'save',
                                        onPress: save,
                                        disabled: !!parsed.error || !parsed.rows.length
                                    }),
                                    Button({
                                        text: 'Insertar tabla en el lienzo',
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
                                    Input({
                                        id: 'dataset-api-url',
                                        label: 'URL de la API (HTTP GET)',
                                        placeholder: 'https://api.ejemplo.com/ventas',
                                        value: apiUrl,
                                        onChange: setApiUrl,
                                        flex: 1,
                                        minWidth: 260
                                    }),
                                    Button({ text: 'Cargar desde API', iconLeft: 'cloud_download', variant: 'outlined', onPress: loadFromApi })
                                ]
                            }),
                            status
                                ? Text({ text : status, size: 14, color: colors.textSecondary })
                                : null,
                            editor,
                            parsed.error
                                ? Text({ text : `JSON inválido: ${parsed.error}`, size: 14, color: colors.dangerStrong })
                                : Text({
                                    text: parsed.rows.length
                                        ? `${parsed.rows.length} fila(s) · ${parsed.keys.length} clave(s) · ${types.join(' · ')}`
                                        : 'Sin datos todavía.',
                                    size: 14,
                                    color: colors.textSecondary
                                }),
                            parsed.rows.length
                                ? DataTable({ columns : parsed.keys, rows: parsed.rows.slice(0, 20) })
                                : null
                        ]
                    })
                ),
                ScreenCard(
                    'Datasets del proyecto',
                    'Guardados con el proyecto: una pantalla o un componente puede cablearlos después.',
                    Row({
                        gap: 8,
                        wrap: true,
                        children: saved.length
                            ? saved.map((dataset) => Chip({
                                label : `${dataset.name} · ${dataset.rows.length} fila(s)`,
                                onDelete: () => deleteProjectDataset(dataset.name)
                            }))
                            : [Text({ text: 'Todavía no hay datasets guardados.', size: 14, color: colors.textSecondary })]
                    })
                )
            ]
        })
    });
};

export default DatasetScreen;
