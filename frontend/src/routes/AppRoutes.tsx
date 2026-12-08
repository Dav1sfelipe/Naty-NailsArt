import { Suspense, lazy } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { Carregando } from '../components/Estados';
import { Layout } from '../components/Layout';
import { RequireAuth } from '../components/RequireAuth';
import Home from '../pages/Home';
import Localizacao from '../pages/Localizacao';
import Login from '../pages/Login';
import Portfolio from '../pages/Portfolio';
import PortfolioDetalhe from '../pages/PortfolioDetalhe';
import Servicos from '../pages/Servicos';
import Sobre from '../pages/Sobre';

// Painel administrativo: carregado sob demanda (o site publico nao baixa esse codigo).
const AdminLayout = lazy(() => import('../admin/AdminLayout').then((m) => ({ default: m.AdminLayout })));
const Dashboard = lazy(() => import('../admin/paginas/Dashboard'));
const Agendamentos = lazy(() => import('../admin/paginas/Agendamentos'));
const Calendario = lazy(() => import('../admin/paginas/Calendario'));
const Clientes = lazy(() => import('../admin/paginas/Clientes'));
const ClienteDetalhe = lazy(() => import('../admin/paginas/ClienteDetalhe'));
const ServicosAdmin = lazy(() => import('../admin/paginas/Servicos'));
const PortfolioAdmin = lazy(() => import('../admin/paginas/Portfolio'));
const Horarios = lazy(() => import('../admin/paginas/Horarios'));
const Perfil = lazy(() => import('../admin/paginas/Perfil'));

function NaoEncontrada({ admin = false }: { admin?: boolean }) {
  return (
    <section className="secao container centro">
      <h1>Página não encontrada</h1>
      <p className="texto-suave">O endereço pode estar incorreto ou a página foi removida.</p>
      <Link className="btn btn-principal" to={admin ? '/admin' : '/'}>{admin ? 'Voltar ao painel' : 'Voltar ao início'}</Link>
    </section>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<Carregando texto="Carregando…" />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<RequireAuth><AdminLayout /></RequireAuth>}>
          <Route index element={<Dashboard />} />
          <Route path="agendamentos" element={<Agendamentos />} />
          <Route path="calendario" element={<Calendario />} />
          <Route path="clientes" element={<Clientes />} />
          <Route path="clientes/:id" element={<ClienteDetalhe />} />
          <Route path="servicos" element={<ServicosAdmin />} />
          <Route path="portfolio" element={<PortfolioAdmin />} />
          <Route path="horarios" element={<Horarios />} />
          <Route path="perfil" element={<Perfil />} />
          <Route path="*" element={<NaoEncontrada admin />} />
        </Route>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="servicos" element={<Servicos />} />
          <Route path="portfolio" element={<Portfolio />} />
          <Route path="portfolio/:id" element={<PortfolioDetalhe />} />
          <Route path="sobre" element={<Sobre />} />
          <Route path="localizacao" element={<Localizacao />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
