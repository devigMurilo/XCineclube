import { Link } from 'react-router-dom';
import { Film } from 'lucide-react';
import { EmptyState } from '../components/FeedbackStates';

export function NotFoundPage() {
  return (
    <EmptyState
      icon={Film}
      title="Página não encontrada"
      description="O endereço acessado não existe ou foi movido."
      action={
        <Link to="/" className="btn btn-primary">
          Voltar para Em cartaz
        </Link>
      }
    />
  );
}
