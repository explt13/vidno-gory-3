import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { meApi } from '../api/auth';
import { districtsApi } from '../api/places';
import { useAuth } from '../context/AuthContext';
import { useLoad } from '../hooks';
import ErrorBox from '../components/ErrorBox';

function ProfileForm({ user, onSaved }) {
  const districts = useLoad(() => districtsApi.list(), []);
  const [form, setForm] = useState({
    username: user.username,
    email: user.email,
    home_district: user.home_district?.slug || '',
  });
  const [status, setStatus] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const updated = await meApi.update({ ...form, home_district: form.home_district || null });
      onSaved(updated);
      setStatus({ ok: 'Сохранено' });
    } catch (err) {
      setStatus({ error: err });
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Профиль</h2>
      <label>Имя пользователя<input value={form.username} onChange={set('username')} required /></label>
      <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
      <label>
        Мой район
        <select value={form.home_district} onChange={set('home_district')}>
          <option value="">Не выбран</option>
          {(districts.data || []).map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
        </select>
      </label>
      {status?.ok && <p className="ok">{status.ok}</p>}
      <ErrorBox error={status?.error} />
      <button type="submit">Сохранить</button>
    </form>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [status, setStatus] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await meApi.changePassword(current, next);
      setCurrent('');
      setNext('');
      setStatus({ ok: 'Пароль изменён, остальные устройства разлогинены' });
    } catch (err) {
      setStatus({ error: err });
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Сменить пароль</h2>
      <label>Текущий пароль<input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" /></label>
      <label>Новый пароль<input type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} autoComplete="new-password" /></label>
      {status?.ok && <p className="ok">{status.ok}</p>}
      <ErrorBox error={status?.error} />
      <button type="submit">Сменить</button>
    </form>
  );
}

function DeleteAccount({ onDeleted }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!window.confirm('Удалить аккаунт вместе со всеми наблюдениями?')) return;
    try {
      await meApi.remove(password);
      onDeleted();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Удалить аккаунт</h2>
      <p className="muted small">Удалятся и все твои наблюдения.</p>
      <label>Пароль<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></label>
      <ErrorBox error={error} />
      <button type="submit" className="danger">Удалить аккаунт</button>
    </form>
  );
}

export default function ProfilePage() {
  const { user, setUser, forget } = useAuth();
  const navigate = useNavigate();

  return (
    <>
      <h1>@{user.username}</h1>
      <p className="muted">
        {user.role === 'admin' ? 'Администратор: может менять вершины и удалять любые наблюдения.' : 'Обычный пользователь.'}
      </p>
      <div className="grid">
        <ProfileForm user={user} onSaved={setUser} />
        <PasswordForm />
        <DeleteAccount onDeleted={() => { forget(); navigate('/'); }} />
      </div>
    </>
  );
}
