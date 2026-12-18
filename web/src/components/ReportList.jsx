import ReportCard from './ReportCard';

export default function ReportList({ reports, empty = 'Наблюдений не нашлось.' }) {
  if (!reports.length) return <p className="muted">{empty}</p>;
  return (
    <ul className="report-list">
      {reports.map((r) => <ReportCard key={r.id} report={r} />)}
    </ul>
  );
}
