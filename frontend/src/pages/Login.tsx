import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { useAuth } from '../hooks/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { ApiError } from '../services/api';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  usePageTitle('Entrar');
  const { usuario, entrar } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<{ email?: string; senha?: string; geral?: string }>({});
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/admin" replace />;

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    const novos: typeof erros = {};
    if (!email.trim()) novos.email = 'Informe o e-mail.';
    else if (!EMAIL_RE.test(email.trim())) novos.email = 'E-mail inválido.';
    if (!senha) novos.senha = 'Informe a senha.';
    setErros(novos);
    if (novos.email || novos.senha) return;

    setEnviando(true);
    try {
      await entrar(email.trim(), senha);
      navigate('/admin', { replace: true });
    } catch (err) {
      setErros({ geral: err instanceof ApiError ? err.message : 'Não foi possível entrar. Tente novamente.' });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login-pagina">
      <form className="login-cartao" onSubmit={aoEnviar} noValidate aria-labelledby="login-titulo">
        <Link to="/" aria-label="Voltar ao site" className="login-logo"><Logo /></Link>
        <h1 id="login-titulo">Área da profissional</h1>
        {import.meta.env.VITE_PREVIEW === 'true' && <p className="aviso-demo-login" role="note">Demonstração: entre com qualquer e-mail e senha. Os dados voltam ao início ao recarregar a página.</p>}
        {erros.geral && <p className="alerta" role="alert">{erros.geral}</p>}
        <label className="campo">
          <span>E-mail</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)}
                 aria-invalid={!!erros.email} aria-describedby={erros.email ? 'erro-email' : undefined} />
          {erros.email && <small id="erro-email" className="campo-erro">{erros.email}</small>}
        </label>
        <label className="campo">
          <span>Senha</span>
          <input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)}
                 aria-invalid={!!erros.senha} aria-describedby={erros.senha ? 'erro-senha' : undefined} />
          {erros.senha && <small id="erro-senha" className="campo-erro">{erros.senha}</small>}
        </label>
        <button type="submit" className="btn btn-principal btn-cheio" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        <Link to="/" className="voltar">Voltar ao site</Link>
      </form>
    </div>
  );
}
