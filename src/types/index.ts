/** Categorias podem ser criadas e editadas pelo painel administrativo. */
export type CategoryId = string;

export interface Category {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  image: string;
}

export type BadgeTone = 'offer' | 'new' | 'bestseller';

export interface ProductBadge {
  label: string;
  tone: BadgeTone;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  code: string;
  brand: string;
  category: CategoryId;
  price: number;
  oldPrice?: number;
  priceUnit?: string;
  installments: number;
  rating: number;
  reviewCount: number;
  image: string;
  imageAlt: string;
  description: string;
  highlights: string[];
  specs: ProductSpec[];
  badge?: ProductBadge;
  bestseller?: boolean;
  isNew?: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface CartLine {
  product: Product;
  quantity: number;
  lineTotal: number;
}

export interface ToastMessage {
  id: number;
  title: string;
  description?: string;
  tone?: 'success' | 'info';
  linkLabel?: string;
  linkTo?: string;
}

export type CatalogSort =
  | 'relevance'
  | 'price-asc'
  | 'price-desc'
  | 'rating'
  | 'newest';
