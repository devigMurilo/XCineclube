import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({
  count = 0,
  page = 1,
  pageSize = 10,
  next,
  previous,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  if (totalPages <= 1 && !next && !previous) {
    return null;
  }

  return (
    <nav className="pagination" aria-label="Paginação">
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={!previous && page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft size={16} />
        Anterior
      </button>

      <span className="pagination-info">
        Página <strong>{page}</strong> de <strong>{totalPages}</strong> ({count}{' '}
        {count === 1 ? 'item' : 'itens'})
      </span>

      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={!next && page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Próxima
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}
