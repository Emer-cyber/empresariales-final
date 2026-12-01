import { SquaresFour, CalendarCheck, CalendarPlus, UsersThree, Pill, SignOut, ArrowSquareOut, UserGear, Bell } from '@phosphor-icons/react';
import { BrandLogo } from '../common/BrandLogo';
import { ROLES, NAV_ITEMS } from '../../config/navigation';

export function Navbar({ currentTab, onSelectTab, user, onLogout, pendingRequests = 0 }) {
  const role = ROLES[user.role];
  const icons = { dashboard: SquaresFour, citas: CalendarCheck, agendar: CalendarPlus, pacientes: UsersThree, medicamentos: Pill, usuarios: UserGear, solicitudes: Bell };
  return <header className="app-header">
    <div className="app-header-inner">
      <button type="button" onClick={() => onSelectTab(role.tabs[0])} className="brand" aria-label="MediSync, inicio">
        <BrandLogo subtitle />
      </button>
      <nav className="app-nav" aria-label="Navegación principal">{NAV_ITEMS.filter((item) => role.tabs.includes(item.id)).map((item) => {
        const Icon = icons[item.id];
        return <button type="button" key={item.id} aria-current={currentTab === item.id ? 'page' : undefined} onClick={() => onSelectTab(item.id)} className={`nav-item ${currentTab === item.id ? 'nav-item-active' : ''}`}><Icon size={19} weight={currentTab === item.id ? 'fill' : 'regular'} /><span>{item.label}</span>{item.id === 'solicitudes' && pendingRequests > 0 && <span className="request-count" aria-label={`${pendingRequests} pendientes`}>{pendingRequests}</span>}</button>;
      })}</nav>
      <div className="account-actions">
        <div className="hidden sm:block text-right"><span className="block text-sm font-semibold text-slate-800">{user.name}</span><span className="block text-xs text-slate-500">{role.nombre}</span></div>
        {user.role === 'ADMIN' && <a href={`${import.meta.env.BASE_URL}admin/`} target="_blank" rel="noreferrer" className="icon-button hidden sm:flex" aria-label="Abrir administración Django"><ArrowSquareOut size={19} /></a>}
        <button type="button" onClick={onLogout} className="icon-button logout-button" aria-label="Cerrar sesión" title="Cerrar sesión"><SignOut size={20} /></button>
      </div>
    </div>
  </header>;
}
export default Navbar;
