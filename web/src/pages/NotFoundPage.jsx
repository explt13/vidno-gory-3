import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <>
      <h1>Такой страницы нет</h1>
      <p><Link to="/">На главную</Link></p>
    </>
  );
}
