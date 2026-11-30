import React, { useState } from 'react';
import Navbar from './components/layout/Navbar';
import Toast from './components/layout/Toast';
import DashboardView from './views/DashboardView';
import CitasView from './views/CitasView';
import AgendarCitaView from './views/AgendarCitaView';
import PacientesView from './views/PacientesView';
import MedicamentosView from './views/MedicamentosView';

export function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [toast, setToast] = useState(null);

  const showToast = ({ type = 'success', message }) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const handleCitaCreada = () => {
    // Tras crear la cita, podemos opcionalmente llevarlo a la vista de citas
    // o mantenerlo en la confirmación.
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50 text-slate-900">
      {/* Barra de Navegación */}
      <Navbar currentTab={currentTab} onSelectTab={setCurrentTab} />

      {/* Contenido Principal de la Vista */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentTab === 'dashboard' && (
          <DashboardView onNavigate={setCurrentTab} onShowToast={showToast} />
        )}
        {currentTab === 'citas' && (
          <CitasView onNavigate={setCurrentTab} onShowToast={showToast} />
        )}
        {currentTab === 'agendar' && (
          <AgendarCitaView onCitaCreada={handleCitaCreada} onShowToast={showToast} />
        )}
        {currentTab === 'pacientes' && (
          <PacientesView onNavigate={setCurrentTab} onShowToast={showToast} />
        )}
        {currentTab === 'medicamentos' && (
          <MedicamentosView onShowToast={showToast} />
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
