import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import { ErrorState, LoadingState } from '../../components/FeedbackStates';
import { ConfirmModal } from '../../components/ConfirmModal';
import { FieldError, FormAlert } from '../../components/FieldError';
import { CLASSIFICACOES, GENEROS } from '../../utils/formatters';

const empty = {
  titulo: '', sinopse: '', diretor: '', ano: '', duracao: '', genero: '', classificacao: '',
};

export function AdminFilmeFormPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');

  useEffect(() => {
    if (!file) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    let active = true;
    setForm(null);
    setLoadError('');
    setError(null);
    const request = id ? api.get(`/filmes/${id}/`) : Promise.resolve(empty);
    request
      .then((result) => {
        if (!active) return;
        setFile(null);
        setForm(result);
      })
      .catch((err) => {
        if (active) setLoadError(err.message || 'Falha ao abrir o formulário.');
      });
    return () => { active = false; };
  }, [id, version]);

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
        await api.delete(`/filmes/${id}/`);
      } else {
        const body = new FormData();
        for (const field of Object.keys(empty)) {
          body.append(field, String(form[field]).trim());
        }
        if (file) body.append('cartaz', file);
        if (id) await api.patch(`/filmes/${id}/`, body);
        else await api.post('/filmes/', body);
      }
      navigate('/admin/filmes', { replace: true, state: {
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
  const poster = preview || form.cartaz;

  return (
    <section style={{ maxWidth: 720, margin: '0 auto' }}>
      <header className="page-header">
        <h1 className="page-title">{id ? 'Editar filme' : 'Novo filme'}</h1>
      </header>
      <form className="card card-padded form-stack" onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}>
        <div className="form-group">
          <label className="form-label" htmlFor="titulo">Título</label>
          <input className="input" id="titulo" name="titulo" required disabled={busy}
            value={form.titulo} onChange={change} maxLength={200} />
          <FieldError fieldErrors={error?.fieldErrors} name="titulo" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="sinopse">Sinopse</label>
          <textarea className="textarea" id="sinopse" name="sinopse" required disabled={busy}
            value={form.sinopse} onChange={change} rows={5} />
          <FieldError fieldErrors={error?.fieldErrors} name="sinopse" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="diretor">Diretor</label>
          <input className="input" id="diretor" name="diretor" required disabled={busy}
            value={form.diretor} onChange={change} maxLength={100} />
          <FieldError fieldErrors={error?.fieldErrors} name="diretor" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="ano">Ano de lançamento</label>
          <input className="input" id="ano" name="ano" required disabled={busy}
            value={form.ano} onChange={change} type="number" min="1888" max={new Date().getFullYear()} />
          <FieldError fieldErrors={error?.fieldErrors} name="ano" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="duracao">Duração (minutos)</label>
          <input className="input" id="duracao" name="duracao" required disabled={busy}
            value={form.duracao} onChange={change} type="number" min="1" />
          <FieldError fieldErrors={error?.fieldErrors} name="duracao" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="genero">Gênero</label>
          <select className="select" id="genero" name="genero" required disabled={busy}
            value={form.genero} onChange={change}>
            <option value="">Selecione</option>
            {GENEROS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
          <FieldError fieldErrors={error?.fieldErrors} name="genero" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="classificacao">Classificação indicativa</label>
          <select className="select" id="classificacao" name="classificacao" required disabled={busy}
            value={form.classificacao} onChange={change}>
            <option value="">Selecione</option>
            {CLASSIFICACOES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
          <FieldError fieldErrors={error?.fieldErrors} name="classificacao" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="cartaz">Cartaz (opcional)</label>
          {poster && <img src={poster} alt="Prévia do cartaz" style={{ width: 140, maxWidth: '100%' }} />}
          <input className="input" type="file" id="cartaz" accept="image/*" disabled={busy}
            onChange={(event) => setFile(event.target.files[0] || null)} />
          <FieldError fieldErrors={error?.fieldErrors} name="cartaz" />
        </div>
        <FormAlert type="error" message={error?.message} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Processando...' : 'Salvar'}</button>
          <Link className="btn btn-secondary" to="/admin/filmes" state={state}>Voltar</Link>
          {id && <button type="button" className="btn btn-danger" disabled={busy}
            onClick={() => setConfirm(true)}>Excluir</button>}
        </div>
      </form>
      <ConfirmModal open={confirm} title="Excluir filme?"
        message="Essa exclusão é permanente. Deseja continuar?"
        danger confirmLabel="Excluir" loading={busy}
        onConfirm={() => submit(true)} onCancel={() => setConfirm(false)} />
    </section>
  );
}
