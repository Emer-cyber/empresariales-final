import { useState, useEffect, useCallback, useRef } from 'react';
import { Bell, ArrowSquareOut, ArrowClockwise, Check, X } from '@phosphor-icons/react';
import { useApiResource } from '../hooks/useApiResource';
import { ErrorState } from '../components/common/ErrorState';
import { Modal } from '../components/common/Modal';
import api, { extractErrorMessage } from '../services/api';

export function SolicitudesWebView({ onShowToast, onChanged }) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState('PENDIENTE');
  const [selected, setSelected] = useState(null);
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [actionError, setActionError] = useState(null);
  const load = useCallback(() => api.solicitudesWeb(page, state), [page, state]);
  const { data, loading, error, reload } = useApiResource(load, { results: [], pendientes: 0, count: 0 });
  useEffect(() => { const timer = setInterval(reload, 30000); return () => clearInterval(timer); }, [reload]);
  async function resolve(action) {
    if (saving.current) return;
    saving.current = true; setBusy(true); setActionError(null);
    try {
      const result = await api.resolverSolicitud(selected.id, action);
      setSelected(null); setPage(1); reload(); onChanged(); onShowToast({ type: 'success', message: result.mensaje });
    } catch (failure) { setActionError(extractErrorMessage(failure)); }
    finally { saving.current = false; setBusy(false); }
  }
  return <div className="space-y-6 page-enter">
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5"><div><h1 className="text-2xl font-bold flex items-center gap-2"><Bell size={25} className="text-emerald-700" />Solicitudes de citas en línea</h1><p className="text-sm text-slate-500 mt-2">{data.pendientes} pendientes. La bandeja se actualiza cada 30 segundos.</p></div><a href={`${import.meta.env.BASE_URL}#reservar`} className="btn btn-secondary" target="_blank" rel="noreferrer"><ArrowSquareOut size={18} />Ver página del paciente</a></div>
    <div className="flex flex-wrap gap-3 items-center"><label htmlFor="request-state" className="text-sm font-semibold">Mostrar</label><select id="request-state" className="field w-auto" value={state} onChange={(e) => { setState(e.target.value); setPage(1); }}><option value="PENDIENTE">Pendientes</option><option value="ACEPTADA">Aceptadas</option><option value="RECHAZADA">Rechazadas</option><option value="TODAS">Todas</option></select><button className="btn btn-secondary" onClick={reload}><ArrowClockwise size={18} />Actualizar</button></div>
    {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <p role="status" className="p-8 text-slate-500">Cargando solicitudes…</p> : !data.results.length ? <div className="public-panel text-center py-12"><Bell size={36} className="mx-auto text-emerald-700 mb-3" /><h2 className="font-bold">No hay solicitudes en esta vista</h2><p className="text-sm text-slate-500 mt-2">Las nuevas solicitudes aparecerán aquí.</p></div> : <div className="space-y-3">{data.results.map((item) => <article key={item.id} className="public-panel flex flex-col sm:flex-row gap-4 sm:items-center justify-between"><div><span className="text-xs font-semibold text-emerald-800">{item.estado === 'PENDIENTE' ? 'Pendiente de verificación' : item.estado === 'ACEPTADA' ? 'Aceptada' : 'Rechazada'}</span><h2 className="font-bold mt-1">{item.apellidos}, {item.nombres}</h2><p className="text-sm text-slate-500 mt-1">DNI: {item.dni} · Celular: {item.telefono}</p><p className="text-sm text-slate-700 mt-2">{item.medico} · {item.especialidad}</p><p className="text-sm font-semibold mt-1">{item.fecha.split('-').reverse().join('/')} · {item.hora.slice(0, 5)}</p></div><button className="btn btn-secondary" onClick={() => { setSelected(item); setVerified(false); setActionError(null); }}>Ver solicitud</button></article>)}</div>}
    {data.count > 10 && <div className="flex items-center justify-center gap-4"><button className="btn btn-secondary" disabled={page === 1 || loading} onClick={() => setPage((v) => v - 1)}>Anterior</button><span className="text-sm">Página {page} de {Math.ceil(data.count / 10)}</span><button className="btn btn-secondary" disabled={page * 10 >= data.count || loading} onClick={() => setPage((v) => v + 1)}>Siguiente</button></div>}
    <Modal isOpen={Boolean(selected)} onClose={() => { if (!saving.current) setSelected(null); }} title="Solicitud de cita" subtitle="Datos ingresados por el paciente; verifica su identidad y contacto." maxWidth="max-w-lg">{selected && <div className="space-y-5"><dl className="space-y-3 text-sm"><div><dt className="text-slate-500">Paciente</dt><dd className="font-semibold mt-1">{selected.apellidos}, {selected.nombres}</dd></div><div className="grid grid-cols-2 gap-3"><div><dt className="text-slate-500">DNI</dt><dd>{selected.dni}</dd></div><div><dt className="text-slate-500">Celular</dt><dd>{selected.telefono}</dd></div></div><div><dt className="text-slate-500">Nacimiento</dt><dd>{selected.fecha_nacimiento.split('-').reverse().join('/')}</dd></div><div><dt className="text-slate-500">Atención solicitada</dt><dd className="mt-1">{selected.medico} · {selected.especialidad}<br />{selected.fecha.split('-').reverse().join('/')} · {selected.hora.slice(0, 5)}</dd></div><div><dt className="text-slate-500">Motivo</dt><dd className="mt-1 whitespace-pre-wrap break-words">{selected.motivo}</dd></div></dl>
      {selected.estado === 'PENDIENTE' && <><label className="flex gap-3 text-sm text-slate-700"><input type="checkbox" className="accent-emerald-700" checked={verified} disabled={busy} onChange={(e) => setVerified(e.target.checked)} />Verifiqué los datos y confirmé la asistencia con el paciente.</label>{actionError && <p role="alert" className="bg-rose-50 text-rose-800 p-3 rounded-xl text-sm">{actionError}</p>}<div className="flex flex-wrap justify-end gap-3"><button className="btn btn-secondary text-rose-700" disabled={busy} onClick={() => resolve('rechazar')}><X size={18} />Rechazar</button><button className="btn btn-primary" disabled={busy || !verified} onClick={() => resolve('aceptar')}><Check size={18} />{busy ? 'Procesando…' : 'Confirmar cita'}</button></div></>}
    </div>}</Modal>
  </div>;
}
