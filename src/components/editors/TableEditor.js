// components/editors/TableEditor.js
// DataTable content as a real grid: column headers and keys on top, one
// editable cell per row/column, add/remove for both axes. Replaces typing
// the whole `{ columns, rows }` value as JSON in a one-line field. The rows
// can also come from a dataset: the token field on top binds the whole
// `rows` prop to `{{datasets.…}}` without typing the expression.
import { Button, Column, Input, Row, Text, colors, useState } from 'flet-box';
import { FieldHeader } from './FieldHeader.js';

const normalizeColumns = (columns) =>
    (Array.isArray(columns) ? columns : []).map((entry, index) => {
        if (typeof entry === 'string') return { key: entry, label: entry, wasString: true, extra: {} };
        if (entry && typeof entry === 'object') {
            const key = String(entry.key ?? entry.label ?? `columna${index + 1}`);
            return { key, label: String(entry.label ?? entry.key ?? key), wasString: false, extra: { ...entry } };
        }
        return { key: `columna${index + 1}`, label: '', wasString: false, extra: {} };
    });

const normalizeRows = (rows, columns) =>
    (Array.isArray(rows) ? rows : []).map((row) => {
        if (Array.isArray(row)) {
            return Object.fromEntries(columns.map((col, index) => [col.key, row[index] ?? '']));
        }
        return row && typeof row === 'object' ? { ...row } : { [`${columns[0]?.key || 'valor'}`]: row ?? '' };
    });

const serializeColumns = (columns) =>
    columns.map((col) => {
        if (col.wasString && col.label === col.key && !Object.keys(col.extra || {}).length) return col.key;
        return { ...(col.extra || {}), key: col.key, label: col.label };
    });

export const TableEditor = ({ stateKey, columns: columnsProp, rows: rowsProp, tokens = [], onEdit }) => {
    const initialToken = typeof rowsProp === 'string' && rowsProp.includes('{{') ? rowsProp : '';
    const initialColumns = normalizeColumns(columnsProp);
    const initialRows = normalizeRows(Array.isArray(rowsProp) ? rowsProp : [], initialColumns);
    const initial = JSON.stringify({ columns: initialColumns, rows: initialRows });
    const [local, setLocal] = useState(`${stateKey}.table.${initial}`, initial);
    const [tokenText, setTokenText] = useState(`${stateKey}.tableToken.${initialToken}`, initialToken);

    let parsed = { columns: initialColumns, rows: initialRows };
    try { parsed = JSON.parse(String(local.valueOf())); } catch { /* keep the prop values */ }
    const columns = parsed.columns;
    const rows = parsed.rows;
    const tokenMode = String(tokenText.valueOf()).includes('{{');

    const commit = (nextColumns, nextRows) => {
        const next = { columns: nextColumns, rows: nextRows };
        setLocal(JSON.stringify(next));
        onEdit({ columns: serializeColumns(nextColumns), rows: nextRows });
    };

    const uniqueKey = (base, cols) => {
        let candidate = base;
        let suffix = 2;
        while (cols.some((col) => col.key === candidate)) {
            candidate = `${base}${suffix}`;
            suffix++;
        }
        return candidate;
    };

    const renameKey = (columnIndex, nextKey) => {
        const oldKey = columns[columnIndex].key;
        const cleanKey = String(nextKey).trim();
        if (!cleanKey || cleanKey === oldKey) return;
        const nextColumns = columns.map((col, index) => index === columnIndex ? { ...col, key: cleanKey } : col);
        const nextRows = rows.map((row) => {
            if (!(oldKey in row)) return row;
            const renamed = { ...row, [cleanKey]: row[oldKey] };
            delete renamed[oldKey];
            return renamed;
        });
        commit(nextColumns, nextRows);
    };

    const cellInput = (rowIndex, key, cellValue) => Input({
        // Id estable por celda: sin él, el id generado cambia en cada repintado
        // y el foco se pierde tras la primera tecla (el placeholder —la clave—
        // se repite en todas las filas y no sirve para restaurar).
        id: `value-${String(`${stateKey}.cell${rowIndex}.${key}`).replace(/[^A-Za-z0-9_-]/g, '-')}`,
        variant: 'filled',
        validation: 'none',
        showValidationIcon: false,
        showValidationMessage: false,
        value: cellValue == null ? '' : String(cellValue),
        placeholder: key,
        onChange: (next) => {
            const trimmed = String(next).trim();
            const numeric = typeof cellValue === 'number' && trimmed !== '' && /^-?(?:\d+\.?\d*|\.\d+)$/.test(trimmed);
            const nextRows = rows.map((row, index) =>
                index === rowIndex ? { ...row, [key]: numeric ? Number(next) : next } : row);
            commit(columns, nextRows);
        },
        width: '100%',
        height: 36,
        boxSizing: 'border-box',
        borderRadius: 8
    });

    const iconButton = (icon, ariaLabel, onPress, tone) => Button({
        icon,
        variant: 'text',
        width: 40,
        height: 40,
        padding: 0,
        color: tone || colors.textSecondary,
        'aria-label': ariaLabel,
        onPress
    });

    const tokenFieldKey = `${stateKey}.rows`;
    const tokenInputId = `value-${String(tokenFieldKey).replace(/[^A-Za-z0-9_-]/g, '-')}`;

    return Column({
        gap: 8,
        width: '100%',
        alignItems: 'stretch',
        children: [
            FieldHeader({ label: 'columns · rows' }),
            Row({
                gap: 4,
                width: '100%',
                alignItems: 'center',
                children: [
                    Input({
                        id: tokenInputId,
                        type: 'text',
                        variant: 'filled',
                        validation: 'none',
                        showValidationIcon: false,
                        showValidationMessage: false,
                        value: tokenText,
                        placeholder: '{{datasets.miTabla.rows}}',
                        onChange: (next) => {
                            setTokenText(next);
                            if (String(next).includes('{{')) onEdit({ rows: next });
                        },
                        iconLeft: 'data_object',
                        width: '100%',
                        height: 36,
                        boxSizing: 'border-box',
                        borderRadius: 8
                    }),
                    ...(tokens.length ? [Button({
                        text: 'Variables',
                        iconLeft: 'data_object',
                        variant: 'text',
                        color: colors.textSecondary,
                        onPress: () => window.dispatchEvent(new CustomEvent('fb:open-token-picker', { detail: { fieldKey: tokenFieldKey, tokens } }))
                    })] : [])
                ]
            }),
            ...(tokenMode ? [Text({
                text: 'Las filas vienen de los datos; borra el token para editar la tabla a mano.',
                size: 12,
                color: colors.textSecondary
            })] : [
                Row({
                    gap: 4,
                    width: '100%',
                    alignItems: 'flex-start',
                    children: [
                        ...columns.map((col, colIndex) => Column({
                            flex: 1,
                            minWidth: 0,
                            gap: 4,
                            children: [
                                Row({
                                    gap: 4,
                                    width: '100%',
                                    alignItems: 'center',
                                    children: [
                                        Input({
                                            id: `value-${String(`${stateKey}.col${colIndex}.label`).replace(/[^A-Za-z0-9_-]/g, '-')}`,
                                            placeholder: 'Columna',
                                            variant: 'filled',
                                            validation: 'none',
                                            showValidationIcon: false,
                                            showValidationMessage: false,
                                            value: col.label,
                                            onChange: (next) => commit(
                                                columns.map((c, i) => i === colIndex ? { ...c, label: String(next) } : c),
                                                rows
                                            ),
                                            width: '100%',
                                            height: 36,
                                            boxSizing: 'border-box',
                                            borderRadius: 8
                                        }),
                                        iconButton('close', `Quitar columna ${col.label || col.key}`, () => {
                                            const removed = columns[colIndex];
                                            const nextColumns = columns.filter((_, i) => i !== colIndex);
                                            const nextRows = rows.map((row) => {
                                                const copy = { ...row };
                                                if (removed) delete copy[removed.key];
                                                return copy;
                                            });
                                            commit(nextColumns, nextRows);
                                        }, colors.dangerStrong)
                                    ]
                                }),
                                Input({
                                    id: `value-${String(`${stateKey}.col${colIndex}.key`).replace(/[^A-Za-z0-9_-]/g, '-')}`,
                                    variant: 'filled',
                                    validation: 'none',
                                    showValidationIcon: false,
                                    showValidationMessage: false,
                                    value: col.key,
                                    placeholder: 'clave',
                                    onChange: (next) => renameKey(colIndex, next),
                                    width: '100%',
                                    height: 32,
                                    boxSizing: 'border-box',
                                    borderRadius: 8
                                })
                            ]
                        }))
                    ]
                }),
                ...rows.map((row, rowIndex) => Row({
                    gap: 4,
                    width: '100%',
                    alignItems: 'center',
                    children: [
                        ...columns.map((col) => Column({
                            flex: 1,
                            minWidth: 0,
                            children: [cellInput(rowIndex, col.key, row[col.key])]
                        })),
                        iconButton('delete', 'Eliminar fila', () => commit(columns, rows.filter((_, i) => i !== rowIndex)), colors.dangerStrong)
                    ]
                })),
                Row({
                    gap: 8,
                    width: '100%',
                    children: [
                        Button({
                            text: 'Añadir fila',
                            iconLeft: 'add',
                            variant: 'outlined',
                            flex: 1,
                            onPress: () => commit(columns, [...rows, Object.fromEntries(columns.map((col) => [col.key, '']))])
                        }),
                        Button({
                            text: 'Añadir columna',
                            iconLeft: 'add',
                            variant: 'outlined',
                            flex: 1,
                            onPress: () => {
                                const key = uniqueKey('columna', columns);
                                commit([...columns, { key, label: key, wasString: false, extra: {} }], rows);
                            }
                        })
                    ]
                })
            ])
        ]
    });
};
