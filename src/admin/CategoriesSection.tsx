import { FolderTree, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useShop } from '../context/ShopContext';
import { useSite } from '../context/SiteContext';
import { resolveImage } from '../data/assets';
import type { Category } from '../types';
import { slugify } from '../utils/catalog';
import { Field, ImageSourceField, SectionHeader } from './AdminFields';
import styles from './Admin.module.css';

interface CategoryFormState {
  name: string;
  shortName: string;
  id: string;
  description: string;
  image: string;
}

const emptyForm: CategoryFormState = {
  name: '',
  shortName: '',
  id: '',
  description: '',
  image: 'asset:construction',
};

export function CategoriesSection() {
  const { content, updateContent } = useSite();
  const { notify } = useShop();
  const { categories, products } = content;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState<CategoryFormState>(emptyForm);

  function productCount(categoryId: string): number {
    return products.filter((product) => product.category === categoryId).length;
  }

  function startNew() {
    setEditingId('__new__');
    setIsNew(true);
    setForm(emptyForm);
  }

  function startEdit(category: Category) {
    setEditingId(category.id);
    setIsNew(false);
    setForm({
      name: category.name,
      shortName: category.shortName,
      id: category.id,
      description: category.description,
      image: category.image,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setIsNew(false);
    setForm(emptyForm);
  }

  function updateField<K extends keyof CategoryFormState>(
    key: K,
    value: CategoryFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleSave() {
    const name = form.name.trim();
    if (!name) {
      notify('Nome obrigatório', 'Digite um nome para a categoria.');
      return;
    }

    if (isNew) {
      const id = slugify(form.id || name);
      if (!id) {
        notify(
          'Identificador inválido',
          'Use letras e números no identificador da categoria.',
        );
        return;
      }
      if (categories.some((category) => category.id === id)) {
        notify(
          'Já existe uma categoria com esse identificador',
          `Escolha outro identificador diferente de “${id}”.`,
        );
        return;
      }

      const newCategory: Category = {
        id,
        name,
        shortName: form.shortName.trim() || name,
        description: form.description.trim(),
        image: form.image || 'asset:construction',
      };
      updateContent((current) => ({
        ...current,
        categories: [...current.categories, newCategory],
      }));
      notify('Categoria criada', `“${name}” já está disponível no site.`);
      cancelEdit();
      return;
    }

    if (!editingId) return;

    updateContent((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === editingId
          ? {
              ...category,
              name,
              shortName: form.shortName.trim() || name,
              description: form.description.trim(),
              image: form.image || category.image,
            }
          : category,
      ),
    }));
    notify('Categoria atualizada', `As mudanças em “${name}” já estão no site.`);
    cancelEdit();
  }

  function handleDelete(category: Category) {
    const count = productCount(category.id);
    if (count > 0) {
      notify(
        'Não é possível excluir esta categoria',
        `Existem ${count} ${count === 1 ? 'produto' : 'produtos'} nela. Mova ou exclua esses produtos primeiro.`,
      );
      return;
    }
    if (
      !window.confirm(
        `Excluir a categoria “${category.name}”? Essa ação não pode ser desfeita.`,
      )
    ) {
      return;
    }
    updateContent((current) => ({
      ...current,
      categories: current.categories.filter((item) => item.id !== category.id),
    }));
    notify('Categoria excluída', `“${category.name}” saiu do catálogo.`);
    if (editingId === category.id) cancelEdit();
  }

  const editing = editingId !== null;

  return (
    <>
      <SectionHeader
        title="Categorias"
        description="Organize os departamentos do catálogo. Cada categoria aparece nos filtros, no menu, na busca e na vitrine da página inicial."
        actions={
          !editing ? (
            <button
              type="button"
              className={`${styles.button} ${styles.buttonPrimary}`}
              onClick={startNew}
            >
              <Plus size={16} strokeWidth={2.2} />
              Nova categoria
            </button>
          ) : undefined
        }
      />

      {editing && (
        <section className={styles.card}>
          <div className={styles.cardTitle}>
            <FolderTree size={16} strokeWidth={1.8} />
            {isNew ? 'Nova categoria' : 'Editar categoria'}
          </div>
          <p className={styles.cardDescription}>
            {isNew
              ? 'Preencha os dados abaixo. O identificador é usado nos links do site.'
              : 'Altere os textos e a imagem. O identificador fica fixo para não quebrar links já compartilhados.'}
          </p>

          <div className={styles.grid2}>
            <Field label="Nome da categoria *">
              <input
                className={styles.input}
                value={form.name}
                placeholder="Ex.: Jardinagem"
                onChange={(event) => updateField('name', event.target.value)}
              />
            </Field>

            <Field
              label="Nome curto"
              hint="Usado em espaços menores, como filtros e rodapé. Se ficar vazio, usa o nome completo."
            >
              <input
                className={styles.input}
                value={form.shortName}
                placeholder="Ex.: Jardim"
                onChange={(event) =>
                  updateField('shortName', event.target.value)
                }
              />
            </Field>

            <Field
              label="Identificador (slug)"
              hint={
                isNew
                  ? 'Se ficar vazio, criamos automaticamente a partir do nome. Ex.: jardinagem'
                  : 'Usado em links como /catalogo?categoria=identificador'
              }
            >
              <input
                className={styles.input}
                value={form.id}
                disabled={!isNew}
                placeholder="jardinagem"
                onChange={(event) => updateField('id', event.target.value)}
              />
            </Field>

            <Field label="Descrição">
              <input
                className={styles.input}
                value={form.description}
                placeholder="Aparece no topo da página da categoria."
                onChange={(event) =>
                  updateField('description', event.target.value)
                }
              />
            </Field>

            <div className={styles.spanFull}>
              <ImageSourceField
                label="Imagem da categoria"
                value={form.image}
                onChange={(value) => updateField('image', value)}
              />
            </div>
          </div>

          <div className={styles.formActions}>
            <button
              type="button"
              className={`${styles.button} ${styles.buttonPrimary}`}
              onClick={handleSave}
            >
              {isNew ? 'Criar categoria' : 'Salvar categoria'}
            </button>
            <button
              type="button"
              className={`${styles.button} ${styles.buttonGhost}`}
              onClick={cancelEdit}
            >
              <X size={15} strokeWidth={2} />
              Cancelar
            </button>
          </div>
        </section>
      )}

      {categories.length === 0 ? (
        <div className={styles.emptyAdmin}>
          Nenhuma categoria cadastrada. Crie a primeira para poder cadastrar
          produtos.
        </div>
      ) : (
        <div className={styles.categoryGrid}>
          {categories.map((category) => {
            const count = productCount(category.id);
            return (
              <article className={styles.categoryCard} key={category.id}>
                <div className={styles.categoryThumb}>
                  <img src={resolveImage(category.image)} alt="" />
                </div>
                <div className={styles.categoryInfo}>
                  <strong>{category.name}</strong>
                  <span className={styles.categoryMeta}>
                    {category.shortName} · {category.id} · {count}{' '}
                    {count === 1 ? 'produto' : 'produtos'}
                  </span>
                  {category.description && (
                    <p className={styles.categoryDescription}>
                      {category.description}
                    </p>
                  )}
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      className={`${styles.button} ${styles.buttonGhost} ${styles.buttonSmall}`}
                      onClick={() => startEdit(category)}
                    >
                      <Pencil size={13} strokeWidth={1.9} />
                      Editar
                    </button>
                    <button
                      type="button"
                      className={`${styles.button} ${styles.buttonDanger} ${styles.buttonSmall}`}
                      onClick={() => handleDelete(category)}
                    >
                      <Trash2 size={13} strokeWidth={1.9} />
                      Excluir
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
