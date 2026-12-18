import { Star, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useSite } from '../context/SiteContext';
import type { CategoryId } from '../types';
import { getBrands, getCatalogPriceCeiling } from '../utils/catalog';
import { formatBRL } from '../utils/format';
import styles from './FiltersSidebar.module.css';

interface FiltersSidebarProps {
  selectedCategory: CategoryId | 'todos';
  onCategoryChange: (category: CategoryId | 'todos') => void;
  maxPrice: number;
  onMaxPriceChange: (price: number) => void;
  selectedBrands: string[];
  onToggleBrand: (brand: string) => void;
  minRating: number;
  onRatingChange: (rating: number) => void;
  onlyOffers: boolean;
  onOffersChange: (value: boolean) => void;
  activeFilterCount: number;
  onClearFilters: () => void;
  onClose?: () => void;
}

const ratingOptions = [
  { value: 4.5, label: '4,5 ou mais' },
  { value: 4, label: '4,0 ou mais' },
  { value: 3.5, label: '3,5 ou mais' },
];

export function FiltersSidebar({
  selectedCategory,
  onCategoryChange,
  maxPrice,
  onMaxPriceChange,
  selectedBrands,
  onToggleBrand,
  minRating,
  onRatingChange,
  onlyOffers,
  onOffersChange,
  activeFilterCount,
  onClearFilters,
  onClose,
}: FiltersSidebarProps) {
  const { content } = useSite();
  const { categories, products } = content;
  const availableBrands = getBrands(products);
  const catalogPriceCeiling = getCatalogPriceCeiling(products);

  return (
    <aside className={styles.sidebar} aria-label="Filtros do catálogo">
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <span className={styles.title}>Filtros</span>
          {activeFilterCount > 0 && (
            <span className={styles.activeCount}>{activeFilterCount}</span>
          )}
        </div>
        <div className={styles.headerActions}>
          {activeFilterCount > 0 && (
            <button
              type="button"
              className={styles.clear}
              onClick={onClearFilters}
            >
              Limpar
            </button>
          )}
          {onClose && (
            <button
              type="button"
              className={styles.close}
              aria-label="Fechar filtros"
              onClick={onClose}
            >
              <X size={18} strokeWidth={2} />
            </button>
          )}
        </div>
      </div>

      <div className={styles.body}>
        <section className={styles.section}>
          <h3>Departamentos</h3>
          <div className={styles.options}>
            <label className={styles.option}>
              <input
                type="radio"
                name="category-filter"
                checked={selectedCategory === 'todos'}
                onChange={() => onCategoryChange('todos')}
              />
              <span className={styles.radio} aria-hidden="true" />
              <span className={styles.optionLabel}>Todas as categorias</span>
              <span className={styles.count}>{products.length}</span>
            </label>

            {categories.map((category) => {
              const count = products.filter(
                (product) => product.category === category.id,
              ).length;
              return (
                <label className={styles.option} key={category.id}>
                  <input
                    type="radio"
                    name="category-filter"
                    checked={selectedCategory === category.id}
                    onChange={() => onCategoryChange(category.id)}
                  />
                  <span className={styles.radio} aria-hidden="true" />
                  <span className={styles.optionLabel}>
                    {category.shortName}
                  </span>
                  <span className={styles.count}>{count}</span>
                </label>
              );
            })}
          </div>
        </section>

        <section className={styles.section}>
          <h3>Preço máximo</h3>
          <div className={styles.priceHeader}>
            <span>{formatBRL(0)}</span>
            <strong>{formatBRL(maxPrice)}</strong>
          </div>
          <input
            className={styles.range}
            type="range"
            min={100}
            max={catalogPriceCeiling}
            step={50}
            value={maxPrice}
            aria-label="Preço máximo"
            aria-valuetext={formatBRL(maxPrice)}
            style={
              {
                '--range-progress': `${Math.round(
                  ((maxPrice - 100) / (catalogPriceCeiling - 100)) * 100,
                )}%`,
              } as CSSProperties
            }
            onChange={(event) => onMaxPriceChange(Number(event.target.value))}
          />
          <div className={styles.rangeLabels}>
            <span>R$ 100</span>
            <span>{formatBRL(catalogPriceCeiling)}</span>
          </div>
        </section>

        <section className={styles.section}>
          <h3>Marcas</h3>
          <div className={styles.options}>
            {availableBrands.map((brand) => (
              <label className={styles.option} key={brand}>
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(brand)}
                  onChange={() => onToggleBrand(brand)}
                />
                <span className={styles.checkbox} aria-hidden="true" />
                <span className={styles.optionLabel}>{brand}</span>
              </label>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h3>Avaliação</h3>
          <div className={styles.options}>
            <label className={styles.option}>
              <input
                type="radio"
                name="rating-filter"
                checked={minRating === 0}
                onChange={() => onRatingChange(0)}
              />
              <span className={styles.radio} aria-hidden="true" />
              <span className={styles.optionLabel}>Todas as avaliações</span>
            </label>

            {ratingOptions.map((option) => (
              <label className={styles.option} key={option.value}>
                <input
                  type="radio"
                  name="rating-filter"
                  checked={minRating === option.value}
                  onChange={() => onRatingChange(option.value)}
                />
                <span className={styles.radio} aria-hidden="true" />
                <span className={styles.ratingOption}>
                  <Star size={12} fill="currentColor" strokeWidth={0} />
                  {option.label}
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h3>Condições</h3>
          <label className={styles.switchRow}>
            <span>
              <strong>Somente em oferta</strong>
              <small>Produtos com desconto ativo</small>
            </span>
            <span className={styles.switch}>
              <input
                type="checkbox"
                checked={onlyOffers}
                onChange={(event) => onOffersChange(event.target.checked)}
              />
              <span className={styles.switchTrack} aria-hidden="true">
                <span className={styles.switchThumb} />
              </span>
            </span>
          </label>
        </section>
      </div>
    </aside>
  );
}
