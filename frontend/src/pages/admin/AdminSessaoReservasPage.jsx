import { useEffect, useState } from 'react';
import api from '../../services/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/FeedbackStates';
import { Pagination } from '../../components/Pagination';
import { Link, useLocation, useParams } from 'react-router-dom';
import { StatusBadge } from '../../components/Badges';
import { ConfirmModal } from '../../components/ConfirmModal';
import { FormAlert } from '../../components/FieldError';
import { formatDateTime, formatPrice } from '../../utils/formatters';

export function AdminSessaoReservasPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((n) => n + 1);

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    Promise.all([
      api.get(`/sessoes/${id}/`),
      api.get(`/sessoes/${id}/reservas/`, { params: { page } }),
    ])
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Falha ao carregar os dados.');
      });
    return () => { active = false; };
  }, [id, page, version]);
  const [sessao, reservas] = data || [];

  async function cancelar() {
    if (busy || !selected) return;
    setBusy(true);
    try {
      await api.post(`/reservas/${selected.id}/cancelar/`);
      setAlert({ type: 'success', message: 'Reserva cancelada com sucesso.' });
      reload();
    } catch (err) {
      setAlert({ type: 'error', message: err.message || 'Falha ao cancelar a reserva.' });
    } finally {
      setSelected(null);
      setBusy(false);
    }
  }

  return (
    <section className="form-stack" style={{ overflowWrap: 'anywhere' }}>
      <div><Link className="btn btn-ghost" to="/admin/sessoes" state={state}>Voltar às sessões</Link></div>
      <h1 className="page-title">Reservas da sessão</h1>
      {alert && <FormAlert {...alert} />}
      {error ? <ErrorState message={error} onRetry={reload} /> : !data ? <LoadingState /> : (
        <>
          <header className="card card-padded">
            <strong style={{ fontSize: '1.25rem' }}>{sessao.filme.titulo}</strong>
            <p className="page-subtitle">{formatDateTime(sessao.inicio)} · {sessao.sala.nome}</p>
            <p>{sessao.sala.capacidade - sessao.lugares_restantes}/{sessao.sala.capacidade} lugares ocupados</p>
          </header>
          {!reservas.results.length && <EmptyState title="Nenhuma reserva nesta sessão" />}
          <div className="sessions-list">
            {reservas.results.map((r) => (
              <article key={r.id} className="session-row">
                <div style={{ flex: '1 1 160px' }}>
                  <strong className="tag tag-gold">{r.codigo}</strong>
                  <div>{r.socio_nome}</div>
                </div>
                <span>{r.quantidade} {r.quantidade === 1 ? 'ingresso' : 'ingressos'} · {formatPrice(r.valor_total)}</span>
                <StatusBadge status={r.status} />
                {r.status === 'reservada' && (
                  <button className="btn btn-danger btn-sm" disabled={busy}
                    onClick={() => { setSelected(r); setAlert(null); }}>Cancelar reserva</button>
                )}
              </article>
            ))}
          </div>
          <Pagination {...reservas} page={page} onPageChange={setPage} />
        </>
      )}
      <ConfirmModal open={!!selected} title="Cancelar reserva?"
        message={`Cancelar a reserva ${selected?.codigo} de ${selected?.socio_nome} e liberar os lugares?`}
        confirmLabel="Cancelar reserva" danger loading={busy}
        onCancel={() => setSelected(null)} onConfirm={cancelar} />
    </section>
  );
}
