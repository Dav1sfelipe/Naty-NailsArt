import { Link } from 'react-router-dom';
import { Carregando, ErroCarregamento, Vazio } from '../components/Estados';
import { Foto } from '../components/Foto';
import { PortfolioCard, ServicoCard } from '../components/Cards';
import { Titulo } from '../components/Titulo';
import { IconeCoracao, IconeDiamante, IconeEscudo } from '../components/Icones';
import { WhatsAppIcon } from '../components/WhatsAppButton';
import { useEstabelecimento } from '../hooks/EstabelecimentoContext';
import { useFetch } from '../hooks/useFetch';
import { usePageTitle } from '../hooks/usePageTitle';
import { enderecoCompleto, linkWhatsapp } from '../lib/contato';
import { temTexto } from '../lib/format';
import { api } from '../services/api';

/** Quantos trabalhos aparecem em destaque na Home. */
export const DESTAQUES_PORTFOLIO = 5;
const FRASE_PADRAO = 'Suas unhas ainda mais incríveis';

/** Duas ultimas palavras em italico rosé, como no layout aprovado. */
export function FraseHero({ frase }: { frase: string }) {
  const palavras = frase.trim().split(/\s+/);
  if (palavras.length < 3) return <>{frase}</>;
  return <>{palavras.slice(0, -2).join(' ')} <em>{palavras.slice(-2).join(' ')}</em></>;
}

const DIFERENCIAIS = [
  { titulo: 'Atendimento personalizado', texto: 'Cada cliente é única: o design é pensado para você.', Icone: IconeDiamante },
  { titulo: 'Produtos de alta qualidade', texto: 'Materiais selecionados para um acabamento duradouro.', Icone: IconeEscudo },
  { titulo: 'Beleza e autoestima', texto: 'Cuidado que vai além das unhas.', Icone: IconeCoracao },
];

export default function Home() {
  usePageTitle();
  const { dados } = useEstabelecimento();
  const servicos = useFetch(api.servicos);
  const portfolio = useFetch(api.portfolio);
  const wa = linkWhatsapp(dados?.whatsapp, 'Olá! Vim pelo site e gostaria de mais informações.');
  const frase = temTexto(dados?.frase) ? dados!.frase! : FRASE_PADRAO;
  const heroImg = portfolio.data?.find((p) => p.imagemUrl)?.imagemUrl ?? null;
  const end = enderecoCompleto(dados);

  return (
    <>
      <section className="hero" aria-labelledby="hero-titulo">
        <div className="container hero-grade">
          <div className="hero-texto">
            <h1 id="hero-titulo"><FraseHero frase={frase} /></h1>
            <p className="hero-sub">Cuide de você com quem entende de beleza e bem-estar.</p>
            <div className="hero-acoes">
              {wa ? (
                <a className="btn btn-principal" href={wa} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon /> Falar no WhatsApp
                </a>
              ) : null}
              <Link className={wa ? 'btn btn-contorno' : 'btn btn-principal'} to="/portfolio">Ver portfólio</Link>
            </div>
          </div>
          <div className="hero-foto">
            <Foto src={heroImg} alt="Unhas feitas pela Natyelle" rotulo="Foto de destaque será adicionada" className="foto-hero" />
          </div>
        </div>
      </section>

      <section className="faixa" aria-label="Diferenciais">
        <ul className="container faixa-lista lista-limpa">
          {DIFERENCIAIS.map((d) => (
            <li key={d.titulo}>
              <span className="faixa-icone"><d.Icone /></span>
              <span className="faixa-texto"><strong>{d.titulo}</strong><span className="texto-suave">{d.texto}</span></span>
            </li>
          ))}
        </ul>
      </section>

      <section className="secao container" aria-labelledby="home-servicos">
        <Titulo id="home-servicos" sub="Tratamentos completos para suas unhas">Nossos serviços</Titulo>
        {servicos.loading && <Carregando texto="Carregando serviços…" />}
        {servicos.error && <ErroCarregamento mensagem={servicos.error} onTentar={servicos.reload} />}
        {servicos.data && servicos.data.length === 0 && <Vazio titulo="Serviços em breve." />}
        {servicos.data && servicos.data.length > 0 && (
          <>
            <div className="grade-servicos">{servicos.data.slice(0, 3).map((s) => <ServicoCard key={s.id} s={s} />)}</div>
            <p className="centro"><Link className="btn btn-contorno" to="/servicos">Ver todos os serviços</Link></p>
          </>
        )}
      </section>

      <section className="secao secao-nude" aria-labelledby="home-portfolio">
        <div className="container">
          <Titulo id="home-portfolio" sub="Inspiração para suas próximas unhas">Portfólio</Titulo>
          {portfolio.loading && <Carregando texto="Carregando portfólio…" />}
          {portfolio.error && <ErroCarregamento mensagem={portfolio.error} onTentar={portfolio.reload} />}
          {portfolio.data && portfolio.data.length === 0 && <Vazio titulo="Trabalhos em breve." />}
          {portfolio.data && portfolio.data.length > 0 && (
            <>
              <div className="grade-portfolio">{portfolio.data.slice(0, DESTAQUES_PORTFOLIO).map((p) => <PortfolioCard key={p.id} item={p} />)}</div>
              <p className="centro"><Link className="btn btn-contorno" to="/portfolio">Ver portfólio completo</Link></p>
            </>
          )}
        </div>
      </section>

      <section className="secao container sobre-resumo" aria-labelledby="home-sobre">
        <Foto src={dados?.fotoProfissionalUrl} alt="Natyelle" rotulo="Foto da profissional" className="foto-retrato" />
        <div>
          <h2 id="home-sobre">Conheça a Natyelle</h2>
          {temTexto(dados?.sobreTexto)
            ? <p className="texto-longo">{dados!.sobreTexto}</p>
            : <p className="texto-suave texto-longo">A apresentação da profissional será adicionada em breve.</p>}
          <Link className="btn btn-contorno" to="/sobre">Saiba mais</Link>
        </div>
      </section>

      <section className="secao secao-rosa" aria-labelledby="home-local">
        <div className="container centro">
          <h2 id="home-local">Onde estamos</h2>
          <p className={end ? 'texto-longo-centro' : 'texto-suave'}>{end ?? 'O endereço será informado em breve.'}</p>
          <Link className="btn btn-principal" to="/localizacao">Ver localização</Link>
        </div>
      </section>
    </>
  );
}
