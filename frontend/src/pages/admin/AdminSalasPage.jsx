import { useEffect, useState } from 'react';
import api from '../../services/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/FeedbackStates';
import { Pagination } from '../../components/Pagination';
import { ConfirmModal } from '../../components/ConfirmModal';
import { FieldError, FormAlert } from '../../components/FieldError';
import { Plus } from 'lucide-react';

export function AdminSalasPage() {
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);
  const [success, setSuccess] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((n) => n + 1);

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    api.get('/salas/', { params: { page } })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Falha ao carregar os dados.');
      });
    return () => { active = false; };
  }, [page, version]);

  function edit(item) {
    setSuccess('');
    setFailure(null);
    setForm(item);
  }

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function save(remove = false) {
    if (busy) return;
    setBusy(true);
    setFailure(null);
    setSuccess('');
    try {
      if (remove) {
        await api.delete(`/salas/${selected.id}/`);
        if (page > 1 && data.results.length === 1) setPage(page - 1);
        setSuccess('Sala excluída.');
      } else {
        const body = { nome: form.nome.trim(), capacidade: Number(form.capacidade) };
        if (form.id) await api.patch(`/salas/${form.id}/`, body);
        else await api.post('/salas/', body);
        setSuccess(form.id ? 'Sala atualizada.' : 'Sala cadastrada.');
      }
      setForm(null);
      reload();
    } catch (err) {
      setFailure(err);
    } finally {
      setBusy(false);
      setSelected(null);
    }
  }

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Salas</h1>
        {!form && <button className="btn btn-primary" disabled={busy}
          onClick={() => edit({ nome: '', capacidade: '' })}><Plus size={18} /> Nova sala</button>}
      </header>
      <div className="form-stack">
        <FormAlert type="success" message={success} />
        <FormAlert type="error" message={failure?.message} />
        {form && (
          <form className="card card-padded form-stack" onSubmit={(event) => {
            event.preventDefault();
            save();
          }}>
            <h2 className="section-title">{form.id ? 'Editar sala' : 'Nova sala'}</h2>
            <div className="form-group">
              <label className="form-label" htmlFor="nome">Nome da sala</label>
              <input className="input" id="nome" name="nome" required disabled={busy}
                value={form.nome} onChange={change} maxLength={50} autoFocus pattern=".*\S.*" />
              <FieldError fieldErrors={failure?.fieldErrors} name="nome" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="capacidade">Capacidade</label>
              <input className="input" id="capacidade" name="capacidade" required disabled={busy}
                value={form.capacidade} onChange={change} type="number" min="1" step="1" />
              <FieldError fieldErrors={failure?.fieldErrors} name="capacidade" />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
              <button className="btn btn-primary" disabled={busy}>{busy ? 'Salvando...' : 'Salvar'}</button>
              <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => edit(null)}>Cancelar</button>
            </div>
          </form>
        )}
        {error ? <ErrorState message={error} onRetry={reload} /> : !data ? <LoadingState /> :
          !data.results.length ? <EmptyState title="Nenhuma sala cadastrada" /> : (
            <div className="sessions-list">
              {data.results.map((sala) => (
                <article className="session-row" key={sala.id}>
                  <div style={{ overflowWrap: 'anywhere' }}>
                    <strong>{sala.nome}</strong>
                    <div className="page-subtitle">{sala.capacidade} {sala.capacidade === 1 ? 'lugar' : 'lugares'}</div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
                    <button className="btn btn-secondary btn-sm" disabled={busy || !!form}
                      onClick={() => edit(sala)}>Editar</button>
                    <button className="btn btn-danger btn-sm" disabled={busy || !!form}
                      onClick={() => { edit(null); setSelected(sala); }}>Excluir</button>
                  </div>
                </article>
              ))}
              <Pagination {...data} page={page} onPageChange={setPage} />
            </div>
          )}
      </div>
      <ConfirmModal open={!!selected} title="Excluir sala?"
        message={`Excluir a sala “${selected?.nome}”? Essa ação é permanente.`}
        danger confirmLabel="Excluir" loading={busy}
        onConfirm={() => save(true)} onCancel={() => setSelected(null)} />
    </section>
  );
}
