import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Star, XCircle } from 'lucide-react';
import api, { ApiError } from '../services/api';
import { formatDate, formatDateTime, formatPrice, formatTime } from '../utils/formatters';
import { StatusBadge } from '../components/Badges';
import { ConfirmModal } from '../components/ConfirmModal';
import { ErrorState, LoadingState } from '../components/FeedbackStates';
import { FormAlert } from '../components/FieldError';

export function IngressoPage() {
  const { id } = useParams();

  const [reserva, setReserva] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const loadReserva = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.get(`/reservas/${id}/`);
      setReserva(res);
    } catch (err) {
      if (err instanceof ApiError) {
        setLoadError({ status: err.status, message: err.message });
      } else {
        setLoadError({ status: 0, message: 'Não foi possível carregar este ingresso.' });
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadReserva();
  }, [loadReserva]);

  async function handleConfirmCancel() {
    setActionError('');
    setActionSuccess('');
    setCanceling(true);
    try {
      const updated = await api.post(`/reservas/${id}/cancelar/`);
      setReserva(updated);
      setActionSuccess('Reserva cancelada com sucesso.');
      setConfirmOpen(false);
    } catch (err) {
      setConfirmOpen(false);
      setActionError(err instanceof ApiError ? err.message : 'Não foi possível cancelar a reserva.');
    } finally {
      setCanceling(false);
    }
  }

  if (loading) {
    return <LoadingState message="Carregando ingresso..." />;
  }

  if (loadError) {
    return (
      <ErrorState
        title={loadError.status === 404 ? 'Ingresso não encontrado' : 'Erro ao carregar ingresso'}
        message={loadError.message}
        onRetry={loadError.status === 404 || loadError.status === 403 ? undefined : loadReserva}
        action={
          <Link to="/ingressos" className="btn btn-secondary">
            <ArrowLeft size={16} />
            Voltar para Meus ingressos
          </Link>
        }
      />
    );
  }

  const sessao = reserva?.sessao_detalhe;
  const filme = sessao?.filme;
  const podeCancelar = reserva?.status === 'reservada';

  const inicioMs = sessao?.inicio ? new Date(sessao.inicio).getTime() : 0;
  const menosDeUmaHora = inicioMs > 0 && inicioMs - Date.now() <= 60 * 60 * 1000;

  return (
    <div className="ticket-wrapper">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/ingressos" className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} />
          Voltar para Meus ingressos
        </Link>
      </div>

      {actionError && (
        <div style={{ marginBottom: '1rem' }}>
          <FormAlert type="error" message={actionError} />
        </div>
      )}

      {actionSuccess && (
        <div style={{ marginBottom: '1rem' }}>
          <FormAlert type="success" message={actionSuccess} />
        </div>
      )}

      <article className="ticket-card">
        <header className="ticket-header">
          <div>
            <span className="detail-item-label">Ingresso XCineclube</span>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
              {filme?.titulo}
            </h1>
          </div>
          <StatusBadge status={reserva.status} />
        </header>

        <div className="ticket-body">
          <div className="form-stack">
            <div className="ticket-details-grid">
              <div>
                <span className="detail-item-label">Data</span>
                <span className="detail-item-value">{formatDate(sessao?.inicio)}</span>
              </div>
              <div>
                <span className="detail-item-label">Horário</span>
                <span className="detail-item-value">
                  {formatTime(sessao?.inicio)} – {formatTime(sessao?.fim)}
                </span>
              </div>
              <div>
                <span className="detail-item-label">Sala</span>
                <span className="detail-item-value">{sessao?.sala?.nome}</span>
              </div>
              <div>
                <span className="detail-item-label">Áudio</span>
                <span className="detail-item-value">{sessao?.legendado ? 'Legendado' : 'Dublado'}</span>
              </div>
              <div>
                <span className="detail-item-label">Lugares</span>
                <span className="detail-item-value">
                  {reserva.quantidade} {reserva.quantidade === 1 ? 'lugar' : 'lugares'}
                </span>
              </div>
              <div>
                <span className="detail-item-label">Valor total</span>
                <span className="detail-item-value" style={{ color: 'var(--accent-gold)' }}>
                  {formatPrice(reserva.valor_total)}
                </span>
              </div>
              <div>
                <span className="detail-item-label">Sócio</span>
                <span className="detail-item-value">{reserva.socio_nome || 'Sócio'}</span>
              </div>
              <div>
                <span className="detail-item-label">Reservado em</span>
                <span className="detail-item-value">{formatDateTime(reserva.criada_em)}</span>
              </div>
            </div>

            {podeCancelar && menosDeUmaHora && (
              <FormAlert
                type="warning"
                message="Falta menos de 1 hora para a sessão. Cancelamentos não são permitidos após esse prazo."
              />
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
              {podeCancelar && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setConfirmOpen(true)}
                >
                  <XCircle size={17} />
                  Cancelar reserva
                </button>
              )}

              {reserva.status === 'utilizada' && filme?.id && (
                <Link to={`/filmes/${filme.id}#avaliacoes`} className="btn btn-primary">
                  <Star size={17} />
                  Avaliar este filme
                </Link>
              )}
            </div>
          </div>

          <div className="ticket-qr-box">
            <QRCodeSVG value={reserva.codigo} size={160} level="M" />
            <span className="ticket-code">{reserva.codigo}</span>
            <span style={{ fontSize: '0.78rem', color: '#4b5563', fontWeight: 600 }}>
              Apresente na entrada
            </span>
          </div>
        </div>
      </article>

      <ConfirmModal
        open={confirmOpen}
        title="Cancelar reserva?"
        message={`Deseja cancelar a reserva ${reserva.codigo} para "${filme?.titulo}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Sim, cancelar reserva"
        cancelLabel="Manter reserva"
        danger
        loading={canceling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
