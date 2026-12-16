import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, Film, MapPin, Search, Users } from 'lucide-react';
import api, { ApiError } from '../services/api';
import { formatPrice, formatTime, getNextDays } from '../utils/formatters';
import { ClassificacaoBadge } from '../components/Badges';
import { EmptyState, ErrorState, LoadingState } from '../components/FeedbackStates';
import { Pagination } from '../components/Pagination';

export function ProgramacaoPage() {
  const navigate = useNavigate();
  const days = useMemo(() => getNextDays(7), []);
  const [selectedDay, setSelectedDay] = useState(days[0].iso);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchSessoes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/sessoes/', {
        auth: false,
        params: {
          data: selectedDay,
          ordering: 'inicio',
          search: search || undefined,
          page,
        },
      });
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível carregar a programação.');
    } finally {
      setLoading(false);
    }
  }, [selectedDay, search, page]);

  useEffect(() => {
    fetchSessoes();
  }, [fetchSessoes]);

  const selectedDayInfo = days.find((d) => d.iso === selectedDay);
  const sessoes = data?.results || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Programação</h1>
          <p className="page-subtitle">
            Escolha um dia nos próximos 7 dias para conferir todas as sessões.
          </p>
        </div>

        <div className="search-input-wrap" style={{ minWidth: '250px' }}>
          <Search size={16} />
          <input
            type="search"
            className="input"
            placeholder="Filtrar por filme..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Filtrar sessões por nome do filme"
          />
        </div>
      </div>

      <div className="day-picker" role="tablist" aria-label="Selecionar dia">
        {days.map((day) => (
          <button
            key={day.iso}
            type="button"
            role="tab"
            aria-selected={selectedDay === day.iso}
            className={`day-pill ${selectedDay === day.iso ? 'active' : ''}`}
            onClick={() => {
              setSelectedDay(day.iso);
              setPage(1);
            }}
          >
            <span className="day-pill-weekday">{day.weekday}</span>
            <span className="day-pill-number">{day.dayNumber}</span>
            <span className="day-pill-month">{day.monthShort}</span>
          </button>
        ))}
      </div>

      {selectedDayInfo && (
        <p style={{ margin: '0 0 1rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
          {selectedDayInfo.label}
        </p>
      )}

      {loading ? (
        <LoadingState message="Carregando sessões..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchSessoes} />
      ) : sessoes.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Nenhuma sessão neste dia"
          description={
            search
              ? 'Nenhuma sessão corresponde ao filtro informado para esta data.'
              : 'Selecione outra data acima ou confira os filmes em cartaz.'
          }
          action={
            <Link to="/" className="btn btn-secondary">
              Ver filmes em cartaz
            </Link>
          }
        />
      ) : (
        <>
          <div className="sessions-list">
            {sessoes.map((sessao) => {
              const esgotada = sessao.lugares_restantes <= 0;
              return (
                <div
                  key={sessao.id}
                  className={`session-row ${esgotada ? 'session-row-disabled' : 'session-row-clickable'}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', flex: 1 }}>
                    <div className="session-time-box">
                      <span className="session-hour">{formatTime(sessao.inicio)}</span>
                      <span className="session-date">até {formatTime(sessao.fim)}</span>
                    </div>

                    <div
                      style={{
                        width: '48px',
                        height: '72px',
                        borderRadius: '8px',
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
                        <Film size={20} color="var(--text-muted)" />
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', minWidth: '200px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Link
                          to={`/filmes/${sessao.filme?.id}`}
                          style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}
                        >
                          {sessao.filme?.titulo}
                        </Link>
                        <ClassificacaoBadge classificacao={sessao.filme?.classificacao} />
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                        <span className="tag">
                          <MapPin size={13} />
                          {sessao.sala?.nome}
                        </span>
                        <span className="tag">{sessao.legendado ? 'Legendado' : 'Dublado'}</span>
                        <span className="tag tag-gold">{formatPrice(sessao.preco)}</span>
                        <span className="tag">
                          <Users size={13} />
                          {esgotada
                            ? 'Esgotada'
                            : `${sessao.lugares_restantes} ${sessao.lugares_restantes === 1 ? 'lugar' : 'lugares'}`}
                        </span>
                      </div>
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
