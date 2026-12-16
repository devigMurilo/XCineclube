export const GENEROS = [
  { value: 'drama', label: 'Drama' },
  { value: 'comedia', label: 'Comédia' },
  { value: 'acao', label: 'Ação' },
  { value: 'terror', label: 'Terror' },
  { value: 'animacao', label: 'Animação' },
  { value: 'documentario', label: 'Documentário' },
  { value: 'ficcao_cientifica', label: 'Ficção Científica' },
  { value: 'outro', label: 'Outro' },
];

export const GENERO_LABELS = Object.fromEntries(
  GENEROS.map((item) => [item.value, item.label])
);

export const CLASSIFICACOES = [
  { value: 'L', label: 'Livre' },
  { value: '10', label: '10 anos' },
  { value: '12', label: '12 anos' },
  { value: '14', label: '14 anos' },
  { value: '16', label: '16 anos' },
  { value: '18', label: '18 anos' },
];

export const CLASSIFICACAO_LABELS = Object.fromEntries(
  CLASSIFICACOES.map((item) => [item.value, item.label])
);

export const STATUS_RESERVA_LABELS = {
  reservada: 'Reservada',
  utilizada: 'Utilizada',
  cancelada: 'Cancelada',
};

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatPrice(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return '—';
  if (num === 0) return 'Gratuita';
  return currencyFormatter.format(num);
}

export function formatDuration(minutes) {
  const total = Number(minutes);
  if (!total || Number.isNaN(total)) return '—';
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours === 0) return `${mins} min`;
  return `${hours}h ${String(mins).padStart(2, '0')}min`;
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(isoString));
}

export function formatTime(isoString) {
  if (!isoString) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoString));
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoString));
}

export function toLocalDateISO(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getNextDays(count = 7) {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < count; i += 1) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const weekday =
      i === 0
        ? 'Hoje'
        : i === 1
          ? 'Amanhã'
          : new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
              .format(d)
              .replace('.', '');
    const monthShort = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
      .format(d)
      .replace('.', '');

    days.push({
      iso: toLocalDateISO(d),
      weekday,
      dayNumber: String(d.getDate()).padStart(2, '0'),
      monthShort,
      label: new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
      }).format(d),
    });
  }

  return days;
}
