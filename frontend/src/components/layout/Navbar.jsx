import { FirstAidKit, SquaresFour, CalendarCheck, CalendarPlus, UsersThree, Pill, SignOut, ArrowSquareOut } from '@phosphor-icons/react';
import { ROLES, NAV_ITEMS } from '../../config/navigation';

export function Navbar({ currentTab, onSelectTab, user, onLogout }) {
  const role = ROLES[user.role];
  const icons = { dashboard: SquaresFour, citas: CalendarCheck, agendar: CalendarPlus, pacientes: UsersThree, medicamentos: Pill };
  return <header className="app-header">
    <div className="app-header-inner">
      <button type="button" onClick={() => onSelectTab(role.tabs[0])} className="brand" aria-label="MediSync, inicio">
        <span className="brand-icon"><FirstAidKit size={26} weight="duotone" /></span>
        <span><span className="block text-xl font-extrabold tracking-tight">MediSync</span><span className="block text-xs font-medium text-slate-500">Gestión clínica integral</span></span>
      </button>
      <nav className="app-nav" aria-label="Navegación principal">{NAV_ITEMS.filter((item) => role.tabs.includes(item.id)).map((item) => {
        const Icon = icons[item.id];
        return <button type="button" key={item.id} aria-current={currentTab === item.id ? 'page' : undefined} onClick={() => onSelectTab(item.id)} className={`nav-item ${currentTab === item.id ? 'nav-item-active' : ''}`}><Icon size={19} weight={currentTab === item.id ? 'fill' : 'regular'} /><span>{item.label}</span></button>;
      })}</nav>
      <div className="account-actions">
        <div className="hidden sm:block text-right"><span className="block text-sm font-semibold text-slate-800">{user.name}</span><span className="block text-xs text-slate-500">{role.nombre}</span></div>
        {user.role === 'ADMIN' && <a href="/admin/" target="_blank" rel="noreferrer" className="icon-button hidden sm:flex" aria-label="Abrir administración Django"><ArrowSquareOut size={19} /></a>}
        <button type="button" onClick={onLogout} className="icon-button" aria-label="Cerrar sesión" title="Cerrar sesión"><SignOut size={20} /></button>
      </div>
    </div>
  </header>;
}
export default Navbar;
