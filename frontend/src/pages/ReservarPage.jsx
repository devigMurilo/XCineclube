import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Film, LogIn, MapPin, Ticket, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api, { ApiError } from '../services/api';
import { formatDate, formatPrice, formatTime } from '../utils/formatters';
import { ClassificacaoBadge } from '../components/Badges';
import { ErrorState, LoadingState } from '../components/FeedbackStates';
import { FieldError, FormAlert } from '../components/FieldError';

export function ReservarPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const [sessao, setSessao] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [quantidade, setQuantidade] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const loadSessao = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.get(`/sessoes/${id}/`, { auth: false });
      setSessao(res);
    } catch (err) {
      if (err instanceof ApiError) {
        setLoadError({ status: err.status, message: err.message });
      } else {
        setLoadError({ status: 0, message: 'Não foi possível carregar os dados da sessão.' });
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSessao();
  }, [loadSessao]);

  async function handleReserve(e) {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});
    setSubmitting(true);

    try {
      const reserva = await api.post('/reservas/', {
        sessao: Number(id),
        quantidade,
      });
      navigate(`/ingressos/${reserva.id}`, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fieldErrors || {});
        if (Object.keys(err.fieldErrors || {}).length === 0 || err.status !== 400) {
          setFormError(err.message);
        } else if (err.message) {
          setFormError(err.message);
        }
      } else {
        setFormError('Não foi possível concluir a reserva.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingState message="Carregando informações da sessão..." />;
  }

  if (loadError) {
    return (
      <ErrorState
        title={loadError.status === 404 ? 'Sessão não encontrada' : 'Erro ao carregar sessão'}
        message={loadError.message}
        onRetry={loadError.status === 404 ? undefined : loadSessao}
        action={
          <Link to="/programacao" className="btn btn-secondary">
            <ArrowLeft size={16} />
            Ver programação
          </Link>
        }
      />
    );
  }

  const maxLugares = Math.min(4, Math.max(0, sessao?.lugares_restantes || 0));
  const esgotada = maxLugares <= 0;
  const valorUnitario = Number(sessao?.preco || 0);
  const valorTotal = quantidade * valorUnitario;

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto' }}>
      <div style={{ marginBottom: '1rem' }}>
        <Link to={`/filmes/${sessao.filme?.id}`} className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} />
          Voltar para o filme
        </Link>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">Reservar lugares</h1>
          <p className="page-subtitle">Confira os detalhes da sessão e escolha a quantidade.</p>
        </div>
      </div>

      <div className="card card-padded form-stack">
        <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div
            style={{
              width: '90px',
              height: '135px',
              borderRadius: '10px',
              overflow: 'hidden',
              background: 'var(--bg-elevated)',
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {sessao.filme?.cartaz ? (
              <img
                src={sessao.filme.cartaz}
                alt={sessao.filme.titulo}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <Film size={28} color="var(--text-muted)" />
            )}
          </div>

          <div style={{ flex: 1, minWidth: '220px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.45rem' }}>
                {sessao.filme?.titulo}
              </h2>
              <ClassificacaoBadge classificacao={sessao.filme?.classificacao} />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.6rem' }}>
              <span className="tag">
                <Calendar size={14} />
                {formatDate(sessao.inicio)} • {formatTime(sessao.inicio)}
              </span>
              <span className="tag">
                <MapPin size={14} />
                {sessao.sala?.nome}
              </span>
              <span className="tag">{sessao.legendado ? 'Legendado' : 'Dublado'}</span>
              <span className="tag tag-gold">{formatPrice(valorUnitario)} / ingresso</span>
              <span className="tag">
                <Users size={14} />
                {esgotada
                  ? 'Sessão esgotada'
                  : `${sessao.lugares_restantes} ${sessao.lugares_restantes === 1 ? 'lugar restante' : 'lugares restantes'}`}
              </span>
            </div>
          </div>
        </div>

        <hr style={{ width: '100%', border: 0, borderTop: '1px solid var(--border-subtle)', margin: '0.25rem 0' }} />

        {!isAuthenticated ? (
          <div className="form-stack">
            <FormAlert
              type="info"
              message="Você precisa estar logado como sócio para garantir seus lugares."
            />
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link
                to="/login"
                state={{ from: location }}
                className="btn btn-primary btn-lg"
              >
                <LogIn size={18} />
                Entre para reservar
              </Link>
              <Link to="/cadastro" className="btn btn-secondary btn-lg">
                Criar conta
              </Link>
            </div>
          </div>
        ) : esgotada ? (
          <FormAlert
            type="error"
            message="Esta sessão está esgotada. Escolha outro horário na programação."
          />
        ) : (
          <form className="form-stack" onSubmit={handleReserve}>
            <FormAlert type="error" message={formError} />
            <FieldError fieldErrors={fieldErrors} name="sessao" />

            <div className="form-group">
              <label className="form-label" htmlFor="reserva-quantidade">
                Quantidade de lugares (máximo 4 por reserva)
              </label>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                {[1, 2, 3, 4]
                  .filter((num) => num <= maxLugares)
                  .map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`btn ${quantidade === num ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setQuantidade(num)}
                    >
                      {num} {num === 1 ? 'lugar' : 'lugares'}
                    </button>
                  ))}
              </div>
              <FieldError fieldErrors={fieldErrors} name="quantidade" />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1rem 1.2rem',
                background: 'var(--bg-primary)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Valor total</span>
              <strong style={{ fontSize: '1.35rem', color: 'var(--accent-gold)' }}>
                {formatPrice(valorTotal)}
              </strong>
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              <Ticket size={18} />
              {submitting ? 'Confirmando reserva...' : 'Confirmar reserva'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
