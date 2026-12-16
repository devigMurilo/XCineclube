import { useEffect, useState } from 'react';
import api from '../../services/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/FeedbackStates';
import { Pagination } from '../../components/Pagination';
import { Link, useLocation } from 'react-router-dom';
import { Film, Plus } from 'lucide-react';
import { ClassificacaoBadge } from '../../components/Badges';
import { FormAlert } from '../../components/FieldError';
import { GENERO_LABELS } from '../../utils/formatters';

// A listagem não inclui proximas_sessoes. Consulte só os filmes da página visível.
function ProximasSessoes({ id }) {
  const [count, setCount] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setCount(null);
    api.get(`/filmes/${id}/`)
      .then((item) => {
        if (active) setCount(item.proximas_sessoes.length);
      })
      .catch(() => { if (active) setCount(-1); });
    return () => { active = false; };
  }, [id, attempt]);

  if (count === -1) return (
    <button className="btn btn-ghost btn-sm" onClick={() => setAttempt(attempt + 1)}>
      Recarregar sessões
    </button>
  );
  return <span>{count === null ? 'Consultando sessões...' : count === 1 ? '1 sessão futura' : `${count} sessões futuras`}</span>;
}

export function AdminFilmesPage() {
  const { state } = useLocation();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [ordering, setOrdering] = useState('titulo');

  useEffect(() => {
    if (input.trim() === search) return;
    const timer = setTimeout(() => {
      setSearch(input.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [input, search]);

  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((n) => n + 1);

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    api.get('/filmes/', { params: { search, ordering, page } })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Falha ao carregar os dados.');
      });
    return () => { active = false; };
  }, [search, ordering, page, version]);

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Filmes</h1>
        <Link className="btn btn-primary" to="/admin/filmes/novo"><Plus size={18} /> Novo filme</Link>
      </header>
      <div className="form-stack">
        <FormAlert type="success" message={state?.message} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <input className="input" style={{ flex: '2 1 220px' }} type="search"
            aria-label="Buscar por título ou diretor" placeholder="Buscar por título ou diretor"
            value={input} onChange={(event) => setInput(event.target.value)} />
          <select className="select" style={{ flex: '1 1 180px' }} aria-label="Ordenar filmes"
            value={ordering} onChange={(event) => { setOrdering(event.target.value); setPage(1); }}>
            <option value="titulo">Título (A a Z)</option>
            <option value="-titulo">Título (Z a A)</option>
            <option value="-ano">Mais recentes</option>
            <option value="ano">Mais antigos</option>
          </select>
        </div>
        {error ? <ErrorState message={error} onRetry={reload} /> : !data ? <LoadingState /> :
          !data.results.length ? <EmptyState title={search ? 'Nenhum filme encontrado' : 'Cadastre o primeiro filme'} /> : (
            <>
              <div className="movies-grid">
                {data.results.map((filme) => (
                  <article key={filme.id} className="movie-card">
                    <div className="movie-poster-wrap">
                      {filme.cartaz ? (
                        <img className="movie-poster-img" src={filme.cartaz} alt="" loading="lazy" />
                      ) : (
                        <div className="movie-poster-placeholder"><Film size={32} /> Sem cartaz</div>
                      )}
                      <div className="movie-poster-badge"><ClassificacaoBadge classificacao={filme.classificacao} /></div>
                    </div>
                    <div className="movie-card-body" style={{ overflowWrap: 'anywhere' }}>
                      <h2 className="movie-card-title">{filme.titulo}</h2>
                      <div className="movie-card-meta">{filme.ano} · {GENERO_LABELS[filme.genero] || filme.genero}</div>
                      <ProximasSessoes id={filme.id} />
                      <Link className="btn btn-secondary btn-sm" style={{ marginTop: 'auto' }}
                        to={`/admin/filmes/${filme.id}/editar`}>Editar</Link>
                    </div>
                  </article>
                ))}
              </div>
              <Pagination {...data} page={page} onPageChange={setPage} />
            </>
          )}
      </div>
    </section>
  );
}
