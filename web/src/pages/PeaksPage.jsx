import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { peaksApi } from '../api/places';
import { useAuth } from '../context/AuthContext';
import { useLoad } from '../hooks';
import ErrorBox from '../components/ErrorBox';
import Loader from '../components/Loader';

// форма вершины для админа: создание и изменение
function PeakForm({ initial, onSave, onCancel }) {
  const [name, setName] = useState(initial?.name || '');
  const [height, setHeight] = useState(initial?.height_m ? String(initial.height_m) : '');
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await onSave({ name: name.trim(), height_m: Number(height) });
      setError(null);
      // после добавления форма очищается для следующей вершины
      if (!initial) {
        setName('');
        setHeight('');
      }
    } catch (err) {
      setError(err);
    }
  }

  return (
    <form className="peak-form" onSubmit={handleSubmit}>
      <input placeholder="Название" value={name} onChange={(e) => setName(e.target.value)} required maxLength={64} />
      <input type="number" placeholder="Высота, м" value={height} onChange={(e) => setHeight(e.target.value)} required min="1" max="9000" />
      <button type="submit">Сохранить</button>
      {onCancel && <button type="button" className="link-button" onClick={onCancel}>Отмена</button>}
      <ErrorBox error={error} />
    </form>
  );
}

export default function PeaksPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const sort = searchParams.get('sort') || '';
  const [editingId, setEditingId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const { data, error, loading, reload } = useLoad(() => peaksApi.list({ q, sort }), [q, sort]);

  function setParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    setSearchParams(next, { replace: key === 'q' });
  }

  async function handleDelete(peak) {
    if (!window.confirm(`Удалить вершину «${peak.name}»? Из наблюдений она тоже пропадёт.`)) return;
    try {
      await peaksApi.remove(peak.id);
      reload();
    } catch (err) {
      setActionError(err);
    }
  }

  return (
    <>
      <h1>Вершины, которые видно из города</h1>
      <div className="filters card">
        <input type="search" placeholder="Поиск по названию" value={q} onChange={(e) => setParam('q', e.target.value)} />
        <select value={sort} onChange={(e) => setParam('sort', e.target.value)}>
          <option value="">Сначала высокие</option>
          <option value="height">Сначала низкие</option>
          <option value="name">По названию</option>
        </select>
      </div>

      {isAdmin && (
        <div className="card add-peak">
          <h2>Добавить вершину</h2>
          <PeakForm onSave={async (body) => { await peaksApi.create(body); reload(); }} />
        </div>
      )}

      <ErrorBox error={actionError} />
      {loading && <Loader />}
      <ErrorBox error={error} />
      {data && (
        <ul className="peak-list">
          {data.length === 0 && <li className="muted">Ничего не нашлось.</li>}
          {data.map((p) => (
            <li key={p.id} className="card">
              {editingId === p.id ? (
                <PeakForm
                  initial={p}
                  onSave={async (body) => { await peaksApi.update(p.id, body); setEditingId(null); reload(); }}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <div className="peak-row">
                  <Link to={`/peaks/${p.id}`}>{p.name}</Link>
                  <span className="muted">{p.height_m} м</span>
                  {isAdmin && (
                    <span className="actions">
                      <button type="button" className="link-button" onClick={() => setEditingId(p.id)}>Изменить</button>
                      <button type="button" className="link-button danger-text" onClick={() => handleDelete(p)}>Удалить</button>
                    </span>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
