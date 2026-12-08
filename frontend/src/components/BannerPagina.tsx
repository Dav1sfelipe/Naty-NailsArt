import type { ReactNode } from 'react';
import { IconeCoracao } from './Icones';

/** Faixa de titulo das paginas internas (h1 da pagina). */
export function BannerPagina({ titulo, sub }: { titulo: string; sub?: ReactNode }) {
  return (
    <header className="banner">
      <div className="container">
        <h1>{titulo}</h1>
        {sub && <p className="banner-sub">{sub}</p>}
        <span className="banner-ornamento" aria-hidden="true"><IconeCoracao tamanho={18} /></span>
      </div>
    </header>
  );
}
