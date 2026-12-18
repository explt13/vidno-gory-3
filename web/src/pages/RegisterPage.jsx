import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorBox from '../components/ErrorBox';
import { safeNext } from './LoginPage';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ username: '', email: '', password: '', repeat: '' });
  const [error, setError] = useState(null);

  if (user) return <Navigate to={safeNext(searchParams)} replace />;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.password !== form.repeat) {
      setError(new Error('Пароли не совпадают'));
      return;
    }
    setError(null);
    try {
      await register({ username: form.username.trim(), email: form.email.trim(), password: form.password });
      navigate(safeNext(searchParams), { replace: true });
    } catch (err) {
      setError(err);
    }
  }

  return (
    <form className="card form narrow" onSubmit={handleSubmit}>
      <h1>Регистрация</h1>
      <label>Имя пользователя
        <input value={form.username} onChange={set('username')} required pattern="[a-zA-Z0-9_]{3,32}"
          title="от 3 до 32 символов: латиница, цифры и _" autoComplete="username" />
      </label>
      <label>Email<input type="email" value={form.email} onChange={set('email')} required autoComplete="email" /></label>
      <label>Пароль<input type="password" value={form.password} onChange={set('password')} required minLength={8} autoComplete="new-password" /></label>
      <label>Повтори пароль<input type="password" value={form.repeat} onChange={set('repeat')} required autoComplete="new-password" /></label>
      <ErrorBox error={error} />
      <button type="submit">Создать аккаунт</button>
      <p className="small">Уже есть аккаунт? <Link to={`/login?${searchParams}`}>Войти</Link></p>
    </form>
  );
}
