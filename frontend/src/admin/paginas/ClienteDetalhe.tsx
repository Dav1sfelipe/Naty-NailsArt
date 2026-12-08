import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Carregando, ErroCarregamento, Vazio } from '../../components/Estados';
import { useFetch } from '../../hooks/useFetch';
import { usePageTitle } from '../../hooks/usePageTitle';
import { formatarData } from '../../lib/datas';
import { formatPreco } from '../../lib/format';
import { adminApi } from '../../services/admin';
import { NomeClienteModal } from '../NomeClienteModal';
import { StatusBadge, mensagemDeErro, useConfirmar, useToast } from '../ui';

export default function ClienteDetalhe() {
  const id = Number(useParams().id);
  const navegar = useNavigate();
  const notificar = useToast();
  const confirmar = useConfirmar();
  const { data, loading, error, reload } = useFetch(() => adminApi.cliente(id), [id]);
  const [renomear, setRenomear] = useState(false);
  usePageTitle(data?.nome ?? 'Cliente');

  async function excluir() {
    if (!data || !(await confirmar({ titulo: 'Excluir esta cliente?', texto: `${data.nome} será removida. Isso só é possível se ela não tiver atendimentos registrados.`, confirmar: 'Excluir', perigo: true }))) return;
    try { await adminApi.excluirCliente(id); notificar('Cliente excluída.'); navegar('/admin/clientes'); } catch (e) { notificar(mensagemDeErro(e), 'erro'); }
  }

  return (
    <>
      <p><Link to="/admin/clientes" className="voltar">Voltar às clientes</Link></p>
      {loading && <Carregando />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && (
        <>
          <header className="admin-topo">
            <h1>{data.nome}</h1>
            <div className="admin-acoes">
              <button type="button" className="btn btn-contorno" onClick={() => setRenomear(true)}>Renomear</button>
              <button type="button" className="btn btn-perigo-contorno" onClick={() => void excluir()}>Excluir</button>
            </div>
          </header>
          <section className="painel" aria-labelledby="realizados">
            <h2 id="realizados">Serviços realizados</h2>
            {data.servicosRealizados.length === 0 ? <p className="texto-suave">Nenhum serviço concluído ainda.</p> : (
              <ul className="lista-simples">{data.servicosRealizados.map((s) => <li key={s.servico}><strong>{s.servico}</strong> · {s.quantidade}×</li>)}</ul>
            )}
          </section>
          <section className="painel" aria-labelledby="historico">
            <h2 id="historico">Histórico de atendimentos</h2>
            {data.atendimentos.length === 0 ? <Vazio titulo="Sem atendimentos registrados." /> : (
              <div className="tabela-rolagem">
                <table className="tabela">
                  <thead><tr><th>Data</th><th>Horário</th><th>Serviço</th><th>Valor</th><th>Status</th></tr></thead>
                  <tbody>
                    {data.atendimentos.map((a) => (
                      <tr key={a.id} className={a.status === 'CANCELADO' ? 'linha-cancelada' : undefined}>
                        <td>{formatarData(a.data)}</td><td>{a.horaInicio}–{a.horaFim}</td><td>{a.servicoNome}</td><td>{formatPreco(a.valor)}</td><td><StatusBadge status={a.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          {renomear && <NomeClienteModal titulo="Renomear cliente" inicial={data.nome} onFechar={() => setRenomear(false)} onSalvar={async (nome) => { await adminApi.renomearCliente(id, nome); notificar('Nome atualizado.'); setRenomear(false); reload(); }} />}
        </>
      )}
    </>
  );
}
