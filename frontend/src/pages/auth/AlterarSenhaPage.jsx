import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound } from 'lucide-react';
import api, { ApiError } from '../../services/api';
import { FieldError, FormAlert } from '../../components/FieldError';

export function AlterarSenhaPage() {
  const [form, setForm] = useState({
    senha_atual: '',
    nova_senha: '',
    confirmar_nova_senha: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');
    setSuccessMessage('');

    const localErrors = {};
    if (!form.senha_atual) localErrors.senha_atual = ['Informe sua senha atual.'];
    if (!form.nova_senha) localErrors.nova_senha = ['Informe a nova senha.'];
    if (form.nova_senha !== form.confirmar_nova_senha) {
      localErrors.confirmar_nova_senha = ['A confirmação não coincide com a nova senha.'];
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/alterar-senha/', {
        senha_atual: form.senha_atual,
        nova_senha: form.nova_senha,
      });
      setSuccessMessage('Senha alterada com sucesso.');
      setForm({
        senha_atual: '',
        nova_senha: '',
        confirmar_nova_senha: '',
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fieldErrors || {});
        if (Object.keys(err.fieldErrors || {}).length === 0 || err.status !== 400) {
          setGeneralError(err.message);
        }
      } else {
        setGeneralError('Não foi possível alterar a senha.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-card">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/perfil" className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} />
          Voltar para o perfil
        </Link>
      </div>

      <div className="card card-padded">
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 className="page-title" style={{ fontSize: '1.75rem' }}>
            Alterar senha
          </h1>
          <p className="page-subtitle">
            Escolha uma nova senha forte para proteger sua conta.
          </p>
        </div>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <FormAlert type="error" message={generalError} />
          <FormAlert type="success" message={successMessage} />

          <div className="form-group">
            <label className="form-label" htmlFor="senha-atual">
              Senha atual
            </label>
            <input
              id="senha-atual"
              name="senha_atual"
              type="password"
              className={`input ${fieldErrors.senha_atual ? 'input-error' : ''}`}
              value={form.senha_atual}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />
            <FieldError fieldErrors={fieldErrors} name="senha_atual" />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="nova-senha">
              Nova senha
            </label>
            <input
              id="nova-senha"
              name="nova_senha"
              type="password"
              className={`input ${fieldErrors.nova_senha ? 'input-error' : ''}`}
              value={form.nova_senha}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />
            <FieldError fieldErrors={fieldErrors} name="nova_senha" />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="confirmar-nova-senha">
              Confirmar nova senha
            </label>
            <input
              id="confirmar-nova-senha"
              name="confirmar_nova_senha"
              type="password"
              className={`input ${fieldErrors.confirmar_nova_senha ? 'input-error' : ''}`}
              value={form.confirmar_nova_senha}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />
            <FieldError fieldErrors={fieldErrors} name="confirmar_nova_senha" />
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            <KeyRound size={17} />
            {submitting ? 'Atualizando...' : 'Atualizar senha'}
          </button>
        </form>
      </div>
    </div>
  );
}
