// components/layouts/MarketplaceFiltersModal.js
// Modal de filtros del marketplace: búsqueda + categorías. Se abre desde el FAB
// de la pantalla de marketplace en lugar de la barra inline, para que en móvil
// los filtros no empujen la lista de componentes.
import {
    Button,
    Chip,
    Column,
    Container,
    Input,
    Modal,
    Row,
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
    children: [
        Column({
            gap: 12,
            children: [
                Input({
                    value: String(query.valueOf() || ''),
                    placeholder: 'Buscar componentes',
                    iconLeft: 'search',
                    fullWidth: true,
                    height: 40,
                    borderRadius: 12,
                    onChange: (value) => {
                        setQuery(value);
                    }
                }),
                Row({
                    wrap: true,
                    gap: 8,
                    alignContent: 'flex-start',
                    children: CATEGORIES.map((entry) => {
                        const active = String(category.valueOf()) === entry.id;
                        return Chip({
                            label: entry.label,
                            icon: entry.icon,
                            size: 12,
                            variant: active ? 'filled' : 'outlined',
                            color: active ? colors.primary : colors.textSecondary,
                            bgColor: active ? colors.primary : undefined,
                            textColor: active ? colors.onPrimary : colors.textSecondary,
                            borderColor: colors.border,
                            onPress: () => {
                                setCategory(entry.id);
                                setPage(0);
                                if (filtersModal && filtersModal.isOpen) filtersModal.updateContent(build());
                            }
                        });
                    })
                }),
                Row({
                    justifyContent: 'flex-end',
                    children: [
                        Button({
                            text: 'Cerrar',
                            variant: 'text',
                            color: colors.textSecondary,
                            height: 40,
                            onPress: () => { if (filtersModal) filtersModal.close(); }
                        })
                    ]
                })
            ]
        })
    ]
});

export const getMarketplaceFiltersModal = () => {
    if (!filtersModal) {
        filtersModal = Modal({
            title: 'Filtros',
            content: build(),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 480,
            borderRadius: 16,
            showCloseButton: true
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
