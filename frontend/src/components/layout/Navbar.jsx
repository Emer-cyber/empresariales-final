import React, { useState, useRef, useEffect } from 'react';
import {
  FirstAidKit,
  SquaresFour,
  CalendarCheck,
  CalendarPlus,
  UsersThree,
  Pill,
  ArrowSquareOut,
  ShieldCheck,
  IdentificationBadge,
  Stethoscope,
  CaretDown,
  Check,
} from '@phosphor-icons/react';

export const ROLES = {
  RECEPCION: {
    id: 'RECEPCION',
    nombre: 'Recepción / Admisión',
    subtitulo: 'Agendar y Confirmar Citas',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: IdentificationBadge,
  },
  MEDICO: {
    id: 'MEDICO',
    nombre: 'Médico Especialista',
    subtitulo: 'Atención y Prescripción',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Stethoscope,
  },
  FARMACIA: {
    id: 'FARMACIA',
    nombre: 'Farmacia / Despacho',
    subtitulo: 'Control de Stock e Insumos',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: Pill,
  },
  ADMIN: {
    id: 'ADMIN',
    nombre: 'Administrador / Director',
    subtitulo: 'Auditoría y Supervisión Global',
    badge: 'bg-slate-100 text-slate-800 border-slate-300',
    icon: ShieldCheck,
  },
};

export const Navbar = ({ currentTab, onSelectTab, currentRole, onSelectRole }) => {
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: SquaresFour },
    { id: 'citas', label: 'Agenda y Citas', icon: CalendarCheck },
    { id: 'agendar', label: 'Nueva Cita', icon: CalendarPlus, highlight: true },
    { id: 'pacientes', label: 'Pacientes', icon: UsersThree },
    { id: 'medicamentos', label: 'Farmacia', icon: Pill },
  ];

  // Cerrar dropdown al hacer click afuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsRoleDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeRoleConfig = ROLES[currentRole] || ROLES.RECEPCION;
  const ActiveRoleIcon = activeRoleConfig.icon;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo Brand */}
          <div
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-3 cursor-pointer group shrink-0"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm group-hover:bg-emerald-700 transition-colors">
              <FirstAidKit size={24} weight="bold" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-slate-900">MediSync</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                  DAE Final
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">Gestión Clínica Integral</p>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="hidden lg:flex items-center gap-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;

              if (tab.highlight) {
                return (
                  <button
                    key={tab.id}
                    onClick={() => onSelectTab(tab.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer ${
                      isActive
                        ? 'bg-emerald-600 text-white ring-2 ring-emerald-600/30'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 border border-emerald-200'
                    }`}
                  >
                    <Icon size={16} weight="bold" />
                    <span>{tab.label}</span>
                  </button>
                );
              }

              return (
                <button
                  key={tab.id}
                  onClick={() => onSelectTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Icon size={16} weight={isActive ? 'bold' : 'regular'} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Selector de Rol y Enlaces */}
          <div className="flex items-center gap-3">
            {/* Dropdown Selector de Rol */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer shadow-xs ${activeRoleConfig.badge}`}
                title="Cambiar rol activo para demostración"
              >
                <ActiveRoleIcon size={16} weight="bold" />
                <div className="text-left hidden sm:block">
                  <span className="block text-[10px] uppercase font-bold tracking-wider opacity-75">
                    Rol en Demo:
                  </span>
                  <span>{activeRoleConfig.nombre}</span>
                </div>
                <CaretDown size={14} weight="bold" className="ml-1 opacity-60" />
              </button>

              {isRoleDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Simular Rol de Usuario
                    </span>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Cambie el rol para ver las acciones habilitadas para cada perfil.
                    </p>
                  </div>

                  <div className="p-1 space-y-1">
                    {Object.values(ROLES).map((role) => {
                      const Icon = role.icon;
                      const isSelected = currentRole === role.id;

                      return (
                        <button
                          key={role.id}
                          onClick={() => {
                            onSelectRole(role.id);
                            setIsRoleDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer text-left ${
                            isSelected
                              ? 'bg-slate-100 text-slate-900 font-bold'
                              : 'text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="p-1.5 rounded-lg bg-slate-100 text-slate-700">
                              <Icon size={16} weight={isSelected ? 'bold' : 'regular'} />
                            </div>
                            <div>
                              <div className="font-semibold text-slate-800">{role.nombre}</div>
                              <div className="text-[10px] text-slate-400">{role.subtitulo}</div>
                            </div>
                          </div>
                          {isSelected && <Check size={16} weight="bold" className="text-emerald-600" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Acceso a Django Admin */}
            <a
              href="http://127.0.0.1:8000/admin/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              title="Abrir Django Admin en pestaña nueva"
            >
              <span>Admin Django</span>
              <ArrowSquareOut size={13} />
            </a>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="flex lg:hidden items-center justify-between py-2 border-t border-slate-100 overflow-x-auto gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white font-semibold'
                    : 'text-slate-600 bg-slate-50'
                }`}
              >
                <Icon size={14} weight="bold" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
