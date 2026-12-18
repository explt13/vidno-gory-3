export default function ErrorBox({ error }) {
  if (!error) return null;
  return <p className="error">{error.message || String(error)}</p>;
}
