import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styles from './SectionHeading.module.css';

interface SectionHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
  align?: 'left' | 'center';
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  actionLabel,
  actionTo,
  align = 'left',
}: SectionHeadingProps) {
  return (
    <div
      className={`${styles.wrapper} ${align === 'center' ? styles.centered : ''}`}
    >
      <div className={styles.copy}>
        {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
        <h2 className={styles.title}>{title}</h2>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actionLabel && actionTo && (
        <Link className={`${styles.action} text-link`} to={actionTo}>
          {actionLabel}
          <ArrowRight size={16} strokeWidth={2} />
        </Link>
      )}
    </div>
  );
}
