import {
  ArrowLeft,
  Check,
  CreditCard,
  MessageCircle,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { EmptyState } from '../components/EmptyState';
import { ProductGrid } from '../components/ProductGrid';
import { QuantityStepper } from '../components/QuantityStepper';
import { SectionHeading } from '../components/SectionHeading';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import { resolveImage } from '../data/assets';
import { getInstallmentCount } from '../utils/catalog';
import {
  formatBRL,
  formatInstallment,
  normalizeText,
  pluralize,
} from '../utils/format';
import { buildCartWhatsAppUrl } from '../utils/whatsapp';
import styles from './Cart.module.css';

export function Cart() {
  const {
    cart,
    cartLines,
    cartSubtotal,
    cartItemCount,
    updateCartQuantity,
    removeFromCart,
    notify,
  } = useShop();
  const { content } = useSite();
  const { brand, products, store, whatsapp } = content;

  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState('');

  useEffect(() => {
    document.title = `Seu carrinho | ${brand.name}`;
  }, [brand.name]);

  const normalizedCouponCode = normalizeText(store.couponCode);
  const couponApplied = appliedCoupon === normalizedCouponCode;
  const discount = couponApplied
    ? cartSubtotal * (Math.max(0, store.couponPercent) / 100)
    : 0;
  const freeShippingThreshold = Math.max(0, store.freeShippingThreshold);
  const shipping =
    cartSubtotal === 0 ||
    freeShippingThreshold === 0 ||
    cartSubtotal >= freeShippingThreshold
      ? 0
      : store.shippingCost;
  const total = Math.max(0, cartSubtotal - discount + shipping);
  const installmentCount = getInstallmentCount(total, store);
  const remainingForFreeShipping = Math.max(
    0,
    freeShippingThreshold - cartSubtotal,
  );
  const shippingProgress =
    freeShippingThreshold === 0
      ? 100
      : Math.min(100, (cartSubtotal / freeShippingThreshold) * 100);

  const whatsappUrl = buildCartWhatsAppUrl({
    whatsapp,
    store,
    lines: cartLines,
    subtotal: cartSubtotal,
    discount,
    couponApplied,
    shipping,
    total,
  });

  const recommendations = useMemo(() => {
    const itemsInCart = new Set(cart.map((item) => item.productId));
    const available = products.filter(
      (product) => !itemsInCart.has(product.id),
    );
    return (available.length > 0 ? available : products)
      .sort(
        (a, b) =>
          Number(b.bestseller) - Number(a.bestseller) ||
          b.rating - a.rating,
      )
      .slice(0, 4);
  }, [cart, products]);

  const bestSellers = useMemo(() => {
    const highlighted = products.filter((product) => product.bestseller);
    return (highlighted.length >= 4 ? highlighted : products).slice(0, 4);
  }, [products]);

  function handleCouponSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizeText(coupon);

    if (!normalized) {
      setCouponError('Digite um cupom para continuar.');
      return;
    }

    if (normalizedCouponCode && normalized === normalizedCouponCode) {
      setAppliedCoupon(normalized);
      setCouponError('');
      notify(
        'Cupom aplicado',
        `Você ganhou ${store.couponPercent}% de desconto no subtotal.`,
      );
      return;
    }

    setAppliedCoupon(null);
    setCouponError('Cupom inválido. Confira o código e tente novamente.');
  }

  function handleRemove(productName: string, productId: string) {
    removeFromCart(productId);
    notify('Produto removido', productName);
  }

  function handleWhatsAppCheckout() {
    if (!cartLines.length) return;
    notify(
      'Abrindo o WhatsApp',
      'Envie a mensagem para combinar pagamento, frete e entrega.',
    );
  }

  if (cartLines.length === 0) {
    return (
      <div className={styles.page}>
        <div className={`${styles.breadcrumbArea} container`}>
          <Breadcrumbs items={[{ label: 'Carrinho' }]} />
        </div>
        <div className="container">
          <div className={styles.emptyHeader}>
            <span className={styles.eyebrow}>Minha sacola</span>
            <h1>Seu carrinho</h1>
          </div>
          <EmptyState
            icon={<ShoppingBag size={29} strokeWidth={1.5} />}
            title="Seu carrinho está vazio"
            description="Quando você encontrar algo que faça sentido para a sua obra, é aqui que a gente guarda."
            actionLabel="Explorar o catálogo"
            actionTo="/catalogo"
          />
          {bestSellers.length > 0 && (
            <section className={styles.recommendations}>
              <SectionHeading
                eyebrow="Para começar"
                title={
                  <>
                    Escolhas que
                    <span className="serif-italic"> constroem.</span>
                  </>
                }
                description="Uma seleção de produtos que estão saindo do catálogo direto para as melhores obras."
                actionLabel="Ver catálogo"
                actionTo="/catalogo"
              />
              <ProductGrid products={bestSellers} />
            </section>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={`${styles.breadcrumbArea} container`}>
        <Breadcrumbs items={[{ label: 'Carrinho' }]} />
      </div>

      <div className="container">
        <div className={styles.pageHeading}>
          <div>
            <span className={styles.eyebrow}>Minha sacola</span>
            <h1>Seu carrinho</h1>
            <p>
              {cartItemCount}{' '}
              {pluralize(
                cartItemCount,
                'item selecionado',
                'itens selecionados',
              )}{' '}
              para tirar a sua obra do papel.
            </p>
          </div>
          <Link className={styles.continueLink} to="/catalogo">
            <ArrowLeft size={15} strokeWidth={1.8} />
            Continuar comprando
          </Link>
        </div>

        <div className={styles.shippingBanner}>
          <div className={styles.shippingMessage}>
            <span className={styles.shippingIcon}>
              <Truck size={17} strokeWidth={1.8} />
            </span>
            {freeShippingThreshold === 0 ? (
              <span>
                <strong>Frete grátis!</strong> Sua obra já conta com entrega
                por nossa conta.
              </span>
            ) : remainingForFreeShipping > 0 ? (
              <span>
                Faltam{' '}
                <strong>{formatBRL(remainingForFreeShipping)}</strong> para
                você ganhar frete grátis.
              </span>
            ) : (
              <span>
                <strong>Frete grátis liberado!</strong> Sua obra já conta com
                entrega por nossa conta.
              </span>
            )}
          </div>
          <div className={styles.progressTrack} aria-hidden="true">
            <span
              className={styles.progressBar}
              style={{ width: `${shippingProgress}%` }}
            />
          </div>
        </div>

        <div className={styles.cartLayout}>
          <div className={styles.itemsColumn}>
            <div className={styles.itemsHeader}>
              <span>Produtos</span>
              <span>Quantidade</span>
              <span>Total</span>
            </div>

            <div className={styles.items}>
              {cartLines.map(({ product, quantity, lineTotal }) => (
                <article className={styles.item} key={product.id}>
                  <div className={styles.itemProduct}>
                    <Link
                      to={`/produto/${product.slug}`}
                      className={styles.itemImage}
                    >
                      <img
                        src={resolveImage(product.image)}
                        alt={product.imageAlt}
                      />
                    </Link>
                    <div className={styles.itemInfo}>
                      <span className={styles.itemBrand}>{product.brand}</span>
                      <Link
                        className={styles.itemName}
                        to={`/produto/${product.slug}`}
                      >
                        {product.name}
                      </Link>
                      <span className={styles.itemCode}>
                        Cód. {product.code}
                      </span>
                      <span className={styles.itemPrice}>
                        {formatBRL(product.price)}
                        {product.priceUnit && `/${product.priceUnit}`}
                      </span>
                    </div>
                  </div>

                  <div className={styles.itemQuantity}>
                    <span className={styles.mobileLabel}>Qtd.</span>
                    <QuantityStepper
                      value={quantity}
                      onChange={(value) =>
                        updateCartQuantity(product.id, value)
                      }
                      id={`cart-quantity-${product.id}`}
                    />
                  </div>

                  <div className={styles.itemTotal}>
                    <span className={styles.mobileLabel}>Total</span>
                    <strong>{formatBRL(lineTotal)}</strong>
                    <button
                      type="button"
                      className={styles.remove}
                      onClick={() => handleRemove(product.name, product.id)}
                    >
                      <Trash2 size={13} strokeWidth={1.8} />
                      Remover
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <Link className={styles.continueLinkMobile} to="/catalogo">
              <ArrowLeft size={15} strokeWidth={1.8} />
              Continuar comprando
            </Link>
          </div>

          <aside className={styles.summary} aria-label="Resumo do pedido">
            <h2>Resumo do pedido</h2>

            <div className={styles.summaryRows}>
              <div>
                <span>Subtotal</span>
                <strong>{formatBRL(cartSubtotal)}</strong>
              </div>
              {couponApplied && discount > 0 && (
                <div className={styles.discountRow}>
                  <span>Cupom {store.couponCode}</span>
                  <strong>-{formatBRL(discount)}</strong>
                </div>
              )}
              <div>
                <span>Frete</span>
                <strong className={shipping === 0 ? styles.free : ''}>
                  {shipping === 0 ? 'Grátis' : formatBRL(shipping)}
                </strong>
              </div>
            </div>

            {normalizedCouponCode && (
              <div className={styles.coupon}>
                <label htmlFor="coupon">Cupom de desconto</label>
                <form
                  className={styles.couponForm}
                  onSubmit={handleCouponSubmit}
                >
                  <span className={styles.couponIcon}>
                    <Tag size={15} strokeWidth={1.8} />
                  </span>
                  <input
                    id="coupon"
                    type="text"
                    value={coupon}
                    placeholder="Digite seu cupom"
                    autoComplete="off"
                    onChange={(event) => {
                      setCoupon(event.target.value);
                      setCouponError('');
                    }}
                  />
                  <button type="submit">Aplicar</button>
                </form>
                {couponApplied ? (
                  <p className={styles.couponSuccess}>
                    <Check size={12} strokeWidth={2.4} />
                    Cupom aplicado com sucesso
                  </p>
                ) : (
                  <p className={styles.couponHint}>
                    {couponError ||
                      `Dica: use o cupom ${store.couponCode} e ganhe ${store.couponPercent}% de desconto.`}
                  </p>
                )}
              </div>
            )}

            <div className={styles.totalLine}>
              <span>Total</span>
              <div>
                <strong>{formatBRL(total)}</strong>
                {installmentCount > 1 && (
                  <small>
                    ou {formatInstallment(total, installmentCount)}
                  </small>
                )}
              </div>
            </div>

            <a
              className="btn btn--whatsapp btn--lg btn--full"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppCheckout}
            >
              <MessageCircle size={19} strokeWidth={1.9} />
              {whatsapp.cartButtonLabel}
            </a>

            <p className={styles.secureNote}>
              <MessageCircle size={13} strokeWidth={1.8} />
              {whatsapp.cartNote}
            </p>

            <div className={styles.paymentOptions}>
              <span>
                <MessageCircle size={14} strokeWidth={1.7} />
                Negociação direta
              </span>
              <span>
                <CreditCard size={14} strokeWidth={1.7} />
                Pagamento combinado na conversa
              </span>
              <span>
                <Truck size={14} strokeWidth={1.7} />
                Frete confirmado na conversa
              </span>
            </div>
          </aside>
        </div>

        {recommendations.length > 0 && (
          <section className={styles.recommendations}>
            <SectionHeading
              eyebrow="Complete o projeto"
              title={
                <>
                  Vai fazer sentido
                  <span className="serif-italic"> junto.</span>
                </>
              }
              description="Produtos que combinam com o que você já escolheu."
              actionLabel="Ver catálogo"
              actionTo="/catalogo"
            />
            <ProductGrid products={recommendations} />
          </section>
        )}
      </div>
    </div>
  );
}
