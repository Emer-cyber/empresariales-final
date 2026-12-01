import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarCheck, ArrowLeft, CheckCircle, Phone, ArrowRight } from '@phosphor-icons/react';
import { BrandLogo } from '../components/common/BrandLogo';
import { TurnosGrid } from '../components/booking/TurnosGrid';
import { ErrorState } from '../components/common/ErrorState';
import { useApiResource } from '../hooks/useApiResource';
import { localDate } from '../utils/date';
import api, { extractErrorMessage } from '../services/api';

const initial = () => ({ clave: crypto.randomUUID(), dni: '', nombres: '', apellidos: '', fecha_nacimiento: '', telefono: '', genero: '', motivo: '', consentimiento: false });
export function PublicBookingView({ onBack }) {
  const loadDoctors = useCallback(() => api.profesionalesPublicos(), []);
  const { data: doctors, loading, error: doctorsError, reload } = useApiResource(loadDoctors, []);
  const [specialty, setSpecialty] = useState('');
  const [doctorId, setDoctor] = useState('');
  const [date, setDate] = useState(localDate);
  const [hour, setHour] = useState('');
  const loadSlots = useCallback(() => doctorId && date ? api.turnosPublicos(doctorId, date) : Promise.resolve({ turnos: [] }), [doctorId, date]);
  const { data: slotData, loading: slotsLoading, error: slotsError, reload: reloadSlots } = useApiResource(loadSlots, { turnos: [] });
  const slots = slotsLoading || slotsError ? [] : slotData.turnos;
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [error, setError] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [dniLookup, setDniLookup] = useState({ loading: false, error: null });
  const [dniRetry, setDniRetry] = useState(0);
  const lookupController = useRef(null);
  const completedDni = useRef('');
  const editedNames = useRef({ nombres: false, apellidos: false });
  useEffect(() => {
    const dni = form.dni;
    if (!/^[0-9]{8}$/.test(dni) || busy || receipt || completedDni.current === dni) return;
    const controller = new AbortController(); lookupController.current = controller;
    const timer = setTimeout(async () => {
      setDniLookup({ loading: true, error: null });
      try {
        const identity = await api.consultarDniPublico(dni, controller.signal);
        if (controller.signal.aborted) return;
        setForm((current) => current.dni !== dni ? current : { ...current,
          ...(!editedNames.current.nombres ? { nombres: identity.nombres } : {}),
          ...(!editedNames.current.apellidos ? { apellidos: identity.apellidos } : {}),
        });
        completedDni.current = dni; setDniLookup({ loading: false, error: null });
      } catch {
        if (controller.signal.aborted) return;
        completedDni.current = dni;
        setDniLookup({ loading: false, error: 'No se pudo completar la consulta. Puedes ingresar tus datos manualmente.' });
      }
    }, 500);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [form.dni, dniRetry, busy, receipt]);
  function changePatientField(key, value) {
    if (key === 'dni') {
      lookupController.current?.abort(); completedDni.current = '';
      editedNames.current = { nombres: false, apellidos: false };
      setDniLookup({ loading: false, error: null });
      setForm((current) => ({ ...current, dni: value, nombres: '', apellidos: '', fecha_nacimiento: '', telefono: '', genero: '' }));
    } else {
      if (key === 'nombres' || key === 'apellidos') editedNames.current[key] = true;
      setForm((current) => ({ ...current, [key]: value }));
    }
  }
  const doctor = doctors.find((d) => String(d.id) === doctorId);
  async function submit(event) {
    event.preventDefault();
    if (saving.current || !hour || slotsLoading || !slots.some((s) => s.hora === hour && s.disponible)) return;
    saving.current = true; setBusy(true); setError(null);
    try { setReceipt(await api.solicitarCita({ ...form, medico: Number(doctorId), fecha: date, hora: hour })); }
    catch (failure) { setError(extractErrorMessage(failure)); setHour(''); reloadSlots(); }
    finally { saving.current = false; setBusy(false); }
  }
  return <div className="public-shell">
    <header className="public-header"><BrandLogo subtitle /><button disabled={busy} className="btn btn-secondary" onClick={onBack}><ArrowLeft size={18} /><span>Acceso del personal</span></button></header>
    <main className="max-w-6xl mx-auto px-5 py-8 sm:py-12">
      <div className="public-intro page-enter"><div><span className="eyebrow text-emerald-800">CITAS EN LÍNEA</span><h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">Tu próxima consulta,<br />a un paso de ti.</h1><p className="mt-4 text-slate-600 max-w-xl leading-relaxed">Elige un profesional y un horario disponible. Envía tus datos y recepción se comunicará contigo para confirmar la cita.</p><p className="mt-4 inline-flex gap-2 items-center text-sm font-semibold text-emerald-800"><CalendarCheck size={20} />Sin crear una cuenta</p></div><img src={`${import.meta.env.BASE_URL}images/medisync-clinic.png`} alt="Profesional de salud en una consulta" className="public-intro-photo" /></div>
      {receipt ? <section className="max-w-xl mx-auto mt-10 rounded-2xl border border-emerald-200 bg-white p-7 sm:p-10 page-enter" role="status"><CheckCircle size={48} weight="duotone" className="text-emerald-700 mb-5" /><h2 className="text-2xl font-bold">Recibimos tu solicitud</h2><p className="mt-3 text-slate-600 leading-relaxed">{receipt.mensaje}</p><dl className="mt-6 space-y-3 bg-slate-50 p-5 rounded-xl text-sm"><div><dt className="text-slate-500">Profesional</dt><dd className="font-semibold mt-1">{doctor?.nombre} · {doctor?.especialidad}</dd></div><div><dt className="text-slate-500">Fecha y hora solicitadas</dt><dd className="font-semibold mt-1">{date.split('-').reverse().join('/')} · {hour}</dd></div><div><dt className="text-slate-500">Código de solicitud</dt><dd className="font-mono break-all mt-1">{receipt.codigo}</dd></div></dl><p className="mt-5 text-sm text-slate-500 flex gap-2"><Phone size={20} className="shrink-0" />Mantén disponible el celular que registraste. La confirmación la realizará recepción.</p><button className="btn btn-primary mt-6" onClick={() => { setReceipt(null); completedDni.current = ""; editedNames.current = { nombres: false, apellidos: false }; setDniLookup({ loading: false, error: null }); setForm(initial()); setHour(''); reloadSlots(); }}>Nueva solicitud</button></section> :
      <form onSubmit={submit} className="mt-8 grid lg:grid-cols-2 gap-6 items-start">
        <fieldset disabled={busy} className="space-y-6 min-w-0">
          <section className="public-panel"><h2 className="font-bold text-lg mb-5">1. Elige tu atención</h2>
            {loading ? <p role="status">Cargando profesionales…</p> : doctorsError ? <ErrorState message={doctorsError} onRetry={reload} /> : !doctors.length ? <p className="text-slate-500">No hay profesionales disponibles por el momento.</p> : <div className="space-y-4">
              <div><label className="field-label" htmlFor="public-specialty">Especialidad *</label><select id="public-specialty" className="field" required value={specialty} onChange={(e) => { setSpecialty(e.target.value); setDoctor(''); setHour(''); }}><option value="">Selecciona una especialidad</option>{[...new Set(doctors.map((d) => d.especialidad))].map((s) => <option key={s}>{s}</option>)}</select></div>
              <div><label className="field-label" htmlFor="public-doctor">Profesional *</label><select id="public-doctor" className="field" required disabled={!specialty} value={doctorId} onChange={(e) => { setDoctor(e.target.value); setHour(''); }}><option value="">Selecciona un profesional</option>{doctors.filter((d) => d.especialidad === specialty).map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}</select></div>
              {doctor && <p className="text-sm text-emerald-800 rounded-xl bg-emerald-50 p-3">{doctor.dias} · {doctor.inicio} a {doctor.fin}</p>}
            </div>}
          </section>
          <section className="public-panel"><h2 className="font-bold text-lg mb-5">2. Escoge fecha y horario</h2>{doctorId ? <><TurnosGrid title="Fecha de la cita" description="Los turnos en verde están disponibles. Puedes solicitar hasta 60 días por adelantado." fecha={date} onChangeFecha={(v) => { setDate(v); setHour(''); }} turnos={slots} selectedHora={hour} onSelectHora={setHour} loading={slotsLoading} />{slotsError && <div className="mt-3"><ErrorState message={slotsError} onRetry={() => reloadSlots()} /></div>}</> : <p className="text-sm text-slate-500">Selecciona primero un profesional para ver sus horarios.</p>}</section>
        </fieldset>
        <fieldset disabled={busy} className="public-panel min-w-0"><h2 className="font-bold text-lg mb-2">3. Completa tus datos</h2><p className="text-sm text-slate-500 mb-5">Los campos con * son obligatorios.</p>
          <div className="grid sm:grid-cols-2 gap-4">{[['dni', 'DNI', 'text', 8], ['telefono', 'Celular de contacto', 'tel', 9], ['nombres', 'Nombres', 'text', 100], ['apellidos', 'Apellidos', 'text', 100], ['fecha_nacimiento', 'Fecha de nacimiento', 'date', null]].map(([key, label, type, max]) => <div key={key} className={key === 'fecha_nacimiento' ? 'sm:col-span-2' : ''}><label className="field-label" htmlFor={`public-${key}`}>{label} *</label><input id={`public-${key}`} className="field" required type={type} maxLength={max || undefined} max={type === 'date' ? localDate() : undefined} inputMode={['dni', 'telefono'].includes(key) ? 'numeric' : undefined} pattern={key === 'dni' ? '[0-9]{8}' : key === 'telefono' ? '9[0-9]{8}' : undefined} autoComplete={{ nombres: 'given-name', apellidos: 'family-name', telefono: 'tel', fecha_nacimiento: 'bday' }[key] || 'off'} value={form[key]} onChange={(e) => changePatientField(key, e.target.value)} /></div>)}</div>
          <div aria-live="polite" className="mt-3 text-sm text-slate-600">{dniLookup.loading && <span role="status">Completando datos…</span>}{dniLookup.error && <p>{dniLookup.error} <button type="button" className="font-semibold text-emerald-800 underline" onClick={() => { completedDni.current = ""; setDniRetry((v) => v + 1); }}>Reintentar</button></p>}</div><div className="mt-4"><label htmlFor="public-genero" className="field-label">Género *</label><select id="public-genero" className="field" required value={form.genero} onChange={(e) => setForm({ ...form, genero: e.target.value })}><option value="">Selecciona una opción</option><option value="F">Femenino</option><option value="M">Masculino</option><option value="O">Otro</option></select></div><div className="mt-4"><label htmlFor="public-reason" className="field-label">Motivo de la consulta *</label><textarea id="public-reason" className="field min-h-24" maxLength={1000} required value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} placeholder="Describe brevemente el motivo de tu visita" /></div>
          <label className="mt-5 flex gap-3 items-start text-sm leading-relaxed text-slate-600"><input type="checkbox" required checked={form.consentimiento} onChange={(e) => setForm({ ...form, consentimiento: e.target.checked })} className="mt-1 accent-emerald-700" />Autorizo a la clínica a utilizar estos datos y contactarme para gestionar esta solicitud de cita.</label>
          {doctor && hour && <div className="bg-emerald-50 rounded-xl p-4 mt-5 text-sm text-emerald-900"><strong>{doctor.especialidad}</strong><p className="mt-1">{doctor.nombre}</p><p className="mt-1 font-semibold">{date.split('-').reverse().join('/')} · {hour}</p></div>}
          {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          <button disabled={busy || dniLookup.loading || slotsLoading || !hour || !form.consentimiento} className="btn btn-primary w-full mt-5 justify-between">{busy ? 'Enviando solicitud…' : 'Solicitar cita'}<ArrowRight size={19} /></button>
        </fieldset>
      </form>}
    </main><footer className="py-7 text-center text-sm text-slate-500">MediSync · Cuidamos tu tiempo para cuidar de ti.</footer>
  </div>;
}
