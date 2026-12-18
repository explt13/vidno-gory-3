import { useParams, useSearchParams } from 'react-router-dom';
import { districtsApi } from '../api/places';
import { useLoad } from '../hooks';
import ErrorBox from '../components/ErrorBox';
import Loader from '../components/Loader';
import Pagination from '../components/Pagination';
import ReportList from '../components/ReportList';

export default function DistrictPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = searchParams.get('page') || '1';

  const district = useLoad(() => districtsApi.get(slug), [slug]);
  const reports = useLoad(() => districtsApi.reports(slug, { page, limit: 10 }), [slug, page]);

  if (district.loading) return <Loader />;
  if (district.error) return <ErrorBox error={district.error} />;

  return (
    <>
      <h1>{district.data.name} район</h1>
      <p className="muted">Всего наблюдений: {district.data.reports_count}</p>
      <ErrorBox error={reports.error} />
      {reports.data && (
        <>
          <ReportList reports={reports.data.items} empty="Из этого района пока никто не писал." />
          <Pagination page={reports.data.page} pages={reports.data.pages} onChange={(p) => setSearchParams({ page: p })} />
        </>
      )}
    </>
  );
}
