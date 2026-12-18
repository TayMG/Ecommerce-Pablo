import {
  Copy,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import { resolveImage } from '../data/assets';
import type { BadgeTone, Product, ProductSpec } from '../types';
import { slugify } from '../utils/catalog';
import { formatBRL, normalizeText } from '../utils/format';
import { Field, ImageSourceField, SectionHeader } from './AdminFields';
import styles from './Admin.module.css';

interface ProductFormState {
  name: string;
  slug: string;
  code: string;
  brand: string;
  category: string;
  price: string;
  oldPrice: string;
  priceUnit: string;
  installments: string;
  rating: string;
  reviewCount: string;
  bestseller: boolean;
  isNew: boolean;
  badgeLabel: string;
  badgeTone: BadgeTone;
  image: string;
  imageAlt: string;
  description: string;
  highlightsText: string;
  specsText: string;
}

const badgeToneOptions: Array<{ value: BadgeTone; label: string }> = [
  { value: 'offer', label: 'Oferta (laranja)' },
  { value: 'new', label: 'Novidade (verde)' },
  { value: 'bestseller', label: 'Mais vendido (escuro)' },
];

function parseDecimal(raw: string): number {
  const value = raw.trim();
  if (!value) return Number.NaN;
  let normalized = value;
  if (value.includes(',') && value.includes('.')) {
    normalized = value.replace(/\./g, '').replace(',', '.');
  } else if (value.includes(',')) {
    normalized = value.replace(',', '.');
  }
  return Number(normalized);
}

function parseSpecs(text: string): ProductSpec[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^([^:=]+)[:=](.*)$/);
      if (!match) return { label: line, value: '' };
      return { label: match[1].trim(), value: match[2].trim() };
    })
    .filter((spec) => spec.label && spec.value);
}

interface ProductEditorProps {
  initial: Product | null;
  categories: Array<{ id: string; name: string }>;
  products: Product[];
  defaultInstallments: number;
  onCancel: () => void;
  onSaved: () => void;
}

function ProductEditor({
  initial,
  categories,
  products,
  defaultInstallments,
  onCancel,
  onSaved,
}: ProductEditorProps) {
  const { updateContent } = useSite();
  const { notify } = useShop();
  const { content: siteContent } = useSite();
  const isNew = initial === null;
  const [slugTouched, setSlugTouched] = useState(!isNew);

  const [form, setForm] = useState<ProductFormState>(() => ({
    name: initial?.name ?? '',
    slug: initial?.slug ?? '',
    code: initial?.code ?? '',
    brand: initial?.brand ?? '',
    category: initial?.category ?? categories[0]?.id ?? '',
    price: initial ? String(initial.price) : '',
    oldPrice: initial?.oldPrice ? String(initial.oldPrice) : '',
    priceUnit: initial?.priceUnit ?? '',
    installments: String(initial?.installments ?? defaultInstallments ?? 6),
    rating: String(initial?.rating ?? 5),
    reviewCount: String(initial?.reviewCount ?? 0),
    bestseller: initial?.bestseller ?? false,
    isNew: initial?.isNew ?? isNew,
    badgeLabel: initial?.badge?.label ?? '',
    badgeTone: initial?.badge?.tone ?? 'new',
    image: initial?.image ?? 'asset:drill',
    imageAlt: initial?.imageAlt ?? '',
    description: initial?.description ?? '',
    highlightsText: initial?.highlights.join('\n') ?? '',
    specsText:
      initial?.specs.map((spec) => `${spec.label}: ${spec.value}`).join('\n') ??
      '',
  }));

  function update<K extends keyof ProductFormState>(
    key: K,
    value: ProductFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleNameChange(value: string) {
    setForm((current) => ({
      ...current,
      name: value,
      slug:
        isNew && !slugTouched
          ? slugify(value)
          : current.slug,
    }));
  }

  function handleSave() {
    const name = form.name.trim();
    if (!name) {
      notify('Nome obrigatório', 'Digite o nome do produto.');
      return;
    }

    const category = form.category || categories[0]?.id;
    if (!category) {
      notify(
        'Cadastre uma categoria',
        'Todo produto precisa estar em uma categoria. Crie uma em Categorias.',
      );
      return;
    }

    const price = parseDecimal(form.price);
    if (!Number.isFinite(price) || price <= 0) {
      notify(
        'Preço inválido',
        'Informe um preço maior que zero. Ex.: 329,90 ou 329.90.',
      );
      return;
    }

    const oldPrice = form.oldPrice.trim()
      ? parseDecimal(form.oldPrice)
      : undefined;
    if (oldPrice !== undefined) {
      if (!Number.isFinite(oldPrice) || oldPrice <= 0) {
        notify('Preço antigo inválido', 'Informe um valor válido ou deixe em branco.');
        return;
      }
      if (oldPrice <= price) {
        notify(
          'Preço antigo menor que o atual',
          'O preço antigo precisa ser maior que o preço atual para aparecer como oferta.',
        );
        return;
      }
    }

    const slug = slugify(form.slug || name);
    if (!slug) {
      notify('Link inválido', 'Informe um nome ou link válido para o produto.');
      return;
    }
    if (products.some((product) => product.slug === slug && product.id !== initial?.id)) {
      notify(
        'Já existe um produto com esse link',
        `O endereço /produto/${slug} já está em uso. Ajuste o campo “Link do produto”.`,
      );
      return;
    }

    const highlights = form.highlightsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const specs = parseSpecs(form.specsText);
    const badgeLabel = form.badgeLabel.trim();
    const ratingParsed = parseDecimal(form.rating);
    const rating = Number.isFinite(ratingParsed)
      ? Math.min(5, Math.max(0, ratingParsed))
      : 5;
    const installmentsParsed = parseDecimal(form.installments);
    const installments = Number.isFinite(installmentsParsed)
      ? Math.min(36, Math.max(1, Math.round(installmentsParsed)))
      : 1;
    const reviewParsed = parseDecimal(form.reviewCount);
    const reviewCount = Number.isFinite(reviewParsed)
      ? Math.max(0, Math.round(reviewParsed))
      : 0;

    let id = initial?.id ?? '';
    if (isNew) {
      const baseId = slug;
      let candidate = baseId;
      let counter = 2;
      while (products.some((product) => product.id === candidate)) {
        candidate = `${baseId}-${counter}`;
        counter += 1;
      }
      id = candidate;
    }

    const code =
      form.code.trim() || `COD-${Date.now().toString().slice(-6)}`;

    const nextProduct: Product = {
      id,
      slug,
      name,
      code,
      brand: form.brand.trim() || siteContent.brand.name,
      category,
      price,
      oldPrice,
      priceUnit: form.priceUnit.trim() || undefined,
      installments,
      rating,
      reviewCount,
      image: form.image || 'asset:drill',
      imageAlt: form.imageAlt.trim() || name,
      description: form.description.trim(),
      highlights,
      specs,
      badge: badgeLabel ? { label: badgeLabel, tone: form.badgeTone } : undefined,
      bestseller: form.bestseller || undefined,
      isNew: form.isNew || undefined,
    };

    updateContent((current) => ({
      ...current,
      products: isNew
        ? [nextProduct, ...current.products]
        : current.products.map((product) =>
            product.id === initial.id ? nextProduct : product,
          ),
    }));

    notify(
      isNew ? 'Produto cadastrado' : 'Produto atualizado',
      `“${name}” já está no catálogo.`,
    );
    onSaved();
  }

  return (
    <>
      <SectionHeader
        title={isNew ? 'Novo produto' : 'Editar produto'}
        description={
          isNew
            ? 'Preencha os dados do produto. Ele aparece imediatamente no catálogo depois de salvar.'
            : 'Altere os campos desejados e salve para atualizar o site.'
        }
        actions={
          <button
            type="button"
            className={`${styles.button} ${styles.buttonGhost}`}
            onClick={onCancel}
          >
            <X size={15} strokeWidth={2} />
            Voltar para produtos
          </button>
        }
      />

      <section className={styles.card}>
        <div className={styles.cardTitle}>Informações principais</div>
        <p className={styles.cardDescription}>
          Os campos marcados com * são obrigatórios.
        </p>
        <div className={styles.grid2}>
          <Field label="Nome do produto *" className={styles.spanFull}>
            <input
              className={styles.input}
              value={form.name}
              placeholder="Ex.: Furadeira de Impacto 18V 13mm"
              onChange={(event) => handleNameChange(event.target.value)}
            />
          </Field>

          <Field label="Marca">
            <input
              className={styles.input}
              value={form.brand}
              placeholder="Ex.: DeWalt"
              onChange={(event) => update('brand', event.target.value)}
            />
          </Field>

          <Field
            label="Código"
            hint="Aparece no carrinho e na mensagem do WhatsApp. Se ficar vazio, geramos um automaticamente."
          >
            <input
              className={styles.input}
              value={form.code}
              placeholder="Ex.: FUR-18V-DEW"
              onChange={(event) => update('code', event.target.value)}
            />
          </Field>

          <Field label="Categoria *">
            <select
              className={styles.input}
              value={form.category}
              onChange={(event) => update('category', event.target.value)}
            >
              {categories.length === 0 && (
                <option value="">Nenhuma categoria cadastrada</option>
              )}
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Link do produto (slug)"
            hint={`Endereço: /produto/${form.slug || slugify(form.name) || 'nome-do-produto'}`}
          >
            <input
              className={styles.input}
              value={form.slug}
              placeholder="furadeira-de-impacto-18v"
              onChange={(event) => {
                setSlugTouched(true);
                update('slug', slugify(event.target.value));
              }}
            />
          </Field>

          <Field label="Preço atual (R$) *">
            <input
              className={styles.input}
              inputMode="decimal"
              value={form.price}
              placeholder="329.90"
              onChange={(event) => update('price', event.target.value)}
            />
          </Field>

          <Field
            label="Preço antigo (R$)"
            hint="Opcional. Se preenchido, o produto aparece como oferta com o desconto calculado."
          >
            <input
              className={styles.input}
              inputMode="decimal"
              value={form.oldPrice}
              placeholder="429.90"
              onChange={(event) => update('oldPrice', event.target.value)}
            />
          </Field>

          <Field
            label="Unidade de medida"
            hint="Opcional. Ex.: m², kg, un. Aparece depois do preço."
          >
            <input
              className={styles.input}
              value={form.priceUnit}
              placeholder="m²"
              onChange={(event) => update('priceUnit', event.target.value)}
            />
          </Field>

          <Field label="Parcelas exibidas">
            <input
              className={styles.input}
              type="number"
              min={1}
              max={36}
              step={1}
              value={form.installments}
              onChange={(event) => update('installments', event.target.value)}
            />
          </Field>

          <Field label="Avaliação (0 a 5)">
            <input
              className={styles.input}
              type="number"
              min={0}
              max={5}
              step={0.1}
              value={form.rating}
              onChange={(event) => update('rating', event.target.value)}
            />
          </Field>

          <Field label="Quantidade de avaliações">
            <input
              className={styles.input}
              type="number"
              min={0}
              step={1}
              value={form.reviewCount}
              onChange={(event) => update('reviewCount', event.target.value)}
            />
          </Field>

          <div className={styles.checkRow}>
            <label className={styles.checkCard}>
              <input
                type="checkbox"
                checked={form.bestseller}
                onChange={(event) => update('bestseller', event.target.checked)}
              />
              Mais vendido
            </label>
            <label className={styles.checkCard}>
              <input
                type="checkbox"
                checked={form.isNew}
                onChange={(event) => update('isNew', event.target.checked)}
              />
              Novidade
            </label>
          </div>

          <Field
            label="Selo / etiqueta"
            hint="Opcional. Ex.: Oferta -23%, Novidade, Últimas unidades. Deixe vazio para não exibir selo."
          >
            <input
              className={styles.input}
              value={form.badgeLabel}
              placeholder="Oferta -23%"
              onChange={(event) => update('badgeLabel', event.target.value)}
            />
          </Field>

          <Field label="Cor do selo">
            <select
              className={styles.input}
              value={form.badgeTone}
              onChange={(event) =>
                update('badgeTone', event.target.value as BadgeTone)
              }
            >
              {badgeToneOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>Imagem do produto</div>
        <p className={styles.cardDescription}>
          Escolha uma das imagens do projeto ou informe o link de uma foto
          própria.
        </p>
        <ImageSourceField
          label="Foto do produto"
          value={form.image}
          onChange={(value) => update('image', value)}
        />
        <div style={{ marginTop: 14 }}>
          <Field
            label="Descrição da imagem (acessibilidade)"
            hint="Se ficar vazio, usamos o nome do produto."
          >
            <input
              className={styles.input}
              value={form.imageAlt}
              placeholder="Furadeira amarela e preta sobre fundo claro"
              onChange={(event) => update('imageAlt', event.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitle}>Descrição e detalhes</div>
        <p className={styles.cardDescription}>
          Esses textos aparecem na página do produto, nas abas Descrição,
          Especificações e nos destaques.
        </p>
        <div className={styles.grid2}>
          <Field label="Descrição do produto" className={styles.spanFull}>
            <textarea
              className={styles.input}
              value={form.description}
              placeholder="Conte o que o produto faz e para quem ele é indicado."
              onChange={(event) => update('description', event.target.value)}
            />
          </Field>

          <Field
            label="Destaques (um por linha)"
            hint="Aparecem como lista de benefícios na página do produto."
          >
            <textarea
              className={styles.input}
              value={form.highlightsText}
              placeholder={'Motor brushless de alta eficiência\nBateria 18V inclusa'}
              onChange={(event) =>
                update('highlightsText', event.target.value)
              }
            />
          </Field>

          <Field
            label="Especificações (uma por linha, no formato Rótulo: valor)"
            hint="Ex.: Peso: 1,3 kg"
          >
            <textarea
              className={styles.input}
              value={form.specsText}
              placeholder={'Tensão: 18 V\nPeso: 1,3 kg\nGarantia: 12 meses'}
              onChange={(event) => update('specsText', event.target.value)}
            />
          </Field>
        </div>

        <div className={styles.formActions}>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonPrimary}`}
            onClick={handleSave}
          >
            <Save size={15} strokeWidth={2} />
            {isNew ? 'Cadastrar produto' : 'Salvar produto'}
          </button>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonGhost}`}
            onClick={onCancel}
          >
            Cancelar
          </button>
        </div>
      </section>
    </>
  );
}

export function ProductsSection() {
  const { content, updateContent } = useSite();
  const { notify } = useShop();
  const { categories, products, store } = content;

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('todos');
  const [editing, setEditing] = useState<{
    product: Product | null;
    key: string;
  } | null>(null);

  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const filteredProducts = useMemo(() => {
    const normalizedQuery = normalizeText(query);
    return products.filter((product) => {
      if (categoryFilter !== 'todos' && product.category !== categoryFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      return normalizeText(
        `${product.name} ${product.brand} ${product.code} ${categoryNames.get(product.category) ?? ''}`,
      ).includes(normalizedQuery);
    });
  }, [categoryFilter, categoryNames, products, query]);

  function handleDuplicate(product: Product) {
    const ids = new Set(products.map((item) => item.id));
    let id = `${product.id}-copia`;
    let idCounter = 2;
    while (ids.has(id)) {
      id = `${product.id}-copia-${idCounter}`;
      idCounter += 1;
    }

    const slugs = new Set(products.map((item) => item.slug));
    let slug = `${product.slug}-copia`;
    let counter = 2;
    while (slugs.has(slug)) {
      slug = `${product.slug}-copia-${counter}`;
      counter += 1;
    }

    const copy: Product = {
      ...structuredClone(product),
      id,
      slug,
      name: `${product.name} (cópia)`,
      code: `${product.code}-COPIA`,
      badge: product.badge
        ? { ...product.badge }
        : undefined,
    };

    updateContent((current) => {
      const index = current.products.findIndex((item) => item.id === product.id);
      const nextProducts = [...current.products];
      nextProducts.splice(index + 1, 0, copy);
      return { ...current, products: nextProducts };
    });
    notify('Produto duplicado', `“${copy.name}” foi criado como rascunho da cópia.`);
  }

  function handleDelete(product: Product) {
    if (
      !window.confirm(
        `Excluir o produto “${product.name}”? Ele também sai do carrinho dos clientes.`,
      )
    ) {
      return;
    }
    updateContent((current) => ({
      ...current,
      products: current.products.filter((item) => item.id !== product.id),
    }));
    notify('Produto excluído', `“${product.name}” saiu do catálogo.`);
  }

  if (editing) {
    return (
      <ProductEditor
        key={editing.key}
        initial={editing.product}
        categories={categories}
        products={products}
        defaultInstallments={store.installmentsLow}
        onCancel={() => setEditing(null)}
        onSaved={() => setEditing(null)}
      />
    );
  }

  return (
    <>
      <SectionHeader
        title="Produtos"
        description="Cadastre, edite, duplique ou exclua produtos. Alterações de preço, foto e texto aparecem na hora no catálogo e nas mensagens do WhatsApp."
        actions={
          <button
            type="button"
            className={`${styles.button} ${styles.buttonPrimary}`}
            onClick={() =>
              setEditing({ product: null, key: `new-${Date.now()}` })
            }
          >
            <Plus size={16} strokeWidth={2.2} />
            Novo produto
          </button>
        }
      />

      <div className={styles.productToolbar}>
        <div className={styles.searchBox}>
          <Search size={15} strokeWidth={1.9} />
          <label className="sr-only" htmlFor="admin-product-search">
            Buscar produtos
          </label>
          <input
            id="admin-product-search"
            className={styles.input}
            type="search"
            value={query}
            placeholder="Buscar por nome, marca, código ou categoria..."
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <select
          className={`${styles.input} ${styles.filterSelect}`}
          aria-label="Filtrar por categoria"
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="todos">Todas as categorias</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <p className={styles.cardDescription}>
        Mostrando {filteredProducts.length} de {products.length}{' '}
        {products.length === 1 ? 'produto' : 'produtos'}.
      </p>

      {filteredProducts.length === 0 ? (
        <div className={styles.emptyAdmin}>
          {products.length === 0
            ? 'Nenhum produto cadastrado ainda. Clique em “Novo produto” para começar.'
            : 'Nenhum produto encontrado com esses filtros. Tente outro termo ou categoria.'}
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Produto</th>
                <th>Categoria</th>
                <th>Preço</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className={styles.productCell}>
                      <span className={styles.productThumb}>
                        <img src={resolveImage(product.image)} alt="" />
                      </span>
                      <span>
                        <strong>{product.name}</strong>
                        <small>
                          {product.brand} · Cód. {product.code}
                        </small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={styles.tag}>
                      {categoryNames.get(product.category) ?? 'Sem categoria'}
                    </span>
                  </td>
                  <td>
                    <div className={styles.priceCell}>
                      <strong>{formatBRL(product.price)}</strong>
                      {product.oldPrice && (
                        <small>{formatBRL(product.oldPrice)}</small>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className={styles.rowActions} style={{ marginTop: 0 }}>
                      {product.badge && (
                        <span
                          className={`${styles.tag} ${
                            product.badge.tone === 'offer'
                              ? styles.tagOffer
                              : ''
                          }`}
                        >
                          {product.badge.label}
                        </span>
                      )}
                      {product.bestseller && (
                        <span className={styles.tag}>Mais vendido</span>
                      )}
                      {product.isNew && (
                        <span className={`${styles.tag} ${styles.tagMuted}`}>
                          Novidade
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className={styles.tableActions}>
                      <button
                        type="button"
                        className={`${styles.button} ${styles.buttonGhost} ${styles.buttonSmall}`}
                        onClick={() =>
                          setEditing({
                            product,
                            key: `${product.id}-${Date.now()}`,
                          })
                        }
                      >
                        <Pencil size={13} strokeWidth={1.9} />
                        Editar
                      </button>
                      <button
                        type="button"
                        className={`${styles.button} ${styles.buttonGhost} ${styles.buttonSmall}`}
                        onClick={() => handleDuplicate(product)}
                      >
                        <Copy size={13} strokeWidth={1.9} />
                        Duplicar
                      </button>
                      <button
                        type="button"
                        className={`${styles.button} ${styles.buttonDanger} ${styles.buttonSmall}`}
                        onClick={() => handleDelete(product)}
                      >
                        <Trash2 size={13} strokeWidth={1.9} />
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
