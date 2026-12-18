import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { reportsApi } from '../api/reports';
import { useAuth } from '../context/AuthContext';
import { useLoad } from '../hooks';
import { formatDate, VISIBILITY } from '../format';
import ErrorBox from '../components/ErrorBox';
import Loader from '../components/Loader';
import VisibilityBadge from '../components/VisibilityBadge';

export default function ReportPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [deleteError, setDeleteError] = useState(null);
  const { data: report, error, loading } = useLoad(() => reportsApi.get(id), [id]);

  if (loading) return <Loader />;
  if (error) return <ErrorBox error={error} />;

  const isOwner = user && report.author?.id === user.id;
  const canDelete = isOwner || user?.role === 'admin';

  async function handleDelete() {
    if (!window.confirm('Удалить это наблюдение?')) return;
    try {
      await reportsApi.remove(report.id);
      navigate(isOwner ? '/me/reports' : '/reports');
    } catch (err) {
      setDeleteError(err);
    }
  }

  return (
    <article className="card report-page">
      <p><VisibilityBadge value={report.visibility} /> {VISIBILITY[report.visibility].label}</p>
      <h1>
        <Link to={`/districts/${report.district}`}>{report.district_name}</Link> район
      </h1>
      <p className="muted">
        {formatDate(report.created_at)}, {report.author ? `@${report.author.username}` : 'без автора'}
      </p>
      {report.comment && <p className="report-comment">{report.comment}</p>}

      <h2>Какие вершины было видно</h2>
      {report.peaks.length ? (
        <ul>
          {report.peaks.map((p) => (
            <li key={p.id}><Link to={`/peaks/${p.id}`}>{p.name}</Link>, {p.height_m} м</li>
          ))}
        </ul>
      ) : (
        <p className="muted">Не отмечены.</p>
      )}

      {(isOwner || canDelete) && (
        <div className="actions">
          {isOwner && <Link to={`/reports/${report.id}/edit`} className="button">Изменить</Link>}
          {canDelete && <button type="button" className="danger" onClick={handleDelete}>Удалить</button>}
        </div>
      )}
      <ErrorBox error={deleteError} />
    </article>
  );
}
