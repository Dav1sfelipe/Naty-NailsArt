import { useMemo, useState } from 'react';
import { Carregando, ErroCarregamento, Vazio } from '../components/Estados';
import { PortfolioCard } from '../components/Cards';
import { BannerPagina } from '../components/BannerPagina';
import { useFetch } from '../hooks/useFetch';
import { usePageTitle } from '../hooks/usePageTitle';
import { api } from '../services/api';

const TODAS = 'Todas';

export default function Portfolio() {
  usePageTitle('Portfólio');
  const { data, loading, error, reload } = useFetch(api.portfolio);
  const [categoria, setCategoria] = useState(TODAS);
  const categorias = useMemo(() => [TODAS, ...Array.from(new Set((data ?? []).map((i) => i.categoria))).sort((a, b) => a.localeCompare(b, 'pt-BR'))], [data]);
  const itens = (data ?? []).filter((i) => categoria === TODAS || i.categoria === categoria);

  return (
    <>
      <BannerPagina titulo="Nosso portfólio" sub="Inspiração para suas próximas unhas" />
      <section className="secao container">
      {loading && <Carregando texto="Carregando portfólio…" />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && data.length === 0 && <Vazio titulo="Os trabalhos serão publicados em breve." />}
      {data && data.length > 0 && (
        <>
          <div className="filtros" role="group" aria-label="Filtrar por categoria">
            {categorias.map((c) => (
              <button key={c} type="button" className="filtro" aria-pressed={c === categoria} onClick={() => setCategoria(c)}>{c}</button>
            ))}
          </div>
          <div className="grade-portfolio" aria-live="polite">{itens.map((i) => <PortfolioCard key={i.id} item={i} />)}</div>
        </>
      )}
    </section>
    </>
  );
}
