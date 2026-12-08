import { useEffect, useState, type FormEvent } from 'react';
import { Carregando, ErroCarregamento } from '../../components/Estados';
import { useFetch } from '../../hooks/useFetch';
import { usePageTitle } from '../../hooks/usePageTitle';
import { ApiError, adminApi } from '../../services/admin';
import type { Estabelecimento } from '../../services/types';
import { Alerta, Campo, CampoImagem, mensagemDeErro, useToast } from '../ui';

type Texto = Record<string, string>;
const CAMPOS_TEXTO = ['nome', 'frase', 'whatsapp', 'instagram', 'facebook', 'endereco', 'bairro', 'cidade', 'estado', 'cep', 'latitude', 'longitude',
  'sobreTexto', 'sobreEspecialidades', 'sobreExperiencia', 'sobreDiferenciais'] as const;

const paraTexto = (e: Estabelecimento): Texto => Object.fromEntries(CAMPOS_TEXTO.map((k) => [k, e[k] == null ? '' : String(e[k])]));
const num = (s: string): number | null => (s.trim() === '' ? null : Number(s.trim().replace(',', '.')));

export default function Perfil() {
  usePageTitle('Meu perfil');
  const notificar = useToast();
  const { data, loading, error, reload } = useFetch(adminApi.estabelecimento);
  const [f, setF] = useState<Texto>({});
  const [foto, setFoto] = useState<string | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  useEffect(() => { if (data) { setF(paraTexto(data)); setFoto(data.fotoProfissionalUrl); } }, [data]);

  const set = (k: string) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const campo = (k: string, rotulo: string, extra: { dica?: string; maxLength?: number; inputMode?: 'decimal' | 'tel' } = {}) => (
    <Campo rotulo={rotulo} erro={erros[k]} dica={extra.dica}>
      {(id, d) => <input id={id} aria-describedby={d} value={f[k] ?? ''} maxLength={extra.maxLength} inputMode={extra.inputMode} onChange={set(k)} aria-invalid={!!erros[k]} />}
    </Campo>
  );
  const area = (k: string, rotulo: string, dica?: string, linhas = 3) => (
    <Campo rotulo={rotulo} erro={erros[k]} dica={dica}>{(id, d) => <textarea id={id} aria-describedby={d} rows={linhas} value={f[k] ?? ''} onChange={set(k)} />}</Campo>
  );

  async function salvar(e: FormEvent) {
    e.preventDefault(); setGeral(null);
    const novos: Record<string, string> = {};
    const lat = num(f.latitude ?? ''), lng = num(f.longitude ?? '');
    if (!(f.nome ?? '').trim()) novos.nome = 'Informe o nome.';
    if (lat !== null && (Number.isNaN(lat) || lat < -90 || lat > 90)) novos.latitude = 'Latitude inválida (entre -90 e 90).';
    if (lng !== null && (Number.isNaN(lng) || lng < -180 || lng > 180)) novos.longitude = 'Longitude inválida (entre -180 e 180).';
    if ((f.estado ?? '').trim() && !/^[A-Za-z]{2}$/.test(f.estado.trim())) novos.estado = 'Use a sigla com 2 letras, por exemplo SP.';
    setErros(novos);
    if (Object.keys(novos).length) return;

    const t = (k: string) => (f[k] ?? '').trim() || null;
    const corpo: Estabelecimento = {
      nome: f.nome.trim(), frase: t('frase'), endereco: t('endereco'), bairro: t('bairro'), cidade: t('cidade'), estado: t('estado'), cep: t('cep'),
      latitude: lat, longitude: lng, whatsapp: t('whatsapp'), instagram: t('instagram'), facebook: t('facebook'), sobreTexto: t('sobreTexto'),
      sobreEspecialidades: t('sobreEspecialidades'), sobreExperiencia: t('sobreExperiencia'), sobreDiferenciais: t('sobreDiferenciais'), fotoProfissionalUrl: foto,
    };
    setSalvando(true);
    try { await adminApi.salvarEstabelecimento(corpo); notificar('Perfil salvo. O site já mostra as novas informações.'); reload(); }
    catch (err) {
      setGeral(mensagemDeErro(err));
      if (err instanceof ApiError && err.campos) setErros(err.campos);
    } finally { setSalvando(false); }
  }

  return (
    <>
      <header className="admin-topo"><div><h1>Meu perfil</h1><p className="texto-suave">Contato, endereço e apresentação exibidos no site. Campos vazios simplesmente não aparecem.</p></div></header>
      {loading && <Carregando />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && (
        <form className="formulario" onSubmit={salvar} noValidate>
          <Alerta texto={geral} />
          <section className="painel"><h2>Identidade e contato</h2>
            <div className="formulario-grade">
              {campo('nome', 'Nome do estabelecimento', { maxLength: 120 })}
              {campo('frase', 'Frase de apresentação (início do site)', { maxLength: 255 })}
              {campo('whatsapp', 'WhatsApp', { dica: 'Com DDD, por exemplo (11) 91234-5678. Enquanto estiver vazio, o botão do WhatsApp não aparece no site.', inputMode: 'tel', maxLength: 20 })}
              {campo('instagram', 'Instagram', { dica: '@usuario ou o link completo.' })}
              {campo('facebook', 'Facebook', { dica: 'Usuário ou o link completo.' })}
            </div>
          </section>
          <section className="painel"><h2>Endereço</h2>
            <div className="formulario-grade">
              {campo('endereco', 'Rua e número', { maxLength: 200 })}
              {campo('bairro', 'Bairro', { maxLength: 100 })}
              {campo('cidade', 'Cidade', { maxLength: 100 })}
              {campo('estado', 'Estado (sigla)', { maxLength: 2 })}
              {campo('cep', 'CEP', { maxLength: 9 })}
              {campo('latitude', 'Latitude (opcional)', { dica: 'Deixa o mapa mais preciso. Ex.: -23.550520', inputMode: 'decimal' })}
              {campo('longitude', 'Longitude (opcional)', { inputMode: 'decimal' })}
            </div>
          </section>
          <section className="painel"><h2>Sobre a profissional</h2>
            <div className="formulario-grade">
              <div className="span-2">{area('sobreTexto', 'Apresentação', undefined, 5)}</div>
              {area('sobreEspecialidades', 'Especialidades', 'Uma por linha.')}
              {area('sobreExperiencia', 'Experiência', 'Uma por linha.')}
              {area('sobreDiferenciais', 'Diferenciais do atendimento', 'Um por linha.')}
              <CampoImagem rotulo="Foto da profissional" valor={foto} onMudar={setFoto} />
            </div>
          </section>
          <p><button type="submit" className="btn btn-principal" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar perfil'}</button></p>
        </form>
      )}
    </>
  );
}
