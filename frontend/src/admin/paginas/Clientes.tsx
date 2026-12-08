import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Carregando, ErroCarregamento, Vazio } from '../../components/Estados';
import { useFetch } from '../../hooks/useFetch';
import { usePageTitle } from '../../hooks/usePageTitle';
import { formatarData } from '../../lib/datas';
import { adminApi } from '../../services/admin';
import { NomeClienteModal } from '../NomeClienteModal';
import { useDebounce, useToast } from '../ui';

export default function Clientes() {
  usePageTitle('Clientes');
  const notificar = useToast();
  const [busca, setBusca] = useState('');
  const termo = useDebounce(busca.trim());
  const [novo, setNovo] = useState(false);
  const { data, loading, error, reload } = useFetch(() => adminApi.clientes(termo), [termo]);

  return (
    <>
      <header className="admin-topo">
        <div><h1>Clientes</h1><p className="texto-suave">As clientes são criadas ao cadastrar um agendamento. Só o nome é necessário.</p></div>
        <button type="button" className="btn btn-principal" onClick={() => setNovo(true)}>Nova cliente</button>
      </header>
      <div className="busca"><label className="sr-only" htmlFor="busca-clientes">Buscar cliente</label>
        <input id="busca-clientes" type="search" placeholder="Buscar por nome" value={busca} onChange={(e) => setBusca(e.target.value)} /></div>
      {loading && <Carregando texto="Carregando clientes…" />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && data.length === 0 && <Vazio titulo={termo ? 'Nenhuma cliente encontrada.' : 'Ainda não há clientes.'}>{termo ? 'Tente outro nome.' : 'Elas aparecem aqui conforme você cadastra atendimentos.'}</Vazio>}
      {data && data.length > 0 && (
        <div className="tabela-rolagem">
          <table className="tabela">
            <caption className="sr-only">Lista de clientes</caption>
            <thead><tr><th>Nome</th><th>Atendimentos</th><th>Último atendimento</th></tr></thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id}>
                  <td><Link to={`/admin/clientes/${c.id}`}><strong>{c.nome}</strong></Link></td>
                  <td>{c.totalAtendimentos}</td>
                  <td>{c.ultimoAtendimento ? formatarData(c.ultimoAtendimento) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {novo && <NomeClienteModal titulo="Nova cliente" onFechar={() => setNovo(false)} onSalvar={async (nome) => { await adminApi.criarCliente(nome); notificar('Cliente cadastrada.'); setNovo(false); reload(); }} />}
    </>
  );
}
