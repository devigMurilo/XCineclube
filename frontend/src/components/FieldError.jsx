import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { getFieldError } from '../services/api';

export function FieldError({ fieldErrors, name }) {
  const errors = getFieldError(fieldErrors, name);
  if (!errors.length) return null;

  return (
    <ul className="field-errors" role="alert">
      {errors.map((err, idx) => (
        <li key={`${name}-${idx}`}>{err}</li>
      ))}
    </ul>
  );
}

export function FormAlert({ type = 'error', message }) {
  if (!message) return null;

  const Icon = type === 'success' ? CheckCircle2 : type === 'info' ? Info : AlertCircle;

  return (
    <div className={`alert alert-${type}`} role="alert">
      <Icon size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
      <span>{message}</span>
    </div>
  );
}
