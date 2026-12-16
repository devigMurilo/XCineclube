import { Star } from 'lucide-react';
import { CLASSIFICACAO_LABELS, STATUS_RESERVA_LABELS } from '../utils/formatters';

export function ClassificacaoBadge({ classificacao }) {
  if (!classificacao) return null;
  const label = CLASSIFICACAO_LABELS[classificacao] || classificacao;
  return (
    <span
      className={`rating-badge rating-${classificacao}`}
      title={`Classificação indicativa: ${label}`}
    >
      {classificacao}
    </span>
  );
}

export function StatusBadge({ status }) {
  if (!status) return null;
  const label = STATUS_RESERVA_LABELS[status] || status;
  return <span className={`status-badge status-${status}`}>{label}</span>;
}

export function StarRating({ value = 0, interactive = false, onChange, size = 16 }) {
  const numeric = Number(value) || 0;

  if (!interactive) {
    return (
      <span className="star-rating" title={numeric ? `Nota ${numeric.toFixed(1)} de 5` : 'Sem avaliações'}>
        <Star size={size} fill={numeric > 0 ? 'currentColor' : 'none'} />
        <span style={{ fontWeight: 700, fontSize: '0.9em' }}>
          {numeric > 0 ? numeric.toFixed(1) : '—'}
        </span>
      </span>
    );
  }

  return (
    <div className="star-rating" role="radiogroup" aria-label="Avaliação em estrelas">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= numeric;
        return (
          <button
            key={star}
            type="button"
            className={`star-btn ${active ? 'active' : ''}`}
            onClick={() => onChange?.(star)}
            aria-label={`${star} ${star === 1 ? 'estrela' : 'estrelas'}`}
            aria-checked={star === numeric}
            role="radio"
          >
            <Star size={size} fill={active ? 'currentColor' : 'none'} />
          </button>
        );
      })}
    </div>
  );
}
