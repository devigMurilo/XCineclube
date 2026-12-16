import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, LogOut, Save, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/FeedbackStates';
import { FieldError, FormAlert } from '../../components/FieldError';

export function PerfilPage() {
  const { user, refreshUser, updateProfile, logout } = useAuth();

  const [nome, setNome] = useState(user?.nome || '');
  const [loadingPage, setLoadingPage] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  const loadProfile = useCallback(async () => {
    setLoadingPage(true);
    setLoadError('');
    try {
      const me = await refreshUser();
      setNome(me?.nome || '');
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Não foi possível carregar seu perfil.');
    } finally {
      setLoadingPage(false);
    }
  }, [refreshUser]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess('');
    setFieldErrors({});

    if (!nome.trim()) {
      setFieldErrors({ nome: ['O nome não pode ficar em branco.'] });
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile({ nome });
      setNome(updated?.nome || nome.trim());
      setSaveSuccess('Perfil atualizado com sucesso.');
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fieldErrors || {});
        if (Object.keys(err.fieldErrors || {}).length === 0 || err.status !== 400) {
          setSaveError(err.message);
        }
      } else {
        setSaveError('Erro ao salvar alterações.');
      }
    } finally {
      setSaving(false);
    }
  }

  if (loadingPage) {
    return <LoadingState message="Carregando seu perfil..." />;
  }

  if (loadError) {
    return <ErrorState message={loadError} onRetry={loadProfile} />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Meu perfil</h1>
          <p className="page-subtitle">Gerencie seus dados de acesso ao XCineclube.</p>
        </div>
      </div>

      <div className="profile-grid">
        <section className="card card-padded">
          <h2 className="section-title">Dados pessoais</h2>
          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <FormAlert type="error" message={saveError} />
            <FormAlert type="success" message={saveSuccess} />

            <div className="form-group">
              <label className="form-label" htmlFor="perfil-nome">
                Nome
              </label>
              <input
                id="perfil-nome"
                name="nome"
                type="text"
                className={`input ${fieldErrors.nome ? 'input-error' : ''}`}
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value);
                  setFieldErrors({});
                }}
                required
              />
              <FieldError fieldErrors={fieldErrors} name="nome" />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="perfil-email">
                E-mail
              </label>
              <input
                id="perfil-email"
                type="email"
                className="input"
                value={user?.email || ''}
                disabled
                readOnly
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </form>
        </section>

        <aside className="card card-padded form-stack">
          <div>
            <span className="detail-item-label">Tipo de conta</span>
            <div style={{ marginTop: '0.35rem' }}>
              {user?.is_staff ? (
                <span className="tag tag-gold">
                  <ShieldCheck size={15} />
                  Administrador
                </span>
              ) : (
                <span className="tag">
                  <UserCheck size={15} />
                  Sócio
                </span>
              )}
            </div>
          </div>

          <hr style={{ width: '100%', border: 0, borderTop: '1px solid var(--border-subtle)', margin: '0.25rem 0' }} />

          <Link to="/perfil/senha" className="btn btn-secondary btn-block">
            <KeyRound size={16} />
            Alterar senha
          </Link>

          <button
            type="button"
            className="btn btn-danger btn-block"
            onClick={() => logout(true)}
          >
            <LogOut size={16} />
            Sair da conta
          </button>
        </aside>
      </div>
    </div>
  );
}
