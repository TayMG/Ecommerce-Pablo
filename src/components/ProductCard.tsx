import { Heart, Plus, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { resolveImage } from '../data/assets';
import type { Product } from '../types';
import { formatBRL, formatInstallment, getDiscountPercentage } from '../utils/format';
import { RatingStars } from './RatingStars';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
  animationDelay?: number;
}

export function ProductCard({
  product,
  compact = false,
  animationDelay = 0,
}: ProductCardProps) {
  const { addToCart, isFavorite, toggleFavorite } = useShop();
  const favorite = isFavorite(product.id);
  const discount = getDiscountPercentage(product.price, product.oldPrice);

  return (
    <article
      className={`${styles.card} ${compact ? styles.compact : ''}`}
      style={{ animationDelay: `${animationDelay}ms` }}
    >
      <div className={styles.imageArea}>
        <Link
          to={`/produto/${product.slug}`}
          className={styles.imageLink}
          aria-label={`Ver detalhes de ${product.name}`}
        >
          <img
            className={styles.image}
            src={resolveImage(product.image)}
            alt={product.imageAlt}
            loading="lazy"
          />
        </Link>

        {product.badge && (
          <span
            className={`${styles.badge} ${styles[product.badge.tone]}`}
          >
            {product.badge.label}
          </span>
        )}

        <button
          type="button"
          className={`${styles.favorite} ${favorite ? styles.favorited : ''}`}
          aria-label={
            favorite
              ? `Remover ${product.name} dos favoritos`
              : `Salvar ${product.name} nos favoritos`
          }
          aria-pressed={favorite}
          onClick={() => toggleFavorite(product)}
        >
          <Heart
            size={17}
            strokeWidth={1.9}
            fill={favorite ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      <div className={styles.content}>
        <div className={styles.metaRow}>
          <span className={styles.brand}>{product.brand}</span>
          {product.bestseller && (
            <span className={styles.bestseller}>Mais vendido</span>
          )}
        </div>

        <Link to={`/produto/${product.slug}`} className={styles.nameLink}>
          <h3 className={styles.name}>{product.name}</h3>
        </Link>
        <span className={styles.code}>Cód. {product.code}</span>

        <RatingStars
          rating={product.rating}
          reviewCount={product.reviewCount}
        />

        <div className={styles.priceBlock}>
          <div className={styles.priceRow}>
            {product.oldPrice ? (
              <span className={styles.oldPrice}>
                {formatBRL(product.oldPrice)}
              </span>
            ) : (
              <span className={styles.oldPricePlaceholder}>
                Preço exclusivo online
              </span>
            )}
            {discount !== null && (
              <span className={styles.discount}>-{discount}%</span>
            )}
          </div>
          <div className={styles.currentPrice}>
            <strong>{formatBRL(product.price)}</strong>
            {product.priceUnit && (
              <span className={styles.unit}>/{product.priceUnit}</span>
            )}
          </div>
          <span className={styles.installments}>
            {formatInstallment(product.price, product.installments)}
          </span>
        </div>

        <button
          type="button"
          className={styles.addButton}
          onClick={() => addToCart(product.id)}
        >
          <ShoppingBag size={16} strokeWidth={2} />
          <span>Adicionar ao carrinho</span>
          <Plus className={styles.plus} size={16} strokeWidth={2} />
        </button>
      </div>
    </article>
  );
}
