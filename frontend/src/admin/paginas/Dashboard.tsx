import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Carregando, ErroCarregamento, Vazio } from '../../components/Estados';
import { useAuth } from '../../hooks/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { usePageTitle } from '../../hooks/usePageTitle';
import { formatarData, rotuloDataLonga } from '../../lib/datas';
import { adminApi } from '../../services/admin';
import { AgendamentoForm } from '../AgendamentoForm';
import { StatusBadge } from '../ui';

export default function Dashboard() {
  usePageTitle('Painel');
  const { usuario } = useAuth();
  const { data, loading, error, reload } = useFetch(() => adminApi.dashboard());
  const [novo, setNovo] = useState(false);

  return (
    <>
      <header className="admin-topo">
        <div>
          <h1>Olá, {usuario?.nome}</h1>
          <p className="texto-suave">{data ? `${rotuloDataLonga(data.hoje)}. Aqui está o resumo da sua agenda.` : 'Aqui está o resumo da sua agenda.'}</p>
        </div>
        <button type="button" className="btn btn-principal" onClick={() => setNovo(true)}>Novo agendamento</button>
      </header>

      {loading && <Carregando texto="Carregando resumo…" />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && (
        <>
          <section className="cartoes-resumo" aria-label="Resumo">
            <div className="cartao-resumo"><strong>{data.agendamentosHoje}</strong><span>Agendamentos hoje</span></div>
            <div className="cartao-resumo"><strong>{data.agendamentosSemana}</strong><span>Agendamentos na semana</span></div>
            <div className="cartao-resumo cartao-confirmado"><strong>{data.confirmados}</strong><span>Confirmados</span></div>
            <div className="cartao-resumo cartao-pendente"><strong>{data.pendentes}</strong><span>Pendentes</span></div>
            <div className="cartao-resumo cartao-cancelado"><strong>{data.cancelados}</strong><span>Cancelados</span></div>
          </section>
          <p className="texto-suave nota-semana">Confirmados, pendentes e cancelados referem-se à semana de {formatarData(data.semanaInicio)} a {formatarData(data.semanaFim)}.</p>

          <section className="painel" aria-labelledby="proximos-titulo">
            <div className="painel-topo">
              <h2 id="proximos-titulo">Próximos atendimentos</h2>
              <Link to="/admin/agendamentos">Ver todos</Link>
            </div>
            {data.proximos.length === 0 ? <Vazio titulo="Nenhum atendimento pendente ou confirmado pela frente." /> : (
              <ul className="lista-proximos lista-limpa">
                {data.proximos.map((a) => (
                  <li key={a.id}>
                    <span className="proximo-quando"><strong>{formatarData(a.data)}</strong> · {a.horaInicio}</span>
                    <span className="proximo-quem"><strong>{a.clienteNome}</strong><span className="texto-suave">{a.servicoNome}</span></span>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="painel painel-chamada">
            <div><h2>Organize sua agenda com facilidade</h2><p className="texto-suave">Veja os horários ocupados e livres e cadastre atendimentos direto no calendário.</p></div>
            <Link className="btn btn-contorno" to="/admin/calendario">Ver calendário</Link>
          </section>
        </>
      )}
      {novo && <AgendamentoForm onFechar={() => setNovo(false)} onSalvo={() => { setNovo(false); reload(); }} />}
    </>
  );
}
