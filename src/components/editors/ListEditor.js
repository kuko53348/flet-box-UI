// components/editors/ListEditor.js
// One array prop -> structured rows: add/remove/reorder with a field per
// item (or per object key), instead of hand-typed JSON in one line. The
// first field is the data source: a {{token}} there binds the whole array
// to a dataset/variable, type-preservingly, like every other prop.
import { Button, Column, Input, Row, Switch, Text, colors, useState } from 'flet-box';
import { t } from '../../database/i18n.js';
import { FieldHeader } from './FieldHeader.js';
import { JsonEditor } from './JsonEditor.js';

const parseRows = (text, fallback) => {
    try {
        const parsed = JSON.parse(text);
        return Array.isArray(parsed) ? parsed : fallback;
    } catch {
        return fallback;
    }
};

export const ListEditor = ({ stateKey, label, value, onChange, tokens = [] }) => {
    const initialRows = Array.isArray(value) ? value : [];
    const initialToken = typeof value === 'string' && value.includes('{{') ? value : '';
    const [rowsJson, setRowsJson] = useState(`${stateKey}.list.${JSON.stringify(initialRows)}`, JSON.stringify(initialRows));
    const [tokenText, setTokenText] = useState(`${stateKey}.listToken.${initialToken}`, initialToken);
    const [tokenDone, setTokenDone] = useState(`${stateKey}.listTokenDone`, '');

    const rows = parseRows(String(rowsJson.valueOf()), initialRows);
    // An array of live widgets (a Carousel's seeded slides) is not data:
    // never offer structured editing over it, which would serialize the
    // elements to {} and destroy them on the first commit.
    const holdsElements = Array.isArray(value) && value.some((entry) => entry && typeof entry === 'object' && entry.nodeType === 1);
    if (holdsElements) {
        return JsonEditor({ stateKey, label, value, onChange });
    }
    const tokenMode = String(tokenText.valueOf()).includes('{{');

    const commitRows = (nextRows) => {
        setRowsJson(JSON.stringify(nextRows));
        onChange(nextRows);
    };

    // Tras añadir una fila, el foco va a su primer campo: sin esto el tecleo
    // seguía en el campo anterior (el de datos) y la fila quedaba vacía.
    const focusRow = (rowIndex, key) => {
        const id = `value-${String(`${stateKey}.row${rowIndex}.${key || 'value'}`).replace(/[^A-Za-z0-9_-]/g, '-')}-input`;
        setTimeout(() => document.getElementById(id)?.focus(), 60);
    };

    const keysOf = () => {
        const keys = [];
        for (const row of rows) {
            if (row && typeof row === 'object' && !Array.isArray(row)) {
                for (const key of Object.keys(row)) {
                    if (!keys.includes(key)) keys.push(key);
                }
            }
        }
        return keys;
    };

    const blankFor = (sample) => {
        if (sample && typeof sample === 'object' && !Array.isArray(sample)) {
            return Object.fromEntries(Object.entries(sample).map(([key, entry]) =>
                [key, typeof entry === 'boolean' ? false : typeof entry === 'number' ? 0 : Array.isArray(entry) ? [] : '']));
        }
        if (Array.isArray(sample)) return [];
        if (typeof sample === 'number') return 0;
        if (typeof sample === 'boolean') return false;
        return '';
    };

    const updateCell = (rowIndex, key, next) => {
        const nextRows = rows.map((row, index) => {
            if (index !== rowIndex) return row;
            if (key === null) return next;
            return { ...row, [key]: next };
        });
        commitRows(nextRows);
    };

    const cellEditor = (rowIndex, key, cellValue) => {
        const base = { width: '100%' };
        if (typeof cellValue === 'boolean') {
            return Switch({
                label: String(key ?? label),
                value: cellValue,
                onPress: (next) => updateCell(rowIndex, key, Boolean(next)),
                ...base
            });
        }
        if (cellValue && typeof cellValue === 'object') {
            return JsonEditor({
                stateKey: `${stateKey}.cell.${rowIndex}.${key || 'value'}`,
                label: key || label,
                value: cellValue,
                onChange: (next) => updateCell(rowIndex, key, next)
            });
        }
        const numeric = typeof cellValue === 'number';
        return Input({
            // Id estable por fila: sin él, el repintado tras cada tecla crea un
            // id nuevo, la restauración de foco no encuentra el campo y lo
            // tecleado se pierde a mitad de palabra. Sin sufijo -input: el
            // framework se lo añade al <input> real (focusRow lo busca así);
            // con él, el foco caía en el <div> raíz y no enfocaba nada.
            id: `value-${String(`${stateKey}.row${rowIndex}.${key || 'value'}`).replace(/[^A-Za-z0-9_-]/g, '-')}`,
            variant: 'filled',
            validation: 'none',
            showValidationIcon: false,
            showValidationMessage: false,
            value: cellValue == null ? '' : String(cellValue),
            placeholder: key || label,
            onChange: (next) => {
                const trimmed = String(next).trim();
                const coerced = numeric && trimmed !== '' && /^-?(?:\d+\.?\d*|\.\d+)$/.test(trimmed) ? Number(next) : next;
                updateCell(rowIndex, key, coerced);
            },
            ...base,
            height: 36,
            borderRadius: 8
        });
    };

    const move = (from, to) => {
        if (to < 0 || to >= rows.length) return;
        const nextRows = [...rows];
        const [moved] = nextRows.splice(from, 1);
        nextRows.splice(to, 0, moved);
        commitRows(nextRows);
    };

    const rowActions = (index) => Row({
        gap: 0,
        alignItems: 'center',
        children: [
            Button({
                icon: 'arrow_upward', variant: 'text', width: 40, height: 40, padding: 0,
                'aria-label': 'Subir', onPress: () => move(index, index - 1)
            }),
            Button({
                icon: 'arrow_downward', variant: 'text', width: 40, height: 40, padding: 0,
                'aria-label': 'Bajar', onPress: () => move(index, index + 1)
            }),
            Button({
                icon: 'delete', variant: 'text', width: 40, height: 40, padding: 0,
                color: colors.dangerStrong, 'aria-label': 'Eliminar',
                onPress: () => commitRows(rows.filter((_, i) => i !== index))
            })
        ]
    });

    const objectKeys = keysOf();
    const rowsElement = Column({
        gap: 8,
        width: '100%',
        alignItems: 'stretch',
        children: rows.map((row, index) => {
            const isObject = row && typeof row === 'object' && !Array.isArray(row);
            return Row({
                gap: 8,
                width: '100%',
                alignItems: 'flex-start',
                children: [
                    isObject
                        ? Row({
                            gap: 8,
                            flex: 1,
                            minWidth: 0,
                            alignItems: 'flex-start',
                            children: objectKeys.map((key) => Column({
                                flex: 1,
                                minWidth: 0,
                                gap: 4,
                                children: [
                                    Text({ text: key, size: 12, color: colors.textSecondary, lineClamp: 1, overflow: 'hidden' }),
                                    cellEditor(index, key, row[key])
                                ]
                            }))
                        })
                        : Column({
                            flex: 1,
                            minWidth: 0,
                            children: [cellEditor(index, null, row)]
                        }),
                    rowActions(index)
                ]
            });
        })
    });

    return Column({
        gap: 4,
        width: '100%',
        alignItems: 'stretch',
        children: [
            FieldHeader({ label, value: tokenMode ? '' : String(rows.length) }),
            Input({
                id: `value-${String(stateKey || 'field').replace(/[^A-Za-z0-9_-]/g, '-')}`,
                type: 'text',
                variant: 'filled',
                validation: 'none',
                showValidationIcon: false,
                showValidationMessage: false,
                value: tokenText,
                placeholder: '{{datasets.miLista.rows}}',
                onChange: (next) => {
                    setTokenText(next);
                    if (String(next).trim() !== String(tokenDone.valueOf())) setTokenDone('');
                    // Texto plano: solo borrador local (sin repintar el padre
                    // por tecla). El alta llega con Enter o con +Añadir.
                    if (String(next).includes('{{')) onChange(next);
                },
                // Texto plano en este campo (no un {{token}}): Enter lo añade
                // como opción nueva. Nada en blur: al repintar por tecla el
                // campo se destruye y su blur disparaba un alta por carácter.
                onEnter: (next) => {
                    const trimmed = String(next || '').trim();
                    if (!trimmed || trimmed.includes('{{') || trimmed === String(tokenDone.valueOf())) return;
                    setTokenDone(trimmed);
                    commitRows([...rows, trimmed]);
                    setTokenText('');
                    focusRow(rows.length, null);
                },
                width: '100%',
                height: 36,
                boxSizing: 'border-box',
                borderRadius: 8,
                iconLeft: 'data_object'
            }),
            ...(tokenMode ? [] : [Text({ text: t('weListAddHint'), size: 12, color: colors.textSecondary })]),
            ...(tokens.length ? [Button({
                text: 'Variables',
                iconLeft: 'data_object',
                variant: 'text',
                color: colors.textSecondary,
                justifyContent: 'flex-start',
                onPress: () => window.dispatchEvent(new CustomEvent('fb:open-token-picker', { detail: { fieldKey: stateKey, tokens } }))
            })] : []),
            ...(tokenMode ? [] : [
                rowsElement,
                Button({
                    text: 'Añadir',
                    iconLeft: 'add',
                    variant: 'outlined',
                    fullWidth: true,
                    onPress: () => {
                        // Lo escrito en el primer campo (sin {{}}) es la opción
                        // nueva: Añadir la toma de ahí en vez de crear fila vacía
                        // y dejar ese texto sin usar.
                        const pending = String(tokenText.valueOf() || '').trim();
                        const scalarList = !rows.some((row) => row && typeof row === 'object');
                        if (scalarList && pending && !pending.includes('{{') && pending !== String(tokenDone.valueOf())) {
                            setTokenDone(pending);
                            commitRows([...rows, pending]);
                            setTokenText('');
                            focusRow(rows.length, null);
                            return;
                        }
                        const sample = rows[rows.length - 1];
                        commitRows([...rows, blankFor(sample)]);
                        const focusKey = sample && typeof sample === 'object' && !Array.isArray(sample) ? Object.keys(sample)[0] : null;
                        focusRow(rows.length, focusKey);
                    }
                })
            ])
        ]
    });
};
