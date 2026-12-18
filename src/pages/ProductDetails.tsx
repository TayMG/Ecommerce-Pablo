import {
  Check,
  Heart,
  MessageCircle,
  PackageCheck,
  RefreshCcw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { EmptyState } from '../components/EmptyState';
import { ProductGrid } from '../components/ProductGrid';
import { QuantityStepper } from '../components/QuantityStepper';
import { RatingStars } from '../components/RatingStars';
import { SectionHeading } from '../components/SectionHeading';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import { resolveImage } from '../data/assets';
import {
  getCategoryById,
  getProductBySlug,
  getRelatedProducts,
} from '../utils/catalog';
import {
  formatBRL,
  formatInstallment,
  getDiscountPercentage,
} from '../utils/format';
import { buildProductWhatsAppUrl } from '../utils/whatsapp';
import styles from './ProductDetails.module.css';

type TabId = 'description' | 'specs' | 'reviews';

const reviewDistribution = [
  { stars: 5, percent: 74 },
  { stars: 4, percent: 18 },
  { stars: 3, percent: 5 },
  { stars: 2, percent: 2 },
  { stars: 1, percent: 1 },
];

export function ProductDetails() {
  const { slug = '' } = useParams();
  const { content } = useSite();
  const { brand, store, whatsapp } = content;
  const product = getProductBySlug(content.products, slug);
  const category = product
    ? getCategoryById(content.categories, product.category)
    : undefined;
  const relatedProducts = useMemo(
    () =>
      product
        ? getRelatedProducts(content.products, product)
        : [],
    [content.products, product],
  );

  const {
    addToCart,
    isFavorite,
    toggleFavorite,
    notify,
  } = useShop();

  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<TabId>('description');
  const [postalCode, setPostalCode] = useState('');
  const [shippingCalculated, setShippingCalculated] = useState(false);

  useEffect(() => {
    if (!product) {
      document.title = `Produto não encontrado | ${brand.name}`;
      return;
    }
    document.title = `${product.name} | ${brand.name}`;
    setQuantity(1);
    setActiveTab('description');
    setPostalCode('');
    setShippingCalculated(false);
  }, [brand.name, product]);

  if (!product) {
    return (
      <div className={`${styles.notFoundPage} container`}>
        <Breadcrumbs items={[{ label: 'Catálogo', to: '/catalogo' }, { label: 'Produto' }]} />
        <EmptyState
          title="Produto não encontrado"
          description="O produto que você procura pode ter saído do catálogo ou o endereço está incorreto."
          actionLabel="Voltar ao catálogo"
          actionTo="/catalogo"
        />
      </div>
    );
  }

  const discount = getDiscountPercentage(product.price, product.oldPrice);
  const favorite = isFavorite(product.id);
  const buyUrl = buildProductWhatsAppUrl(whatsapp, product, quantity);

  function handleBuyOnWhatsApp() {
    notify(
      'Abrindo o WhatsApp',
      `Vamos combinar a compra de ${product!.name} por lá.`,
    );
  }

  function handleShare() {
    const shareData = {
      title: product?.name ?? `Produto ${brand.name}`,
      text: `Olha só o que encontrei na ${brand.name}: ${product?.name}`,
      url: window.location.href,
    };

    if (navigator.share) {
      navigator.share(shareData).catch(() => {
        // O usuário pode cancelar o compartilhamento nativo.
      });
      return;
    }

    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(window.location.href)
        .then(() =>
          notify('Link copiado', 'Compartilhe este produto com quem quiser.'),
        )
        .catch(() =>
          notify(
            'Compartilhe este produto',
            'Copie o endereço da página no seu navegador.',
          ),
        );
      return;
    }

    notify(
      'Compartilhe este produto',
      'Copie o endereço da página no seu navegador.',
    );
  }

  function handleShippingSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const digits = postalCode.replace(/\D/g, '');

    if (digits.length !== 8) {
      notify('CEP inválido', 'Digite um CEP com 8 dígitos para calcular o frete.');
      return;
    }

    setShippingCalculated(true);
  }

  function handleFavorite() {
    toggleFavorite(product!);
  }

  return (
    <div className={styles.page}>
      <div className={`${styles.breadcrumbArea} container`}>
        <Breadcrumbs
          items={[
            ...(category
              ? [
                  {
                    label: category.shortName,
                    to: `/catalogo?categoria=${category.id}`,
                  },
                ]
              : []),
            { label: product.name },
          ]}
        />
      </div>

      <div className={`${styles.productLayout} container`}>
        <div className={styles.visualColumn}>
          <div className={styles.mainImageWrap}>
            <img src={resolveImage(product.image)} alt={product.imageAlt} />
            {product.badge && (
              <span className={styles.imageBadge}>{product.badge.label}</span>
            )}
            <button
              type="button"
              className={styles.shareButton}
              aria-label="Compartilhar produto"
              onClick={handleShare}
            >
              <Share2 size={17} strokeWidth={1.8} />
            </button>
          </div>
          <p className={styles.imageCaption}>
            Imagem ilustrativa. Consulte as especificações do produto.
          </p>

          <div className={styles.visualBenefits}>
            <span>
              <Truck size={20} strokeWidth={1.6} />
              <strong>Entrega rápida</strong>
              <small>Em até 48h na sua região</small>
            </span>
            <span>
              <PackageCheck size={20} strokeWidth={1.6} />
              <strong>Retire na loja</strong>
              <small>Sem custo e sem espera</small>
            </span>
          </div>
        </div>

        <div className={styles.infoColumn}>
          <div className={styles.titleMeta}>
            <span className={styles.brand}>{product.brand}</span>
            <span className={styles.code}>Cód. {product.code}</span>
          </div>

          <h1>{product.name}</h1>

          <div className={styles.ratingRow}>
            <RatingStars
              rating={product.rating}
              reviewCount={product.reviewCount}
              size="md"
            />
            <span className={styles.reviewLink}>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('reviews');
                  document
                    .getElementById('detalhes')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                {product.reviewCount} avaliações
              </button>
            </span>
          </div>

          <div className={styles.priceBlock}>
            {product.oldPrice && (
              <div className={styles.oldPriceRow}>
                <span>De {formatBRL(product.oldPrice)}</span>
                {discount !== null && (
                  <span className={styles.discountTag}>{discount}% off</span>
                )}
              </div>
            )}
            <div className={styles.currentPriceRow}>
              <strong>{formatBRL(product.price)}</strong>
              {product.priceUnit && (
                <span className={styles.unit}>/{product.priceUnit}</span>
              )}
            </div>
            <p className={styles.installment}>
              {formatInstallment(product.price, product.installments)}
            </p>
            <p className={styles.whatsappNote}>
              <MessageCircle size={14} strokeWidth={1.8} />
              Pagamento e frete combinados{' '}
              <strong>pelo WhatsApp</strong>
            </p>
          </div>

          <div className={styles.purchaseActions}>
            <div className={styles.quantityGroup}>
              <span>Qtd.</span>
              <QuantityStepper
                value={quantity}
                onChange={setQuantity}
                id="product-quantity"
              />
            </div>

            <button
              type="button"
              className={styles.favoriteButton}
              aria-label={
                favorite ? 'Remover dos favoritos' : 'Salvar nos favoritos'
              }
              aria-pressed={favorite}
              onClick={handleFavorite}
            >
              <Heart
                size={19}
                strokeWidth={1.8}
                fill={favorite ? 'currentColor' : 'none'}
              />
            </button>
          </div>

          <button
            type="button"
            className={`${styles.addToCart} btn btn--primary btn--lg`}
            onClick={() => addToCart(product.id, quantity)}
          >
            <ShoppingBag size={18} strokeWidth={1.9} />
            Adicionar ao carrinho
          </button>

          <a
            className={`${styles.buyOnWhatsApp} btn btn--whatsapp btn--lg`}
            href={buyUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleBuyOnWhatsApp}
          >
            <MessageCircle size={18} strokeWidth={1.9} />
            {whatsapp.productButtonLabel}
          </a>

          <div className={styles.securityNote}>
            <MessageCircle size={15} strokeWidth={1.8} />
            {whatsapp.productNote}
          </div>

          <div className={styles.shipping}>
            <div className={styles.shippingTitle}>
              <Truck size={17} strokeWidth={1.8} />
              <strong>Calcular frete e prazo</strong>
            </div>
            <form className={styles.shippingForm} onSubmit={handleShippingSubmit}>
              <label className="sr-only" htmlFor="postal-code">
                CEP para cálculo de frete
              </label>
              <input
                id="postal-code"
                className={styles.cepInput}
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={9}
                placeholder="00000-000"
                value={postalCode}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, '').slice(0, 8);
                  const formatted = digits.replace(/^(\d{5})(\d)/, '$1-$2');
                  setPostalCode(formatted);
                  setShippingCalculated(false);
                }}
              />
              <button type="submit">Calcular</button>
            </form>

            {shippingCalculated && (
              <div className={styles.shippingResults}>
                <div>
                  <span>
                    <Truck size={14} strokeWidth={1.8} />
                    Entrega padrão
                  </span>
                  <small>{store.shippingDays}</small>
                  <strong>
                    {product.price * quantity >= store.freeShippingThreshold
                      ? 'Grátis'
                      : formatBRL(store.shippingCost)}
                  </strong>
                </div>
                <div>
                  <span>
                    <PackageCheck size={14} strokeWidth={1.8} />
                    Retirada em loja
                  </span>
                  <small>{store.pickupTime}</small>
                  <strong>Grátis</strong>
                </div>
              </div>
            )}
          </div>

          <ul className={styles.highlightList}>
            {product.highlights.slice(0, 3).map((highlight) => (
              <li key={highlight}>
                <Check size={13} strokeWidth={2.5} />
                {highlight}
              </li>
            ))}
          </ul>

          <div className={styles.reassurance}>
            <span>
              <RefreshCcw size={15} strokeWidth={1.8} />
              30 dias para troca
            </span>
            <span>
              <ShieldCheck size={15} strokeWidth={1.8} />
              Garantia do fabricante
            </span>
          </div>
        </div>
      </div>

      <section className={`${styles.detailsSection} container`} id="detalhes">
        <div className={styles.tabs} role="tablist" aria-label="Informações do produto">
          <button
            type="button"
            id="tab-description"
            role="tab"
            aria-selected={activeTab === 'description'}
            aria-controls="panel-description"
            className={activeTab === 'description' ? styles.tabActive : ''}
            onClick={() => setActiveTab('description')}
          >
            Descrição
          </button>
          <button
            type="button"
            id="tab-specs"
            role="tab"
            aria-selected={activeTab === 'specs'}
            aria-controls="panel-specs"
            className={activeTab === 'specs' ? styles.tabActive : ''}
            onClick={() => setActiveTab('specs')}
          >
            Especificações
          </button>
          <button
            type="button"
            id="tab-reviews"
            role="tab"
            aria-selected={activeTab === 'reviews'}
            aria-controls="panel-reviews"
            className={activeTab === 'reviews' ? styles.tabActive : ''}
            onClick={() => setActiveTab('reviews')}
          >
            Avaliações ({product.reviewCount})
          </button>
        </div>

        {activeTab === 'description' && (
          <div
            className={styles.tabPanel}
            id="panel-description"
            role="tabpanel"
            aria-labelledby="tab-description"
          >
            <div className={styles.descriptionText}>
              <h2>Detalhes que fazem a diferença</h2>
              <p>{product.description}</p>
              <p>
                Na {brand.name}, cada produto é escolhido pensando em desempenho,
                durabilidade e uma boa experiência — antes, durante e depois da
                obra.
              </p>
            </div>
            <div className={styles.descriptionHighlights}>
              <h3>Por que escolher</h3>
              <ul>
                {product.highlights.map((highlight) => (
                  <li key={highlight}>
                    <span>
                      <Check size={13} strokeWidth={2.5} />
                    </span>
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'specs' && (
          <div
            className={styles.tabPanel}
            id="panel-specs"
            role="tabpanel"
            aria-labelledby="tab-specs"
          >
            <div className={styles.specsHeader}>
              <h2>Especificações técnicas</h2>
              <span>Cód. {product.code}</span>
            </div>
            <dl className={styles.specsList}>
              {product.specs.map((spec) => (
                <div key={spec.label}>
                  <dt>{spec.label}</dt>
                  <dd>{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div
            className={styles.tabPanel}
            id="panel-reviews"
            role="tabpanel"
            aria-labelledby="tab-reviews"
          >
            <div className={styles.reviewsSummary}>
              <div className={styles.reviewScore}>
                <strong>{product.rating.toFixed(1).replace('.', ',')}</strong>
                <div>
                  <RatingStars
                    rating={product.rating}
                    showValue={false}
                    size="md"
                  />
                  <span>{product.reviewCount} avaliações verificadas</span>
                </div>
              </div>

              <div className={styles.reviewBars}>
                {reviewDistribution.map((row) => (
                  <div key={row.stars}>
                    <span>
                      {row.stars}
                      <Star size={11} fill="currentColor" strokeWidth={0} />
                    </span>
                    <span className={styles.bar}>
                      <span style={{ width: `${row.percent}%` }} />
                    </span>
                    <span>
                      {Math.round((product.reviewCount * row.percent) / 100)}
                    </span>
                  </div>
                ))}
              </div>

              <div className={styles.reviewAction}>
                <h3>Comprou este produto?</h3>
                <p>Sua opinião ajuda a próxima pessoa a escolher melhor.</p>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() =>
                    notify(
                      'Avaliação em breve',
                      'O envio de avaliações estará disponível na versão final.',
                    )
                  }
                >
                  Escrever avaliação
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className={`${styles.relatedSection} container`}>
        <SectionHeading
          eyebrow="Complete o projeto"
          title={
            <>
              Você também pode
              <span className="serif-italic"> gostar.</span>
            </>
          }
          description="Escolhas que combinam com o seu projeto e com o seu jeito de construir."
          actionLabel="Ver catálogo"
          actionTo="/catalogo"
        />
        <ProductGrid products={relatedProducts} />
      </section>
    </div>
  );
}
