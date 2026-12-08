import type { ReactNode } from 'react';

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div className="estado" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}

export function ErroCarregamento({ mensagem, onTentar }: { mensagem: string; onTentar: () => void }) {
  return (
    <div className="estado estado-erro" role="alert">
      <p>{mensagem}</p>
      <button type="button" className="btn btn-contorno" onClick={onTentar}>Tentar novamente</button>
    </div>
  );
}

export function Vazio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="estado">
      <p className="estado-titulo">{titulo}</p>
      {children && <p className="texto-suave">{children}</p>}
    </div>
  );
}
