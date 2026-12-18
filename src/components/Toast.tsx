import { Check, Info, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import styles from './Toast.module.css';

export function Toast() {
  const { toast, dismissToast } = useShop();

  if (!toast) return null;

  return (
    <div
      className={`${styles.toast} ${toast.tone === 'info' ? styles.info : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className={styles.icon}>
        {toast.tone === 'info' ? (
          <Info size={18} strokeWidth={2} />
        ) : (
          <Check size={18} strokeWidth={2.2} />
        )}
      </span>

      <div className={styles.content}>
        <strong>{toast.title}</strong>
        {toast.description && <p>{toast.description}</p>}
        {toast.linkLabel && toast.linkTo && (
          <Link to={toast.linkTo} onClick={dismissToast}>
            {toast.linkLabel}
          </Link>
        )}
      </div>

      <button
        type="button"
        className={styles.close}
        aria-label="Fechar notificação"
        onClick={dismissToast}
      >
        <X size={15} strokeWidth={2} />
      </button>
    </div>
  );
}
