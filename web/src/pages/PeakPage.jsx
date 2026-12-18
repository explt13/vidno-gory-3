import { useParams, useSearchParams } from 'react-router-dom';
import { peaksApi } from '../api/places';
import { useLoad } from '../hooks';
import ErrorBox from '../components/ErrorBox';
import Loader from '../components/Loader';
import Pagination from '../components/Pagination';
import ReportList from '../components/ReportList';

export default function PeakPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = searchParams.get('page') || '1';

  const peak = useLoad(() => peaksApi.get(id), [id]);
  const reports = useLoad(() => peaksApi.reports(id, { page, limit: 10 }), [id, page]);

  if (peak.loading) return <Loader />;
  if (peak.error) return <ErrorBox error={peak.error} />;

  return (
    <>
      <h1>{peak.data.name}</h1>
      <p className="muted">Высота {peak.data.height_m} м. Ниже наблюдения, в которых эту вершину было видно.</p>
      <ErrorBox error={reports.error} />
      {reports.data && (
        <>
          <ReportList reports={reports.data.items} empty="Эту вершину пока никто не отмечал." />
          <Pagination page={reports.data.page} pages={reports.data.pages} onChange={(p) => setSearchParams({ page: p })} />
        </>
      )}
    </>
  );
}
