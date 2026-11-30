import { useCallback, useRef, useState } from 'react';
import { CalendarBlank } from '@phosphor-icons/react';
import { Modal } from '../common/Modal';
import { ErrorState } from '../common/ErrorState';
import { TurnosGrid } from '../booking/TurnosGrid';
import { useApiResource } from '../../hooks/useApiResource';
import { localDate } from '../../utils/date';
import api, { extractErrorMessage } from '../../services/api';

export function ReprogramarModal({ cita, onClose, onSuccess }) {
  const [fecha, setFecha] = useState(() => cita.fecha < localDate() ? localDate() : cita.fecha);
  const [hora, setHora] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const inFlight = useRef(false);
  const loader = useCallback(() => fecha ? api.getTurnosDisponibles(cita.medico, fecha) : Promise.resolve({ turnos: [] }), [cita.medico, fecha]);
  const { data, loading, error, reload } = useApiResource(loader);
  const turnos = data?.turnos || [];
  const canSave = !saving && !loading && !error && turnos.some(t => t.hora === hora && t.disponible);

  async function save(event) {
    event.preventDefault();
    if (!canSave || inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      await api.reprogramarCita(cita.id, { fecha, hora });
      onSuccess('Cita reprogramada correctamente.');
    } catch (err) {
      setSaveError(extractErrorMessage(err));
      setHora(null);
      reload();
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return <Modal isOpen onClose={() => { if (!inFlight.current) onClose(); }} title="Reprogramar cita"
    subtitle="Elige un nuevo horario para la misma cita.">
    <form onSubmit={save} className="space-y-6" aria-busy={saving}>
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1 text-sm">
        <p className="font-bold text-slate-900">{cita.paciente_detalle?.nombre_completo}</p>
        <p className="text-slate-700">{cita.medico_detalle?.nombre_completo}</p>
        <p className="text-slate-600">Horario actual: <strong>{cita.fecha.split('-').reverse().join('/')} · {cita.hora.slice(0, 5)}</strong></p>
      </div>
      <fieldset disabled={saving} className="min-w-0 space-y-3">
        <TurnosGrid fecha={fecha} onChangeFecha={value => { setFecha(value); setHora(null); setSaveError(null); }}
          turnos={error ? [] : turnos} loading={loading} selectedHora={hora} onSelectHora={setHora}
          title="Nuevo horario" description="Selecciona un turno libre. El horario actual permanece reservado hasta guardar." />
        {error && <ErrorState message={error} onRetry={reload} />}
      </fieldset>
      <p className="text-sm text-slate-600">Se conservan el paciente, el médico, el motivo y el estado {cita.estado === 'CONFIRMADA' ? 'confirmado' : 'pendiente'} de la cita. El horario anterior se libera al guardar.</p>
      {saveError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{saveError}</p>}
      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
        <button type="button" disabled={saving} onClick={onClose} className="btn btn-secondary disabled:opacity-50">Volver</button>
        <button type="submit" disabled={!canSave} className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed">
          <CalendarBlank size={17} aria-hidden="true" />
          {saving ? 'Guardando…' : 'Guardar nuevo horario'}
        </button>
      </div>
    </form>
  </Modal>;
}
