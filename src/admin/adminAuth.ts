import { apiRequest, ApiError, getErrorMessage } from '../api/client';

/**
 * Sessão do super admin validada pelo servidor.
 * O cookie de sessão é HttpOnly (não acessível por JavaScript); nenhuma senha
 * ou token fica salvo em localStorage/sessionStorage.
 */
export interface AdminSession {
  username: string;
  mustChangePassword: boolean;
}

export type AdminSessionState =
  | {
      authenticated: true;
      username: string;
      mustChangePassword: boolean;
    }
  | {
      authenticated: false;
      usingInitialPassword: boolean;
    };

export type AdminActionResult = { ok: true } | { ok: false; error: string };

export async function getAdminSession(): Promise<AdminSessionState> {
  return apiRequest<AdminSessionState>('/api/admin/session');
}

export async function loginAdmin(
  password: string,
): Promise<
  { ok: true; session: AdminSession } | { ok: false; error: string }
> {
  try {
    const data = await apiRequest<{
      authenticated: true;
      username: string;
      mustChangePassword: boolean;
    }>('/api/admin/login', {
      method: 'POST',
      body: { password },
    });
    return {
      ok: true,
      session: {
        username: data.username,
        mustChangePassword: data.mustChangePassword,
      },
    };
  } catch (error) {
    if (error instanceof ApiError) {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: getErrorMessage(error) };
  }
}

export async function logoutAdmin(): Promise<void> {
  try {
    await apiRequest('/api/admin/logout', { method: 'POST', body: {} });
  } catch {
    // Mesmo se a rede falhar, o cookie expira sozinho no servidor.
  }
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string,
): Promise<AdminActionResult> {
  try {
    await apiRequest('/api/admin/password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof ApiError) {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: getErrorMessage(error) };
  }
}
