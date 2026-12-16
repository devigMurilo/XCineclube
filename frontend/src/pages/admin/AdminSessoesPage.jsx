import { FormAlert } from '../../components/FieldError';
import { useEffect, useState } from 'react';
import api from '../../services/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/FeedbackStates';
import { Pagination } from '../../components/Pagination';
import { Link, useLocation } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { formatPrice, formatTime, toLocalDateISO } from '../../utils/formatters';

export function AdminSessoesPage() {
  const { state } = useLocation();
  const [dia, setDia] = useState(() => state?.dia || toLocalDateISO(new Date()));
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((n) => n + 1);

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    api.get('/sessoes/', { params: { data: dia, passadas: 'true', ordering: 'inicio', page } })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Falha ao carregar os dados.');
      });
    return () => { active = false; };
  }, [dia, page, version]);

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Sessões</h1>
        <Link className="btn btn-primary" to="/admin/sessoes/nova" state={{ dia }}>
          <Plus size={18} /> Nova sessão
        </Link>
      </header>
      <div className="form-stack">
        <FormAlert type="success" message={state?.message} />
        <label className="form-group form-label" style={{ maxWidth: 240 }}>
          Data da sessão
          <input type="date" className="input" value={dia} required onChange={(event) => {
            setDia(event.target.value || toLocalDateISO(new Date()));
            setPage(1);
          }} />
        </label>
        {error ? <ErrorState message={error} onRetry={reload} /> : !data ? <LoadingState /> :
          !data.results.length ? <EmptyState title="Nenhuma sessão neste dia" /> : (
            <div className="sessions-list">
              {data.results.map((s) => {
                const total = s.sala.capacidade;
                const ocupados = total - s.lugares_restantes;
                const percentual = Math.round(100 * ocupados / total);
                return (
                  <article className="session-row" key={s.id}>
                    <div className="session-time-box">
                      <strong className="session-hour">{formatTime(s.inicio)}</strong>
                      <span className="session-date">até {formatTime(s.fim)}</span>
                    </div>
                    <div style={{ flex: '1 1 180px', overflowWrap: 'anywhere' }}>
                      <strong>{s.filme.titulo}</strong>
                      <div className="page-subtitle">{s.sala.nome} · {formatPrice(s.preco)}</div>
                    </div>
                    <label className="form-group">
                      {ocupados}/{total} lugares ({percentual}%)
                      <progress value={ocupados} max={total} style={{ accentColor: 'var(--accent-gold)' }} />
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
                      <Link className="btn btn-secondary btn-sm" to={`/admin/sessoes/${s.id}/editar`} state={{ dia }}>Editar</Link>
                      <Link className="btn btn-primary btn-sm" to={`/admin/sessoes/${s.id}/reservas`} state={{ dia }}>Ver reservas</Link>
                    </div>
                  </article>
                );
              })}
              <Pagination {...data} page={page} onPageChange={setPage} />
            </div>
          )}
      </div>
    </section>
  );
}
