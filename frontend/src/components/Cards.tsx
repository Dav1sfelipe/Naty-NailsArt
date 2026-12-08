import { Link } from 'react-router-dom';
import { formatDuracao, formatPreco } from '../lib/format';
import type { ItemPortfolio, Servico } from '../services/types';
import { Foto } from './Foto';

export function ServicoCard({ s }: { s: Servico }) {
  return (
    <article className="cartao cartao-servico">
      <Foto src={s.imagemUrl} alt={s.nome} className="foto-servico" />
      <div className="cartao-corpo">
        <h3>{s.nome}</h3>
        {s.descricao && <p className="texto-suave">{s.descricao}</p>}
        <p className="servico-meta">
          <span className="servico-preco">{formatPreco(s.preco)}</span>
          <span className="servico-duracao">{formatDuracao(s.duracaoMinutos)}</span>
        </p>
      </div>
    </article>
  );
}

export function PortfolioCard({ item }: { item: ItemPortfolio }) {
  return (
    <Link to={`/portfolio/${item.id}`} className="portfolio-card" aria-label={`Ver detalhes: ${item.titulo}`}>
      <Foto src={item.imagemUrl} alt={item.titulo} className="foto-portfolio" />
      <span className="portfolio-card-info">
        <span className="portfolio-card-titulo">{item.titulo}</span>
        <span className="portfolio-card-cat">{item.categoria}</span>
      </span>
    </Link>
  );
}
