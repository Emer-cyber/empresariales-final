import { CheckCircle, WarningCircle, XCircle, X } from '@phosphor-icons/react';
export function Toast({ toast, onClose }) {
  if (!toast) return null;
  const icons = { success: CheckCircle, warning: WarningCircle, error: XCircle };
  const Icon = icons[toast.type] || CheckCircle;
  return <div role={toast.type === 'error' ? 'alert' : 'status'} className={`toast toast-${toast.type}`}>
    <Icon size={24} weight="duotone" className="shrink-0" />
    <p className="min-w-0 flex-1 text-sm leading-relaxed">{toast.message}</p>
    <button type="button" onClick={onClose} aria-label="Cerrar notificación" className="icon-button shrink-0"><X size={18} /></button>
  </div>;
}
export default Toast;
