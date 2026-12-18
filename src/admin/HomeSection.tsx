import { LayoutGrid, Mail, Plus, Sparkles, Trash2 } from 'lucide-react';
import { benefitIconOptions } from '../components/BenefitsBar';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import type {
  BenefitsSettings,
  BenefitIcon,
  CatalogSectionSettings,
  HeroSettings,
  NewsletterSettings,
} from '../types/site';
import {
  Field,
  ImageSourceField,
  SaveBar,
  SectionHeader,
  Toggle,
} from './AdminFields';
import { useDraft } from './useDraft';
import styles from './Admin.module.css';

export function HomeSection() {
  const { content, updateContent } = useSite();
  const { notify } = useShop();

  const hero = useDraft<HeroSettings>(content.hero);
  const benefits = useDraft<BenefitsSettings>(content.benefits);
  const home = useDraft<CatalogSectionSettings>(content.home);
  const newsletter = useDraft<NewsletterSettings>(content.newsletter);
  const dirty = hero.dirty || benefits.dirty || home.dirty || newsletter.dirty;

  function updateHero<K extends keyof HeroSettings>(
    key: K,
    value: HeroSettings[K],
  ) {
    hero.setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateHome<K extends keyof CatalogSectionSettings>(
    key: K,
    value: CatalogSectionSettings[K],
  ) {
    home.setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateNewsletter<K extends keyof NewsletterSettings>(
    key: K,
    value: NewsletterSettings[K],
  ) {
    newsletter.setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateBenefit(id: string, patch: Partial<BenefitsSettings['items'][number]>) {
    benefits.setDraft((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }

  function addBenefit() {
    benefits.setDraft((current) => ({
      ...current,
      items: [
        ...current.items,
        {
          id: `beneficio-${Date.now()}`,
          icon: 'shield',
          title: 'Novo benefício',
          description: 'Descreva aqui o benefício.',
        },
      ],
    }));
  }

  function removeBenefit(id: string) {
    benefits.setDraft((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== id),
    }));
  }

  function save() {
    updateContent((current) => ({
      ...current,
      hero: hero.draft,
      benefits: benefits.draft,
      home: home.draft,
      newsletter: newsletter.draft,
    }));
    notify(
      'Página inicial atualizada',
      'As mudanças já estão visíveis no site.',
    );
  }

  function discard() {
    hero.reset();
    benefits.reset();
    home.reset();
    newsletter.reset();
  }

  return (
    <>
      <SectionHeader
        title="Página inicial"
        description="Edite o banner principal, a faixa de benefícios, a vitrine de categorias, os textos do catálogo e a newsletter."
      />

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <Sparkles size={16} strokeWidth={1.8} />
          Banner principal (hero)
        </div>
        <p className={styles.cardDescription}>
          É a primeira coisa que o cliente vê ao abrir o site.
        </p>

        <div className={styles.toggleStack}>
          <Toggle
            label="Exibir banner na página inicial"
            hint="Desative para abrir o site direto para o catálogo."
            checked={hero.draft.enabled}
            onChange={(checked) => updateHero('enabled', checked)}
          />
        </div>

        <div className={`${styles.grid2}`} style={{ marginTop: 16 }}>
          <Field
            label="Chamada superior (eyebrow)"
            className={styles.spanFull}
          >
            <input
              className={styles.input}
              value={hero.draft.eyebrow}
              onChange={(event) => updateHero('eyebrow', event.target.value)}
            />
          </Field>

          <Field label="Título — primeira linha">
            <input
              className={styles.input}
              value={hero.draft.titleLine1}
              onChange={(event) =>
                updateHero('titleLine1', event.target.value)
              }
            />
          </Field>

          <Field label="Título — trecho em destaque (itálico)">
            <input
              className={styles.input}
              value={hero.draft.titleItalic}
              onChange={(event) =>
                updateHero('titleItalic', event.target.value)
              }
            />
          </Field>

          <Field label="Texto de apoio" className={styles.spanFull}>
            <textarea
              className={styles.input}
              value={hero.draft.description}
              onChange={(event) =>
                updateHero('description', event.target.value)
              }
            />
          </Field>

          <Field label="Botão principal — texto">
            <input
              className={styles.input}
              value={hero.draft.primaryLabel}
              onChange={(event) =>
                updateHero('primaryLabel', event.target.value)
              }
            />
          </Field>

          <Field
            label="Botão principal — link"
            hint="Ex.: /catalogo, /catalogo?ofertas=true ou /catalogo?categoria=pisos"
          >
            <input
              className={styles.input}
              value={hero.draft.primaryTo}
              onChange={(event) => updateHero('primaryTo', event.target.value)}
            />
          </Field>

          <Field label="Botão secundário — texto">
            <input
              className={styles.input}
              value={hero.draft.secondaryLabel}
              onChange={(event) =>
                updateHero('secondaryLabel', event.target.value)
              }
            />
          </Field>

          <Field label="Botão secundário — link">
            <input
              className={styles.input}
              value={hero.draft.secondaryTo}
              onChange={(event) =>
                updateHero('secondaryTo', event.target.value)
              }
            />
          </Field>

          <Field label="Nota da avaliação (ex.: 4,9)">
            <input
              className={styles.input}
              value={hero.draft.ratingValue}
              onChange={(event) =>
                updateHero('ratingValue', event.target.value)
              }
            />
          </Field>

          <Field label="Texto ao lado da avaliação">
            <input
              className={styles.input}
              value={hero.draft.ratingText}
              onChange={(event) => updateHero('ratingText', event.target.value)}
            />
          </Field>

          <Field label="Texto de entrega" className={styles.spanFull}>
            <input
              className={styles.input}
              value={hero.draft.deliveryText}
              onChange={(event) =>
                updateHero('deliveryText', event.target.value)
              }
            />
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>Imagem e selo do banner</div>
        <p className={styles.cardDescription}>
          Escolha uma imagem do projeto ou use o link de uma foto própria.
        </p>
        <ImageSourceField
          label="Imagem do banner"
          value={hero.draft.image}
          onChange={(value) => updateHero('image', value)}
        />

        <div className={styles.grid2} style={{ marginTop: 16 }}>
          <Field label="Texto alternativo da imagem (acessibilidade)">
            <input
              className={styles.input}
              value={hero.draft.imageAlt}
              onChange={(event) => updateHero('imageAlt', event.target.value)}
            />
          </Field>

          <div className={styles.grid3}>
            <Field label="Selo — acima">
              <input
                className={styles.input}
                value={hero.draft.stampTop}
                onChange={(event) => updateHero('stampTop', event.target.value)}
              />
            </Field>
            <Field label="Selo — destaque">
              <input
                className={styles.input}
                value={hero.draft.stampValue}
                onChange={(event) =>
                  updateHero('stampValue', event.target.value)
                }
              />
            </Field>
            <Field label="Selo — abaixo">
              <input
                className={styles.input}
                value={hero.draft.stampBottom}
                onChange={(event) =>
                  updateHero('stampBottom', event.target.value)
                }
              />
            </Field>
          </div>

          <Field label="Projeto em destaque — chamada">
            <input
              className={styles.input}
              value={hero.draft.projectEyebrow}
              onChange={(event) =>
                updateHero('projectEyebrow', event.target.value)
              }
            />
          </Field>

          <Field label="Projeto em destaque — título">
            <input
              className={styles.input}
              value={hero.draft.projectTitle}
              onChange={(event) =>
                updateHero('projectTitle', event.target.value)
              }
            />
          </Field>

          <Field label="Projeto em destaque — descrição">
            <input
              className={styles.input}
              value={hero.draft.projectDescription}
              onChange={(event) =>
                updateHero('projectDescription', event.target.value)
              }
            />
          </Field>

          <Field
            label="Projeto em destaque — link"
            hint="Deixe o título vazio para esconder o cartão."
          >
            <input
              className={styles.input}
              value={hero.draft.projectTo}
              onChange={(event) => updateHero('projectTo', event.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>Faixa de benefícios</div>
        <p className={styles.cardDescription}>
          Aparecem logo abaixo do banner. Você pode adicionar, remover e
          reordenar livremente.
        </p>

        <div className={styles.toggleStack}>
          <Toggle
            label="Exibir faixa de benefícios"
            checked={benefits.draft.enabled}
            onChange={(checked) =>
              benefits.setDraft((current) => ({ ...current, enabled: checked }))
            }
          />
        </div>

        <div className={styles.benefitList} style={{ marginTop: 14 }}>
          {benefits.draft.items.map((item) => (
            <div className={styles.benefitRow} key={item.id}>
              <Field label="Ícone">
                <select
                  className={styles.input}
                  value={item.icon}
                  onChange={(event) =>
                    updateBenefit(item.id, {
                      icon: event.target.value as BenefitIcon,
                    })
                  }
                >
                  {benefitIconOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Título">
                <input
                  className={styles.input}
                  value={item.title}
                  onChange={(event) =>
                    updateBenefit(item.id, { title: event.target.value })
                  }
                />
              </Field>
              <Field label="Descrição">
                <input
                  className={styles.input}
                  value={item.description}
                  onChange={(event) =>
                    updateBenefit(item.id, { description: event.target.value })
                  }
                />
              </Field>
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Remover benefício ${item.title}`}
                onClick={() => removeBenefit(item.id)}
              >
                <Trash2 size={15} strokeWidth={1.9} />
              </button>
            </div>
          ))}
        </div>

        <button type="button" className={styles.addButton} onClick={addBenefit}>
          <Plus size={15} strokeWidth={2.1} />
          Adicionar benefício
        </button>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <LayoutGrid size={16} strokeWidth={1.8} />
          Vitrine de categorias e catálogo
        </div>
        <p className={styles.cardDescription}>
          A vitrine mostra uma imagem para cada categoria cadastrada. Os textos
          abaixo aparecem no topo da lista de produtos.
        </p>

        <div className={styles.toggleStack}>
          <Toggle
            label="Exibir vitrine de categorias na página inicial"
            checked={home.draft.showCategoryStrip}
            onChange={(checked) => updateHome('showCategoryStrip', checked)}
          />
        </div>

        <div className={styles.grid2} style={{ marginTop: 16 }}>
          <Field label="Vitrine — chamada superior">
            <input
              className={styles.input}
              value={home.draft.categoriesEyebrow}
              onChange={(event) =>
                updateHome('categoriesEyebrow', event.target.value)
              }
            />
          </Field>

          <div className={styles.grid2}>
            <Field label="Vitrine — título">
              <input
                className={styles.input}
                value={home.draft.categoriesTitle}
                onChange={(event) =>
                  updateHome('categoriesTitle', event.target.value)
                }
              />
            </Field>
            <Field label="Vitrine — destaque em itálico">
              <input
                className={styles.input}
                value={home.draft.categoriesTitleItalic}
                onChange={(event) =>
                  updateHome('categoriesTitleItalic', event.target.value)
                }
              />
            </Field>
          </div>

          <Field label="Vitrine — descrição" className={styles.spanFull}>
            <input
              className={styles.input}
              value={home.draft.categoriesDescription}
              onChange={(event) =>
                updateHome('categoriesDescription', event.target.value)
              }
            />
          </Field>

          <Field label="Catálogo — chamada superior">
            <input
              className={styles.input}
              value={home.draft.eyebrow}
              onChange={(event) => updateHome('eyebrow', event.target.value)}
            />
          </Field>

          <Field label="Catálogo — título">
            <input
              className={styles.input}
              value={home.draft.title}
              onChange={(event) => updateHome('title', event.target.value)}
            />
          </Field>

          <Field label="Catálogo — descrição" className={styles.spanFull}>
            <textarea
              className={styles.input}
              value={home.draft.description}
              onChange={(event) =>
                updateHome('description', event.target.value)
              }
            />
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>
          <Mail size={16} strokeWidth={1.8} />
          Newsletter
        </div>
        <p className={styles.cardDescription}>
          Bloco de inscrição por e-mail exibido no fim da página inicial.
        </p>

        <div className={styles.toggleStack}>
          <Toggle
            label="Exibir newsletter"
            checked={newsletter.draft.enabled}
            onChange={(checked) => updateNewsletter('enabled', checked)}
          />
        </div>

        <div className={styles.grid2} style={{ marginTop: 16 }}>
          <Field label="Chamada superior">
            <input
              className={styles.input}
              value={newsletter.draft.eyebrow}
              onChange={(event) => updateNewsletter('eyebrow', event.target.value)}
            />
          </Field>

          <div className={styles.grid2}>
            <Field label="Título">
              <input
                className={styles.input}
                value={newsletter.draft.title}
                onChange={(event) =>
                  updateNewsletter('title', event.target.value)
                }
              />
            </Field>
            <Field label="Destaque em itálico">
              <input
                className={styles.input}
                value={newsletter.draft.titleItalic}
                onChange={(event) =>
                  updateNewsletter('titleItalic', event.target.value)
                }
              />
            </Field>
          </div>

          <Field label="Descrição" className={styles.spanFull}>
            <textarea
              className={styles.input}
              value={newsletter.draft.description}
              onChange={(event) =>
                updateNewsletter('description', event.target.value)
              }
            />
          </Field>

          <Field label="Texto do campo de e-mail">
            <input
              className={styles.input}
              value={newsletter.draft.placeholder}
              onChange={(event) =>
                updateNewsletter('placeholder', event.target.value)
              }
            />
          </Field>

          <div className={styles.grid2}>
            <Field label="Texto do botão">
              <input
                className={styles.input}
                value={newsletter.draft.buttonLabel}
                onChange={(event) =>
                  updateNewsletter('buttonLabel', event.target.value)
                }
              />
            </Field>
            <Field label="Texto após inscrição">
              <input
                className={styles.input}
                value={newsletter.draft.successLabel}
                onChange={(event) =>
                  updateNewsletter('successLabel', event.target.value)
                }
              />
            </Field>
          </div>

          <Field label="Aviso abaixo do formulário" className={styles.spanFull}>
            <textarea
              className={styles.input}
              value={newsletter.draft.disclaimer}
              onChange={(event) =>
                updateNewsletter('disclaimer', event.target.value)
              }
            />
          </Field>
        </div>
      </section>

      <SaveBar dirty={dirty} onSave={save} onDiscard={discard} />
    </>
  );
}
