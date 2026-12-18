import {
  ArrowRight,
  Boxes,
  Droplets,
  LayoutGrid,
  Lightbulb,
  Paintbrush,
  Search,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { resolveImage } from '../data/assets';
import { useClickOutside } from '../hooks/useClickOutside';
import { searchCategories, searchProducts } from '../utils/catalog';
import { formatBRL } from '../utils/format';
import styles from './SearchBar.module.css';

const categoryIcons: Record<string, LucideIcon> = {
  ferramentas: Wrench,
  iluminacao: Lightbulb,
  hidraulica: Droplets,
  pisos: LayoutGrid,
  tintas: Paintbrush,
  construcao: Boxes,
};

export function SearchBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { content } = useSite();
  const { categories, products, popularSearches } = content;
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const closeSuggestions = useCallback(() => setIsOpen(false), []);
  const wrapperRef = useClickOutside<HTMLDivElement>(
    closeSuggestions,
    isOpen,
  );

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setQuery(params.get('q') ?? '');
    setIsOpen(false);
  }, [location.pathname, location.search]);

  const productResults = useMemo(
    () => searchProducts(products, categories, query, 5),
    [products, categories, query],
  );
  const categoryResults = useMemo(
    () => searchCategories(categories, query),
    [categories, query],
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      inputRef.current?.focus();
      setIsOpen(true);
      return;
    }

    navigate(`/catalogo?q=${encodeURIComponent(trimmedQuery)}`);
    setIsOpen(false);
    inputRef.current?.blur();
  }

  function selectSuggestion() {
    setIsOpen(false);
    inputRef.current?.blur();
  }

  function clearSearch() {
    setQuery('');
    inputRef.current?.focus();
    setIsOpen(true);
  }

  const hasQuery = query.trim().length > 0;

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <form
        className={`${styles.form} ${isOpen ? styles.formOpen : ''}`}
        onSubmit={handleSubmit}
        role="search"
      >
        <Search
          className={styles.searchIcon}
          size={20}
          strokeWidth={1.9}
          aria-hidden="true"
        />
        <label className="sr-only" htmlFor="site-search">
          Buscar produtos
        </label>
        <input
          ref={inputRef}
          id="site-search"
          className={styles.input}
          type="search"
          value={query}
          placeholder="O que você está construindo hoje?"
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="search-suggestions"
          aria-autocomplete="list"
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setIsOpen(false);
              inputRef.current?.blur();
            }
          }}
        />
        {hasQuery && (
          <button
            className={styles.clear}
            type="button"
            aria-label="Limpar busca"
            onClick={clearSearch}
          >
            <X size={15} strokeWidth={2} />
          </button>
        )}
        <button
          className={styles.submit}
          type="submit"
          aria-label="Buscar"
        >
          <span>Buscar</span>
          <ArrowRight size={17} strokeWidth={2} />
        </button>
      </form>

      {isOpen && (
        <div
          className={styles.dropdown}
          id="search-suggestions"
          aria-label="Sugestões de busca"
        >
          {!hasQuery ? (
            <>
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <span>Navegue por categoria</span>
                  <Link
                    className={styles.viewAll}
                    to="/catalogo"
                    onClick={selectSuggestion}
                  >
                    Ver catálogo
                  </Link>
                </div>
                <div className={styles.categoryGrid}>
                  {categories.map((category) => {
                    const Icon = categoryIcons[category.id] ?? Boxes;
                    return (
                      <Link
                        key={category.id}
                        className={styles.categoryLink}
                        to={`/catalogo?categoria=${category.id}`}
                        onClick={selectSuggestion}
                      >
                        <span className={styles.categoryIcon}>
                          <Icon size={17} strokeWidth={1.8} />
                        </span>
                        <span>{category.shortName}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <span>Buscas populares</span>
                </div>
                <div className={styles.popularTerms}>
                  {popularSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      className={styles.popularTerm}
                      onClick={() => {
                        navigate(`/catalogo?q=${encodeURIComponent(term)}`);
                        selectSuggestion();
                      }}
                    >
                      <Search size={13} strokeWidth={1.8} />
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              {categoryResults.length > 0 && (
                <div className={styles.categoryMatches}>
                  <span className={styles.matchLabel}>Categorias</span>
                  {categoryResults.map((category) => {
                    const Icon = categoryIcons[category.id] ?? Boxes;
                    return (
                      <Link
                        key={category.id}
                        className={styles.categoryChip}
                        to={`/catalogo?categoria=${category.id}`}
                        onClick={selectSuggestion}
                      >
                        <Icon size={14} strokeWidth={1.8} />
                        {category.name}
                      </Link>
                    );
                  })}
                </div>
              )}

              {productResults.length > 0 ? (
                <>
                  <div className={styles.sectionHeader}>
                    <span>Produtos encontrados</span>
                    <span className={styles.resultCount}>
                      {productResults.length}{' '}
                      {productResults.length === 1 ? 'resultado' : 'resultados'}
                    </span>
                  </div>
                  <ul className={styles.productList}>
                    {productResults.map((product) => (
                      <li key={product.id}>
                        <Link
                          className={styles.productResult}
                          to={`/produto/${product.slug}`}
                          onClick={selectSuggestion}
                        >
                          <img
                            src={resolveImage(product.image)}
                            alt=""
                            className={styles.thumb}
                          />
                          <span className={styles.productInfo}>
                            <span className={styles.productBrand}>
                              {product.brand}
                            </span>
                            <span className={styles.productName}>
                              {product.name}
                            </span>
                            <span className={styles.productPrice}>
                              {formatBRL(product.price)}
                              {product.priceUnit && `/${product.priceUnit}`}
                            </span>
                          </span>
                          <ArrowRight
                            className={styles.resultArrow}
                            size={16}
                            strokeWidth={1.8}
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className={styles.empty}>
                  <Search size={22} strokeWidth={1.6} />
                  <strong>Nenhum produto encontrado</strong>
                  <span>
                    Tente buscar por outro termo, marca ou categoria.
                  </span>
                </div>
              )}

              <Link
                className={styles.seeAll}
                to={`/catalogo?q=${encodeURIComponent(query.trim())}`}
                onClick={selectSuggestion}
              >
                Ver todos os resultados para “{query.trim()}”
                <ArrowRight size={16} strokeWidth={2} />
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
