// screens/ImagesScreen.js — Galería de imágenes de internet.
// Se abre desde la sección Imagen del inspector (deja un destino marcado y
// al elegir se escribe la dirección en ese widget) o directa: sin destino,
// pulsar una imagen copia su dirección al portapapeles.
import { Button, Card, Chip, Column, Container, Divider, Image, Input, Row, SnackBar, Text, colors, getRam, goTo, saveRam, useState } from 'flet-box';
import { IMAGE_CATEGORIES, IMAGE_LIBRARY } from '../database/imageGallery.js';
import { t } from '../database/i18n.js';

const TARGET_KEY = 'builder.imageGalleryTarget';

export const ImagesScreen = () => {
    const [query, setQuery] = useState('builder.imagesQuery', '');
    const [category, setCategory] = useState('builder.imagesCategory', 'all');
    const queryText = String(query.valueOf() || '');
    const activeCategory = String(category.valueOf() || 'all');
    const target = /** @type {any} */ (getRam(TARGET_KEY));

    const categoryLabel = (id) => IMAGE_CATEGORIES.find((entry) => entry.id === id)?.label || id;

    const choose = (url) => {
        if (target?.nodeId) {
            const canvas = /** @type {any[]} */ (getRam('builder.canvas') || []);
            const patch = (nodes) => (nodes || []).map((node) => {
                if (node.id === target.nodeId) {
                    if (target.fieldPath) {
                        return { ...node, componentProps: { ...(node.componentProps || {}), [target.fieldPath]: url } };
                    }
                    return { ...node, props: { ...(node.props || {}), src: url } };
                }
                return { ...node, children: patch(node.children || []) };
            });
            saveRam('builder.canvas', patch(canvas));
            saveRam('builder.selected', target.nodeId);
            saveRam(TARGET_KEY, null);
            SnackBar({ message: t('imageGalleryApplied'), type: 'success' }).show();
            goTo('/home');
            return;
        }
        try {
            navigator.clipboard?.writeText(url)?.catch (() => {});
        } catch {
            // Sin portapapeles disponible: la dirección queda visible en la tarjeta.
        }
        SnackBar({ message: t('imageGalleryCopied'), type: 'success' }).show();
    };

    const terms = queryText.trim().toLowerCase();
    const matches = (image) => (!terms || `${image.title} ${image.tags} ${image.category}`.toLowerCase().includes(terms));
    const filtered = IMAGE_LIBRARY.filter((image) =>
        (activeCategory === 'all' || image.category === activeCategory) && matches(image));
    // Columnas según el ancho disponible: la galería se lee en desktop y en
    // el teléfono del lienzo sin tarjetas en miniatura ilegibles.
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const columns = viewportWidth >= 980 ? 3 : viewportWidth >= 620 ? 2 : 1;
    // Sin filtro de categoría, la galería se lee por secciones con su cuenta;
    // con filtro, una sola cuadrícula limpia.
    const sections = activeCategory === 'all'
        ? IMAGE_CATEGORIES
            .filter((entry) => entry.id !== 'all')
            .map((entry) => ({ entry, items : filtered.filter((image) => image.category === entry.id) }))
            .filter((section) => section.items.length)
        : [{ entry: null, items: filtered }];

    const imageCard = ( /** @type {any} */image) => Card({
        padding: 12,
        borderRadius: 16,
        flexGrow: 1,
        flexBasis: 0,
        child: Column({
            gap: 8,
            children: [
                Image({
                    src: image.url,
                    alt: image.title,
                    width: '100%',
                    height: 180,
                    fit: 'cover',
                    borderRadius: 12,
                    onPress: () => choose(image.url)
                }),
                Text({ text: image.title, size: 16, weight: '600' }),
                Text({ text: image.url.replace('https://', '').split('?')[0], size: 12, color: colors.textSecondary }),
                Row({
                    gap: 8,
                    alignItems: 'center',
                    children: [
                        Chip({ label: categoryLabel(image.category) }),
                        Button({
                            text: t('imageGalleryUse'),
                            iconLeft: 'add_link',
                            variant: 'outlined',
                            flexGrow: 1,
                            onPress: () => choose(image.url)
                        })
                    ]
                })
            ]
        })
    });

    const sectionBlock = ( /** @type {any} */section) => Column({
        gap: 12,
        alignItems: 'stretch',
        children: [
            ...(section.entry ? [Row({
                gap : 8,
                alignItems: 'center',
                children: [
                    Text({ text: section.entry.label, size: 18, weight: '700' }),
                    Chip({ label: String(section.items.length) }),
                    Divider({ flexGrow: 1 })
                ]
            })]: []),
            ...section.items.reduce((rows, _image, index) => {
                if (index % columns === 0) rows.push([]);
                rows[rows.length - 1].push(_image);
                return rows;
            }, []).map((rowImages) => Row({
                gap: 16,
                alignItems: 'flex-start',
                children: rowImages.map(imageCard)
            }))
        ]
    });

    return Container({
        width: '100%',
        height: '100%',
        overflowY: 'auto',
        padding: 24,
        child: Column({
            gap: 24,
            alignItems: 'stretch',
            children: [
                Container({
                    pos: 'sticky',
                    top: 0,
                    zIndex: 10,
                    backgroundColor: colors.background,
                    padding: 8,
                    child: Column({
                        gap: 16,
                        alignItems: 'stretch',
                        children: [
                            Row({
                                gap: 12,
                                alignItems: 'center',
                                children: [
                                    Button({
                                        icon: 'arrow_back',
                                        variant: 'text',
                                        width: 40,
                                        height: 40,
                                        padding: 0,
                                        'aria-label': t('backToCanvas'),
                                        onPress: () => goTo('/home')
                                    }),
                                    Column({
                                        gap: 4,
                                        flexGrow: 1,
                                        children: [
                                            Text({ text: t('imageGalleryTitle'), size: 24, weight: '700' }),
                                            Text({ text: target?.nodeId ? t('imageGalleryHint') : t('imageGalleryHint'), size: 14, color: colors.textSecondary })
                                        ]
                                    }),
                                    ...(target?.nodeId ? [Chip({ label : t('imageGalleryTargetActive'), color: colors.primary })]: [])
                                ]
                            }),
                            Input({
                                placeholder: t('imageGallerySearch'),
                                iconLeft: 'search',
                                value: queryText,
                                onChange: ( /** @type {any} */event) => setQuery(typeof event === 'string' ? event : event?.target?.value ?? '')
                            }),
                            Row({
                                gap: 8,
                                children: IMAGE_CATEGORIES.map((entry) => Chip({
                                    label: entry.label,
                                    ...(entry.id === activeCategory ? { color : colors.primary } : {}),
                                    onPress: () => setCategory(entry.id)
                                }))
                            })
                        ]
                    })
                }),
                ...(filtered.length ? sections.map(sectionBlock) : [Text({ text: t('imageGalleryEmpty'), size: 14, color: colors.textSecondary })])
            ]
        })
    });
};

export default ImagesScreen;
