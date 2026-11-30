import { WarningCircle, ArrowClockwise } from '@phosphor-icons/react';

export function ErrorState({ message, onRetry }) {
  return <div role="alert" className="error-state">
    <WarningCircle size={26} weight="duotone" className="shrink-0" />
    <div className="flex-1 min-w-0"><p className="font-bold">No pudimos cargar la información</p><p className="mt-1 text-sm">{message}</p></div>
    {onRetry && <button type="button" onClick={onRetry} className="btn btn-secondary"><ArrowClockwise size={17} /> Reintentar</button>}
  </div>;
}
