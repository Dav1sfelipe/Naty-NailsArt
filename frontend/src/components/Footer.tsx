import { Link } from 'react-router-dom';
import { useEstabelecimento } from '../hooks/EstabelecimentoContext';
import { enderecoCompleto, linkSocial, linkWhatsapp } from '../lib/contato';
import { Logo } from './Logo';

export function Footer() {
  const { dados } = useEstabelecimento();
  const wa = linkWhatsapp(dados?.whatsapp);
  const ig = linkSocial(dados?.instagram, 'https://instagram.com/');
  const fb = linkSocial(dados?.facebook, 'https://facebook.com/');
  const end = enderecoCompleto(dados);

  return (
    <footer className="rodape">
      <div className="container rodape-grade">
        <div>
          <Logo />
          <p className="texto-suave rodape-frase">Cuidado, delicadeza e acabamento em cada detalhe.</p>
        </div>
        <div>
          <h3 className="rodape-titulo">Contato</h3>
          <ul className="lista-limpa">
            {wa && <li><a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>}
            {ig && <li><a href={ig} target="_blank" rel="noopener noreferrer">Instagram</a></li>}
            {fb && <li><a href={fb} target="_blank" rel="noopener noreferrer">Facebook</a></li>}
            {!wa && !ig && !fb && <li className="texto-suave">Contatos em breve.</li>}
          </ul>
        </div>
        <div>
          <h3 className="rodape-titulo">Onde estamos</h3>
          {end ? <p>{end}</p> : <p className="texto-suave">Endereço em breve.</p>}
          <p><Link to="/localizacao">Ver no mapa</Link></p>
        </div>
      </div>
      <div className="container rodape-base">
        <small>© {new Date().getFullYear()} NATYELLE NAIL DESIGNER. Seus dados pessoais são tratados conforme a LGPD.</small>
        <Link to="/login" className="rodape-admin">Área da profissional</Link>
      </div>
    </footer>
  );
}
