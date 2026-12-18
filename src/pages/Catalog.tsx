import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { EmptyState } from '../components/EmptyState';
import { FiltersSidebar } from '../components/FiltersSidebar';
import { ProductGrid } from '../components/ProductGrid';
import { useShop } from '../context/ShopContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { useSite } from '../context/SiteContext';
import type { CatalogSort, CategoryId } from '../types';
import { getBrands, getCatalogPriceCeiling, filterProducts } from '../utils/catalog';
import { pluralize } from '../utils/format';
import styles from './Catalog.module.css';

const validSorts: CatalogSort[] = [
  'relevance',
  'price-asc',
  'price-desc',
  'rating',
  'newest',
];

const sortOptions: Array<{ value: CatalogSort; label: string }> = [
  { value: 'relevance', label: 'Mais relevantes' },
  { value: 'price-asc', label: 'Menor preço' },
  { value: 'price-desc', label: 'Maior preço' },
  { value: 'rating', label: 'Melhor avaliados' },
  { value: 'newest', label: 'Novidades' },
];

interface FilterChipProps {
  label: string;
  onRemove: () => void;
}

function FilterChip({ label, onRemove }: FilterChipProps) {
  return (
    <span className={styles.chip}>
      {label}
      <button
        type="button"
        aria-label={`Remover filtro ${label}`}
        onClick={onRemove}
      >
        <X size={12} strokeWidth={2} />
      </button>
    </span>
  );
}

export function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { favoriteIds } = useShop();
  const { content } = useSite();
  const { categories, products } = content;
  const availableBrands = getBrands(products);
  const catalogPriceCeiling = getCatalogPriceCeiling(products);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useBodyScrollLock(mobileFiltersOpen);

  useEffect(() => {
    if (!mobileFiltersOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMobileFiltersOpen(false);
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileFiltersOpen]);

  const query = searchParams.get('q')?.trim() ?? '';
  const rawCategory = searchParams.get('categoria');
  const category: CategoryId | 'todos' = categories.some(
    (candidate) => candidate.id === rawCategory,
  )
    ? (rawCategory as CategoryId)
    : 'todos';
  const categoryData = categories.find((item) => item.id === category);

  const rawPrice = Number(searchParams.get('precoMax'));
  const maxPrice =
    Number.isFinite(rawPrice) && rawPrice > 0
      ? Math.min(Math.max(rawPrice, 100), catalogPriceCeiling)
      : catalogPriceCeiling;

  const selectedBrands = (searchParams.get('marcas') ?? '')
    .split(',')
    .filter((brand) => availableBrands.includes(brand));

  const rawRating = Number(searchParams.get('avaliacao'));
  const minRating = [3.5, 4, 4.5].includes(rawRating) ? rawRating : 0;

  const onlyOffers = searchParams.get('ofertas') === 'true';
  const favoritesOnly = searchParams.get('favoritos') === 'true';
  const rawSort = searchParams.get('ordem') as CatalogSort | null;
  const sort: CatalogSort =
    rawSort && validSorts.includes(rawSort) ? rawSort : 'relevance';

  const filteredProducts = filterProducts(products, categories, {
    query,
    category,
    maxPrice:
      maxPrice < catalogPriceCeiling ? maxPrice : undefined,
    brands: selectedBrands,
    minRating,
    onlyOffers,
    favorites: favoriteIds,
    onlyFavorites: favoritesOnly,
    sort,
  });

  const activeFilterCount =
    (category !== 'todos' ? 1 : 0) +
    selectedBrands.length +
    (maxPrice < catalogPriceCeiling ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (onlyOffers ? 1 : 0) +
    (favoritesOnly ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0 || Boolean(query);

  let pageTitle = 'Todos os produtos';
  let pageDescription =
    'Curadoria de materiais para construir com qualidade, do alicerce ao acabamento.';
  let eyebrow = 'Catálogo ObraViva';

  if (favoritesOnly) {
    pageTitle = 'Seus favoritos';
    pageDescription =
      'Os materiais que você salvou para colocar a sua obra em movimento.';
    eyebrow = 'Sua seleção';
  } else if (query) {
    pageTitle = `Resultados para “${query}”`;
    pageDescription =
      'Explore os produtos que combinam com a sua busca e refine os resultados do seu jeito.';
    eyebrow = 'Busca no catálogo';
  } else if (onlyOffers) {
    pageTitle = 'Ofertas da semana';
    pageDescription =
      'Condições especiais em produtos selecionados para render mais na sua obra.';
    eyebrow = 'Condições especiais';
  } else if (categoryData) {
    pageTitle = categoryData.name;
    pageDescription = categoryData.description;
    eyebrow = 'Departamento';
  }

  const breadcrumbItems: Array<{ label: string; to?: string }> = [
    {
      label: 'Catálogo',
      to: hasActiveFilters ? '/catalogo' : undefined,
    },
  ];

  if (categoryData) {
    breadcrumbItems.push({
      label: categoryData.shortName,
      to: query || favoritesOnly ? `/catalogo?categoria=${categoryData.id}` : undefined,
    });
  }
  if (favoritesOnly) {
    breadcrumbItems.push({ label: 'Favoritos' });
  } else if (onlyOffers && !query) {
    breadcrumbItems.push({ label: 'Ofertas' });
  }
  if (query) {
    breadcrumbItems.push({ label: 'Busca' });
  }

  useEffect(() => {
    document.title = `${pageTitle} | ObraViva`;
  }, [pageTitle]);

  function updateParam(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams);
    if (value === null || value === '') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  function clearFilters() {
    const next = new URLSearchParams();
    if (query) next.set('q', query);
    setSearchParams(next, { replace: true });
  }

  function toggleBrand(brand: string) {
    const nextBrands = selectedBrands.includes(brand)
      ? selectedBrands.filter((item) => item !== brand)
      : [...selectedBrands, brand];
    updateParam('marcas', nextBrands.length ? nextBrands.join(',') : null);
  }

  function setCategory(nextCategory: CategoryId | 'todos') {
    updateParam(
      'categoria',
      nextCategory === 'todos' ? null : nextCategory,
    );
  }

  function setMaxPrice(price: number) {
    updateParam(
      'precoMax',
      price >= catalogPriceCeiling ? null : String(price),
    );
  }

  function setRating(rating: number) {
    updateParam('avaliacao', rating === 0 ? null : String(rating));
  }

  function setOffers(value: boolean) {
    updateParam('ofertas', value ? 'true' : null);
  }

  function setSort(value: CatalogSort) {
    updateParam('ordem', value === 'relevance' ? null : value);
  }

  function setFavoritesOnly(value: boolean) {
    updateParam('favoritos', value ? 'true' : null);
  }

  return (
    <div className={styles.page}>
      <div className={`${styles.pageHeader} container`}>
        <Breadcrumbs items={breadcrumbItems} />
        <div className={styles.headingRow}>
          <div className={styles.headingCopy}>
            <span className={styles.eyebrow}>{eyebrow}</span>
            <h1>{pageTitle}</h1>
            <p>{pageDescription}</p>
          </div>
          {favoritesOnly && favoriteIds.length > 0 && (
            <button
              type="button"
              className={styles.favoritesModeButton}
              onClick={() => setFavoritesOnly(false)}
            >
              Ver catálogo completo
            </button>
          )}
        </div>
      </div>

      <div className={`${styles.content} container`}>
        <aside className={styles.sidebarColumn}>
          <FiltersSidebar
            selectedCategory={category}
            onCategoryChange={setCategory}
            maxPrice={maxPrice}
            onMaxPriceChange={setMaxPrice}
            selectedBrands={selectedBrands}
            onToggleBrand={toggleBrand}
            minRating={minRating}
            onRatingChange={setRating}
            onlyOffers={onlyOffers}
            onOffersChange={setOffers}
            activeFilterCount={activeFilterCount}
            onClearFilters={clearFilters}
          />
        </aside>

        <main className={styles.results}>
          <div className={styles.toolbar}>
            <div className={styles.resultsCount}>
              <strong>{filteredProducts.length}</strong>{' '}
              {pluralize(filteredProducts.length, 'produto', 'produtos')}
              {query && <span> para “{query}”</span>}
            </div>

            <div className={styles.toolbarActions}>
              <button
                type="button"
                className={styles.mobileFilterButton}
                onClick={() => setMobileFiltersOpen(true)}
              >
                <SlidersHorizontal size={16} strokeWidth={1.9} />
                Filtros
                {activeFilterCount > 0 && (
                  <span>{activeFilterCount}</span>
                )}
              </button>

              <label className={styles.sort}>
                <span>Ordenar por</span>
                <span className={styles.selectWrap}>
                  <select
                    value={sort}
                    onChange={(event) =>
                      setSort(event.target.value as CatalogSort)
                    }
                  >
                    {sortOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
                </span>
              </label>
            </div>
          </div>

          {hasActiveFilters && (
            <div className={styles.chips}>
              {query && (
                <FilterChip
                  label={`Busca: ${query}`}
                  onRemove={() => updateParam('q', null)}
                />
              )}
              {categoryData && (
                <FilterChip
                  label={categoryData.shortName}
                  onRemove={() => setCategory('todos')}
                />
              )}
              {selectedBrands.map((brand) => (
                <FilterChip
                  key={brand}
                  label={brand}
                  onRemove={() => toggleBrand(brand)}
                />
              ))}
              {maxPrice < catalogPriceCeiling && (
                <FilterChip
                  label={`Até ${new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                    maximumFractionDigits: 0,
                  }).format(maxPrice)}`}
                  onRemove={() => setMaxPrice(catalogPriceCeiling)}
                />
              )}
              {minRating > 0 && (
                <FilterChip
                  label={`${minRating.toFixed(1).replace('.', ',')}+ estrelas`}
                  onRemove={() => setRating(0)}
                />
              )}
              {onlyOffers && (
                <FilterChip
                  label="Somente ofertas"
                  onRemove={() => setOffers(false)}
                />
              )}
              {favoritesOnly && (
                <FilterChip
                  label="Meus favoritos"
                  onRemove={() => setFavoritesOnly(false)}
                />
              )}
              <button
                type="button"
                className={styles.clearAll}
                onClick={clearFilters}
              >
                Limpar tudo
              </button>
            </div>
          )}

          {filteredProducts.length > 0 ? (
            <div className={styles.products}>
              <ProductGrid products={filteredProducts} columns={3} />
            </div>
          ) : (
            <EmptyState
              title={
                favoritesOnly
                  ? 'Nenhum favorito por aqui ainda'
                  : 'Nada por aqui... ainda'
              }
              description={
                favoritesOnly
                  ? 'Toque no coração dos produtos que você gostar para encontrá-los aqui depois.'
                  : 'Não encontramos produtos com esses filtros. Experimente ajustar a busca ou ampliar as opções.'
              }
              actionLabel={
                favoritesOnly ? 'Explorar catálogo' : 'Limpar busca e filtros'
              }
              actionTo={favoritesOnly ? '/catalogo' : undefined}
              onAction={favoritesOnly ? undefined : () => setSearchParams({})}
            />
          )}
        </main>
      </div>

      {mobileFiltersOpen && (
        <div className={styles.filterLayer}>
          <button
            type="button"
            className={styles.filterOverlay}
            aria-label="Fechar filtros"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <aside
            className={styles.filterDrawer}
            role="dialog"
            aria-modal="true"
            aria-label="Filtros do catálogo"
          >
            <div className={styles.filterDrawerContent}>
              <FiltersSidebar
                selectedCategory={category}
                onCategoryChange={setCategory}
                maxPrice={maxPrice}
                onMaxPriceChange={setMaxPrice}
                selectedBrands={selectedBrands}
                onToggleBrand={toggleBrand}
                minRating={minRating}
                onRatingChange={setRating}
                onlyOffers={onlyOffers}
                onOffersChange={setOffers}
                activeFilterCount={activeFilterCount}
                onClearFilters={clearFilters}
                onClose={() => setMobileFiltersOpen(false)}
              />
            </div>
            <div className={styles.filterDrawerFooter}>
              <button
                type="button"
                className="btn btn--primary btn--full"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Ver {filteredProducts.length}{' '}
                {pluralize(filteredProducts.length, 'produto', 'produtos')}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
