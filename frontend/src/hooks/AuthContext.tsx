import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../services/api';
import type { Usuario } from '../services/types';

interface Ctx {
  usuario: Usuario | null;
  verificando: boolean;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => Promise<void>;
}
const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [verificando, setVerificando] = useState(true);

  useEffect(() => {
    let vivo = true;
    api.me().then((u) => vivo && setUsuario(u)).catch(() => vivo && setUsuario(null)).finally(() => vivo && setVerificando(false));
    return () => { vivo = false; };
  }, []);

  const entrar = useCallback(async (email: string, senha: string) => { setUsuario(await api.login(email, senha)); }, []);
  const sair = useCallback(async () => { try { await api.logout(); } finally { setUsuario(null); } }, []);

  return <AuthCtx.Provider value={{ usuario, verificando, entrar, sair }}>{children}</AuthCtx.Provider>;
}
export function useAuth(): Ctx {
  const c = useContext(AuthCtx);
  if (!c) throw new Error('useAuth fora do AuthProvider');
  return c;
}
