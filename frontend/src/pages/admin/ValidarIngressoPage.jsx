import { useRef, useState } from 'react';
import { TicketCheck } from 'lucide-react';
import api, { ApiError } from '../../services/api';
import { FieldError, FormAlert } from '../../components/FieldError';
import { StatusBadge } from '../../components/Badges';
import { formatDateTime } from '../../utils/formatters';

export function ValidarIngressoPage() {
  const input = useRef(null);
  const [codigo, setCodigo] = useState('');
  const [reserva, setReserva] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const sessao = reserva?.sessao_detalhe;

  async function validar(event) {
    event.preventDefault();
    if (loading) return;
    const valor = codigo.trim().toUpperCase();
    setReserva(null);
    setError(null);
    if (valor.length !== 8) {
      setError({ message: 'O código deve ter 8 caracteres.' });
      return;
    }
    setLoading(true);
    try {
      const data = await api.post('/reservas/validar/', { codigo: valor });
      setReserva(data);
      setCodigo('');
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Não foi possível validar o ingresso.' });
    } finally {
      setLoading(false);
      input.current?.select();
    }
  }

  return (
    <section className="form-stack" style={{ maxWidth: 560, margin: '0 auto' }}>
      <h1 className="page-title">Validar ingresso</h1>
      <form className="card card-padded form-stack" onSubmit={validar}>
        <div className="form-group">
          <label className="form-label" htmlFor="codigo">Código da reserva</label>
          <input className="input" id="codigo" ref={input} required autoComplete="off"
            placeholder="8 caracteres" readOnly={loading} value={codigo}
            style={{ letterSpacing: '0.12em', fontSize: '1.25rem' }}
            onChange={(event) => {
              setCodigo(event.target.value.trim().toUpperCase());
              setReserva(null);
              setError(null);
            }} />
          <FieldError fieldErrors={error?.fieldErrors} name="codigo" />
        </div>
        <FormAlert type="error" message={error?.message} />
        <button className="btn btn-primary" disabled={loading}>
          <TicketCheck size={18} /> {loading ? 'Validando...' : 'Validar ingresso'}
        </button>
      </form>
      {reserva && (
        <article className="card card-padded form-stack" style={{ overflowWrap: 'anywhere' }}>
          <FormAlert type="success" message="Ingresso validado com sucesso." />
          <strong style={{ fontSize: '1.35rem' }}>{sessao.filme.titulo}</strong>
          <div>{formatDateTime(sessao.inicio)} · {sessao.sala.nome}</div>
          <div>Sócio: <strong>{reserva.socio_nome}</strong></div>
          <div>Ingressos: <strong>{reserva.quantidade}</strong></div>
          <div>{reserva.codigo} · <StatusBadge status={reserva.status} /></div>
          <button className="btn btn-secondary" onClick={() => {
            setReserva(null);
            input.current?.focus();
          }}>Validar outro ingresso</button>
        </article>
      )}
    </section>
  );
}
