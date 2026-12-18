import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorBox from '../components/ErrorBox';

// после входа возвращаем туда, откуда пришли (?next=/reports/new)
export function safeNext(searchParams) {
  const next = searchParams.get('next') || '/';
  return next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ login: '', password: '' });
  const [error, setError] = useState(null);

  if (user) return <Navigate to={safeNext(searchParams)} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    try {
      await login(form.login.trim(), form.password);
      navigate(safeNext(searchParams), { replace: true });
    } catch (err) {
      setError(err);
    }
  }

  return (
    <form className="card form narrow" onSubmit={handleSubmit}>
      <h1>Вход</h1>
      <label>Имя пользователя или email
        <input value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} required autoComplete="username" />
      </label>
      <label>Пароль
        <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required autoComplete="current-password" />
      </label>
      <ErrorBox error={error} />
      <button type="submit">Войти</button>
      <p className="small">Нет аккаунта? <Link to={`/register?${searchParams}`}>Регистрация</Link></p>
    </form>
  );
}
