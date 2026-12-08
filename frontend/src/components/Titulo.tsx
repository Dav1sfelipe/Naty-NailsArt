import type { ReactNode } from 'react';
export function Titulo({ children, sub, id }: { children: ReactNode; sub?: ReactNode; id?: string }) {
  return (
    <header className="titulo-secao">
      <h2 id={id}>{children}</h2>
      {sub && <p className="texto-suave">{sub}</p>}
    </header>
  );
}
