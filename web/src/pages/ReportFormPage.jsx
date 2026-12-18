import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { reportsApi } from '../api/reports';
import { districtsApi, peaksApi } from '../api/places';
import { useAuth } from '../context/AuthContext';
import { useLoad } from '../hooks';
import { VISIBILITY } from '../format';
import ErrorBox from '../components/ErrorBox';
import Loader from '../components/Loader';

// одна форма и для создания (/reports/new), и для изменения (/reports/:id/edit)
export default function ReportFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const options = useLoad(() => Promise.all([districtsApi.list(), peaksApi.list()]), []);
  const existing = useLoad(() => (isEdit ? reportsApi.get(id) : Promise.resolve(null)), [id]);

  const [form, setForm] = useState({
    district: user.home_district?.slug || '',
    visibility: '',
    comment: '',
    peak_ids: [],
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existing.data) {
      const r = existing.data;
      setForm({ district: r.district, visibility: r.visibility, comment: r.comment || '', peak_ids: r.peaks.map((p) => p.id) });
    }
  }, [existing.data]);

  if (options.loading || existing.loading) return <Loader />;
  if (options.error || existing.error) return <ErrorBox error={options.error || existing.error} />;
  if (isEdit && existing.data.author?.id !== user.id) return <Navigate to={`/reports/${id}`} replace />;

  const [districts, peaks] = options.data;

  function update(field, value) {
    setForm((f) => {
      const next = { ...f, [field]: value };
      // если гор не видно, вершины отмечать нельзя
      if (field === 'visibility' && value === 'no') next.peak_ids = [];
      return next;
    });
  }

  function togglePeak(peakId) {
    setForm((f) => ({
      ...f,
      peak_ids: f.peak_ids.includes(peakId) ? f.peak_ids.filter((x) => x !== peakId) : [...f.peak_ids, peakId],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.district || !form.visibility) {
      setError(new Error('Выбери район и видимость'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const body = { ...form, comment: form.comment.trim() || null };
      const saved = isEdit ? await reportsApi.update(id, body) : await reportsApi.create(body);
      navigate(`/reports/${saved.id}`);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h1>{isEdit ? 'Изменить наблюдение' : 'Видно ли горы из окна?'}</h1>

      <label>
        Район
        <select value={form.district} onChange={(e) => update('district', e.target.value)} required>
          <option value="">Выбери район</option>
          {districts.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
        </select>
      </label>

      <fieldset>
        <legend>Видимость</legend>
        {Object.entries(VISIBILITY).map(([value, v]) => (
          <label key={value} className="inline">
            <input
              type="radio"
              name="visibility"
              value={value}
              checked={form.visibility === value}
              onChange={() => update('visibility', value)}
            />
            {v.label}
          </label>
        ))}
      </fieldset>

      <fieldset disabled={form.visibility === 'no'}>
        <legend>Какие вершины видно</legend>
        {peaks.map((p) => (
          <label key={p.id} className="inline">
            <input type="checkbox" checked={form.peak_ids.includes(p.id)} onChange={() => togglePeak(p.id)} />
            {p.name}
          </label>
        ))}
      </fieldset>

      <label>
        Комментарий <span className="muted small">{form.comment.length}/280</span>
        <textarea
          rows="3"
          maxLength={280}
          value={form.comment}
          onChange={(e) => update('comment', e.target.value)}
          placeholder="Например: БАП видно, Талгар в дымке"
        />
      </label>

      <ErrorBox error={error} />
      <div className="actions">
        <button type="submit" disabled={saving}>{saving ? 'Сохраняю…' : 'Сохранить'}</button>
        <button type="button" className="link-button" onClick={() => navigate(-1)}>Отмена</button>
      </div>
    </form>
  );
}
