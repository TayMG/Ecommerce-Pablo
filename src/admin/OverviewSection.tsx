import {
  ArrowUpRight,
  BadgePercent,
  FolderTree,
  Home,
  Info,
  MessageCircle,
  Package,
  Settings2,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { formatBRL } from '../utils/format';
import { buildContactWhatsAppUrl } from '../utils/whatsapp';
import { SectionHeader } from './AdminFields';
import styles from './Admin.module.css';

const quickLinks = [
  {
    tab: 'produtos',
    title: 'Produtos',
    description:
      'Cadastre novos produtos, altere preços, fotos, descrições, ofertas e destaques.',
    Icon: Package,
  },
  {
    tab: 'categorias',
    title: 'Categorias',
    description:
      'Crie, renomeie ou remova departamentos e escolha as imagens de cada um.',
    Icon: FolderTree,
  },
  {
    tab: 'whatsapp',
    title: 'WhatsApp e mensagens',
    description:
      'Troque o número que recebe os pedidos e edite as mensagens enviadas.',
    Icon: MessageCircle,
  },
  {
    tab: 'home',
    title: 'Página inicial',
    description:
      'Edite o banner principal, os benefícios, a vitrine de categorias e a newsletter.',
    Icon: Home,
  },
  {
    tab: 'loja',
    title: 'Loja, cupom e frete',
    description:
      'Configure cupom de desconto, valor do frete, frete grátis e parcelamento.',
    Icon: Truck,
  },
  {
    tab: 'marca',
    title: 'Marca, contatos e rodapé',
    description:
      'Ajuste o nome da marca, endereço, e-mail, horário e textos do rodapé.',
    Icon: Store,
  },
];

export function OverviewSection() {
  const { content } = useSite();
  const { categories, products, store, whatsapp } = content;
  const contactUrl = buildContactWhatsAppUrl(whatsapp);

  return (
    <>
      <SectionHeader
        title="Visão geral"
        description="Este é o centro de controle do site. Tudo o que você editar aqui aparece imediatamente na loja, sem precisar mexer em código."
      />

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statIcon}>
            <Package size={17} strokeWidth={1.8} />
          </span>
          <strong>{products.length}</strong>
          <span>produtos no catálogo</span>
          <small>
            {products.filter((product) => product.oldPrice).length} em oferta ·{' '}
            {products.filter((product) => product.bestseller).length} mais
            vendidos
          </small>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>
            <FolderTree size={17} strokeWidth={1.8} />
          </span>
          <strong>{categories.length}</strong>
          <span>categorias ativas</span>
          <small>{categories.map((category) => category.shortName).join(' · ')}</small>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>
            <MessageCircle size={17} strokeWidth={1.8} />
          </span>
          <strong>{whatsapp.display || 'Não configurado'}</strong>
          <span>WhatsApp que recebe os pedidos</span>
          <small>Número configurado em WhatsApp e mensagens.</small>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>
            <BadgePercent size={17} strokeWidth={1.8} />
          </span>
          <strong>
            {store.freeShippingThreshold > 0
              ? formatBRL(store.freeShippingThreshold)
              : 'Sempre grátis'}
          </strong>
          <span>a partir de quanto o frete é grátis</span>
          <small>
            Cupom {store.couponCode || 'desativado'}
            {store.couponCode ? ` · ${store.couponPercent}% de desconto` : ''}
          </small>
        </div>
      </div>

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <Settings2 size={16} strokeWidth={1.8} />
          O que você quer editar?
        </div>
        <p className={styles.cardDescription}>
          Escolha uma área para começar. Você pode voltar aqui sempre que
          quiser.
        </p>
        <div className={styles.quickGrid}>
          {quickLinks.map(({ tab, title, description, Icon }) => (
            <Link
              key={tab}
              className={styles.quickCard}
              to={`/admin?aba=${tab}`}
            >
              <strong>
                <Icon size={15} strokeWidth={1.9} />
                {title}
                <ArrowUpRight size={14} strokeWidth={2} />
              </strong>
              <span>{description}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <ShieldCheck size={16} strokeWidth={1.8} />
          Como o painel funciona
        </div>
        <p className={styles.cardDescription}>
          Informações importantes antes de começar a configurar o site.
        </p>
        <ul className={styles.infoList}>
          <li>
            <Info size={14} strokeWidth={1.9} />
            As alterações são salvas no servidor (banco de dados PostgreSQL) e
            aparecem na hora no site para todos os visitantes, sem recarregar a
            página.
          </li>
          <li>
            <Info size={14} strokeWidth={1.9} />
            Para guardar uma cópia ou transferir o conteúdo para outro
            servidor, use Exportar backup em Segurança e backup.
          </li>
          <li>
            <Info size={14} strokeWidth={1.9} />
            A senha do painel é validada pelo servidor e fica protegida por
            criptografia. Troque a senha inicial em Segurança e backup.
          </li>
        </ul>
        <div className={styles.backupRow}>
          <a
            className={`${styles.button} ${styles.buttonGhost}`}
            href={contactUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={15} strokeWidth={1.9} />
            Testar conversa no WhatsApp
          </a>
          <Link
            className={`${styles.button} ${styles.buttonGhost}`}
            to="/admin?aba=seguranca"
          >
            <ShieldCheck size={15} strokeWidth={1.9} />
            Segurança e backup
          </Link>
        </div>
      </section>
    </>
  );
}
