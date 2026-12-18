import { BadgePercent, CreditCard, Truck } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import type { StoreSettings } from '../types/site';
import { formatBRL, formatInstallment } from '../utils/format';
import { Field, SaveBar, SectionHeader } from './AdminFields';
import { useDraft } from './useDraft';
import styles from './Admin.module.css';

function toNumber(value: string): number {
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function StoreSection() {
  const { content, updateContent } = useSite();
  const { notify } = useShop();
  const { draft, setDraft, dirty, reset } = useDraft<StoreSettings>(content.store);

  function update<K extends keyof StoreSettings>(
    key: K,
    value: StoreSettings[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function save() {
    const sanitized: StoreSettings = {
      ...draft,
      couponCode: draft.couponCode.trim().toUpperCase(),
      couponPercent: Math.min(100, Math.max(0, draft.couponPercent)),
      freeShippingThreshold: Math.max(0, draft.freeShippingThreshold),
      shippingCost: Math.max(0, draft.shippingCost),
      installmentThreshold: Math.max(0, draft.installmentThreshold),
      installmentsHigh: Math.min(36, Math.max(1, Math.round(draft.installmentsHigh))),
      installmentsLow: Math.min(36, Math.max(1, Math.round(draft.installmentsLow))),
    };
    updateContent((current) => ({ ...current, store: sanitized }));
    notify('Regras da loja atualizadas', 'Cupom, frete e parcelamento já valem no site.');
  }

  const sampleTotal = 500;

  return (
    <>
      <SectionHeader
        title="Loja, cupom e frete"
        description="Regras de vitrine usadas no carrinho e na página do produto. O pagamento e o frete final continuam sendo combinados pelo WhatsApp."
      />

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <BadgePercent size={16} strokeWidth={1.8} />
          Cupom de desconto
        </div>
        <p className={styles.cardDescription}>
          O cupom dá desconto percentual sobre o subtotal do carrinho. Deixe o
          código em branco para desativar.
        </p>
        <div className={styles.grid3}>
          <Field
            label="Código do cupom"
            hint="O cliente digita sem diferenciar letras maiúsculas de minúsculas."
          >
            <input
              className={styles.input}
              value={draft.couponCode}
              placeholder="OBRA10"
              onChange={(event) => update('couponCode', event.target.value)}
            />
          </Field>
          <Field label="Desconto (%)">
            <input
              className={styles.input}
              type="number"
              min={0}
              max={100}
              step={1}
              value={draft.couponPercent}
              onChange={(event) =>
                update('couponPercent', toNumber(event.target.value))
              }
            />
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <Truck size={16} strokeWidth={1.8} />
          Frete estimado
        </div>
        <p className={styles.cardDescription}>
          Valores usados no resumo do carrinho e na simulação de frete da página
          do produto.
        </p>
        <div className={styles.grid2}>
          <Field
            label="Frete grátis a partir de (R$)"
            hint="Use 0 para oferecer frete grátis sempre."
          >
            <input
              className={styles.input}
              type="number"
              min={0}
              step={10}
              value={draft.freeShippingThreshold}
              onChange={(event) =>
                update('freeShippingThreshold', toNumber(event.target.value))
              }
            />
          </Field>
          <Field label="Valor do frete padrão (R$)">
            <input
              className={styles.input}
              type="number"
              min={0}
              step={1}
              value={draft.shippingCost}
              onChange={(event) =>
                update('shippingCost', toNumber(event.target.value))
              }
            />
          </Field>
          <Field label="Prazo de entrega exibido">
            <input
              className={styles.input}
              value={draft.shippingDays}
              placeholder="3 a 6 dias úteis"
              onChange={(event) => update('shippingDays', event.target.value)}
            />
          </Field>
          <Field label="Prazo de retirada na loja">
            <input
              className={styles.input}
              value={draft.pickupTime}
              placeholder="Disponível em 2 horas"
              onChange={(event) => update('pickupTime', event.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <CreditCard size={16} strokeWidth={1.8} />
          Parcelamento exibido
        </div>
        <p className={styles.cardDescription}>
          O número de parcelas é só uma estimativa visual; o parcelamento real
          é combinado no atendimento.
        </p>
        <div className={styles.grid3}>
          <Field
            label="A partir de qual total (R$)"
            hint="Compra igual ou acima desse valor usa o parcelamento maior."
          >
            <input
              className={styles.input}
              type="number"
              min={0}
              step={10}
              value={draft.installmentThreshold}
              onChange={(event) =>
                update('installmentThreshold', toNumber(event.target.value))
              }
            />
          </Field>
          <Field label="Parcelas acima do valor">
            <input
              className={styles.input}
              type="number"
              min={1}
              max={36}
              step={1}
              value={draft.installmentsHigh}
              onChange={(event) =>
                update('installmentsHigh', toNumber(event.target.value))
              }
            />
          </Field>
          <Field label="Parcelas abaixo do valor">
            <input
              className={styles.input}
              type="number"
              min={1}
              max={36}
              step={1}
              value={draft.installmentsLow}
              onChange={(event) =>
                update('installmentsLow', toNumber(event.target.value))
              }
            />
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>Prévia das regras</div>
        <div className={styles.previewLine}>
          <span>Cupom</span>
          <strong>
            {draft.couponCode.trim()
              ? `${draft.couponCode.trim().toUpperCase()} — ${draft.couponPercent}% de desconto`
              : 'Sem cupom ativo'}
          </strong>
        </div>
        <div className={styles.previewLine}>
          <span>Frete</span>
          <strong>
            {draft.freeShippingThreshold > 0
              ? `Grátis a partir de ${formatBRL(draft.freeShippingThreshold)}; abaixo disso, ${formatBRL(draft.shippingCost)}`
              : 'Grátis para qualquer pedido'}
          </strong>
        </div>
        <div className={styles.previewLine}>
          <span>Parcelamento em uma compra de {formatBRL(sampleTotal)}</span>
          <strong>
            {formatInstallment(
              sampleTotal,
              sampleTotal >= draft.installmentThreshold
                ? Math.max(1, Math.round(draft.installmentsHigh))
                : Math.max(1, Math.round(draft.installmentsLow)),
            )}
          </strong>
        </div>
      </section>

      <SaveBar dirty={dirty} onSave={save} onDiscard={reset} />
    </>
  );
}
