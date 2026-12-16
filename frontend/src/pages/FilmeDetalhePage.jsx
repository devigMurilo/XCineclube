import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Film, MapPin, MessageSquarePlus, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api, { ApiError } from '../services/api';
import {
  GENERO_LABELS,
  formatDate,
  formatDuration,
  formatPrice,
  formatTime,
} from '../utils/formatters';
import { ClassificacaoBadge, StarRating } from '../components/Badges';
import { EmptyState, ErrorState, LoadingState } from '../components/FeedbackStates';
import { FieldError, FormAlert } from '../components/FieldError';
import { Pagination } from '../components/Pagination';

export function FilmeDetalhePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [filme, setFilme] = useState(null);
  const [loadingFilme, setLoadingFilme] = useState(true);
  const [filmeError, setFilmeError] = useState(null);

  const [reviewsData, setReviewsData] = useState(null);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [reviewsError, setReviewsError] = useState('');

  const [nota, setNota] = useState(5);
  const [comentario, setComentario] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFormError, setReviewFormError] = useState('');
  const [reviewFieldErrors, setReviewFieldErrors] = useState({});
  const [reviewSuccess, setReviewSuccess] = useState('');

  const loadFilme = useCallback(async () => {
    setLoadingFilme(true);
    setFilmeError(null);
    try {
      const res = await api.get(`/filmes/${id}/`, { auth: false });
      setFilme(res);
    } catch (err) {
      if (err instanceof ApiError) {
        setFilmeError({ status: err.status, message: err.message });
      } else {
        setFilmeError({ status: 0, message: 'Não foi possível carregar os detalhes do filme.' });
      }
    } finally {
      setLoadingFilme(false);
    }
  }, [id]);

  const loadReviews = useCallback(async () => {
    setLoadingReviews(true);
    setReviewsError('');
    try {
      const res = await api.get(`/filmes/${id}/avaliacoes/`, {
        auth: false,
        params: { page: reviewsPage },
      });
      setReviewsData(res);
    } catch (err) {
      setReviewsError(err instanceof ApiError ? err.message : 'Erro ao carregar avaliações.');
    } finally {
      setLoadingReviews(false);
    }
  }, [id, reviewsPage]);

  useEffect(() => {
    loadFilme();
  }, [loadFilme]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  async function handleReviewSubmit(e) {
    e.preventDefault();
    setReviewFormError('');
    setReviewFieldErrors({});
    setReviewSuccess('');

    setSubmittingReview(true);
    try {
      await api.post(`/filmes/${id}/avaliacoes/`, {
        nota,
        comentario: comentario.trim(),
      });
      setReviewSuccess('Avaliação enviada! Obrigado por compartilhar sua opinião.');
      setComentario('');
      setNota(5);
      setReviewsPage(1);
      await Promise.all([loadFilme(), loadReviews()]);
    } catch (err) {
      if (err instanceof ApiError) {
        setReviewFieldErrors(err.fieldErrors || {});
        if (Object.keys(err.fieldErrors || {}).length === 0 || err.status !== 400) {
          setReviewFormError(err.message);
        } else if (err.message) {
          setReviewFormError(err.message);
        }
      } else {
        setReviewFormError('Não foi possível enviar sua avaliação.');
      }
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loadingFilme) {
    return <LoadingState message="Carregando filme..." />;
  }

  if (filmeError) {
    return (
      <ErrorState
        title={filmeError.status === 404 ? 'Filme não encontrado' : 'Erro ao carregar filme'}
        message={filmeError.message}
        onRetry={filmeError.status === 404 ? undefined : loadFilme}
        action={
          <Link to="/" className="btn btn-secondary">
            <ArrowLeft size={16} />
            Voltar para Em cartaz
          </Link>
        }
      />
    );
  }

  const sessoes = filme?.proximas_sessoes || [];
  const avaliacoes = reviewsData?.results || [];

  return (
    <div>
      <div style={{ marginBottom: '1.25rem' }}>
        <Link to="/" className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} />
          Voltar para Em cartaz
        </Link>
      </div>

      <section className="movie-hero">
        <div className="movie-hero-poster">
          {filme.cartaz ? (
            <img src={filme.cartaz} alt={`Cartaz de ${filme.titulo}`} className="movie-poster-img" />
          ) : (
            <div className="movie-poster-placeholder">
              <Film size={44} />
              <span>Sem cartaz</span>
            </div>
          )}
        </div>

        <div className="movie-hero-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <ClassificacaoBadge classificacao={filme.classificacao} />
            <span className="tag">{GENERO_LABELS[filme.genero] || filme.genero}</span>
            <StarRating value={filme.nota_media} size={18} />
          </div>

          <h1 className="page-title">{filme.titulo}</h1>

          <div className="movie-facts">
            <span>
              <strong>Direção:</strong> {filme.diretor}
            </span>
            <span>•</span>
            <span>
              <strong>Ano:</strong> {filme.ano}
            </span>
            <span>•</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <Clock size={15} />
              {formatDuration(filme.duracao)}
            </span>
          </div>

          <div>
            <h2 className="section-title" style={{ fontSize: '1.05rem', marginBottom: '0.45rem' }}>
              Sinopse
            </h2>
            <p className="movie-synopsis">{filme.sinopse}</p>
          </div>
        </div>
      </section>

      <section style={{ marginBottom: '2.75rem' }}>
        <h2 className="section-title">Próximas sessões</h2>
        {sessoes.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="Nenhuma sessão futura programada"
            description="Consulte a programação diária para conferir outros filmes em exibição."
            action={
              <Link to="/programacao" className="btn btn-secondary">
                Ver programação
              </Link>
            }
          />
        ) : (
          <div className="sessions-list">
            {sessoes.map((sessao) => {
              const esgotada = sessao.lugares_restantes <= 0;
              return (
                <div
                  key={sessao.id}
                  className={`session-row ${esgotada ? 'session-row-disabled' : 'session-row-clickable'}`}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.25rem' }}>
                    <div className="session-time-box">
                      <span className="session-hour">{formatTime(sessao.inicio)}</span>
                      <span className="session-date">
                        {formatDate(sessao.inicio)} • até {formatTime(sessao.fim)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                      <span className="tag">
                        <MapPin size={14} />
                        {sessao.sala?.nome}
                      </span>
                      <span className="tag">{sessao.legendado ? 'Legendado' : 'Dublado'}</span>
                      <span className="tag tag-gold">{formatPrice(sessao.preco)}</span>
                      <span className="tag">
                        <Users size={14} />
                        {esgotada
                          ? 'Esgotada'
                          : `${sessao.lugares_restantes} ${sessao.lugares_restantes === 1 ? 'lugar restante' : 'lugares restantes'}`}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`btn ${esgotada ? 'btn-secondary' : 'btn-primary'}`}
                    disabled={esgotada}
                    onClick={() => navigate(`/sessoes/${sessao.id}/reservar`)}
                  >
                    {esgotada ? 'Esgotada' : 'Reservar'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section id="avaliacoes">
        <h2 className="section-title">Avaliações dos sócios</h2>

        <div className="card card-padded" style={{ marginBottom: '1.5rem' }}>
          {!isAuthenticated ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                Entre como sócio para avaliar este filme após assistir a uma sessão.
              </p>
              <Link to="/login" className="btn btn-primary btn-sm">
                Entrar para avaliar
              </Link>
            </div>
          ) : (
            <form className="form-stack" onSubmit={handleReviewSubmit}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MessageSquarePlus size={18} color="var(--accent-gold)" />
                Deixar sua avaliação
              </h3>

              <FormAlert type="error" message={reviewFormError} />
              <FormAlert type="success" message={reviewSuccess} />

              <div className="form-group">
                <span className="form-label">Nota</span>
                <StarRating value={nota} interactive onChange={setNota} size={24} />
                <FieldError fieldErrors={reviewFieldErrors} name="nota" />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="avaliacao-comentario">
                  Comentário (opcional)
                </label>
                <textarea
                  id="avaliacao-comentario"
                  rows={3}
                  className={`textarea ${reviewFieldErrors.comentario ? 'input-error' : ''}`}
                  placeholder="Conte o que achou do filme..."
                  value={comentario}
                  onChange={(e) => setComentario(e.target.value)}
                />
                <FieldError fieldErrors={reviewFieldErrors} name="comentario" />
              </div>

              <div>
                <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                  {submittingReview ? 'Enviando...' : 'Avaliar filme'}
                </button>
              </div>
            </form>
          )}
        </div>

        {loadingReviews ? (
          <LoadingState message="Carregando avaliações..." />
        ) : reviewsError ? (
          <ErrorState message={reviewsError} onRetry={loadReviews} />
        ) : avaliacoes.length === 0 ? (
          <EmptyState
            title="Ainda não há avaliações"
            description="Os sócios que utilizarem seus ingressos poderão publicar as primeiras opiniões."
          />
        ) : (
          <>
            <div className="reviews-list">
              {avaliacoes.map((item) => (
                <article key={item.id} className="review-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.4rem' }}>
                    <strong>{item.socio_nome || 'Sócio do cineclube'}</strong>
                    <StarRating value={item.nota} />
                  </div>
                  {item.comentario ? (
                    <p style={{ margin: 0, color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                      {item.comentario}
                    </p>
                  ) : (
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                      Avaliação sem comentário.
                    </p>
                  )}
                </article>
              ))}
            </div>

            <Pagination
              count={reviewsData?.count || 0}
              page={reviewsPage}
              next={reviewsData?.next}
              previous={reviewsData?.previous}
              onPageChange={setReviewsPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
