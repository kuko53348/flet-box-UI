// components/layouts/MarketplaceFiltersModal.js
// Modal de filtros del marketplace: búsqueda + categorías. Se abre desde el FAB
// de la pantalla de marketplace en lugar de la barra inline, para que en móvil
// los filtros no empujen la lista de componentes.
import {
    Column,
    Container,
    GridView,
    Icon,
    Input,
    Modal,
    Row,
    Text,
    colors,
    useState
} from 'flet-box';
import { CATEGORIES } from '../../database/marketplace/categories.js';
import { registerStudioModal } from './studioModals.js';

const [query, setQuery] = useState('market.query', '');
const [category, setCategory] = useState('market.category', 'all');
const [page, setPage] = useState('market.page', 0);

let filtersModal = null;

const build = () => Container({
    width: '100%',
    height: 312,
    children: [
        Column({
            gap: 16,
            height: '100%',
            children: [
                Row({
                    width: '100%',
                    padding: 4,
                    justifyContent: 'center',
                    children: [Input({
                        value: String(query.valueOf() || ''),
                        placeholder: 'Buscar componentes',
                        iconLeft: 'search',
                        width: '84%',
                        height: 40,
                        borderRadius: 12,
                        onChange: (value) => setQuery(value)
                    })]
                }),
                GridView({
                    width: '100%',
                    height: 244,
                    columns: 4,
                    itemHeight: 112,
                    spacing: 12,
                    data: CATEGORIES,
                    renderItem: (entry) => {
                        const active = String(category.valueOf()) === entry.id;
                        return Container({
                            width: '100%',
                            height: 100,
                            padding: 8,
                            boxSizing: 'border-box',
                            borderRadius: 12,
                            border: `1px solid ${active ? colors.primary : colors.border}`,
                            backgroundColor: active ? colors.primary : colors.card,
                            cursor: 'pointer',
                            onClick: () => {
                                setCategory(entry.id);
                                setPage(0);
                                if (filtersModal?.isOpen) filtersModal.close();
                            },
                            child: Column({
                                width: '100%',
                                height: '100%',
                                gap: 8,
                                alignItems: 'center',
                                justifyContent: 'center',
                                children: [
                                    Icon({ name: entry.icon, size: 22, color: active ? colors.onPrimary : colors.textSecondary }),
                                    Text({
                                        text: entry.label,
                                        width: '100%',
                                        size: 12,
                                        weight: active ? '600' : '500',
                                        color: active ? colors.onPrimary : colors.textSecondary,
                                        align: 'center',
                                        lineClamp: 2,
                                        overflow: 'hidden'
                                    })
                                ]
                            })
                        });
                    }
                })
            ]
        })
    ]
});

export const getMarketplaceFiltersModal = () => {
    if (!filtersModal) {
        filtersModal = Modal({
            ariaLabel: 'Filtros del marketplace',
            content: build(),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 480,
            borderRadius: 16,
            showCloseButton: false,
            padding: 16
        });
        registerStudioModal('market-filters', filtersModal);
    } else {
        filtersModal.updateContent(build());
    }
    return filtersModal;
};

export const openMarketplaceFiltersModal = () => {
    const modal = getMarketplaceFiltersModal();
    modal.open();
    return modal;
};

export default openMarketplaceFiltersModal;
