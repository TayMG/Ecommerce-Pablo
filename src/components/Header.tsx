import {
  Boxes,
  ChevronRight,
  Grid3X3,
  Headset,
  Heart,
  Lightbulb,
  Menu,
  Paintbrush,
  ShoppingBag,
  UserRound,
  Wrench,
  X,
  Droplets,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { buildContactWhatsAppUrl } from '../utils/whatsapp';
import { BrandLogo } from './BrandLogo';
import { SearchBar } from './SearchBar';
import styles from './Header.module.css';

const categoryIcons: Record<string, LucideIcon> = {
  ferramentas: Wrench,
  iluminacao: Lightbulb,
  hidraulica: Droplets,
  pisos: Grid3X3,
  tintas: Paintbrush,
  construcao: Boxes,
};

export function Header() {
  const { cartItemCount, favoriteIds, notify } = useShop();
  const { content } = useSite();
  const { categories, brand } = content;
  const contactUrl = buildContactWhatsAppUrl(content.whatsapp);
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useBodyScrollLock(mobileMenuOpen);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  function closeMenu() {
    setMobileMenuOpen(false);
  }

  function handleAccountClick() {
    notify(
      'Área do cliente em breve',
      'Em breve você poderá acompanhar seus pedidos por aqui.',
    );
  }

  return (
    <header className={styles.header}>
      <div className={styles.main}>
        <div className={`${styles.mainContent} container`}>
          <button
            type="button"
            className={styles.menuTrigger}
            aria-label="Abrir menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={22} strokeWidth={1.8} />
          </button>

          <Link
            to="/"
            className={styles.brandLink}
            aria-label={`${brand.name} — página inicial`}
          >
            <BrandLogo compact />
          </Link>

          <div className={styles.searchWrapper}>
            <SearchBar />
          </div>

          <div className={styles.actions}>
            <Link
              to="/catalogo?favoritos=true"
              className={styles.iconAction}
              aria-label={`Favoritos${favoriteIds.length ? `, ${favoriteIds.length} itens` : ''}`}
              title="Favoritos"
            >
              <span className={styles.actionIcon}>
                <Heart size={20} strokeWidth={1.65} />
                {favoriteIds.length > 0 && (
                  <span className={styles.count}>{favoriteIds.length}</span>
                )}
              </span>
            </Link>

            <Link
              to="/carrinho"
              className={styles.cartAction}
              aria-label={`Carrinho${cartItemCount ? `, ${cartItemCount} itens` : ', vazio'}`}
              title="Carrinho"
            >
              <span className={styles.cartIcon}>
                <ShoppingBag size={20} strokeWidth={1.7} />
                {cartItemCount > 0 && (
                  <span className={styles.cartCount}>{cartItemCount}</span>
                )}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className={styles.mobileMenuLayer}>
          <button
            type="button"
            className={styles.mobileOverlay}
            aria-label="Fechar menu"
            onClick={closeMenu}
          />
          <aside
            id="mobile-menu"
            className={styles.mobileMenu}
            role="dialog"
            aria-modal="true"
            aria-label="Menu principal"
          >
            <div className={styles.mobileMenuHeader}>
              <Link to="/" onClick={closeMenu} aria-label={`${brand.name} — início`}>
                <BrandLogo compact />
              </Link>
              <button
                ref={closeButtonRef}
                type="button"
                className={styles.mobileClose}
                aria-label="Fechar menu"
                onClick={closeMenu}
              >
                <X size={21} strokeWidth={1.9} />
              </button>
            </div>

            <div className={styles.mobileMenuBody}>
              <div className={styles.mobileSection}>
                <span className={styles.mobileLabel}>Departamentos</span>
                <nav aria-label="Categorias no menu">
                  <ul className={styles.mobileNavList}>
                    {categories.map((category) => {
                      const Icon = categoryIcons[category.id] ?? Boxes;
                      return (
                        <li key={category.id}>
                          <Link
                            to={`/catalogo?categoria=${category.id}`}
                            onClick={closeMenu}
                          >
                            <span className={styles.mobileNavIcon}>
                              <Icon size={17} strokeWidth={1.7} />
                            </span>
                            <span>{category.name}</span>
                            <ChevronRight
                              className={styles.mobileChevron}
                              size={16}
                              strokeWidth={1.8}
                            />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              </div>

              <div className={styles.mobileSection}>
                <span className={styles.mobileLabel}>Sua conta</span>
                <ul className={styles.mobileUtilityList}>
                  <li>
                    <Link
                      to="/catalogo?ofertas=true"
                      onClick={closeMenu}
                      className={styles.mobileOfferLink}
                    >
                      <span className={styles.offerDot} />
                      Ofertas da semana
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/catalogo?favoritos=true"
                      onClick={closeMenu}
                    >
                      <Heart size={17} strokeWidth={1.7} />
                      Meus favoritos
                      {favoriteIds.length > 0 && (
                        <span className={styles.mobileBadge}>
                          {favoriteIds.length}
                        </span>
                      )}
                    </Link>
                  </li>
                  <li>
                    <button type="button" onClick={handleAccountClick}>
                      <UserRound size={17} strokeWidth={1.7} />
                      Minha conta
                    </button>
                  </li>
                  <li>
                    <Link to="/carrinho" onClick={closeMenu}>
                      <ShoppingBag size={17} strokeWidth={1.7} />
                      Meu carrinho
                      {cartItemCount > 0 && (
                        <span className={styles.mobileBadge}>
                          {cartItemCount}
                        </span>
                      )}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className={styles.helpCard}>
                <span className={styles.helpIcon}>
                  <Headset size={19} strokeWidth={1.7} />
                </span>
                <div>
                  <strong>Precisa de uma mãozinha?</strong>
                  <p>Fale com um especialista de segunda a sábado.</p>
                  <a
                    href={contactUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={closeMenu}
                  >
                    Falar agora
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
