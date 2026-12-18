import { PackageSearch } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styles from './EmptyState.module.css';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  icon?: ReactNode;
  secondary?: ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  icon,
  secondary,
}: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      <span className={styles.icon}>
        {icon ?? <PackageSearch size={28} strokeWidth={1.5} />}
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      <div className={styles.actions}>
        {actionLabel && actionTo && (
          <Link className="btn btn--primary" to={actionTo}>
            {actionLabel}
          </Link>
        )}
        {actionLabel && onAction && (
          <button
            type="button"
            className="btn btn--primary"
            onClick={onAction}
          >
            {actionLabel}
          </button>
        )}
        {secondary}
      </div>
    </div>
  );
}
