import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, Search, X } from 'lucide-react';
import api, { ApiError } from '../services/api';
import { CLASSIFICACOES, GENEROS, GENERO_LABELS } from '../utils/formatters';
import { ClassificacaoBadge, StarRating } from '../components/Badges';
import { EmptyState, ErrorState, LoadingState } from '../components/FeedbackStates';
import { Pagination } from '../components/Pagination';

export function EmCartazPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [genero, setGenero] = useState('');
  const [classificacao, setClassificacao] = useState('');
  const [ordering, setOrdering] = useState('titulo');
  const [emCartazOnly, setEmCartazOnly] = useState(true);
  const [page, setPage] = useState(1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchFilmes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/filmes/', {
        auth: false,
        params: {
          em_cartaz: emCartazOnly ? 'true' : undefined,
          genero: genero || undefined,
          classificacao: classificacao || undefined,
          search: search || undefined,
          ordering,
          page,
        },
      });
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar os filmes.');
    } finally {
      setLoading(false);
    }
  }, [emCartazOnly, genero, classificacao, search, ordering, page]);

  useEffect(() => {
    fetchFilmes();
  }, [fetchFilmes]);

  const hasFilters = Boolean(search || genero || classificacao);
  const filmes = data?.results || [];

  function handleClearFilters() {
    setSearchInput('');
    setSearch('');
    setGenero('');
    setClassificacao('');
    setOrdering('titulo');
    setPage(1);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{emCartazOnly ? 'Em cartaz' : 'Catálogo de filmes'}</h1>
          <p className="page-subtitle">
            {emCartazOnly
              ? 'Filmes com sessões abertas nos próximos dias.'
              : 'Todos os filmes cadastrados no acervo do cineclube.'}
          </p>
        </div>

        <div className="subtabs" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`subtab-btn ${emCartazOnly ? 'active' : ''}`}
            onClick={() => {
              setEmCartazOnly(true);
              setPage(1);
            }}
          >
            Somente em cartaz
          </button>
          <button
            type="button"
            className={`subtab-btn ${!emCartazOnly ? 'active' : ''}`}
            onClick={() => {
              setEmCartazOnly(false);
              setPage(1);
            }}
          >
            Todos os filmes
          </button>
        </div>
      </div>

      <section className="filters-bar" aria-label="Filtros de filmes">
        <div className="search-input-wrap">
          <Search size={16} />
          <input
            type="search"
            className="input"
            placeholder="Buscar por título ou diretor..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Buscar filmes"
          />
        </div>

        <select
          className="select"
          value={genero}
          onChange={(e) => {
            setGenero(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar por gênero"
        >
          <option value="">Todos os gêneros</option>
          {GENEROS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={classificacao}
          onChange={(e) => {
            setClassificacao(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar por classificação"
        >
          <option value="">Todas as idades</option>
          {CLASSIFICACOES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={ordering}
          onChange={(e) => {
            setOrdering(e.target.value);
            setPage(1);
          }}
          aria-label="Ordenar filmes"
        >
          <option value="titulo">Título (A–Z)</option>
          <option value="-ano">Mais recentes</option>
          <option value="ano">Mais antigos</option>
          <option value="-nota_media">Melhor avaliados</option>
        </select>

        {hasFilters && (
          <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
            <X size={16} />
            Limpar
          </button>
        )}
      </section>

      {loading ? (
        <LoadingState message="Carregando filmes..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchFilmes} />
      ) : filmes.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'Nenhum filme encontrado com esses filtros' : 'Nenhum filme em cartaz'}
          description={
            hasFilters
              ? 'Tente ajustar a busca ou limpar os filtros selecionados.'
              : 'Confira novamente em breve ou consulte o catálogo completo.'
          }
          action={
            hasFilters ? (
              <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
                Limpar filtros
              </button>
            ) : (
              emCartazOnly && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setEmCartazOnly(false);
                    setPage(1);
                  }}
                >
                  Ver todos os filmes
                </button>
              )
            )
          }
        />
      ) : (
        <>
          <div className="movies-grid">
            {filmes.map((filme) => (
              <Link key={filme.id} to={`/filmes/${filme.id}`} className="movie-card">
                <div className="movie-poster-wrap">
                  {filme.cartaz ? (
                    <img
                      src={filme.cartaz}
                      alt={`Cartaz de ${filme.titulo}`}
                      className="movie-poster-img"
                      loading="lazy"
                    />
                  ) : (
                    <div className="movie-poster-placeholder">
                      <Film size={36} />
                      <span style={{ fontSize: '0.85rem' }}>{filme.titulo}</span>
                    </div>
                  )}
                  <div className="movie-poster-badge">
                    <ClassificacaoBadge classificacao={filme.classificacao} />
                  </div>
                </div>

                <div className="movie-card-body">
                  <h2 className="movie-card-title">{filme.titulo}</h2>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {GENERO_LABELS[filme.genero] || filme.genero} • {filme.ano}
                  </span>
                  <div className="movie-card-meta">
                    <span>{filme.diretor}</span>
                    <StarRating value={filme.nota_media} />
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <Pagination
            count={data?.count || 0}
            page={page}
            next={data?.next}
            previous={data?.previous}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
