import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { resolveImage } from '../data/assets';
import styles from './CategoryStrip.module.css';

export function CategoryStrip() {
  const { content } = useSite();

  if (content.categories.length === 0) return null;

  return (
    <div className={styles.grid}>
      {content.categories.map((category, index) => (
        <Link
          className={styles.card}
          to={`/catalogo?categoria=${category.id}`}
          key={category.id}
          style={{ animationDelay: `${index * 55}ms` }}
        >
          <img
            className={styles.image}
            src={resolveImage(category.image)}
            alt=""
            loading="lazy"
          />
          <span className={styles.overlay} />
          <span className={styles.content}>
            <span className={styles.name}>{category.shortName}</span>
            <span className={styles.arrow}>
              <ArrowUpRight size={15} strokeWidth={2} />
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}
