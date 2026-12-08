import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/AuthContext';
import { Carregando } from './Estados';

/** Protege rotas administrativas: sem sessao valida, volta para o login. (O backend valida de novo em cada requisicao.) */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { usuario, verificando } = useAuth();
  if (verificando) return <Carregando texto="Verificando acesso…" />;
  if (!usuario) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
