import type { ReactNode } from 'react';
import { assetImageOptions, resolveImage } from '../data/assets';
import styles from './Admin.module.css';

interface SectionHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function SectionHeader({
  title,
  description,
  actions,
}: SectionHeaderProps) {
  return (
    <header className={styles.sectionHeader}>
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className={styles.sectionActions}>{actions}</div>}
    </header>
  );
}

interface FieldProps {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function Field({ label, hint, children, className }: FieldProps) {
  return (
    <label className={`${styles.field} ${className ?? ''}`}>
      <span className={styles.fieldLabel}>{label}</span>
      {children}
      {hint && <small className={styles.fieldHint}>{hint}</small>}
    </label>
  );
}

interface ToggleProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({ label, hint, checked, onChange }: ToggleProps) {
  return (
    <label className={styles.toggleRow}>
      <span className={styles.toggleCopy}>
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.switchTrack} aria-hidden="true">
        <span className={styles.switchThumb} />
      </span>
    </label>
  );
}

interface SaveBarProps {
  dirty: boolean;
  onSave: () => void;
  onDiscard: () => void;
  saveLabel?: string;
}

export function SaveBar({
  dirty,
  onSave,
  onDiscard,
  saveLabel = 'Salvar alterações',
}: SaveBarProps) {
  return (
    <div className={`${styles.saveBar} ${dirty ? styles.saveBarDirty : ''}`}>
      <span className={styles.saveStatus}>
        <span className={styles.saveDot} aria-hidden="true" />
        {dirty
          ? 'Você tem alterações não salvas nesta seção.'
          : 'Tudo salvo. As mudanças já estão no site.'}
      </span>
      <div className={styles.saveActions}>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonGhost}`}
          disabled={!dirty}
          onClick={onDiscard}
        >
          Descartar
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonPrimary}`}
          disabled={!dirty}
          onClick={onSave}
        >
          {saveLabel}
        </button>
      </div>
    </div>
  );
}

interface ImageSourceFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}

export function ImageSourceField({
  label = 'Imagem',
  value,
  onChange,
  hint,
}: ImageSourceFieldProps) {
  const assetKey = value.startsWith('asset:') ? value.slice('asset:'.length) : '';
  const isAsset = assetKey.length > 0;

  return (
    <div className={styles.imageField}>
      <div className={styles.imageFieldGrid}>
        <Field
          label={`${label} — imagens do projeto`}
          hint={hint ?? 'Escolha uma das imagens que já acompanham o site.'}
        >
          <select
            className={styles.input}
            value={isAsset ? assetKey : ''}
            onChange={(event) => {
              const next = event.target.value;
              onChange(next ? `asset:${next}` : '');
            }}
          >
            <option value="">Usar link personalizado</option>
            {assetImageOptions.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>

        {!isAsset && (
          <Field
            label="Ou cole o link da imagem"
            hint="Aceita https://... ou um caminho como /images/foto.jpg."
          >
            <input
              className={styles.input}
              type="url"
              value={value}
              placeholder="https://exemplo.com/imagem.jpg"
              onChange={(event) => onChange(event.target.value)}
            />
          </Field>
        )}
      </div>

      <div className={styles.imagePreview}>
        {value ? (
          <img src={resolveImage(value)} alt="" />
        ) : (
          <span>Nenhuma imagem selecionada</span>
        )}
      </div>
    </div>
  );
}

export function inputClass(): string {
  return styles.input;
}
