import { Lotus } from './Logo';

interface Props { src: string | null | undefined; alt: string; className?: string; rotulo?: string }

/** Mostra a foto real; sem foto, mostra um espaco reservado claramente identificado (nunca uma imagem ficticia). */
export function Foto({ src, alt, className = '', rotulo = 'Foto será adicionada' }: Props) {
  if (src) return <img className={`foto ${className}`} src={src} alt={alt} loading="lazy" decoding="async" />;
  return (
    <div className={`foto foto-reservada ${className}`} role="img" aria-label={`${alt} — ${rotulo.toLowerCase()}`}>
      <Lotus size={34} />
      <span>{rotulo}</span>
    </div>
  );
}
