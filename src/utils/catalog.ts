import type {
  Category,
  CatalogSort,
  Product,
} from '../types';
import type { StoreSettings } from '../types/site';
import { normalizeText } from './format';

export interface CatalogFilters {
  query?: string;
  category?: string;
  maxPrice?: number;
  brands?: string[];
  minRating?: number;
  onlyOffers?: boolean;
  favorites?: string[];
  onlyFavorites?: boolean;
  sort?: CatalogSort;
}

export function slugify(value: string): string {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getCategoryById(
  categories: Category[],
  id: string,
): Category | undefined {
  return categories.find((category) => category.id === id);
}

export function getProductById(
  products: Product[],
  id: string,
): Product | undefined {
  return products.find((product) => product.id === id);
}

export function getProductBySlug(
  products: Product[],
  slug: string,
): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function getRelatedProducts(
  products: Product[],
  product: Product,
  limit = 4,
): Product[] {
  return products
    .filter(
      (candidate) =>
        candidate.id !== product.id &&
        (candidate.category === product.category ||
          candidate.bestseller === product.bestseller),
    )
    .sort((a, b) => b.rating - a.rating)
    .slice(0, limit);
}

export function getBrands(products: Product[]): string[] {
  return Array.from(new Set(products.map((product) => product.brand)))
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function getCatalogPriceCeiling(products: Product[]): number {
  if (products.length === 0) return 100;
  const highest = Math.max(...products.map((product) => product.price));
  return Math.max(100, Math.ceil(highest / 100) * 100);
}

export function getInstallmentCount(
  total: number,
  store: StoreSettings,
): number {
  const count =
    total >= store.installmentThreshold
      ? store.installmentsHigh
      : store.installmentsLow;
  return Math.max(1, Math.floor(count));
}

export function filterProducts(
  products: Product[],
  categories: Category[],
  {
    query = '',
    category = 'todos',
    maxPrice,
    brands = [],
    minRating = 0,
    onlyOffers = false,
    favorites = [],
    onlyFavorites = false,
    sort = 'relevance',
  }: CatalogFilters,
): Product[] {
  const normalizedQuery = normalizeText(query);
  const categoryNames = new Map(
    categories.map((item) => [item.id, item.name]),
  );

  const filtered = products.filter((product) => {
    const searchableText = normalizeText(
      `${product.name} ${product.brand} ${categoryNames.get(product.category) ?? ''} ${product.code}`,
    );
    const matchesQuery =
      !normalizedQuery || searchableText.includes(normalizedQuery);
    const matchesCategory =
      category === 'todos' || product.category === category;
    const matchesPrice = !maxPrice || product.price <= maxPrice;
    const matchesBrand = brands.length === 0 || brands.includes(product.brand);
    const matchesRating = product.rating >= minRating;
    const matchesOffer = !onlyOffers || Boolean(product.oldPrice);
    const matchesFavorite = !onlyFavorites || favorites.includes(product.id);

    return (
      matchesQuery &&
      matchesCategory &&
      matchesPrice &&
      matchesBrand &&
      matchesRating &&
      matchesOffer &&
      matchesFavorite
    );
  });

  switch (sort) {
    case 'price-asc':
      return filtered.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return filtered.sort((a, b) => b.price - a.price);
    case 'rating':
      return filtered.sort((a, b) => b.rating - a.rating);
    case 'newest':
      return filtered.sort((a, b) => Number(b.isNew) - Number(a.isNew));
    default:
      return filtered.sort(
        (a, b) =>
          Number(b.bestseller) - Number(a.bestseller) || b.rating - a.rating,
      );
  }
}

export function searchProducts(
  products: Product[],
  categories: Category[],
  query: string,
  limit = 5,
): Product[] {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return [];

  const categoryNames = new Map(categories.map((item) => [item.id, item.name]));

  return products
    .filter((product) =>
      normalizeText(
        `${product.name} ${product.brand} ${categoryNames.get(product.category) ?? ''}`,
      ).includes(normalizedQuery),
    )
    .slice(0, limit);
}

export function searchCategories(
  categories: Category[],
  query: string,
): Category[] {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return [];

  return categories.filter((category) =>
    normalizeText(`${category.name} ${category.shortName} ${category.id}`).includes(
      normalizedQuery,
    ),
  );
}
