import { AlertCircle, Film, RefreshCw } from 'lucide-react';

export function LoadingState({ message = 'Carregando...' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" />
      <p style={{ margin: 0 }}>{message}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Não foi possível carregar os dados',
  message = 'Verifique sua conexão e tente novamente.',
  onRetry,
  action,
}) {
  return (
    <div className="state-box" role="alert">
      <AlertCircle size={34} color="#ff7a86" />
      <h3 style={{ margin: '0.25rem 0 0', color: 'var(--text-primary)' }}>{title}</h3>
      <p style={{ margin: 0, maxWidth: '460px' }}>{message}</p>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
        {typeof onRetry === 'function' && (
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            <RefreshCw size={16} />
            Tentar de novo
          </button>
        )}
        {action}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Film,
  title = 'Nenhum resultado encontrado',
  description,
  action,
}) {
  return (
    <div className="state-box">
      <Icon size={34} color="var(--accent-gold)" />
      <h3 style={{ margin: '0.25rem 0 0', color: 'var(--text-primary)' }}>{title}</h3>
      {description && <p style={{ margin: 0, maxWidth: '460px' }}>{description}</p>}
      {action && <div style={{ marginTop: '0.5rem' }}>{action}</div>}
    </div>
  );
}
