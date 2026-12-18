import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  CartItem,
  CartLine,
  Product,
  ToastMessage,
} from '../types';
import { getProductById } from '../utils/catalog';
import { useSite } from './SiteContext';

interface ToastInput extends Omit<ToastMessage, 'id'> {}

interface ShopContextValue {
  cart: CartItem[];
  cartLines: CartLine[];
  cartItemCount: number;
  cartSubtotal: number;
  favoriteIds: string[];
  addToCart: (productId: string, quantity?: number) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  isFavorite: (productId: string) => boolean;
  toggleFavorite: (product: Product) => void;
  toast: ToastMessage | null;
  dismissToast: () => void;
  notify: (title: string, description?: string) => void;
}

const CART_KEY = 'obraviva.cart.v1';
const FAVORITES_KEY = 'obraviva.favorites.v1';

const ShopContext = createContext<ShopContextValue | null>(null);

function readStoredArray(key: string): unknown[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStoredCart(): CartItem[] {
  return readStoredArray(CART_KEY)
    .filter(
      (item): item is CartItem =>
        typeof item === 'object' &&
        item !== null &&
        'productId' in item &&
        'quantity' in item &&
        typeof item.productId === 'string' &&
        typeof item.quantity === 'number',
    )
    .map((item) => ({
      productId: item.productId,
      quantity: Math.min(99, Math.max(1, Math.floor(item.quantity))),
    }));
}

function readStoredFavorites(): string[] {
  return readStoredArray(FAVORITES_KEY).filter(
    (id): id is string => typeof id === 'string',
  );
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const { content } = useSite();
  const { products } = content;

  const [cart, setCart] = useState<CartItem[]>(readStoredCart);
  const [favoriteIds, setFavoriteIds] =
    useState<string[]>(readStoredFavorites);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimer = useRef<number | null>(null);

  const productIds = useMemo(
    () => new Set(products.map((product) => product.id)),
    [products],
  );

  // Remove do carrinho e dos favoritos itens que saíram do catálogo.
  useEffect(() => {
    setCart((current) => {
      const next = current.filter((item) => productIds.has(item.productId));
      return next.length === current.length ? current : next;
    });
    setFavoriteIds((current) => {
      const next = current.filter((id) => productIds.has(id));
      return next.length === current.length ? current : next;
    });
  }, [productIds]);

  useEffect(() => {
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    window.localStorage.setItem(
      FAVORITES_KEY,
      JSON.stringify(favoriteIds),
    );
  }, [favoriteIds]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
      toastTimer.current = null;
    }
  }, []);

  const showToast = useCallback(
    (input: ToastInput) => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      setToast({ ...input, id: Date.now() });
      toastTimer.current = window.setTimeout(() => {
        setToast(null);
        toastTimer.current = null;
      }, 3600);
    },
    [],
  );

  const notify = useCallback(
    (title: string, description?: string) => {
      showToast({ title, description, tone: 'info' });
    },
    [showToast],
  );

  const addToCart = useCallback(
    (productId: string, quantity = 1) => {
      const product = getProductById(products, productId);
      if (!product) return;

      setCart((current) => {
        const existing = current.find((item) => item.productId === productId);
        if (existing) {
          return current.map((item) =>
            item.productId === productId
              ? {
                  ...item,
                  quantity: Math.min(99, item.quantity + quantity),
                }
              : item,
          );
        }
        return [
          ...current,
          { productId, quantity: Math.min(99, Math.max(1, quantity)) },
        ];
      });

      showToast({
        title: 'Adicionado ao carrinho',
        description: product.name,
        tone: 'success',
        linkLabel: 'Ver carrinho',
        linkTo: '/carrinho',
      });
    },
    [products, showToast],
  );

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        setCart((current) =>
          current.filter((item) => item.productId !== productId),
        );
        return;
      }
      setCart((current) =>
        current.map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(99, quantity) }
            : item,
        ),
      );
    },
    [],
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((current) =>
      current.filter((item) => item.productId !== productId),
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const isFavorite = useCallback(
    (productId: string) => favoriteIds.includes(productId),
    [favoriteIds],
  );

  const toggleFavorite = useCallback(
    (product: Product) => {
      setFavoriteIds((current) => {
        const alreadyFavorite = current.includes(product.id);
        if (alreadyFavorite) {
          showToast({
            title: 'Removido dos favoritos',
            description: product.name,
            tone: 'info',
          });
          return current.filter((id) => id !== product.id);
        }

        showToast({
          title: 'Salvo nos favoritos',
          description: product.name,
          tone: 'success',
          linkLabel: 'Ver favoritos',
          linkTo: '/catalogo?favoritos=true',
        });
        return [...current, product.id];
      });
    },
    [showToast],
  );

  const cartLines = useMemo<CartLine[]>(
    () =>
      cart
        .map((item) => {
          const product = getProductById(products, item.productId);
          if (!product) return null;
          return {
            product,
            quantity: item.quantity,
            lineTotal: product.price * item.quantity,
          };
        })
        .filter((line): line is CartLine => line !== null),
    [cart, products],
  );

  const cartItemCount = useMemo(
    () => cartLines.reduce((total, line) => total + line.quantity, 0),
    [cartLines],
  );

  const cartSubtotal = useMemo(
    () => cartLines.reduce((total, line) => total + line.lineTotal, 0),
    [cartLines],
  );

  const value = useMemo<ShopContextValue>(
    () => ({
      cart,
      cartLines,
      cartItemCount,
      cartSubtotal,
      favoriteIds,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      isFavorite,
      toggleFavorite,
      toast,
      dismissToast,
      notify,
    }),
    [
      cart,
      cartLines,
      cartItemCount,
      cartSubtotal,
      favoriteIds,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      isFavorite,
      toggleFavorite,
      toast,
      dismissToast,
      notify,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopContextValue {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error('useShop deve ser usado dentro de ShopProvider');
  }
  return context;
}
