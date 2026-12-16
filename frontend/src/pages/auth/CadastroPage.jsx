import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError } from '../../services/api';
import { FieldError, FormAlert } from '../../components/FieldError';

export function CadastroPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nome: '',
    email: '',
    senha: '',
    confirmarSenha: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setGeneralError('');
    setFieldErrors({});

    const localErrors = {};
    if (!form.nome.trim()) localErrors.nome = ['Informe seu nome.'];
    if (!form.email.trim()) localErrors.email = ['Informe seu e-mail.'];
    if (!form.senha) localErrors.senha = ['Informe uma senha.'];
    if (form.senha !== form.confirmarSenha) {
      localErrors.confirmarSenha = ['As senhas não coincidem.'];
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        nome: form.nome,
        email: form.email,
        senha: form.senha,
      });
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fieldErrors || {});
        if (Object.keys(err.fieldErrors || {}).length === 0 || err.status !== 400) {
          setGeneralError(err.message);
        }
      } else {
        setGeneralError('Não foi possível concluir o cadastro.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-card card card-padded">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 className="page-title" style={{ fontSize: '1.85rem' }}>
          Criar conta
        </h1>
        <p className="page-subtitle">
          Torne-se sócio do XCineclube para reservar lugares e avaliar filmes.
        </p>
      </div>

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <FormAlert type="error" message={generalError} />

        <div className="form-group">
          <label className="form-label" htmlFor="cadastro-nome">
            Nome completo
          </label>
          <input
            id="cadastro-nome"
            name="nome"
            type="text"
            className={`input ${fieldErrors.nome ? 'input-error' : ''}`}
            placeholder="Seu nome"
            value={form.nome}
            onChange={handleChange}
            autoComplete="name"
            required
          />
          <FieldError fieldErrors={fieldErrors} name="nome" />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="cadastro-email">
            E-mail
          </label>
          <input
            id="cadastro-email"
            name="email"
            type="email"
            className={`input ${fieldErrors.email ? 'input-error' : ''}`}
            placeholder="voce@exemplo.com"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
          <FieldError fieldErrors={fieldErrors} name="email" />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="cadastro-senha">
            Senha
          </label>
          <input
            id="cadastro-senha"
            name="senha"
            type="password"
            className={`input ${fieldErrors.senha ? 'input-error' : ''}`}
            placeholder="Mínimo de 8 caracteres"
            value={form.senha}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />
          <FieldError fieldErrors={fieldErrors} name="senha" />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="cadastro-confirmar-senha">
            Confirmar senha
          </label>
          <input
            id="cadastro-confirmar-senha"
            name="confirmarSenha"
            type="password"
            className={`input ${fieldErrors.confirmarSenha ? 'input-error' : ''}`}
            placeholder="Repita a senha"
            value={form.confirmarSenha}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />
          <FieldError fieldErrors={fieldErrors} name="confirmarSenha" />
        </div>

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          <UserPlus size={18} />
          {submitting ? 'Criando conta...' : 'Criar conta'}
        </button>

        <p style={{ margin: '0.25rem 0 0', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Já possui cadastro?{' '}
          <Link to="/login" style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>
            Entrar
          </Link>
        </p>
      </form>
    </div>
  );
}
