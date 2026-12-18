import {
  Clock3,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Youtube,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { useShop } from '../context/ShopContext';
import { buildContactWhatsAppUrl } from '../utils/whatsapp';
import { BrandLogo } from './BrandLogo';
import styles from './Footer.module.css';

export function Footer() {
  const { notify } = useShop();
  const { content } = useSite();
  const { brand, contact, footer, whatsapp, categories } = content;
  const currentYear = new Date().getFullYear();
  const whatsappUrl = buildContactWhatsAppUrl(whatsapp);

  function showComingSoon(label: string) {
    notify(`${label} em breve`, 'Em breve esta página estará disponível por aqui.');
  }

  const socials = [
    {
      label: 'Instagram',
      url: contact.instagramUrl,
      Icon: Instagram,
    },
    {
      label: 'YouTube',
      url: contact.youtubeUrl,
      Icon: Youtube,
    },
    {
      label: 'Facebook',
      url: contact.facebookUrl,
      Icon: Facebook,
    },
  ];

  const copyright = footer.copyright.replace('{ano}', String(currentYear));

  return (
    <footer className={styles.footer}>
      <div className={`${styles.top} container`}>
        <div className={styles.brandColumn}>
          <Link to="/" aria-label={`${brand.name} — página inicial`}>
            <BrandLogo inverted />
          </Link>
          <p className={styles.brandDescription}>{brand.description}</p>

          <div className={styles.contactList}>
            {contact.address && (
              <span>
                <MapPin size={15} strokeWidth={1.7} />
                {contact.address}
              </span>
            )}
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={15} strokeWidth={1.7} />
              WhatsApp: {whatsapp.display}
            </a>
            {contact.email && (
              <a href={`mailto:${contact.email}`}>
                <Mail size={15} strokeWidth={1.7} />
                {contact.email}
              </a>
            )}
          </div>

          <div className={styles.socials} aria-label="Redes sociais">
            {socials.map(({ label, url, Icon }) =>
              url ? (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label} da ${brand.name}`}
                >
                  <Icon size={17} strokeWidth={1.7} />
                </a>
              ) : (
                <button
                  key={label}
                  type="button"
                  aria-label={`${label} da ${brand.name}`}
                  onClick={() => showComingSoon(label)}
                >
                  <Icon size={17} strokeWidth={1.7} />
                </button>
              ),
            )}
          </div>
        </div>

        <div className={styles.linksArea}>
          <div className={styles.linksGrid}>
            <div className={styles.linkColumn}>
              <h3>{footer.buyColumnTitle}</h3>
              <Link to="/catalogo">Todos os produtos</Link>
              <Link to="/catalogo?ofertas=true">Ofertas da semana</Link>
              {categories.slice(0, 3).map((category) => (
                <Link
                  key={category.id}
                  to={`/catalogo?categoria=${category.id}`}
                >
                  {category.name}
                </Link>
              ))}
            </div>

            <div className={styles.linkColumn}>
              <h3>{footer.institutionalTitle}</h3>
              <button
                type="button"
                onClick={() => showComingSoon(`Sobre a ${brand.name}`)}
              >
                Sobre a {brand.name}
              </button>
              <button
                type="button"
                onClick={() => showComingSoon('Nossas lojas')}
              >
                Nossas lojas
              </button>
              <button
                type="button"
                onClick={() => showComingSoon('Trabalhe conosco')}
              >
                Trabalhe conosco
              </button>
              <button
                type="button"
                onClick={() => showComingSoon('Sustentabilidade')}
              >
                Sustentabilidade
              </button>
            </div>

            <div className={styles.linkColumn}>
              <h3>{footer.serviceColumnTitle}</h3>
              <button
                type="button"
                onClick={() => showComingSoon('Central de ajuda')}
              >
                Central de ajuda
              </button>
              <button
                type="button"
                onClick={() => showComingSoon('Entregas e fretes')}
              >
                Entregas e fretes
              </button>
              <button
                type="button"
                onClick={() => showComingSoon('Trocas e devoluções')}
              >
                Trocas e devoluções
              </button>
              <button
                type="button"
                onClick={() => showComingSoon('Formas de pagamento')}
              >
                Formas de pagamento
              </button>
            </div>
          </div>

          <div className={styles.serviceNote}>
            <span className={styles.serviceIcon}>
              <Clock3 size={18} strokeWidth={1.7} />
            </span>
            <div>
              <strong>{footer.serviceTitle}</strong>
              <p>{footer.serviceText}</p>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.bottom}>
        <div className={`${styles.bottomContent} container`}>
          <p>{copyright}</p>

          <div className={styles.legalLinks}>
            <button
              type="button"
              onClick={() => showComingSoon('Termos de uso')}
            >
              Termos de uso
            </button>
            <button
              type="button"
              onClick={() => showComingSoon('Política de privacidade')}
            >
              Privacidade
            </button>
          </div>

          {footer.payments.length > 0 && (
            <div className={styles.payments} aria-label="Formas de pagamento">
              {footer.payments.map((payment) => (
                <span key={payment}>{payment}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
