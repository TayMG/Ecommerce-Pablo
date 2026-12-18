import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest, ApiError, getErrorMessage } from '../api/client';
import {
  createDefaultContent,
  SITE_CONTENT_VERSION,
} from '../data/defaultContent';
import type { SiteContent } from '../types/site';

/** @deprecated Chave usada apenas na versão local anterior; o conteúdo agora vem da API. */
export const SITE_STORAGE_KEY = 'obraviva.site.v1';

const CONTENT_ENDPOINT = '/api/content';
const CONTENT_EVENTS_ENDPOINT = '/api/content/events';
const ADMIN_CONTENT_ENDPOINT = '/api/admin/content';
const FALLBACK_REFRESH_MS = 60_000;

export interface ContentSnapshot {
  content: SiteContent;
  revision: number;
  updatedAt: string;
}

export type SiteSyncState = 'idle' | 'saving' | 'saved' | 'error';

type ContentUpdater = (current: SiteContent) => SiteContent;

interface SiteContextValue {
  content: SiteContent;
  revision: number;
  /** true enquanto a primeira carga do conteúdo vindo do servidor não terminou. */
  isLoading: boolean;
  syncState: SiteSyncState;
  syncError: string | null;
  updateContent: (updater: ContentUpdater) => void;
  replaceContent: (next: SiteContent) => void;
  resetContent: () => void;
  retrySync: () => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

function mergeSection<T extends object>(defaults: T, value: unknown): T {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return defaults;
  }
  return { ...defaults, ...(value as Partial<T>) };
}

/**
 * Junta o conteúdo salvo com os padrões atuais do site.
 * Assim, novos campos criados em versões futuras já aparecem preenchidos.
 */
export function hydrateContent(raw: unknown): SiteContent {
  const defaults = createDefaultContent();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults;
  }

  const value = raw as Partial<SiteContent>;
  const benefits = mergeSection(defaults.benefits, value.benefits);
  const footer = mergeSection(defaults.footer, value.footer);

  return {
    version: SITE_CONTENT_VERSION,
    brand: mergeSection(defaults.brand, value.brand),
    contact: mergeSection(defaults.contact, value.contact),
    whatsapp: mergeSection(defaults.whatsapp, value.whatsapp),
    store: mergeSection(defaults.store, value.store),
    hero: mergeSection(defaults.hero, value.hero),
    benefits: {
      ...benefits,
      items: Array.isArray(value.benefits?.items)
        ? value.benefits.items
        : defaults.benefits.items,
    },
    home: mergeSection(defaults.home, value.home),
    newsletter: mergeSection(defaults.newsletter, value.newsletter),
    footer: {
      ...footer,
      payments: Array.isArray(value.footer?.payments)
        ? value.footer.payments
        : defaults.footer.payments,
    },
    popularSearches: Array.isArray(value.popularSearches)
      ? value.popularSearches
      : defaults.popularSearches,
    categories: Array.isArray(value.categories)
      ? value.categories
      : defaults.categories,
    products: Array.isArray(value.products) ? value.products : defaults.products,
  };
}

function isSnapshot(value: unknown): value is ContentSnapshot {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ContentSnapshot>;
  return (
    typeof candidate.revision === 'number' &&
    Number.isInteger(candidate.revision) &&
    candidate.content !== undefined &&
    typeof candidate.content === 'object' &&
    candidate.content !== null
  );
}

function extractConflictSnapshot(error: ApiError): ContentSnapshot | null {
  if (error.status !== 409) return null;
  const payload = error.payload as { current?: unknown } | undefined;
  return isSnapshot(payload?.current) ? payload.current : null;
}

function isRetryableSaveError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true;
  if (error.status === 0) return true;
  if (error.status === 408 || error.status === 429) return true;
  return error.status >= 500;
}

function isValidationSaveError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    [400, 403, 404, 413, 415, 422].includes(error.status)
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * Fonte única do conteúdo do site no front-end.
 *
 * - Lê o conteúdo do back-end (`GET /api/content`, com ETag/revisão).
 * - Recebe atualizações em tempo real via SSE (`/api/content/events`).
 * - No painel admin, salva alterações com concorrência otimista (revisão),
 *   serializando os envios e reaplicando em caso de conflito.
 */
export function SiteProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContent>(() =>
    createDefaultContent(),
  );
  const [revision, setRevision] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [syncState, setSyncState] = useState<SiteSyncState>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);

  const contentRef = useRef(content);
  const revisionRef = useRef(0);
  const lastSavedRef = useRef(content);
  /** Conteúdo aguardando envio (edição mais recente). */
  const pendingSaveRef = useRef<SiteContent | null>(null);
  /** Conteúdo que falhou ao salvar e pode ser reenviado pelo usuário. */
  const retryTargetRef = useRef<SiteContent | null>(null);
  const savingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const adoptSnapshot = useCallback((snapshot: ContentSnapshot) => {
    const next = hydrateContent(snapshot.content);
    revisionRef.current = snapshot.revision;
    contentRef.current = next;
    lastSavedRef.current = next;
    retryTargetRef.current = null;
    setRevision(snapshot.revision);
    setContent(next);
  }, []);

  const pendingOrSaving = useCallback(
    () =>
      savingRef.current ||
      pendingSaveRef.current !== null ||
      retryTargetRef.current !== null,
    [],
  );

  /** Busca a versão pública mais recente (304 quando nada mudou). */
  const refreshFromServer = useCallback(async (): Promise<void> => {
    const headers: Record<string, string> = {};
    if (revisionRef.current > 0) {
      headers['If-None-Match'] = `"rev-${revisionRef.current}"`;
    }
    const response = await fetch(CONTENT_ENDPOINT, {
      headers: { Accept: 'application/json', ...headers },
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (response.status === 304) return;
    if (!response.ok) {
      throw new Error(`Falha ao carregar o conteúdo (HTTP ${response.status}).`);
    }
    const snapshot: unknown = await response.json();
    if (
      !isSnapshot(snapshot) ||
      snapshot.revision <= revisionRef.current ||
      pendingOrSaving()
    ) {
      return;
    }
    adoptSnapshot(snapshot);
  }, [adoptSnapshot, pendingOrSaving]);

  const flushSave = useCallback(async (): Promise<void> => {
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      while (pendingSaveRef.current) {
        const target = pendingSaveRef.current;
        pendingSaveRef.current = null;

        let saved: ContentSnapshot | null = null;
        for (let attempt = 1; !saved; attempt += 1) {
          if (mountedRef.current) setSyncState('saving');
          try {
            const response = await apiRequest<unknown>(ADMIN_CONTENT_ENDPOINT, {
              method: 'PUT',
              body: { baseRevision: revisionRef.current, content: target },
            });
            if (!isSnapshot(response)) {
              throw new ApiError(
                500,
                'INVALID_RESPONSE',
                'O servidor respondeu em um formato inesperado.',
              );
            }
            saved = response;
          } catch (error) {
            if (error instanceof ApiError && error.status === 401) {
              retryTargetRef.current = target;
              throw error;
            }
            if (error instanceof ApiError && error.status === 409) {
              const current = extractConflictSnapshot(error);
              if (current && attempt < 4) {
                // Outra sessão salvou antes: reaplica nossa versão sobre a revisão atual.
                revisionRef.current = current.revision;
                if (mountedRef.current) setRevision(current.revision);
                await delay(80 * attempt);
                continue;
              }
              retryTargetRef.current = target;
              throw new ApiError(
                409,
                'REVISION_CONFLICT',
                'Outra sessão alterou o conteúdo ao mesmo tempo. Tente salvar novamente.',
              );
            }
            if (isRetryableSaveError(error) && attempt < 3) {
              await delay(400 * attempt);
              continue;
            }
            if (isRetryableSaveError(error)) {
              retryTargetRef.current = target;
              throw new ApiError(
                0,
                'NETWORK_ERROR',
                'Não foi possível salvar no servidor. Verifique sua conexão e tente novamente.',
              );
            }
            retryTargetRef.current = target;
            throw error;
          }
        }

        revisionRef.current = saved.revision;
        lastSavedRef.current = hydrateContent(saved.content);
        if (mountedRef.current) {
          setRevision(saved.revision);
          setSyncError(null);
        }

        if (!pendingSaveRef.current) {
          // Nenhuma edição mais nova na fila: adota a versão canônica do servidor.
          retryTargetRef.current = null;
          const canonical = hydrateContent(saved.content);
          contentRef.current = canonical;
          if (mountedRef.current) {
            setContent(canonical);
            setSyncState('saved');
          }
        }
      }
    } catch (error) {
      if (mountedRef.current) {
        if (isValidationSaveError(error)) {
          // O servidor rejeitou o conteúdo: volta para a última versão salva.
          if (!pendingSaveRef.current) {
            const restored = lastSavedRef.current;
            contentRef.current = restored;
            setContent(restored);
            retryTargetRef.current = null;
          }
          setSyncError(
            getErrorMessage(
              error,
              'O servidor recusou o conteúdo enviado. Revise os campos e tente novamente.',
            ),
          );
        } else {
          setSyncError(
            getErrorMessage(
              error,
              'Não foi possível salvar as alterações. Tente novamente.',
            ),
          );
        }
        setSyncState('error');
      }
    } finally {
      savingRef.current = false;
    }
  }, []);

  const queueSave = useCallback(
    (next: SiteContent) => {
      pendingSaveRef.current = next;
      if (mountedRef.current) {
        setSyncError(null);
        setSyncState('saving');
      }
      void flushSave();
    },
    [flushSave],
  );

  const updateContent = useCallback(
    (updater: ContentUpdater) => {
      const next = updater(contentRef.current);
      if (next === contentRef.current) return;
      contentRef.current = next;
      setContent(next);
      queueSave(next);
    },
    [queueSave],
  );

  const replaceContent = useCallback(
    (next: SiteContent) => {
      const hydrated = hydrateContent(next);
      contentRef.current = hydrated;
      setContent(hydrated);
      queueSave(hydrated);
    },
    [queueSave],
  );

  const resetContent = useCallback(() => {
    const defaults = createDefaultContent();
    contentRef.current = defaults;
    setContent(defaults);
    queueSave(defaults);
  }, [queueSave]);

  const retrySync = useCallback(() => {
    const target =
      retryTargetRef.current ?? pendingSaveRef.current ?? contentRef.current;
    if (!retryTargetRef.current && !pendingSaveRef.current) {
      // Nada pendente localmente: apenas tenta atualizar a partir do servidor.
      setSyncError(null);
      setSyncState('idle');
      void refreshFromServer().catch(() => undefined);
      return;
    }
    retryTargetRef.current = null;
    pendingSaveRef.current = target;
    setSyncError(null);
    setSyncState('saving');
    void flushSave();
  }, [flushSave, refreshFromServer]);

  // Carga inicial + novas tentativas em caso de falha de rede.
  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | undefined;
    let attempt = 0;

    async function load() {
      try {
        await refreshFromServer();
        if (!cancelled) setIsLoading(false);
      } catch {
        attempt += 1;
        if (!cancelled) {
          // Após a primeira falha o site segue com o conteúdo padrão e tenta de novo.
          setIsLoading(false);
          retryTimer = window.setTimeout(
            () => void load(),
            Math.min(10_000, 1_000 * attempt),
          );
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [refreshFromServer]);

  // Atualizações em tempo real (SSE) para todos os visitantes.
  useEffect(() => {
    if (typeof EventSource === 'undefined') return;

    let source: EventSource | null = null;
    let stopped = false;
    let suspended = false;

    const handleContent = (event: MessageEvent<string>) => {
      try {
        const snapshot: unknown = JSON.parse(event.data);
        if (!isSnapshot(snapshot)) return;
        if (snapshot.revision <= revisionRef.current) return;
        if (pendingOrSaving()) return;
        adoptSnapshot(snapshot);
        setIsLoading(false);
      } catch {
        // Evento malformado: ignora e aguarda o próximo.
      }
    };

    const connect = () => {
      if (stopped || source) return;
      const next = new EventSource(CONTENT_EVENTS_ENDPOINT);
      source = next;
      next.addEventListener('content', handleContent as EventListener);
      next.onopen = () => {
        // Ao (re)conectar, garante que estamos na revisão mais recente.
        void refreshFromServer().catch(() => undefined);
      };
      next.onerror = () => {
        // O EventSource reconecta sozinho; a atualização periódica cobre o intervalo.
      };
    };

    const disconnect = () => {
      if (!source) return;
      source.removeEventListener('content', handleContent as EventListener);
      source.close();
      source = null;
    };

    const handlePageHide = () => {
      // Fecha o SSE antes de a página ser congelada no bfcache ou navegar:
      // conexões antigas esquecidas esgotam o limite de conexões do navegador
      // por origem e fariam os próximos envios travarem.
      suspended = true;
      disconnect();
    };

    const handlePageShow = () => {
      if (stopped || !suspended) return;
      suspended = false;
      connect();
      void refreshFromServer().catch(() => undefined);
    };

    connect();
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      stopped = true;
      disconnect();
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [adoptSnapshot, pendingOrSaving, refreshFromServer]);

  // Rede de segurança: verificação periódica + ao voltar para a aba ou reconectar.
  useEffect(() => {
    const check = () => {
      void refreshFromServer().catch(() => undefined);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') check();
    };
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') check();
    }, FALLBACK_REFRESH_MS);

    window.addEventListener('online', check);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', check);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refreshFromServer]);

  const value = useMemo<SiteContextValue>(
    () => ({
      content,
      revision,
      isLoading,
      syncState,
      syncError,
      updateContent,
      replaceContent,
      resetContent,
      retrySync,
    }),
    [
      content,
      revision,
      isLoading,
      syncState,
      syncError,
      updateContent,
      replaceContent,
      resetContent,
      retrySync,
    ],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): SiteContextValue {
  const context = useContext(SiteContext);
  if (!context) {
    throw new Error('useSite deve ser usado dentro de SiteProvider');
  }
  return context;
}
