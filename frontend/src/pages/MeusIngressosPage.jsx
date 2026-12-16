import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Film, Search, Ticket } from 'lucide-react';
import api, { ApiError } from '../services/api';
import { formatDate, formatPrice, formatTime } from '../utils/formatters';
import { StatusBadge } from '../components/Badges';
import { EmptyState, ErrorState, LoadingState } from '../components/FeedbackStates';
import { Pagination } from '../components/Pagination';

export function MeusIngressosPage() {
  const [tab, setTab] = useState('proximos'); // 'proximos' | 'anteriores'
  const [anteriorStatus, setAnteriorStatus] = useState('utilizada'); // 'utilizada' | 'cancelada'
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim().toUpperCase());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const activeStatus = tab === 'proximos' ? 'reservada' : anteriorStatus;

  const fetchReservas = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reservas/', {
        params: {
          status: activeStatus,
          search: search || undefined,
          page,
        },
      });
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível carregar seus ingressos.');
    } finally {
      setLoading(false);
    }
  }, [activeStatus, search, page]);

  useEffect(() => {
    fetchReservas();
  }, [fetchReservas]);

  const reservas = data?.results || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Meus ingressos</h1>
          <p className="page-subtitle">
            Acompanhe suas reservas ativas e o histórico de sessões.
          </p>
        </div>

        <div className="search-input-wrap" style={{ minWidth: '230px' }}>
          <Search size={16} />
          <input
            type="search"
            className="input"
            placeholder="Buscar por código..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Buscar ingresso por código"
          />
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Categoria de ingressos">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'proximos'}
          className={`tab-btn ${tab === 'proximos' ? 'active' : ''}`}
          onClick={() => {
            setTab('proximos');
            setPage(1);
          }}
        >
          Próximos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'anteriores'}
          className={`tab-btn ${tab === 'anteriores' ? 'active' : ''}`}
          onClick={() => {
            setTab('anteriores');
            setPage(1);
          }}
        >
          Anteriores
        </button>
      </div>

      {tab === 'anteriores' && (
        <div className="subtabs" aria-label="Filtrar histórico">
          <button
            type="button"
            className={`subtab-btn ${anteriorStatus === 'utilizada' ? 'active' : ''}`}
            onClick={() => {
              setAnteriorStatus('utilizada');
              setPage(1);
            }}
          >
            Utilizados
          </button>
          <button
            type="button"
            className={`subtab-btn ${anteriorStatus === 'cancelada' ? 'active' : ''}`}
            onClick={() => {
              setAnteriorStatus('cancelada');
              setPage(1);
            }}
          >
            Cancelados
          </button>
        </div>
      )}

      {loading ? (
        <LoadingState message="Carregando seus ingressos..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchReservas} />
      ) : reservas.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title={
            tab === 'proximos'
              ? 'Você não possui ingressos próximos'
              : anteriorStatus === 'utilizada'
                ? 'Nenhum ingresso utilizado ainda'
                : 'Nenhum ingresso cancelado'
          }
          description={
            tab === 'proximos'
              ? 'Explore os filmes em cartaz e garanta seu lugar na próxima sessão.'
              : 'As reservas validadas na entrada ou canceladas aparecem aqui.'
          }
          action={
            tab === 'proximos' && (
              <Link to="/" className="btn btn-primary">
                Ver filmes em cartaz
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="sessions-list">
            {reservas.map((reserva) => {
              const sessao = reserva.sessao_detalhe;
              const filme = sessao?.filme;
              return (
                <Link
                  key={reserva.id}
                  to={`/ingressos/${reserva.id}`}
                  className="session-row session-row-clickable"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div
                      style={{
                        width: '54px',
                        height: '80px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        background: 'var(--bg-elevated)',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {filme?.cartaz ? (
                        <img
                          src={filme.cartaz}
                          alt={filme.titulo}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <Film size={20} color="var(--text-muted)" />
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '1.08rem' }}>{filme?.titulo || 'Sessão'}</strong>
                        <StatusBadge status={reserva.status} />
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Calendar size={14} />
                          {formatDate(sessao?.inicio)} às {formatTime(sessao?.inicio)}
                        </span>
                        <span>•</span>
                        <span>{sessao?.sala?.nome}</span>
                        <span>•</span>
                        <span>
                          {reserva.quantidade} {reserva.quantidade === 1 ? 'lugar' : 'lugares'}
                        </span>
                        <span>•</span>
                        <span>{formatPrice(reserva.valor_total)}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        letterSpacing: '0.08em',
                        color: 'var(--accent-gold)',
                      }}
                    >
                      {reserva.codigo}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          <Pagination
            count={data?.count || 0}
            page={page}
            next={data?.next}
            previous={data?.previous}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
