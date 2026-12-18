import { Link } from 'react-router-dom';
import { statsApi } from '../api/places';
import { useAuth } from '../context/AuthContext';
import { useLoad } from '../hooks';
import ErrorBox from '../components/ErrorBox';
import Loader from '../components/Loader';

function ScoreBar({ score }) {
  return (
    <div className="score-bar" title={score === null ? 'нет данных' : `${score}%`}>
      <div className="score-fill" style={{ width: `${score ?? 0}%` }} />
    </div>
  );
}

function DistrictRow({ d, mine }) {
  return (
    <li className={`card district-row${mine ? ' mine' : ''}`}>
      <div className="district-title">
        <Link to={`/districts/${d.district}`}>{d.name}</Link>
        {mine && <span className="badge">мой район</span>}
      </div>
      <ScoreBar score={d.score} />
      <p className="small">{d.verdict}</p>
      <p className="muted small">
        Наблюдений сегодня: {d.reports}
        {d.reports > 0 && ` (видно ${d.votes.yes}, дымка ${d.votes.partly}, не видно ${d.votes.no})`}
      </p>
    </li>
  );
}

export default function TodayPage() {
  const { user } = useAuth();
  const { data, error, loading } = useLoad(() => statsApi.today(), []);

  if (loading) return <Loader />;
  if (error) return <ErrorBox error={error} />;

  const homeSlug = user?.home_district?.slug;
  // свой район пользователя показываем первым
  const districts = [...data.districts].sort((a, b) => (b.district === homeSlug) - (a.district === homeSlug));

  return (
    <>
      <section className="hero">
        <h1>{data.city.verdict}</h1>
        <p className="muted">
          {data.city.score === null
            ? 'Сегодня по городу ещё нет наблюдений.'
            : `Видимость по городу ${data.city.score}%, наблюдений сегодня: ${data.city.reports}.`}
        </p>
        {user ? (
          <Link to="/reports/new" className="button">Отметить, что видно из окна</Link>
        ) : (
          <p>
            <Link to="/register">Зарегистрируйся</Link>, чтобы отмечать, видно ли горы из твоего района.
          </p>
        )}
      </section>

      {user && !homeSlug && (
        <p className="note">Выбери свой район в <Link to="/me">профиле</Link>, и он будет здесь первым.</p>
      )}

      <h2>По районам</h2>
      <ul className="grid">
        {districts.map((d) => <DistrictRow key={d.district} d={d} mine={d.district === homeSlug} />)}
      </ul>
    </>
  );
}
