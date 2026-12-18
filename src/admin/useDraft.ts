import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';

/**
 * Mantém uma cópia editável de um trecho do conteúdo.
 * A cópia é sincronizada quando o conteúdo salvo muda (salvar, importar, resetar).
 */
export function useDraft<T>(source: T): {
  draft: T;
  setDraft: Dispatch<SetStateAction<T>>;
  dirty: boolean;
  reset: () => void;
} {
  const [draft, setDraft] = useState<T>(() => structuredClone(source));

  useEffect(() => {
    setDraft(structuredClone(source));
  }, [source]);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(source),
    [draft, source],
  );

  const reset = useCallback(() => {
    setDraft(structuredClone(source));
  }, [source]);

  return { draft, setDraft, dirty, reset };
}
