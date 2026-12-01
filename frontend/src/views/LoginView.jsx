import { useState } from 'react';
import { ArrowRight, ShieldCheck, CalendarCheck, Eye, EyeSlash } from '@phosphor-icons/react';
import { BrandLogo } from '../components/common/BrandLogo';
import api, { extractErrorMessage } from '../services/api';

export function LoginView({ onLogin, initialError }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(null);
    try { onLogin(await api.login(username.trim(), password)); }
    catch (failure) { setError(extractErrorMessage(failure)); }
    finally { setBusy(false); }
  }
  return <main className="login-shell">
    <section className="login-story">
      <img className="login-photo" src={`${import.meta.env.BASE_URL}images/medisync-clinic.png`} alt="" aria-hidden="true" fetchPriority="high" />
      <div className="login-photo-shade" aria-hidden="true" />
      <a href={import.meta.env.BASE_URL} className="login-brand" aria-label="MediSync, inicio"><BrandLogo inverse /></a>
      <div className="login-story-copy">
        <span className="eyebrow text-emerald-200">GESTIÓN CLÍNICA INTEGRAL</span>
        <h1 className="mt-4 text-4xl xl:text-5xl font-bold tracking-tight leading-tight">Más tiempo para<br />cuidar a las personas.</h1>
        <p className="mt-6 text-emerald-100 text-base leading-relaxed max-w-md">Agenda médica, pacientes e historias clínicas conectados en un solo espacio de trabajo.</p>
        <div className="mt-7 space-y-3 text-sm text-emerald-100">
          <p className="flex items-center gap-3"><CalendarCheck size={22} /> Turnos organizados y sin cruces de horario</p>
          <p className="flex items-center gap-3"><ShieldCheck size={22} /> Acceso según las funciones de cada profesional</p>
        </div>
      </div>
    </section>
    <section className="flex items-center justify-center p-6 sm:p-12"><div className="w-full max-w-sm">
      <div className="mb-9 lg:hidden"><BrandLogo subtitle /></div>
      <span className="eyebrow text-emerald-700">BIENVENIDO A MEDISYNC</span>
      <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Inicia tu jornada</h2>
      <p className="mt-3 text-slate-600 leading-relaxed">Ingresa con tu cuenta para acceder al espacio de tu equipo.</p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
        <div><label htmlFor="username" className="field-label">Usuario</label><input id="username" autoComplete="username" className="field" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus placeholder="Tu nombre de usuario" /></div>
        <div><label htmlFor="password" className="field-label">Contraseña</label><div className="relative">
          <input id="password" type={visible ? 'text' : 'password'} autoComplete="current-password" className="field pr-12" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Ingresa tu contraseña" />
          <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute inset-y-0 right-3 text-slate-500">{visible ? <EyeSlash size={20} /> : <Eye size={20} />}</button>
        </div></div>
        <button type="submit" disabled={busy} className="btn btn-primary w-full justify-between">{busy ? 'Validando acceso…' : 'Ingresar al sistema'}<ArrowRight size={19} /></button>
      </form><div className="mt-7 border-t border-slate-200 pt-5"><p className="text-sm text-slate-600 mb-3">¿Necesitas una cita médica?</p><a href="#reservar" className="btn btn-secondary w-full"><CalendarCheck size={19} />Solicitar cita sin iniciar sesión</a></div><p className="mt-7 text-xs text-slate-500 leading-relaxed">El acceso a la información depende de los permisos asignados a tu cuenta.</p>
    </div></section>
  </main>;
}
