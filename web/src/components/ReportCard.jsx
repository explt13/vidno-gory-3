import { Link } from 'react-router-dom';
import VisibilityBadge from './VisibilityBadge';
import { formatDate } from '../format';

export default function ReportCard({ report }) {
  return (
    <li className="card report-card">
      <div className="report-head">
        <VisibilityBadge value={report.visibility} />
        <Link to={`/districts/${report.district}`}>{report.district_name}</Link>
        <span className="muted">{formatDate(report.created_at)}</span>
      </div>
      {report.comment && <p className="report-comment">{report.comment}</p>}
      {report.peaks.length > 0 && (
        <p className="muted small">Видно: {report.peaks.map((p) => p.name).join(', ')}</p>
      )}
      <div className="report-foot">
        <span className="muted small">{report.author ? `@${report.author.username}` : 'без автора'}</span>
        <Link to={`/reports/${report.id}`} className="small">Подробнее</Link>
      </div>
    </li>
  );
}
