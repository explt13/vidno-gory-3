import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <Link to="/" className="logo">Видно горы?</Link>
          <nav className="nav">
            <NavLink to="/" end>Сегодня</NavLink>
            <NavLink to="/reports" end>Наблюдения</NavLink>
            <NavLink to="/peaks">Вершины</NavLink>
            {user && <NavLink to="/me/reports">Мои</NavLink>}
          </nav>
          <div className="nav-user">
            {user ? (
              <>
                <Link to="/reports/new" className="button">+ Наблюдение</Link>
                <NavLink to="/me">@{user.username}</NavLink>
                <button type="button" className="link-button" onClick={handleLogout}>Выйти</button>
              </>
            ) : (
              <>
                <NavLink to="/login">Войти</NavLink>
                <Link to="/register" className="button">Регистрация</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="container main">
        <Outlet />
      </main>
      <footer className="container footer muted small">
        Наблюдения жителей Алматы. Если гор не видно из окна, над городом смог.
      </footer>
    </>
  );
}
