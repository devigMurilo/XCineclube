import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import { ErrorState, LoadingState } from '../../components/FeedbackStates';
import { ConfirmModal } from '../../components/ConfirmModal';
import { FieldError, FormAlert } from '../../components/FieldError';
import { formatDateTime, toLocalDateISO } from '../../utils/formatters';

async function allPages(path, active) {
  const items = [];
  let page = 1;
  while (active()) {
    const data = await api.get(path, { params: { page } });
    items.push(...data.results);
    if (!data.next) break;
    page += 1;
  }
  return items;
}

function localInput(iso) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

export function AdminSessaoFormPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState(null);
  const [filmes, setFilmes] = useState([]);
  const [salas, setSalas] = useState([]);

  useEffect(() => {
    let active = true;
    setForm(null);
    setLoadError('');
    setError(null);
    Promise.all([
      allPages('/filmes/', () => active),
      allPages('/salas/', () => active),
      id ? api.get(`/sessoes/${id}/`) : null,
    ])
      .then((result) => {
        if (!active) return;
        const [movies, rooms, item] = result;
        setFilmes(movies);
        setSalas(rooms);
        setForm(item ? {
          filme: item.filme.id, sala: item.sala.id, inicio: localInput(item.inicio),
          preco: item.preco, legendado: item.legendado,
        } : {
          filme: '', sala: '', preco: '', legendado: true,
          inicio: (state?.dia || toLocalDateISO(new Date())) + 'T19:00',
        });
      })
      .catch((err) => {
        if (active) setLoadError(err.message || 'Falha ao abrir o formulário.');
      });
    return () => { active = false; };
  }, [id, version, state?.dia]);

  function change(event) {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  }

  async function submit(remove = false) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (remove) {
        await api.delete(`/sessoes/${id}/`);
      } else {
        const body = {
          ...form,
          filme: Number(form.filme),
          sala: Number(form.sala),
          inicio: new Date(form.inicio).toISOString(),
        };
        if (id) await api.patch(`/sessoes/${id}/`, body);
        else await api.post('/sessoes/', body);
      }
      navigate('/admin/sessoes', { replace: true, state: {
        dia: remove ? state?.dia : form.inicio.slice(0, 10),
        message: remove ? 'Exclusão concluída.' : 'Dados salvos com sucesso.',
      } });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }

  if (loadError) return <ErrorState message={loadError} onRetry={() => setVersion(version + 1)} />;
  if (!form) return <LoadingState />;
  const filme = filmes.find((item) => item.id === Number(form.filme));
  const inicio = Date.parse(form.inicio);
  const fim = filme && Number.isFinite(inicio)
    ? new Date(inicio + (Number(filme.duracao) + 20) * 60000)
    : null;

  return (
    <section style={{ maxWidth: 720, margin: '0 auto' }}>
      <header className="page-header">
        <h1 className="page-title">{id ? 'Editar sessão' : 'Nova sessão'}</h1>
      </header>
      <form className="card card-padded form-stack" onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}>
        <div className="form-group">
          <label className="form-label" htmlFor="filme">Filme</label>
          <select className="select" id="filme" name="filme" required disabled={busy}
            value={form.filme} onChange={change}>
            <option value="">Selecione</option>
            {filmes.map((item) => <option key={item.id} value={item.id}>{item.titulo} ({item.ano})</option>)}
          </select>
          <FieldError fieldErrors={error?.fieldErrors} name="filme" />
        </div>
        {!filmes.length && <Link to="/admin/filmes/novo">Cadastre um filme para continuar</Link>}
        <div className="form-group">
          <label className="form-label" htmlFor="sala">Sala</label>
          <select className="select" id="sala" name="sala" required disabled={busy}
            value={form.sala} onChange={change}>
            <option value="">Selecione</option>
            {salas.map((item) => <option key={item.id} value={item.id}>{item.nome} · {item.capacidade} lugares</option>)}
          </select>
          <FieldError fieldErrors={error?.fieldErrors} name="sala" />
        </div>
        {!salas.length && <Link to="/admin/salas">Cadastre uma sala para continuar</Link>}
        <div className="form-group">
          <label className="form-label" htmlFor="inicio">Início</label>
          <input className="input" id="inicio" name="inicio" required disabled={busy}
            value={form.inicio} onChange={change} type="datetime-local" step="1" />
          <FieldError fieldErrors={error?.fieldErrors} name="inicio" />
        </div>
        {fim && <output className="page-subtitle">Término previsto: {formatDateTime(fim)} (inclui 20 min de intervalo)</output>}
        <div className="form-group">
          <label className="form-label" htmlFor="preco">Preço (R$)</label>
          <input className="input" id="preco" name="preco" required disabled={busy}
            value={form.preco} onChange={change} type="number" min="0" max="9999.99" step="0.01" />
          <FieldError fieldErrors={error?.fieldErrors} name="preco" />
        </div>
        <label className="form-label">
          <input type="checkbox" name="legendado" disabled={busy} checked={form.legendado} onChange={change} /> Legendado
        </label>
        <FieldError fieldErrors={error?.fieldErrors} name="legendado" />
        <FormAlert type="error" message={error?.message} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Processando...' : 'Salvar'}</button>
          <Link className="btn btn-secondary" to="/admin/sessoes" state={state}>Voltar</Link>
          {id && <button type="button" className="btn btn-danger" disabled={busy}
            onClick={() => setConfirm(true)}>Excluir</button>}
        </div>
      </form>
      <ConfirmModal open={confirm} title="Excluir sessão?"
        message="Essa exclusão é permanente. Deseja continuar?"
        danger confirmLabel="Excluir" loading={busy}
        onConfirm={() => submit(true)} onCancel={() => setConfirm(false)} />
    </section>
  );
}
