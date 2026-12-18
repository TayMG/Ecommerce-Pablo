import { Clock3, Link2, Plus, Trash2 } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import type { FooterSettings } from '../types/site';
import { Field, SaveBar, SectionHeader } from './AdminFields';
import { useDraft } from './useDraft';
import styles from './Admin.module.css';

export function FooterSection() {
  const { content, updateContent } = useSite();
  const { notify } = useShop();
  const { draft, setDraft, dirty, reset } = useDraft<FooterSettings>(
    content.footer,
  );

  function update<K extends keyof FooterSettings>(
    key: K,
    value: FooterSettings[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updatePayment(index: number, value: string) {
    setDraft((current) => ({
      ...current,
      payments: current.payments.map((item, itemIndex) =>
        itemIndex === index ? value : item,
      ),
    }));
  }

  function addPayment() {
    setDraft((current) => ({
      ...current,
      payments: [...current.payments, 'Nova forma'],
    }));
  }

  function removePayment(index: number) {
    setDraft((current) => ({
      ...current,
      payments: current.payments.filter(
        (_item, itemIndex) => itemIndex !== index,
      ),
    }));
  }

  function save() {
    const sanitized: FooterSettings = {
      ...draft,
      payments: draft.payments
        .map((payment) => payment.trim())
        .filter(Boolean),
    };
    updateContent((current) => ({ ...current, footer: sanitized }));
    notify('Rodapé atualizado', 'As mudanças já estão no site.');
  }

  return (
    <>
      <SectionHeader
        title="Rodapé"
        description="Títulos das colunas de links, mensagem de atendimento, direitos autorais e selos de pagamento. Endereço, e-mail e redes sociais ficam em Marca e contatos."
      />

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <Link2 size={16} strokeWidth={1.8} />
          Colunas de links
        </div>
        <p className={styles.cardDescription}>
          Os títulos das colunas de navegação do rodapé. Os links de categorias
          são atualizados automaticamente.
        </p>
        <div className={styles.grid3}>
          <Field label="Título da coluna de compras">
            <input
              className={styles.input}
              value={draft.buyColumnTitle}
              onChange={(event) => update('buyColumnTitle', event.target.value)}
            />
          </Field>
          <Field label="Título da coluna institucional">
            <input
              className={styles.input}
              value={draft.institutionalTitle}
              onChange={(event) =>
                update('institutionalTitle', event.target.value)
              }
            />
          </Field>
          <Field label="Título da coluna de atendimento">
            <input
              className={styles.input}
              value={draft.serviceColumnTitle}
              onChange={(event) =>
                update('serviceColumnTitle', event.target.value)
              }
            />
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <Clock3 size={16} strokeWidth={1.8} />
          Atendimento e direitos autorais
        </div>
        <p className={styles.cardDescription}>
          A mensagem de atendimento aparece em destaque no rodapé.
        </p>
        <div className={styles.grid2}>
          <Field label="Título do atendimento">
            <input
              className={styles.input}
              value={draft.serviceTitle}
              onChange={(event) => update('serviceTitle', event.target.value)}
            />
          </Field>
          <Field label="Texto do atendimento">
            <input
              className={styles.input}
              value={draft.serviceText}
              onChange={(event) => update('serviceText', event.target.value)}
            />
          </Field>
          <Field
            label="Direitos autorais"
            className={styles.spanFull}
            hint="Use {ano} para inserir o ano atual automaticamente."
          >
            <input
              className={styles.input}
              value={draft.copyright}
              onChange={(event) => update('copyright', event.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>Selos de pagamento</div>
        <p className={styles.cardDescription}>
          Pequenas etiquetas exibidas no canto inferior direito do rodapé.
        </p>
        <div className={styles.inlineList}>
          {draft.payments.map((payment, index) => (
            <div className={styles.inlineRow} key={`${index}-${payment}`}>
              <input
                className={styles.input}
                value={payment}
                onChange={(event) => updatePayment(index, event.target.value)}
              />
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Remover selo ${payment}`}
                onClick={() => removePayment(index)}
              >
                <Trash2 size={15} strokeWidth={1.9} />
              </button>
            </div>
          ))}
        </div>
        <button type="button" className={styles.addButton} onClick={addPayment}>
          <Plus size={15} strokeWidth={2.1} />
          Adicionar selo
        </button>
      </section>

      <SaveBar dirty={dirty} onSave={save} onDiscard={reset} />
    </>
  );
}
