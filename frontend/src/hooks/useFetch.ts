import { useCallback, useEffect, useRef, useState } from 'react';

export interface FetchState<T> { data: T | null; loading: boolean; error: string | null; reload: () => void }

/** Carrega dados de uma funcao assincrona, com estados de carregamento, erro e recarregar. */
/** `deps`: quando mudam, os dados sao recarregados (ex.: filtros). */
export function useFetch<T>(fn: () => Promise<T>, deps: readonly unknown[] = []): FetchState<T> {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: string | null }>(
    { data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    let vivo = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fnRef.current()
      .then((data) => vivo && setState({ data, loading: false, error: null }))
      .catch((e) => vivo && setState({ data: null, loading: false, error: e instanceof Error ? e.message : 'Erro inesperado.' }));
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
