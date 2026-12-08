import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { useAuth } from '../hooks/AuthContext';
import { ConfirmProvider, ToastProvider } from './ui';

const ITENS = [
  { to: '/admin', rotulo: 'Dashboard', end: true },
  { to: '/admin/agendamentos', rotulo: 'Agendamentos' },
  { to: '/admin/calendario', rotulo: 'Calendário' },
  { to: '/admin/clientes', rotulo: 'Clientes' },
  { to: '/admin/servicos', rotulo: 'Serviços' },
  { to: '/admin/portfolio', rotulo: 'Portfólio' },
  { to: '/admin/horarios', rotulo: 'Horários' },
  { to: '/admin/perfil', rotulo: 'Meu perfil' },
];

export function AdminLayout() {
  const { sair } = useAuth();
  const navegar = useNavigate();
  const { pathname } = useLocation();
  const [aberto, setAberto] = useState(false);
  useEffect(() => { setAberto(false); window.scrollTo?.(0, 0); }, [pathname]);

  return (
    <ToastProvider>
      <ConfirmProvider>
        <div className="admin">
          <aside className={`admin-lateral ${aberto ? 'admin-lateral-aberta' : ''}`}>
            <div className="admin-lateral-topo">
              <Link to="/admin" className="logo-link" aria-label="Painel — início"><Logo /></Link>
              <button type="button" className="menu-botao" aria-expanded={aberto} aria-controls="menu-admin" onClick={() => setAberto((a) => !a)}>
                <span className="sr-only">{aberto ? 'Fechar menu' : 'Abrir menu'}</span><span className="menu-icone" aria-hidden="true" />
              </button>
            </div>
            <nav id="menu-admin" className="admin-menu" aria-label="Painel">
              {ITENS.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className="admin-link">{i.rotulo}</NavLink>)}
              <Link to="/" className="admin-link admin-link-suave">Ver o site</Link>
              <button type="button" className="admin-link admin-sair" onClick={async () => { await sair(); navegar('/login', { replace: true }); }}>Sair</button>
            </nav>
          </aside>
          <main className="admin-conteudo" id="conteudo-admin"><Outlet /></main>
        </div>
      </ConfirmProvider>
    </ToastProvider>
  );
}
