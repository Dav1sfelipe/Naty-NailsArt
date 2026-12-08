import { createContext, useContext, type ReactNode } from 'react';
import { api } from '../services/api';
import type { Estabelecimento } from '../services/types';
import { useFetch } from './useFetch';

interface Ctx { dados: Estabelecimento | null; carregando: boolean }
const EstabCtx = createContext<Ctx>({ dados: null, carregando: true });

/** Dados editaveis (contato, endereco, textos). Se a API falhar, o site continua funcionando sem eles. */
export function EstabelecimentoProvider({ children }: { children: ReactNode }) {
  const { data, loading } = useFetch(api.estabelecimento);
  return <EstabCtx.Provider value={{ dados: data, carregando: loading }}>{children}</EstabCtx.Provider>;
}
export const useEstabelecimento = () => useContext(EstabCtx);
