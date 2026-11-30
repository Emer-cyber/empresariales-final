import { useCallback, useState } from 'react';
import { UserGear, Plus, MagnifyingGlass, PencilSimple, Key, ShieldCheck, Eye, EyeSlash } from '@phosphor-icons/react';
import { useApiResource } from '../hooks/useApiResource';
import { Modal } from '../components/common/Modal';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { SkeletonLoader } from '../components/common/SkeletonLoader';
import api, { extractErrorMessage } from '../services/api';

const ROLE_LABELS = { ADMIN: 'Administrador', RECEPCION: 'Recepción', MEDICO: 'Médico', FARMACIA: 'Farmacia' };
const ROLE_COLORS = { ADMIN: 'bg-slate-100 text-slate-800', RECEPCION: 'bg-sky-50 text-sky-800', MEDICO: 'bg-emerald-50 text-emerald-800', FARMACIA: 'bg-amber-50 text-amber-800' };
const medicalDefaults = { especialidad: '', numero_colegiatura: '', telefono: '', dias_atencion: 'Lunes a Viernes', horario_inicio: '08:00', horario_fin: '16:00', duracion_cita_minutos: 30, biografia: '' };
const blankUser = { username: '', first_name: '', last_name: '', email: '', role: 'RECEPCION', is_active: true, password: '', password_confirmation: '', medico: medicalDefaults };
const accessDate = (value) => value ? new Date(value).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }) : 'Aún no ha ingresado';

function message(error) {
  const flatten = (value) => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(flatten) : [];
  return error.response?.data && typeof error.response.data === 'object' ? flatten(error.response.data).join(' ') : extractErrorMessage(error);
}

function Field({ label, id, children, ...props }) {
  return <div><label className="field-label" htmlFor={id}>{label}</label>{children || <input id={id} className="field" {...props} />}</div>;
}

function PasswordField({ label, id, value, onChange, autoComplete = 'new-password' }) {
  const [visible, setVisible] = useState(false);
  return <Field label={label} id={id}><div className="relative">
    <input id={id} className="field pr-12" type={visible ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} required maxLength={128} />
    <button className="absolute right-2 top-2 icon-button" type="button" aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${label.toLowerCase()}`} onClick={() => setVisible(!visible)}>{visible ? <EyeSlash size={19} /> : <Eye size={19} />}</button>
  </div></Field>;
}

function UserEditor({ user, currentUser, onClose, onSaved }) {
  const editing = Boolean(user);
  const ownAccount = user?.id === currentUser.id;
  const [form, setForm] = useState(() => user ? { ...blankUser, ...user, medico: { ...medicalDefaults, ...user.medico } } : { ...blankUser, medico: { ...medicalDefaults } });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const specialties = useApiResource(api.getEspecialidades, []);
  const change = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }));
  const changeMedical = (key) => (event) => setForm((previous) => ({ ...previous, medico: { ...previous.medico, [key]: event.target.value } }));
  async function submit(event) {
    event.preventDefault();
    if (!editing && form.password !== form.password_confirmation) { setError('Las contraseñas no coinciden.'); return; }
    setBusy(true); setError(null);
    const payload = { username: form.username.trim(), first_name: form.first_name.trim(), last_name: form.last_name.trim(), email: form.email.trim(), role: form.role, is_active: form.is_active };
    if (!editing) { payload.password = form.password; payload.password_confirmation = form.password_confirmation; }
    if (form.role === 'MEDICO') payload.medico = { ...form.medico, especialidad: Number(form.medico.especialidad), duracion_cita_minutos: Number(form.medico.duracion_cita_minutos) };
    try { const saved = editing ? await api.editarUsuario(user.id, payload) : await api.crearUsuario(payload); onSaved(saved); }
    catch (failure) { setError(message(failure)); }
    finally { setBusy(false); }
  }
  return <Modal isOpen onClose={() => { if (!busy) onClose(); }} title={editing ? 'Editar usuario' : 'Crear usuario'} subtitle="Datos de acceso y funciones dentro de MediSync" maxWidth="max-w-3xl">
    <form onSubmit={submit} className="space-y-6">
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
      <fieldset disabled={busy} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field id="account-first-name" label="Nombres" value={form.first_name} onChange={change('first_name')} maxLength={150} required autoComplete="given-name" />
          <Field id="account-last-name" label="Apellidos" value={form.last_name} onChange={change('last_name')} maxLength={150} autoComplete="family-name" />
          <Field id="account-username" label="Nombre de usuario" value={form.username} onChange={change('username')} maxLength={150} required autoComplete="off" />
          <Field id="account-email" label="Correo electrónico (opcional)" type="email" value={form.email} onChange={change('email')} maxLength={254} autoComplete="email" />
          <Field id="account-role" label="Rol"><select id="account-role" className="field" value={form.role || ''} onChange={change('role')} required disabled={ownAccount}>
            {!form.role && <option value="" disabled>Selecciona un rol</option>}
            {Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></Field>
          <div className="self-end pb-3"><label className="inline-flex items-center gap-3 text-sm font-semibold text-slate-700"><input className="size-4 accent-emerald-700" type="checkbox" checked={form.is_active} onChange={change('is_active')} disabled={ownAccount} />Cuenta activa</label></div>
        </div>
        <p className="text-sm text-slate-500">{ownAccount ? 'Tu cuenta conserva el rol de administrador y permanece activa.' : form.role === 'ADMIN' ? 'El administrador puede gestionar todos los datos y las cuentas del sistema.' : 'Una cuenta inactiva no puede ingresar. Los cambios de rol conservan los registros previos.'}</p>
        {!editing && <div className="space-y-4 border-t border-slate-200 pt-5">
          <h3 className="font-bold text-slate-900">Contraseña inicial</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PasswordField id="account-password" label="Contraseña" value={form.password} onChange={change('password')} />
            <PasswordField id="account-password-confirmation" label="Confirmar contraseña" value={form.password_confirmation} onChange={change('password_confirmation')} />
          </div>
          <p className="text-sm text-slate-500">Usa al menos 8 caracteres. Evita contraseñas comunes, solo numéricas o similares al nombre de usuario.</p>
        </div>}
        {form.role === 'MEDICO' && <div className="space-y-4 border-t border-slate-200 pt-5">
          <div><h3 className="font-bold text-slate-900">Perfil del médico</h3><p className="mt-1 text-sm text-slate-500">Estos datos permiten asignarle citas y mostrar su disponibilidad.</p></div>
          {specialties.error && <ErrorState message={specialties.error} onRetry={specialties.reload} />}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field id="account-specialty" label="Especialidad"><select id="account-specialty" className="field" value={form.medico.especialidad} onChange={changeMedical('especialidad')} required disabled={specialties.loading}>
              <option value="">{specialties.loading ? 'Cargando especialidades…' : 'Selecciona una especialidad'}</option>
              {user?.medico && !specialties.data.some((item) => item.id === Number(form.medico.especialidad)) && <option value={user.medico.especialidad}>{user.medico.especialidad_nombre} (inactiva)</option>}
              {specialties.data.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
            </select></Field>
            <Field id="account-cmp" label="Colegiatura (CMP)" value={form.medico.numero_colegiatura} onChange={changeMedical('numero_colegiatura')} maxLength={20} required />
            <Field id="account-phone" label="Teléfono" type="tel" value={form.medico.telefono} onChange={changeMedical('telefono')} maxLength={20} required />
            <Field id="account-weekdays" label="Días de atención"><select id="account-weekdays" className="field" value={form.medico.dias_atencion} onChange={changeMedical('dias_atencion')}>
              {['Lunes a Viernes', 'Lunes a Sábado', 'Todos los días'].map((value) => <option key={value}>{value}</option>)}
            </select></Field>
            <Field id="account-start" label="Hora de inicio" type="time" value={form.medico.horario_inicio} onChange={changeMedical('horario_inicio')} required />
            <Field id="account-end" label="Hora de fin" type="time" value={form.medico.horario_fin} onChange={changeMedical('horario_fin')} required />
            <Field id="account-duration" label="Duración por cita (minutos)" type="number" min={1} max={240} value={form.medico.duracion_cita_minutos} onChange={changeMedical('duracion_cita_minutos')} required />
          </div>
          <Field id="account-biography" label="Reseña profesional (opcional)"><textarea id="account-biography" className="field" rows={2} value={form.medico.biografia} onChange={changeMedical('biografia')} /></Field>
        </div>}
        {editing && user.medico && form.role !== 'MEDICO' && <p className="text-sm text-amber-800">El perfil médico y sus atenciones se conservan. Esta cuenta dejará de recibir nuevas citas como médico.</p>}
      </fieldset>
      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-5"><button className="btn btn-secondary" type="button" onClick={onClose} disabled={busy}>Cancelar</button><button className="btn btn-primary" type="submit" disabled={busy || (form.role === 'MEDICO' && (specialties.loading || Boolean(specialties.error)))}>{busy ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear usuario'}</button></div>
    </form>
  </Modal>;
}

function PasswordEditor({ user, currentUser, onClose, onSaved }) {
  const ownAccount = user.id === currentUser.id;
  const [form, setForm] = useState({ current_password: '', new_password: '', password_confirmation: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const change = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  async function submit(event) {
    event.preventDefault(); setError(null);
    if (form.new_password !== form.password_confirmation) { setError('Las contraseñas no coinciden.'); return; }
    setBusy(true);
    try { await api.cambiarContrasenaUsuario(user.id, form); onSaved(); }
    catch (failure) { setError(message(failure)); }
    finally { setBusy(false); }
  }
  return <Modal isOpen onClose={() => { if (!busy) onClose(); }} title="Cambiar contraseña" subtitle={`${user.name} · ${user.username}`} maxWidth="max-w-md">
    <form className="space-y-5" onSubmit={submit}>
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
      <fieldset disabled={busy} className="space-y-4">
        {ownAccount && <PasswordField id="password-current" label="Contraseña actual" value={form.current_password} onChange={change('current_password')} autoComplete="current-password" />}
        <PasswordField id="password-new" label="Nueva contraseña" value={form.new_password} onChange={change('new_password')} />
        <PasswordField id="password-confirmation" label="Confirmar nueva contraseña" value={form.password_confirmation} onChange={change('password_confirmation')} />
      </fieldset>
      <p className="text-sm text-slate-500">Al menos 8 caracteres. Evita claves comunes, solo numéricas o similares al usuario. {ownAccount ? 'Tu sesión actual permanecerá abierta.' : 'El usuario deberá ingresar nuevamente con su nueva contraseña.'}</p>
      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4"><button className="btn btn-secondary" type="button" onClick={onClose} disabled={busy}>Cancelar</button><button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Actualizar contraseña'}</button></div>
    </form>
  </Modal>;
}

export default function UsuariosView({ currentUser, onUserUpdated, onShowToast }) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ search: '', role: '', is_active: '', page: 1 });
  const [editor, setEditor] = useState(null);
  const [passwordUser, setPasswordUser] = useState(null);
  const loader = useCallback(() => api.getUsuarios(filters), [filters]);
  const { data, loading, error, reload } = useApiResource(loader, { count: 0, results: [] });
  function saved(user) {
    if (user.id === currentUser.id) onUserUpdated({ ...currentUser, id: user.id, username: user.username, name: user.name, role: user.role });
    setEditor(null); reload(); onShowToast({ type: 'success', message: 'Los datos del usuario se guardaron correctamente.' });
  }
  return <div className="space-y-6 animate-in fade-in duration-150">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
      <div><div className="flex items-center gap-2"><UserGear size={26} className="text-emerald-700" /><h1 className="text-2xl font-bold tracking-tight">Usuarios y permisos</h1></div><p className="mt-2 text-sm text-slate-500">Administra las cuentas y el acceso del equipo a MediSync.</p></div>
      <button type="button" className="btn btn-primary self-start" onClick={() => setEditor({ user: null })}><Plus size={18} />Crear usuario</button>
    </div>
    <div className="flex items-center gap-2 text-sm text-slate-600"><ShieldCheck size={19} className="shrink-0 text-emerald-700" />Esta sección está disponible únicamente para administradores.</div>
    <form className="flex flex-col lg:flex-row gap-3 rounded-2xl border border-slate-200 bg-white p-4" onSubmit={(event) => { event.preventDefault(); setFilters({ ...filters, search: search.trim(), page: 1 }); }}>
      <div className="relative flex-1"><MagnifyingGlass size={18} className="absolute left-3.5 top-3.5 text-slate-500" /><input className="field pl-10" aria-label="Buscar usuarios" placeholder="Buscar por usuario, nombre o correo…" value={search} onChange={(event) => setSearch(event.target.value)} maxLength={150} /></div>
      <select className="field lg:w-48" aria-label="Filtrar por rol" value={filters.role} onChange={(event) => setFilters({ ...filters, role: event.target.value, page: 1 })}><option value="">Todos los roles</option>{Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      <select className="field lg:w-44" aria-label="Filtrar por estado" value={filters.is_active} onChange={(event) => setFilters({ ...filters, is_active: event.target.value, page: 1 })}><option value="">Todos los estados</option><option value="true">Activos</option><option value="false">Inactivos</option></select>
      <button className="btn btn-secondary" type="submit">Buscar</button>
    </form>
    {loading ? <SkeletonLoader type="table" count={5} /> : error ? <ErrorState message={error} onRetry={reload} /> : !data.results.length ? <EmptyState title="No se encontraron usuarios" description="Prueba con otro nombre o ajusta los filtros." /> : <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="overflow-x-auto"><table className="responsive-table w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-4">Usuario</th><th className="px-5 py-4">Rol</th><th className="px-5 py-4">Estado</th><th className="px-5 py-4">Último acceso</th><th className="px-5 py-4 text-right">Acciones</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{data.results.map((user) => <tr key={user.id} className="hover:bg-slate-50/60">
          <td data-label="Usuario" className="px-5 py-4"><div className="font-bold text-slate-900">{user.name}{user.id === currentUser.id && <span className="ml-2 text-xs font-medium text-slate-500">Tu cuenta</span>}</div><div className="mt-1 text-slate-600">{user.username}</div>{user.email && <div className="mt-0.5 text-xs text-slate-500">{user.email}</div>}</td>
          <td data-label="Rol" className="px-5 py-4"><span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${ROLE_COLORS[user.role] || 'bg-slate-100 text-slate-600'}`}>{ROLE_LABELS[user.role] || 'Sin rol asignado'}</span></td>
          <td data-label="Estado" className="px-5 py-4"><span className={user.is_active ? 'text-emerald-800 font-semibold' : 'text-slate-500'}>{user.is_active ? 'Activo' : 'Inactivo'}</span></td>
          <td data-label="Último acceso" className="px-5 py-4 text-slate-500">{accessDate(user.last_login)}</td>
          <td data-label="Acciones" className="px-5 py-4"><div className="flex justify-end gap-2"><button className="btn btn-secondary px-3" type="button" aria-label={`Editar ${user.username}`} onClick={() => setEditor({ user })}><PencilSimple size={17} />Editar</button><button className="btn btn-secondary px-3" type="button" aria-label={`Cambiar contraseña de ${user.username}`} onClick={() => setPasswordUser(user)}><Key size={17} />Contraseña</button></div></td>
        </tr>)}</tbody>
      </table></div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-4 text-sm text-slate-600"><span>{data.count} {data.count === 1 ? 'usuario' : 'usuarios'} · Página {filters.page}</span><div className="flex gap-2"><button className="btn btn-secondary" type="button" disabled={!data.previous} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Anterior</button><button className="btn btn-secondary" type="button" disabled={!data.next} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Siguiente</button></div></div>
    </div>}
    {editor && <UserEditor user={editor.user} currentUser={currentUser} onClose={() => setEditor(null)} onSaved={saved} />}
    {passwordUser && <PasswordEditor user={passwordUser} currentUser={currentUser} onClose={() => setPasswordUser(null)} onSaved={() => { setPasswordUser(null); onShowToast({ type: 'success', message: 'Contraseña actualizada correctamente.' }); }} />}
  </div>;
}
