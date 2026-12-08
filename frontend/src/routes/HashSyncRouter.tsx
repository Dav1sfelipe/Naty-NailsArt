import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Router, createPath, parsePath, type To } from 'react-router-dom';

/**
 * Roteador para a versao de arquivo unico aberta direto do disco (file://).
 * Navegadores bloqueiam history.pushState/replaceState em file://, entao este roteador NAO usa a API de historico:
 * o "#" da URL e a unica fonte da verdade (alterar o hash funciona em qualquer navegador) e os links ja saem como
 * "#/servicos", entao tambem funcionam em nova aba / Ctrl+clique.
 */
const lerHash = () => window.location.hash.replace(/^#/, '') || '/';

function caminho(to: To): string {
  const p = typeof to === 'string' ? parsePath(to) : to;
  return createPath({ pathname: p.pathname || '/', search: p.search ?? '', hash: '' });
}

export function HashSyncRouter({ children }: { children: ReactNode }) {
  const [atual, setAtual] = useState(lerHash);

  useEffect(() => {
    const aoMudar = () => setAtual(lerHash());
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);

  const navigator = useMemo(() => ({
    createHref: (to: To) => '#' + caminho(to),
    go: (n: number) => window.history.go(n),
    push: (to: To) => { window.location.hash = '#' + caminho(to); },
    replace: (to: To) => { window.location.replace('#' + caminho(to)); },
  }), []);

  return <Router location={atual} navigator={navigator}>{children}</Router>;
}
