import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError } from '../../services/api';
import { FieldError, FormAlert } from '../../components/FieldError';

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const fromPath = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/';

  if (isAuthenticated) {
    return <Navigate to={fromPath} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setGeneralError('');
    setFieldErrors({});

    const localErrors = {};
    if (!email.trim()) localErrors.username = ['Informe seu e-mail.'];
    if (!password) localErrors.password = ['Informe sua senha.'];
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setSubmitting(true);
    try {
      const me = await login(email, password);
      if (location.state?.from?.pathname) {
        navigate(fromPath, { replace: true });
      } else {
        navigate(me?.is_staff ? '/admin/validar' : '/', { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fieldErrors || {});
        if (err.status === 401) {
          setGeneralError('E-mail ou senha inválidos.');
        } else if (Object.keys(err.fieldErrors || {}).length === 0 || err.status !== 400) {
          setGeneralError(err.message);
        }
      } else {
        setGeneralError('Não foi possível entrar. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-card card card-padded">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 className="page-title" style={{ fontSize: '1.85rem' }}>
          Entrar
        </h1>
        <p className="page-subtitle">
          Acesse sua conta com o e-mail cadastrado.
        </p>
      </div>

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <FormAlert type="error" message={generalError} />

        <div className="form-group">
          <label className="form-label" htmlFor="login-email">
            E-mail
          </label>
          <input
            id="login-email"
            name="username"
            type="email"
            className={`input ${fieldErrors.username ? 'input-error' : ''}`}
            placeholder="voce@exemplo.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldErrors((prev) => ({ ...prev, username: undefined }));
            }}
            autoComplete="email"
            required
          />
          <FieldError fieldErrors={fieldErrors} name="username" />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="login-password">
            Senha
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            className={`input ${fieldErrors.password ? 'input-error' : ''}`}
            placeholder="Sua senha"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }}
            autoComplete="current-password"
            required
          />
          <FieldError fieldErrors={fieldErrors} name="password" />
        </div>

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          <LogIn size={18} />
          {submitting ? 'Entrando...' : 'Entrar'}
        </button>

        <p style={{ margin: '0.25rem 0 0', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Ainda não tem conta?{' '}
          <Link to="/cadastro" style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>
            Criar conta
          </Link>
        </p>
      </form>
    </div>
  );
}
