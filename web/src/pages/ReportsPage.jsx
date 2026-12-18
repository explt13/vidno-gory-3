import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { reportsApi } from '../api/reports';
import { districtsApi, peaksApi } from '../api/places';
import { useLoad } from '../hooks';
import { VISIBILITY } from '../format';
import ErrorBox from '../components/ErrorBox';
import Loader from '../components/Loader';
import Pagination from '../components/Pagination';
import ReportList from '../components/ReportList';

const FILTER_KEYS = ['district', 'visibility', 'peak', 'q', 'from', 'to', 'sort', 'page'];

// все фильтры живут в адресе страницы: /reports?district=medeu&visibility=yes&page=2
export default function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const params = Object.fromEntries(FILTER_KEYS.map((k) => [k, searchParams.get(k) || '']));
  const [search, setSearch] = useState(params.q);

  useEffect(() => setSearch(params.q), [params.q]);

  const options = useLoad(() => Promise.all([districtsApi.list(), peaksApi.list()]), []);
  const list = useLoad(() => reportsApi.list({ ...params, limit: 10 }), [searchParams.toString()]);

  function setParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  }

  function handleSearch(e) {
    e.preventDefault();
    setParam('q', search.trim());
  }

  const [districts, peaks] = options.data || [[], []];
  const hasFilters = FILTER_KEYS.some((k) => k !== 'page' && params[k]);

  return (
    <>
      <h1>Наблюдения</h1>

      <form className="filters card" onSubmit={handleSearch}>
        <input
          type="search"
          placeholder="Поиск по комментарию"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={params.district} onChange={(e) => setParam('district', e.target.value)}>
          <option value="">Все районы</option>
          {districts.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
        </select>
        <select value={params.visibility} onChange={(e) => setParam('visibility', e.target.value)}>
          <option value="">Любая видимость</option>
          {Object.entries(VISIBILITY).map(([value, v]) => <option key={value} value={value}>{v.label}</option>)}
        </select>
        <select value={params.peak} onChange={(e) => setParam('peak', e.target.value)}>
          <option value="">Любая вершина</option>
          {peaks.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <label className="inline">
          с <input type="date" value={params.from} onChange={(e) => setParam('from', e.target.value)} />
        </label>
        <label className="inline">
          по <input type="date" value={params.to} onChange={(e) => setParam('to', e.target.value)} />
        </label>
        <select value={params.sort} onChange={(e) => setParam('sort', e.target.value)}>
          <option value="">Сначала новые</option>
          <option value="oldest">Сначала старые</option>
        </select>
        <button type="submit">Найти</button>
        {hasFilters && (
          <button type="button" className="link-button" onClick={() => setSearchParams({})}>Сбросить</button>
        )}
      </form>

      {list.loading && <Loader />}
      <ErrorBox error={list.error} />
      {list.data && (
        <>
          <p className="muted small">Найдено: {list.data.total}</p>
          <ReportList reports={list.data.items} />
          <Pagination
            page={list.data.page}
            pages={list.data.pages}
            onChange={(p) => setParam('page', String(p))}
          />
        </>
      )}
    </>
  );
}
