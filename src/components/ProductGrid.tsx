import type { Product } from '../types';
import { ProductCard } from './ProductCard';
import styles from './ProductGrid.module.css';

interface ProductGridProps {
  products: Product[];
  columns?: 3 | 4;
  centerPartial?: boolean;
}

export function ProductGrid({
  products,
  columns = 4,
  centerPartial = false,
}: ProductGridProps) {
  return (
    <div
      className={`${styles.grid} ${
        columns === 3 ? styles.threeColumns : ''
      } ${centerPartial ? styles.centered : ''}`}
    >
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          animationDelay={Math.min(index * 70, 300)}
        />
      ))}
    </div>
  );
}
