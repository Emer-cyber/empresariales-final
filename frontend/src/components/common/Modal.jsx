import { useEffect, useId, useRef } from 'react';
import { X } from '@phosphor-icons/react';

export function Modal({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-2xl' }) {
  const titleId = useId();
  const container = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = () => [...container.current.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')];
    controls()[0]?.focus();
    const handleKey = (event) => {
      if (event.key === 'Escape') closeRef.current();
      if (event.key === 'Tab') {
        const nodes = controls();
        const first = nodes[0]; const last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
      previousFocus?.focus();
    };
  }, [isOpen]);
  if (!isOpen) return null;
  return <div className="modal-backdrop">
    <section ref={container} role="dialog" aria-modal="true" aria-labelledby={titleId} className={`modal-panel ${maxWidth}`}>
      <header className="modal-header"><div><h2 id={titleId} className="text-lg font-bold tracking-tight">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}</div>
        <button type="button" onClick={onClose} aria-label="Cerrar ventana" className="icon-button shrink-0"><X size={21} /></button></header>
      <div className="modal-body">{children}</div>
    </section>
  </div>;
}
export default Modal;
