import { VISIBILITY } from '../format';

export default function VisibilityBadge({ value }) {
  return <span className={`badge badge-${value}`}>{VISIBILITY[value]?.short || value}</span>;
}
