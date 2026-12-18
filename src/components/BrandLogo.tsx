import { useSite } from '../context/SiteContext';
import styles from './BrandLogo.module.css';

interface BrandLogoProps {
  inverted?: boolean;
  compact?: boolean;
}

export function BrandLogo({ inverted = false, compact = false }: BrandLogoProps) {
  const { content } = useSite();
  const { name, logoLeft, logoRight } = content.brand;

  return (
    <span
      className={[
        styles.logo,
        inverted ? styles.inverted : '',
        compact ? styles.compact : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={name}
    >
      <svg
        className={styles.mark}
        viewBox="0 0 40 40"
        role="img"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="11.5" fill="currentColor" />
        <path
          d="M9.5 28V17.6L20 10l10.5 7.6V28h-6.4v-8.2h-8.2V28H9.5Z"
          fill="var(--color-cream)"
        />
        <path
          d="M26 25.2a4.3 4.3 0 1 1-4.15 5.4h-3.2v-2.15h3.2A4.3 4.3 0 0 1 26 25.2Z"
          fill="var(--color-orange)"
        />
        <circle cx="26" cy="29.5" r="1.8" fill="currentColor" />
      </svg>
      <span className={styles.word}>
        <span className={styles.obra}>{logoLeft}</span>
        <span className={styles.viva}>{logoRight}</span>
      </span>
    </span>
  );
}
