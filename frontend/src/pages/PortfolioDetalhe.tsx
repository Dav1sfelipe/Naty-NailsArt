import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Carregando, ErroCarregamento, Vazio } from '../components/Estados';
import { Foto } from '../components/Foto';
import { WhatsAppIcon } from '../components/WhatsAppButton';
import { useEstabelecimento } from '../hooks/EstabelecimentoContext';
import { useFetch } from '../hooks/useFetch';
import { usePageTitle } from '../hooks/usePageTitle';
import { linkWhatsapp } from '../lib/contato';
import { api } from '../services/api';

export default function PortfolioDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { dados } = useEstabelecimento();
  const { data, loading, error, reload } = useFetch(api.portfolio);

  const lista = data ?? [];
  const indice = lista.findIndex((i) => String(i.id) === id);
  const item = indice >= 0 ? lista[indice] : null;
  usePageTitle(item?.titulo);

  const ir = (delta: number) => {
    if (lista.length < 2 || indice < 0) return;
    navigate(`/portfolio/${lista[(indice + delta + lista.length) % lista.length].id}`);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') ir(-1); if (e.key === 'ArrowRight') ir(1); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const wa = item ? linkWhatsapp(dados?.whatsapp, `Olá! Gostei do trabalho "${item.titulo}" que vi no site.`) : null;

  return (
    <section className="secao container">
      <p><Link to="/portfolio" className="voltar">Voltar ao portfólio</Link></p>
      {loading && <Carregando />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && !item && <Vazio titulo="Trabalho não encontrado.">Ele pode ter sido removido. Veja os outros trabalhos no portfólio.</Vazio>}
      {item && (
        <div className="detalhe">
          <div className="detalhe-galeria">
            <Foto src={item.imagemUrl} alt={item.titulo} className="foto-detalhe" />
            {lista.length > 1 && (
              <div className="detalhe-setas">
                <button type="button" className="seta" onClick={() => ir(-1)} aria-label="Trabalho anterior">‹</button>
                <button type="button" className="seta" onClick={() => ir(1)} aria-label="Próximo trabalho">›</button>
              </div>
            )}
            {lista.length > 1 && (
              <ul className="miniaturas lista-limpa" aria-label="Outros trabalhos">
                {lista.map((m) => (
                  <li key={m.id}>
                    <Link to={`/portfolio/${m.id}`} aria-label={m.titulo} aria-current={m.id === item.id ? 'true' : undefined} className="miniatura">
                      <Foto src={m.imagemUrl} alt={m.titulo} rotulo="Sem foto" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="detalhe-info">
            <p className="detalhe-cat">{item.categoria}</p>
            <h1>{item.titulo}</h1>
            {item.descricao && <p className="texto-longo">{item.descricao}</p>}
            {wa && <a className="btn btn-principal" href={wa} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Conversar sobre este trabalho</a>}
          </div>
        </div>
      )}
    </section>
  );
}
