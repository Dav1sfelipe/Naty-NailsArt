import { Carregando, ErroCarregamento, Vazio } from '../components/Estados';
import { ServicoCard } from '../components/Cards';
import { BannerPagina } from '../components/BannerPagina';
import { useFetch } from '../hooks/useFetch';
import { usePageTitle } from '../hooks/usePageTitle';
import { api } from '../services/api';

export default function Servicos() {
  usePageTitle('Serviços');
  const { data, loading, error, reload } = useFetch(api.servicos);
  return (
    <>
      <BannerPagina titulo="Serviços" sub="Valores e tempo estimado de cada procedimento" />
      <section className="secao container">
      {loading && <Carregando texto="Carregando serviços…" />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && data.length === 0 && <Vazio titulo="Nenhum serviço disponível no momento." />}
      {data && data.length > 0 && <div className="grade-servicos">{data.map((s) => <ServicoCard key={s.id} s={s} />)}</div>}
    </section>
    </>
  );
}
