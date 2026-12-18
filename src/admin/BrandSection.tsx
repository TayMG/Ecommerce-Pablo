import {
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Store,
  Youtube,
} from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import type { BrandSettings, ContactSettings } from '../types/site';
import { Field, SaveBar, SectionHeader } from './AdminFields';
import { useDraft } from './useDraft';
import styles from './Admin.module.css';

export function BrandSection() {
  const { content, updateContent } = useSite();
  const { notify } = useShop();
  const brand = useDraft<BrandSettings>(content.brand);
  const contact = useDraft<ContactSettings>(content.contact);
  const dirty = brand.dirty || contact.dirty;

  function save() {
    updateContent((current) => ({
      ...current,
      brand: brand.draft,
      contact: contact.draft,
    }));
    notify('Marca e contatos atualizados', 'As mudanças já estão no site.');
  }

  function discard() {
    brand.reset();
    contact.reset();
  }

  return (
    <>
      <SectionHeader
        title="Marca e contatos"
        description="Defina como a marca aparece no site, o texto de apresentação e todas as informações de contato exibidas no rodapé."
      />

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <Store size={16} strokeWidth={1.8} />
          Identidade da marca
        </div>
        <p className={styles.cardDescription}>
          O logotipo é formado por duas palavras ao lado do símbolo. O nome
          completo aparece no título das páginas e nos textos.
        </p>
        <div className={styles.grid2}>
          <Field
            label="Nome da marca"
            hint="Usado no título das abas do navegador e em textos do site."
          >
            <input
              className={styles.input}
              value={brand.draft.name}
              onChange={(event) =>
                brand.setDraft((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
            />
          </Field>

          <div className={styles.grid2}>
            <Field label="Logotipo — primeira parte">
              <input
                className={styles.input}
                value={brand.draft.logoLeft}
                onChange={(event) =>
                  brand.setDraft((current) => ({
                    ...current,
                    logoLeft: event.target.value,
                  }))
                }
              />
            </Field>
            <Field label="Logotipo — segunda parte">
              <input
                className={styles.input}
                value={brand.draft.logoRight}
                onChange={(event) =>
                  brand.setDraft((current) => ({
                    ...current,
                    logoRight: event.target.value,
                  }))
                }
              />
            </Field>
          </div>

          <Field
            label="Texto de apresentação (rodapé)"
            className={styles.spanFull}
            hint="Aparece abaixo do logotipo no rodapé do site."
          >
            <textarea
              className={styles.input}
              value={brand.draft.description}
              onChange={(event) =>
                brand.setDraft((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
            />
          </Field>

          <Field
            label="Descrição para buscadores (SEO)"
            className={styles.spanFull}
            hint="Usada na meta description da página inicial."
          >
            <textarea
              className={styles.input}
              value={brand.draft.metaDescription}
              onChange={(event) =>
                brand.setDraft((current) => ({
                  ...current,
                  metaDescription: event.target.value,
                }))
              }
            />
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <MapPin size={16} strokeWidth={1.8} />
          Contatos e atendimento
        </div>
        <p className={styles.cardDescription}>
          Essas informações aparecem no rodapé. O WhatsApp é configurado na
          seção “WhatsApp e mensagens”.
        </p>
        <div className={styles.grid2}>
          <Field label="Endereço" className={styles.spanFull}>
            <input
              className={styles.input}
              value={contact.draft.address}
              onChange={(event) =>
                contact.setDraft((current) => ({
                  ...current,
                  address: event.target.value,
                }))
              }
            />
          </Field>

          <Field label="E-mail de contato">
            <span className={styles.inlineRow}>
              <Mail size={16} strokeWidth={1.8} />
              <input
                className={styles.input}
                type="email"
                value={contact.draft.email}
                onChange={(event) =>
                  contact.setDraft((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
              />
            </span>
          </Field>

          <div className={styles.grid2}>
            <Field label="Título do horário">
              <input
                className={styles.input}
                value={contact.draft.hoursTitle}
                onChange={(event) =>
                  contact.setDraft((current) => ({
                    ...current,
                    hoursTitle: event.target.value,
                  }))
                }
              />
            </Field>
            <Field label="Complemento do horário">
              <input
                className={styles.input}
                value={contact.draft.hoursText}
                onChange={(event) =>
                  contact.setDraft((current) => ({
                    ...current,
                    hoursText: event.target.value,
                  }))
                }
              />
            </Field>
          </div>

          <Field
            label="Instagram (link completo)"
            hint="Deixe em branco para mostrar o aviso de “em breve”."
          >
            <span className={styles.inlineRow}>
              <Instagram size={16} strokeWidth={1.8} />
              <input
                className={styles.input}
                type="url"
                placeholder="https://instagram.com/sua-loja"
                value={contact.draft.instagramUrl}
                onChange={(event) =>
                  contact.setDraft((current) => ({
                    ...current,
                    instagramUrl: event.target.value,
                  }))
                }
              />
            </span>
          </Field>

          <Field label="YouTube (link completo)">
            <span className={styles.inlineRow}>
              <Youtube size={16} strokeWidth={1.8} />
              <input
                className={styles.input}
                type="url"
                placeholder="https://youtube.com/@sua-loja"
                value={contact.draft.youtubeUrl}
                onChange={(event) =>
                  contact.setDraft((current) => ({
                    ...current,
                    youtubeUrl: event.target.value,
                  }))
                }
              />
            </span>
          </Field>

          <Field label="Facebook (link completo)">
            <span className={styles.inlineRow}>
              <Facebook size={16} strokeWidth={1.8} />
              <input
                className={styles.input}
                type="url"
                placeholder="https://facebook.com/sua-loja"
                value={contact.draft.facebookUrl}
                onChange={(event) =>
                  contact.setDraft((current) => ({
                    ...current,
                    facebookUrl: event.target.value,
                  }))
                }
              />
            </span>
          </Field>
        </div>
      </section>

      <SaveBar dirty={dirty} onSave={save} onDiscard={discard} />
    </>
  );
}
