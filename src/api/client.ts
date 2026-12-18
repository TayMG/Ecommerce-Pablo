/**
 * Cliente HTTP único do front-end para a API do ObraViva.
 * Todas as chamadas usam o cookie de sessão HttpOnly (same-origin).
 */

export const ADMIN_UNAUTHORIZED_EVENT = 'obraviva:admin-unauthorized';

const ADMIN_CSRF_HEADER = 'X-CSRF-Token';

/**
 * Token CSRF (double-submit) mantido apenas em memória.
 * O cookie `obraviva_admin_csrf` tem Path=/api/admin e, portanto, não é
 * legível por document.cookie em /admin; o servidor devolve o mesmo valor
 * no corpo de /api/admin/session, /login e /password.
 */
let adminCsrfToken: string | null = null;

function csrfTokenFromPayload(payload: unknown): string | null {
  if (
    payload &&
    typeof payload === 'object' &&
    'csrfToken' in payload &&
    typeof (payload as { csrfToken?: unknown }).csrfToken === 'string'
  ) {
    const token = (payload as { csrfToken: string }).csrfToken;
    return token.length > 0 ? token : null;
  }
  return null;
}

async function refreshAdminCsrfToken(): Promise<string | null> {
  try {
    const response = await fetch('/api/admin/session', {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (response.ok) {
      const token = csrfTokenFromPayload(await response.json());
      if (token) adminCsrfToken = token;
    }
  } catch {
    // O servidor recusará a ação com 403 CSRF_TOKEN_INVALID se necessário.
  }
  return adminCsrfToken;
}

async function ensureAdminCsrfToken(): Promise<string | null> {
  return adminCsrfToken ?? refreshAdminCsrfToken();
}

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly payload?: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
    payload?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.payload = payload;
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  /** Mantém a requisição viva mesmo se a página estiver fechando. */
  keepalive?: boolean;
}

function isAdminSessionPath(path: string): boolean {
  return (
    path.startsWith('/api/admin/') &&
    path !== '/api/admin/login' &&
    path !== '/api/admin/session'
  );
}

export function getErrorMessage(
  error: unknown,
  fallback = 'Não foi possível concluir a operação. Tente novamente.',
): string {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
    }
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, headers, keepalive = false } = options;
  const needsCsrf = method !== 'GET' && path.startsWith('/api/admin/');

  const send = async (csrfToken: string | null): Promise<Response> => {
    try {
      return await fetch(path, {
        method,
        credentials: 'same-origin',
        cache: 'no-store',
        keepalive,
        headers: {
          Accept: 'application/json',
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(csrfToken ? { [ADMIN_CSRF_HEADER]: csrfToken } : {}),
          ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError(
        0,
        'NETWORK_ERROR',
        'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
      );
    }
  };

  const parsePayload = async (
    response: Response,
  ): Promise<{ payload: unknown; hasBody: boolean }> => {
    if (response.status === 204) return { payload: undefined, hasBody: false };
    const text = await response.text();
    let payload: unknown;
    if (text) {
      try {
        payload = JSON.parse(text) as unknown;
      } catch {
        payload = undefined;
      }
    }
    return { payload, hasBody: true };
  };

  let csrfToken = needsCsrf ? await ensureAdminCsrfToken() : null;
  let response = await send(csrfToken);
  let { payload, hasBody } = await parsePayload(response);

  // Token rotacionado em outra aba/requisição: renova uma vez e repete.
  if (
    needsCsrf &&
    response.status === 403 &&
    (payload as ApiErrorBody | undefined)?.error?.code === 'CSRF_TOKEN_INVALID'
  ) {
    adminCsrfToken = null;
    csrfToken = await refreshAdminCsrfToken();
    if (csrfToken) {
      response = await send(csrfToken);
      ({ payload, hasBody } = await parsePayload(response));
    }
  }

  if (
    response.status === 401 &&
    isAdminSessionPath(path) &&
    typeof window !== 'undefined'
  ) {
    window.dispatchEvent(new Event(ADMIN_UNAUTHORIZED_EVENT));
  }

  if (!hasBody) return undefined as T;

  if (!response.ok) {
    const errorBody = payload as ApiErrorBody | undefined;
    const message =
      errorBody?.error?.message ||
      (response.status === 401
        ? 'Sessão expirada ou inválida. Entre novamente no painel.'
        : 'Não foi possível concluir a operação. Tente novamente.');
    throw new ApiError(
      response.status,
      errorBody?.error?.code ?? 'HTTP_ERROR',
      message,
      errorBody?.error?.details,
      payload,
    );
  }

  // Sincroniza o token CSRF devolvido em /session, /login e /password.
  const rotatedCsrf = csrfTokenFromPayload(payload);
  if (rotatedCsrf) adminCsrfToken = rotatedCsrf;
  if (path === '/api/admin/logout') adminCsrfToken = null;

  return payload as T;
}
