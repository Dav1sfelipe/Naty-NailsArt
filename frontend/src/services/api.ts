import { ApiError } from './erro';
import { demoEntrar, demoEstabelecimento, demoPortfolioPublico, demoSair, demoServicosPublicos, demoUsuario } from './demoStore';
import type { Estabelecimento, ItemPortfolio, Servico, Usuario } from './types';

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '';

export { ApiError };

const MSG_PADRAO: Record<number, string> = {
  401: 'Faça login para continuar.',
  403: 'Acesso negado.',
  404: 'Conteúdo não encontrado.',
  429: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
};

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(BASE + path, { credentials: 'include', ...init });
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.');
  }
  if (res.status === 204) return undefined as T;
  const texto = await res.text();
  let corpo: any = null;
  try { corpo = texto ? JSON.parse(texto) : null; } catch { /* corpo nao-JSON */ }
  if (!res.ok) {
    throw new ApiError(res.status, corpo?.mensagem ?? MSG_PADRAO[res.status] ?? 'Algo deu errado. Tente novamente.', corpo?.campos ?? undefined);
  }
  return corpo as T;
}

/** Requisicoes que alteram dados exigem o token CSRF do backend (buscado na hora, pois muda apos o login). */
export async function mutate<T>(method: string, path: string, body?: unknown): Promise<T> {
  const csrf = await request<{ headerName: string; token: string }>('/api/auth/csrf');
  return request<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const real = {
  servicos: () => request<Servico[]>('/api/public/servicos'),
  portfolio: () => request<ItemPortfolio[]>('/api/public/portfolio'),
  estabelecimento: () => request<Estabelecimento>('/api/public/estabelecimento'),
  me: () => request<Usuario>('/api/auth/me'),
  login: (email: string, senha: string) => mutate<Usuario>('POST', '/api/auth/login', { email, senha }),
  logout: () => mutate<void>('POST', '/api/auth/logout'),
};

/** Versao de demonstracao (arquivo unico, sem backend): dados de exemplo em memoria; o login aceita qualquer e-mail e senha. */
const demo: typeof real = {
  servicos: async () => demoServicosPublicos(),
  portfolio: async () => demoPortfolioPublico(),
  estabelecimento: async () => demoEstabelecimento(),
  me: async () => { const u = demoUsuario(); if (!u) throw new ApiError(401, 'Faça login para continuar.'); return u; },
  login: async (email) => demoEntrar(email),
  logout: async () => demoSair(),
};

export const api: typeof real = import.meta.env.VITE_PREVIEW === 'true' ? demo : real;
