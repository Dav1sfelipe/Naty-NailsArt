import { Foto } from '../components/Foto';
import { BannerPagina } from '../components/BannerPagina';
import { useEstabelecimento } from '../hooks/EstabelecimentoContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { paraLista, temTexto } from '../lib/format';

function Bloco({ titulo, itens }: { titulo: string; itens: string[] }) {
  if (itens.length === 0) return null;
  return (
    <div className="sobre-bloco">
      <h3>{titulo}</h3>
      <ul>{itens.map((i) => <li key={i}>{i}</li>)}</ul>
    </div>
  );
}

export default function Sobre() {
  usePageTitle('Sobre');
  const { dados, carregando } = useEstabelecimento();
  const especialidades = paraLista(dados?.sobreEspecialidades);
  const experiencia = paraLista(dados?.sobreExperiencia);
  const diferenciais = paraLista(dados?.sobreDiferenciais);
  const vazio = !carregando && !temTexto(dados?.sobreTexto) && !especialidades.length && !experiencia.length && !diferenciais.length;

  return (
    <>
      <BannerPagina titulo="Sobre a Natyelle" />
      <section className="secao container">
      <div className="sobre-grade">
        <Foto src={dados?.fotoProfissionalUrl} alt="Natyelle" rotulo="Foto da profissional" className="foto-retrato" />
        <div>
          {temTexto(dados?.sobreTexto) && <p className="texto-longo">{dados!.sobreTexto}</p>}
          {vazio && <p className="texto-suave texto-longo">A apresentação da profissional será adicionada em breve.</p>}
          <Bloco titulo="Especialidades" itens={especialidades} />
          <Bloco titulo="Experiência" itens={experiencia} />
          <Bloco titulo="Diferenciais do atendimento" itens={diferenciais} />
        </div>
      </div>
    </section>
    </>
  );
}
