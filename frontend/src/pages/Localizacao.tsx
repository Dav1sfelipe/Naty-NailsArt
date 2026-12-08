import { Carregando } from '../components/Estados';
import { BannerPagina } from '../components/BannerPagina';
import { useEstabelecimento } from '../hooks/EstabelecimentoContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { enderecoCompleto, linksMapa } from '../lib/contato';
import { temTexto } from '../lib/format';

export default function Localizacao() {
  usePageTitle('Localização');
  const { dados, carregando } = useEstabelecimento();
  const mapa = linksMapa(dados);
  const end = enderecoCompleto(dados);

  return (
    <>
      <BannerPagina titulo="Localização" sub="Venha nos visitar" />
      <section className="secao container">
      {carregando && <Carregando />}
      {!carregando && !mapa && (
        <div className="estado"><p className="estado-titulo">O endereço será informado em breve.</p>
          <p className="texto-suave">Enquanto isso, fale conosco pelo WhatsApp ou pelas redes sociais.</p></div>
      )}
      {mapa && (
        <div className="local-grade">
          <div className="local-info">
            {end && <address className="local-endereco">
              <strong>{dados!.endereco}</strong>
              {temTexto(dados!.bairro) && <span>{dados!.bairro}</span>}
              <span>{[dados!.cidade, dados!.estado].filter(temTexto).join(' - ')}</span>
              {temTexto(dados!.cep) && <span>CEP {dados!.cep}</span>}
            </address>}
            <div className="local-acoes">
              <a className="btn btn-principal" href={mapa.abrir} target="_blank" rel="noopener noreferrer">Abrir no Google Maps</a>
              <a className="btn btn-contorno" href={mapa.rota} target="_blank" rel="noopener noreferrer">Traçar rota</a>
            </div>
          </div>
          <iframe className="local-mapa" title="Mapa com a localização do estabelecimento" src={mapa.embed}
                  loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </div>
      )}
    </section>
    </>
  );
}
