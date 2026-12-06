// screens/ImagesScreen.js — Galería de imágenes de internet.
// Se abre desde la sección Imagen del inspector (deja un destino marcado y
// al elegir se escribe la dirección en ese widget) o directa: sin destino,
// pulsar una imagen copia su dirección al portapapeles.
import { Button, Card, Chip, Column, Container, Image, Row, SnackBar, Text, colors, getRam, goTo, saveRam, useState } from 'flet-box';
import { IMAGE_CATEGORIES, IMAGE_LIBRARY } from '../database/imageGallery.js';
import { t } from '../database/i18n.js';

const TARGET_KEY = 'builder.imageGalleryTarget';

// La dirección visible se recorta sin parámetros: una URL larga sin cortes
// forzaba el ancho de la tarjeta y deformaba la fila en pantallas pequeñas.
const displayUrl = (url) => {
    const shown = String(url || '').replace('https://', '').split('?')[0];
    return shown.length > 44 ? shown.slice(0, 44) + '…' : shown;
};

export const ImagesScreen = () => {
    const [category, setCategory] = useState('builder.imagesCategory', 'all');
    const activeCategory = String(category.valueOf() || 'all');
    const target = /** @type {any} */ (getRam(TARGET_KEY));
    // Puente para el FAB de categorías de la ruta (mismo patrón que el
    // marketplace): el menú del FAB cambia la categoría activa de la galería.
    /** @type {any} */ (window).__setImageCategory = ( /** @type {string} */id) => setCategory(id);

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

    const filtered = IMAGE_LIBRARY.filter((image) =>
        activeCategory === 'all' || image.category === activeCategory);
    // Columnas según el ancho disponible: la galería se lee en desktop y en
    // el teléfono del lienzo sin tarjetas en miniatura ilegibles.
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const columns = viewportWidth >= 980 ? 3 : viewportWidth >= 620 ? 2 : 1;
    const imageRows = [];
    for (let at = 0; at < filtered.length; at += columns) imageRows.push(filtered.slice(at, at + columns));

    const imageCard = ( /** @type {any} */image) => Card({
        padding: 12,
        borderRadius: 16,
        flexGrow: 1,
        flexBasis: 0,
        minWidth: 0,
        overflow: 'hidden',
        child: Column({
            gap: 8,
            children: [
                Image({
                    src: image.url,
                    alt: image.title,
                    width: '100%',
                    aspectRatio: '4 / 3',
                    fit: 'cover',
                    borderRadius: 12,
                    onPress: () => choose(image.url)
                }),
                Text({ text: image.title, size: 16, weight: '600' }),
                Text({ text: displayUrl(image.url), size: 12, color: colors.textSecondary }),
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

    return Container({
        width: '100%',
        height: '100%',
        overflowY: 'auto',
        padding: 24,
        child: Column({
            gap: 24,
            alignItems: 'stretch',
            children: filtered.length ? imageRows.map((rowImages) => Row({
                gap : 16,
                alignItems: 'flex-start',
                children: rowImages.map(imageCard)
            })): [Text({ text: t('imageGalleryEmpty'), size: 14, color: colors.textSecondary })]
        })
    });
};

export default ImagesScreen;
