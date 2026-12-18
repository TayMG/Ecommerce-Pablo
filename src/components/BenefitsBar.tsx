import {
  CreditCard,
  MessageCircle,
  PackageCheck,
  RefreshCcw,
  ShieldCheck,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import type { BenefitIcon } from '../types/site';
import styles from './BenefitsBar.module.css';

const benefitIcons: Record<BenefitIcon, LucideIcon> = {
  truck: Truck,
  package: PackageCheck,
  refresh: RefreshCcw,
  card: CreditCard,
  whatsapp: MessageCircle,
  shield: ShieldCheck,
};

export const benefitIconOptions: Array<{ value: BenefitIcon; label: string }> = [
  { value: 'truck', label: 'Caminhão (entrega)' },
  { value: 'package', label: 'Pacote (frete/retirada)' },
  { value: 'refresh', label: 'Troca / devolução' },
  { value: 'card', label: 'Cartão / parcelamento' },
  { value: 'whatsapp', label: 'WhatsApp / atendimento' },
  { value: 'shield', label: 'Escudo / garantia' },
];

export function BenefitsBar() {
  const { content } = useSite();
  const { benefits } = content;

  if (!benefits.enabled || benefits.items.length === 0) return null;

  return (
    <section className={styles.section} aria-label="Benefícios da loja">
      <div className={`${styles.grid} container`}>
        {benefits.items.map((benefit) => {
          const Icon = benefitIcons[benefit.icon] ?? benefitIcons.shield;
          return (
            <div className={styles.benefit} key={benefit.id}>
              <span className={styles.icon}>
                <Icon size={19} strokeWidth={1.7} />
              </span>
              <div>
                <strong>{benefit.title}</strong>
                <p>{benefit.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
