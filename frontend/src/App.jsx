import React, { useState } from 'react';
import Navbar, { ROLES } from './components/layout/Navbar';
import Toast from './components/layout/Toast';
import DashboardView from './views/DashboardView';
import CitasView from './views/CitasView';
import AgendarCitaView from './views/AgendarCitaView';
import PacientesView from './views/PacientesView';
import MedicamentosView from './views/MedicamentosView';
import { Info } from '@phosphor-icons/react';

export function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [currentRole, setCurrentRole] = useState('RECEPCION');
  const [toast, setToast] = useState(null);

  const showToast = ({ type = 'success', message }) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const handleRoleChange = (newRole) => {
    setCurrentRole(newRole);
    const roleInfo = ROLES[newRole];
    showToast({
      type: 'success',
      message: `Modo simulado: ${roleInfo.nombre} (${roleInfo.subtitulo})`,
    });

    // Redirección inteligente de pestañas según el rol
    if (newRole === 'MEDICO' && (currentTab === 'agendar' || currentTab === 'medicamentos')) {
      setCurrentTab('citas');
    } else if (newRole === 'FARMACIA') {
      setCurrentTab('medicamentos');
    } else if (newRole === 'RECEPCION' && currentTab === 'medicamentos') {
      setCurrentTab('citas');
    }
  };

  const activeRoleConfig = ROLES[currentRole] || ROLES.RECEPCION;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50 text-slate-900">
      {/* Barra de Navegación con Selector de Rol */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        currentRole={currentRole}
        onSelectRole={handleRoleChange}
      />

      {/* Banner contextual de rol activo */}
      <div className="bg-slate-100/80 border-b border-slate-200 py-1.5 px-4 text-center">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-[11px] text-slate-600">
          <Info size={14} className="text-emerald-600" weight="bold" />
          <span>
            Perfil activo en demo: <strong className="text-slate-900">{activeRoleConfig.nombre}</strong> —{' '}
            <span className="text-slate-500">{activeRoleConfig.subtitulo}</span>
          </span>
        </div>
      </div>

      {/* Contenido Principal de la Vista */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentTab === 'dashboard' && (
          <DashboardView onNavigate={setCurrentTab} onShowToast={showToast} currentRole={currentRole} />
        )}
        {currentTab === 'citas' && (
          <CitasView onNavigate={setCurrentTab} onShowToast={showToast} currentRole={currentRole} />
        )}
        {currentTab === 'agendar' && (
          <AgendarCitaView onShowToast={showToast} currentRole={currentRole} />
        )}
        {currentTab === 'pacientes' && (
          <PacientesView onNavigate={setCurrentTab} onShowToast={showToast} currentRole={currentRole} />
        )}
        {currentTab === 'medicamentos' && (
          <MedicamentosView onShowToast={showToast} currentRole={currentRole} />
        )}
      </main>

      {/* Notificaciones Flotantes Toast */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Footer Institucional Académico */}
      <footer className="mt-auto bg-white border-t border-slate-200 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-bold text-slate-700">MediSync</span> — Proyecto Final Integrador de Desarrollo de Aplicaciones Empresariales (DAE)
          </div>
          <div className="flex items-center gap-4">
            <span>Arquitectura Desacoplada (Django REST Framework + React)</span>
            <span className="text-slate-300">•</span>
            <span className="font-semibold text-emerald-700">Arequipa, 2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
