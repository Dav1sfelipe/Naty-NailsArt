import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { IconeUsuaria } from './Icones';
import { Logo } from './Logo';

const LINKS = [
  { to: '/', rotulo: 'Início', end: true },
  { to: '/servicos', rotulo: 'Serviços' },
  { to: '/portfolio', rotulo: 'Portfólio' },
  { to: '/sobre', rotulo: 'Sobre' },
  { to: '/localizacao', rotulo: 'Localização' },
];

export function Header() {
  const [aberto, setAberto] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setAberto(false), [pathname]);

  return (
    <header className="cabecalho">
      <div className="cabecalho-linha">
        <Link to="/" className="logo-link" aria-label="NATYELLE NAIL DESIGNER — página inicial"><Logo /></Link>
        <button type="button" className="menu-botao" aria-expanded={aberto} aria-controls="menu-principal"
                onClick={() => setAberto((a) => !a)}>
          <span className="sr-only">{aberto ? 'Fechar menu' : 'Abrir menu'}</span>
          <span className="menu-icone" aria-hidden="true" />
        </button>
        <nav id="menu-principal" className={`menu ${aberto ? 'menu-aberto' : ''}`} aria-label="Principal">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className="menu-link">{l.rotulo}</NavLink>
          ))}
          <Link to="/login" className="btn btn-suave menu-entrar"><IconeUsuaria /> Entrar</Link>
        </nav>
      </div>
    </header>
  );
}
