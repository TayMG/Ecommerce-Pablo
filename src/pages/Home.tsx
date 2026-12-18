import {
  Boxes,
  Droplets,
  Grid3X3,
  LayoutGrid,
  Lightbulb,
  Paintbrush,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { BenefitsBar } from '../components/BenefitsBar';
import { CategoryStrip } from '../components/CategoryStrip';
import { EmptyState } from '../components/EmptyState';
import { Hero } from '../components/Hero';
import { Newsletter } from '../components/Newsletter';
import { ProductGrid } from '../components/ProductGrid';
import { SectionHeading } from '../components/SectionHeading';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import type { CategoryId } from '../types';
import { getCategoryById } from '../utils/catalog';
import { normalizeText, pluralize } from '../utils/format';
import styles from './Home.module.css';

const categoryIcons: Record<string, LucideIcon> = {
  ferramentas: Wrench,
  iluminacao: Lightbulb,
  hidraulica: Droplets,
  pisos: Grid3X3,
  tintas: Paintbrush,
  construcao: Boxes,
};

export function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { favoriteIds } = useShop();
  const { content } = useSite();
  const { brand, categories, home, products } = content;
  const categoriesRef = useRef<HTMLDivElement>(null);

  const isHome = location.pathname === '/';
  const rawCategory = searchParams.get('categoria');
  const category: CategoryId | 'todos' = categories.some(
    (item) => item.id === rawCategory,
  )
    ? (rawCategory as CategoryId)
    : 'todos';
  const categoryData =
    category === 'todos' ? undefined : getCategoryById(categories, category);
  const query = searchParams.get('q')?.trim() ?? '';
  const favoritesOnly = searchParams.get('favoritos') === 'true';
  const offersOnly = searchParams.get('ofertas') === 'true';

  const filteredProducts = useMemo(() => {
    const normalizedQuery = normalizeText(query);

    return products.filter((product) => {
      if (category !== 'todos' && product.category !== category) {
        return false;
      }
      if (favoritesOnly && !favoriteIds.includes(product.id)) {
        return false;
      }
      if (offersOnly && !product.oldPrice) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }

      const categoryName =
        getCategoryById(categories, product.category)?.name ?? '';

      return normalizeText(
        `${product.name} ${product.brand} ${product.code} ${categoryName}`,
      ).includes(normalizedQuery);
    });
  }, [
    categories,
    category,
    favoriteIds,
    favoritesOnly,
    offersOnly,
    products,
    query,
  ]);

  let eyebrow = home.eyebrow;
  let title = home.title;
  let description = home.description;
  let documentTitle = `${home.title} | ${brand.name}`;

  if (favoritesOnly) {
    eyebrow = 'Sua seleção';
    title = 'Seus favoritos';
    description =
      'Os produtos que você salvou para encontrar com facilidade quando chegar a hora de comprar.';
    documentTitle = `Seus favoritos | ${brand.name}`;
  } else if (query) {
    eyebrow = 'Busca no catálogo';
    title = `Resultados para “${query}”`;
    description =
      'Veja os produtos que combinam com a sua busca ou escolha um tipo de material para refinar.';
    documentTitle = `Busca por ${query} | ${brand.name}`;
  } else if (offersOnly) {
    eyebrow = 'Condições especiais';
    title = 'Ofertas da semana';
    description =
      'Descontos em produtos selecionados para render mais na sua obra.';
    documentTitle = `Ofertas da semana | ${brand.name}`;
  } else if (categoryData) {
    eyebrow = 'Departamento';
    title = categoryData.name;
    description = categoryData.description;
    documentTitle = `${categoryData.name} | ${brand.name}`;
  }

  useEffect(() => {
    document.title = documentTitle;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', brand.metaDescription);
  }, [brand.metaDescription, documentTitle]);

  useEffect(() => {
    const bar = categoriesRef.current;
    const active = bar?.querySelector<HTMLButtonElement>(
      'button[aria-pressed="true"]',
    );
    if (!bar || !active) return;

    const barRect = bar.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    const target =
      bar.scrollLeft +
      activeRect.left -
      barRect.left -
      (barRect.width - activeRect.width) / 2;

    bar.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [category]);

  function setCategory(nextCategory: CategoryId | 'todos') {
    const next = new URLSearchParams();
    if (nextCategory !== 'todos') {
      next.set('categoria', nextCategory);
    }
    setSearchParams(next, { replace: true });
  }

  function removeParam(key: string) {
    const next = new URLSearchParams(searchParams);
    next.delete(key);
    setSearchParams(next, { replace: true });
  }

  function clearFilters() {
    setSearchParams({}, { replace: true });
  }

  const hasExtraFilters = Boolean(query) || favoritesOnly || offersOnly;
  const showCategoriesStrip =
    isHome &&
    home.showCategoryStrip &&
    categories.length > 0 &&
    category === 'todos' &&
    !hasExtraFilters;

  return (
    <div className={styles.home}>
      {isHome && <Hero />}
      {isHome && <BenefitsBar />}

      {showCategoriesStrip && (
        <section className={`${styles.showcase} container`}>
          <SectionHeading
            eyebrow={home.categoriesEyebrow}
            title={
              <>
                {home.categoriesTitle}
                {home.categoriesTitleItalic && (
                  <span className="serif-italic">
                    {' '}
                    {home.categoriesTitleItalic}
                  </span>
                )}
              </>
            }
            description={home.categoriesDescription}
          />
          <CategoryStrip />
        </section>
      )}

      <div className={styles.page}>
        <div className={`${styles.inner} container`}>
          <header className={styles.intro}>
            <div className={styles.introCopy}>
              <span className={styles.eyebrow}>{eyebrow}</span>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>

            <div className={styles.count} aria-live="polite">
              <strong>{filteredProducts.length}</strong>
              <span>
                {pluralize(filteredProducts.length, 'produto', 'produtos')}
              </span>
            </div>
          </header>

          <div
            ref={categoriesRef}
            className={styles.categories}
            role="group"
            aria-label="Filtrar por tipo de material"
          >
            <button
              type="button"
              className={`${styles.category} ${
                category === 'todos' ? styles.categoryActive : ''
              }`}
              aria-pressed={category === 'todos'}
              onClick={() => setCategory('todos')}
            >
              <LayoutGrid size={16} strokeWidth={1.8} aria-hidden="true" />
              Todos
            </button>

            {categories.map((item) => {
              const Icon = categoryIcons[item.id] ?? Boxes;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.category} ${
                    category === item.id ? styles.categoryActive : ''
                  }`}
                  aria-pressed={category === item.id}
                  title={item.name}
                  onClick={() => setCategory(item.id)}
                >
                  <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                  {item.name}
                </button>
              );
            })}
          </div>

          {hasExtraFilters && (
            <div className={styles.activeFilters}>
              {query && (
                <span className={styles.chip}>
                  Busca: {query}
                  <button
                    type="button"
                    aria-label="Remover busca"
                    onClick={() => removeParam('q')}
                  >
                    <X size={12} strokeWidth={2.2} />
                  </button>
                </span>
              )}
              {favoritesOnly && (
                <span className={styles.chip}>
                  Meus favoritos
                  <button
                    type="button"
                    aria-label="Remover filtro de favoritos"
                    onClick={() => removeParam('favoritos')}
                  >
                    <X size={12} strokeWidth={2.2} />
                  </button>
                </span>
              )}
              {offersOnly && (
                <span className={styles.chip}>
                  Ofertas
                  <button
                    type="button"
                    aria-label="Remover filtro de ofertas"
                    onClick={() => removeParam('ofertas')}
                  >
                    <X size={12} strokeWidth={2.2} />
                  </button>
                </span>
              )}
              <button
                type="button"
                className={styles.clearAll}
                onClick={clearFilters}
              >
                Limpar filtros
              </button>
            </div>
          )}

          <div className={styles.results}>
            {filteredProducts.length > 0 ? (
              <ProductGrid products={filteredProducts} centerPartial />
            ) : (
              <EmptyState
                title={
                  favoritesOnly
                    ? 'Nenhum favorito por aqui ainda'
                    : 'Nada encontrado por aqui'
                }
                description={
                  favoritesOnly
                    ? 'Toque no coração dos produtos que você gostar para encontrá-los aqui depois.'
                    : 'Não encontramos produtos com esses filtros. Tente outra busca ou explore todas as categorias.'
                }
                actionLabel={
                  favoritesOnly ? 'Ver catálogo completo' : 'Limpar filtros'
                }
                onAction={clearFilters}
              />
            )}
          </div>
        </div>
      </div>

      {isHome && <Newsletter />}
    </div>
  );
}
