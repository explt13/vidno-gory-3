import { Link, useSearchParams } from 'react-router-dom';
import { meApi } from '../api/auth';
import { reportsApi } from '../api/reports';
import { useLoad } from '../hooks';
import { formatDate } from '../format';
import ErrorBox from '../components/ErrorBox';
import Loader from '../components/Loader';
import Pagination from '../components/Pagination';
import VisibilityBadge from '../components/VisibilityBadge';

export default function MyReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = searchParams.get('page') || '1';
  const visibility = searchParams.get('visibility') || '';

  const { data, error, loading, reload } = useLoad(
    () => meApi.reports({ page, visibility, limit: 10 }),
    [page, visibility]
  );

  async function handleDelete(id) {
    if (!window.confirm('Удалить это наблюдение?')) return;
    await reportsApi.remove(id);
    reload();
  }

  function setVisibility(value) {
    setSearchParams(value ? { visibility: value } : {});
  }

  return (
    <>
      <div className="page-head">
        <h1>Мои наблюдения</h1>
        <Link to="/reports/new" className="button">+ Новое</Link>
      </div>
      <div className="tabs">
        {[['', 'Все'], ['yes', 'Видно'], ['partly', 'Дымка'], ['no', 'Не видно']].map(([value, label]) => (
          <button key={value} type="button" className={visibility === value ? 'active' : ''} onClick={() => setVisibility(value)}>
            {label}
          </button>
        ))}
      </div>

      {loading && <Loader />}
      <ErrorBox error={error} />
      {data && (
        <>
          {data.items.length === 0 ? (
            <p className="muted">Пока пусто. <Link to="/reports/new">Добавь первое наблюдение</Link>.</p>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Когда</th><th>Район</th><th>Видимость</th><th>Комментарий</th><th /></tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.id}>
                    <td><Link to={`/reports/${r.id}`}>{formatDate(r.created_at)}</Link></td>
                    <td>{r.district_name}</td>
                    <td><VisibilityBadge value={r.visibility} /></td>
                    <td>{r.comment || <span className="muted">—</span>}</td>
                    <td className="actions">
                      <Link to={`/reports/${r.id}/edit`}>Изменить</Link>
                      <button type="button" className="link-button danger-text" onClick={() => handleDelete(r.id)}>Удалить</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Pagination
            page={data.page}
            pages={data.pages}
            onChange={(p) => setSearchParams({ ...(visibility && { visibility }), page: p })}
          />
        </>
      )}
    </>
  );
}
