import { Star, StarHalf } from 'lucide-react';
import styles from './RatingStars.module.css';

interface RatingStarsProps {
  rating: number;
  reviewCount?: number;
  showValue?: boolean;
  size?: 'sm' | 'md';
}

export function RatingStars({
  rating,
  reviewCount,
  showValue = true,
  size = 'sm',
}: RatingStarsProps) {
  const roundedRating = Math.round(rating * 2) / 2;
  const fullStars = Math.floor(roundedRating);
  const hasHalfStar = roundedRating % 1 !== 0;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
  const starSize = size === 'sm' ? 13 : 16;

  return (
    <div
      className={`${styles.rating} ${size === 'md' ? styles.medium : ''}`}
      aria-label={`Avaliação ${rating.toFixed(1)} de 5 estrelas${
        reviewCount ? `, ${reviewCount} avaliações` : ''
      }`}
    >
      <span className={styles.stars} aria-hidden="true">
        {Array.from({ length: fullStars }).map((_, index) => (
          <Star
            key={`full-${index}`}
            size={starSize}
            strokeWidth={0}
            fill="currentColor"
          />
        ))}
        {hasHalfStar && (
          <StarHalf
            size={starSize}
            strokeWidth={0}
            fill="currentColor"
          />
        )}
        {Array.from({ length: emptyStars }).map((_, index) => (
          <Star
            key={`empty-${index}`}
            className={styles.empty}
            size={starSize}
            strokeWidth={1.8}
          />
        ))}
      </span>
      {showValue && (
        <span className={styles.value}>
          {rating.toFixed(1).replace('.', ',')}
          {reviewCount !== undefined && (
            <span className={styles.reviews}> ({reviewCount})</span>
          )}
        </span>
      )}
      <span className="sr-only">
        {reviewCount !== undefined
          ? `${reviewCount} avaliações de clientes`
          : ''}
      </span>
    </div>
  );
}
