import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Footer } from './Footer';
import { Header } from './Header';
import { WhatsAppButton } from './WhatsAppButton';

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo?.(0, 0); }, [pathname]);
  return (
    <>
      <a className="pular-conteudo" href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById('conteudo')?.focus(); }}>Pular para o conteúdo</a>
      {import.meta.env.VITE_PREVIEW === 'true' && (
        <div className="aviso-demo" role="note">Versão de demonstração com dados de exemplo. Fotos, contatos e endereço serão preenchidos no sistema completo.</div>
      )}
      <Header />
      <main id="conteudo" tabIndex={-1}><Outlet /></main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
