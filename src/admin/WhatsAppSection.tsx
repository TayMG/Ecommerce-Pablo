import { AlertTriangle, ExternalLink, MessageCircle } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import type { WhatsAppSettings } from '../types/site';
import {
  buildCartWhatsAppMessage,
  buildContactWhatsAppUrl,
  buildProductWhatsAppMessage,
  buildWhatsAppUrl,
  normalizeWhatsAppPhone,
} from '../utils/whatsapp';
import { Field, SaveBar, SectionHeader } from './AdminFields';
import { useDraft } from './useDraft';
import styles from './Admin.module.css';

export function WhatsAppSection() {
  const { content, updateContent } = useSite();
  const { notify } = useShop();
  const { draft, setDraft, dirty, reset } = useDraft<WhatsAppSettings>(
    content.whatsapp,
  );

  const digits = normalizeWhatsAppPhone(draft.phone);
  const phoneValid = digits.length >= 10 && digits.length <= 15;

  const sampleProduct = content.products[0];
  const sampleLines = content.products.slice(0, 2).map((product) => ({
    product,
    quantity: 1,
    lineTotal: product.price,
  }));
  const sampleSubtotal = sampleLines.reduce(
    (sum, line) => sum + line.lineTotal,
    0,
  );
  const sampleShipping =
    sampleSubtotal === 0 ||
    content.store.freeShippingThreshold === 0 ||
    sampleSubtotal >= content.store.freeShippingThreshold
      ? 0
      : content.store.shippingCost;
  const sampleTotal = sampleSubtotal + sampleShipping;

  const productPreview = sampleProduct
    ? buildProductWhatsAppMessage(draft, sampleProduct, 1)
    : 'Cadastre um produto para visualizar a mensagem.';
  const cartPreview = buildCartWhatsAppMessage({
    whatsapp: draft,
    store: content.store,
    lines: sampleLines,
    subtotal: sampleSubtotal,
    discount: 0,
    couponApplied: false,
    shipping: sampleShipping,
    total: sampleTotal,
  });

  function update<K extends keyof WhatsAppSettings>(
    key: K,
    value: WhatsAppSettings[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function save() {
    if (!phoneValid) {
      notify(
        'Confira o número do WhatsApp',
        'Use DDI + DDD + número, apenas dígitos. Ex.: 5571992317872.',
      );
      return;
    }
    updateContent((current) => ({ ...current, whatsapp: draft }));
    notify(
      'WhatsApp atualizado',
      'O número e as mensagens já estão valendo no site.',
    );
  }

  const testUrl = phoneValid
    ? buildWhatsAppUrl(draft.phone, draft.contactMessage)
    : buildContactWhatsAppUrl({ ...draft, phone: content.whatsapp.phone });

  return (
    <>
      <SectionHeader
        title="WhatsApp e mensagens"
        description="O número cadastrado aqui é o destino de todos os botões de compra do site. Edite também as mensagens que chegam prontas na conversa."
        actions={
          <a
            className={`${styles.button} ${styles.buttonGhost}`}
            href={testUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={15} strokeWidth={1.9} />
            Abrir conversa de teste
          </a>
        }
      />

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <MessageCircle size={16} strokeWidth={1.8} />
          Número que recebe os pedidos
        </div>
        <p className={styles.cardDescription}>
          Informe apenas números, com código do país (55) + DDD + número. O site
          monta o link wa.me automaticamente.
        </p>

        {!phoneValid && (
          <div className={styles.warningBox}>
            <AlertTriangle size={16} strokeWidth={2} />
            Número inválido. Use entre 10 e 15 dígitos, por exemplo:
            5571992317872.
          </div>
        )}

        <div className={styles.grid2}>
          <Field
            label="Número do WhatsApp (somente dígitos)"
            hint={`Link gerado: https://wa.me/${digits || '...'}`}
          >
            <input
              className={styles.input}
              inputMode="numeric"
              value={draft.phone}
              placeholder="5571992317872"
              onChange={(event) =>
                update('phone', event.target.value.replace(/\D/g, '').slice(0, 15))
              }
            />
          </Field>

          <Field
            label="Como o número aparece no site"
            hint="Texto exibido no rodapé e nas mensagens de contato."
          >
            <input
              className={styles.input}
              value={draft.display}
              placeholder="+55 (71) 99231-7872"
              onChange={(event) => update('display', event.target.value)}
            />
          </Field>

          <Field
            label="Mensagem do botão de contato (rodapé e menu)"
            className={styles.spanFull}
            hint="Mensagem inicial quando o cliente clica nos links gerais de atendimento."
          >
            <textarea
              className={styles.input}
              value={draft.contactMessage}
              onChange={(event) => update('contactMessage', event.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>Botões e mensagens de compra</div>
        <p className={styles.cardDescription}>
          Use <strong>*asteriscos*</strong> para deixar um trecho em negrito no
          WhatsApp e <strong>_underline_</strong> para itálico.
        </p>
        <div className={styles.grid2}>
          <Field label="Texto do botão no carrinho">
            <input
              className={styles.input}
              value={draft.cartButtonLabel}
              onChange={(event) => update('cartButtonLabel', event.target.value)}
            />
          </Field>

          <Field label="Texto do botão na página do produto">
            <input
              className={styles.input}
              value={draft.productButtonLabel}
              onChange={(event) =>
                update('productButtonLabel', event.target.value)
              }
            />
          </Field>

          <Field
            label="Mensagem do carrinho — abertura"
            hint="Primeira linha da mensagem enviada com os itens do carrinho."
          >
            <textarea
              className={styles.input}
              value={draft.cartIntro}
              onChange={(event) => update('cartIntro', event.target.value)}
            />
          </Field>

          <Field
            label="Mensagem do carrinho — encerramento"
            hint="Última linha da mensagem do carrinho."
          >
            <textarea
              className={styles.input}
              value={draft.cartOutro}
              onChange={(event) => update('cartOutro', event.target.value)}
            />
          </Field>

          <Field
            label="Mensagem do produto — abertura"
            hint="Primeira linha da mensagem de compra direta de um produto."
          >
            <textarea
              className={styles.input}
              value={draft.productIntro}
              onChange={(event) => update('productIntro', event.target.value)}
            />
          </Field>

          <Field
            label="Mensagem do produto — encerramento"
            hint="Última linha da mensagem do produto."
          >
            <textarea
              className={styles.input}
              value={draft.productOutro}
              onChange={(event) => update('productOutro', event.target.value)}
            />
          </Field>

          <Field label="Observação abaixo do botão do carrinho">
            <input
              className={styles.input}
              value={draft.cartNote}
              onChange={(event) => update('cartNote', event.target.value)}
            />
          </Field>

          <Field label="Observação abaixo do botão do produto">
            <input
              className={styles.input}
              value={draft.productNote}
              onChange={(event) => update('productNote', event.target.value)}
            />
          </Field>
        </div>

        <p className={styles.cardDescription} style={{ marginTop: 18 }}>
          Os itens, quantidades, subtotal, cupom, frete estimado e total são
          adicionados automaticamente a cada pedido.
        </p>

        <div className={styles.grid2}>
          <div className={styles.waPreview}>
            <span className={styles.waPreviewLabel}>
              <MessageCircle size={13} strokeWidth={1.9} />
              Prévia — pedido do carrinho
            </span>
            <div className={styles.waBubble}>
              {cartPreview}
              <small>enviado para {draft.display || digits}</small>
            </div>
          </div>

          <div className={styles.waPreview}>
            <span className={styles.waPreviewLabel}>
              <MessageCircle size={13} strokeWidth={1.9} />
              Prévia — produto direto
            </span>
            <div className={styles.waBubble}>
              {productPreview}
              <small>enviado para {draft.display || digits}</small>
            </div>
          </div>
        </div>
      </section>

      <SaveBar dirty={dirty} onSave={save} onDiscard={reset} />
    </>
  );
}
