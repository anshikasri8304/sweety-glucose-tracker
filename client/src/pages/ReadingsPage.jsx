import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import ReadingForm from '../components/ReadingForm.jsx';
import ReadingTable from '../components/ReadingTable.jsx';
import { formatDate, SLOTS } from '../format.js';

export default function ReadingsPage() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const next = await api(`/readings?page=${page}&limit=20`);
      // Deleting the last row of the last page leaves it empty: step back.
      if (page > next.totalPages) return setPage(next.totalPages);
      setResult(next);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  async function save(input) {
    if (editing) {
      await api(`/readings/${editing.id}`, { method: 'PUT', body: input });
      setEditing(null);
    } else {
      await api('/readings', { method: 'POST', body: input });
    }
    await load();
  }

  async function remove(reading) {
    const question = `Delete the ${SLOTS[reading.slot]} reading of ${formatDate(reading.date)}?`;
    if (!window.confirm(question)) return;
    try {
      await api(`/readings/${reading.id}`, { method: 'DELETE' });
      if (editing?.id === reading.id) setEditing(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function edit(reading) {
    setEditing(reading);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <>
      {/* The key resets the form when switching between add and edit. */}
      <ReadingForm key={editing?.id ?? 'new'} reading={editing} onSave={save} onCancel={() => setEditing(null)} />

      <section className="card">
        <h2>Your readings</h2>
        {error && <p className="error" role="alert">{error}</p>}
        {!result && !error && <p className="muted">Loading…</p>}
        {result?.total === 0 && <p className="empty">No readings yet. Add your first one above.</p>}
        {result?.total > 0 && (
          <>
            <ReadingTable readings={result.data} onEdit={edit} onDelete={remove} />
            <div className="pager">
              <button type="button" className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Newer
              </button>
              <span className="muted">Page {result.page} of {result.totalPages}</span>
              <button type="button" className="secondary" disabled={page >= result.totalPages} onClick={() => setPage(page + 1)}>
                Older
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}
