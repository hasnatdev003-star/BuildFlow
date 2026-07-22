import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';

const icons = {
  success: CheckCircle2,
  error: CircleAlert,
  info: Info,
};

export default function Toast({ toast, onClose }) {
  if (!toast) return null;
  const Icon = icons[toast.type] || Info;
  return (
    <div className={`toast toast-${toast.type || 'info'}`}>
      <Icon size={20} />
      <div>
        <strong>{toast.title || 'Notice'}</strong>
        {toast.message && <p>{toast.message}</p>}
      </div>
      <button className="toast-close" onClick={onClose} aria-label="Dismiss notification">
        <X size={16} />
      </button>
    </div>
  );
}
