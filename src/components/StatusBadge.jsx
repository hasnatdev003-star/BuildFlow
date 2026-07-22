import { humanize } from '../utils/format';

export default function StatusBadge({ value, type = 'status' }) {
  const normalized = value || 'unknown';
  return <span className={`status-badge ${type}-${normalized}`}>{humanize(normalized)}</span>;
}
