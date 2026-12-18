import { Compass } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { EmptyState } from '../components/EmptyState';
import styles from './NotFound.module.css';

export function NotFound() {
  useEffect(() => {
    document.title = 'Página não encontrada | ObraViva';
  }, []);

  return (
    <div className={`${styles.page} container`}>
      <Breadcrumbs items={[{ label: 'Página não encontrada' }]} />
      <div className={styles.content}>
        <EmptyState
          icon={<Compass size={30} strokeWidth={1.5} />}
          title="Essa página saiu da planta"
          description="O endereço que você tentou acessar não existe ou foi movido. Volte ao início ou continue explorando o catálogo."
          actionLabel="Voltar ao início"
          actionTo="/"
          secondary={
            <Link className="btn btn--secondary" to="/catalogo">
              Explorar catálogo
            </Link>
          }
        />
      </div>
    </div>
  );
}
