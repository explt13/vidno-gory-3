// номер страницы хранится в адресе (?page=), поэтому переживает перезагрузку
export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <div className="pagination">
      <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>← Назад</button>
      <span>Страница {page} из {pages}</span>
      <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)}>Вперёд →</button>
    </div>
  );
}
