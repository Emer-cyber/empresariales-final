import { useState, useEffect, useCallback, useRef } from 'react';
import Navbar from './components/layout/Navbar';
import Toast from './components/layout/Toast';
import DashboardView from './views/DashboardView';
import CitasView from './views/CitasView';
import AgendarCitaView from './views/AgendarCitaView';
import PacientesView from './views/PacientesView';
import MedicamentosView from './views/MedicamentosView';
import UsuariosView from './views/UsuariosView';
import { LoginView } from './views/LoginView';
import { ROLES } from './config/navigation';
import api, { extractErrorMessage } from './services/api';

export function App() {
  const [user, setUser] = useState(null);
  const [displayDate] = useState(() => new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'America/Lima' }).format(new Date()));
  const [checking, setChecking] = useState(true);
  const [sessionError, setSessionError] = useState(null);
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [bookingPatient, setBookingPatient] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const showToast = useCallback((value) => {
    clearTimeout(toastTimer.current); setToast(value);
    toastTimer.current = setTimeout(() => setToast(null), 6500);
  }, []);
  const acceptSession = useCallback((account) => {
    setUser(account); setCurrentTab(ROLES[account.role].tabs[0]); setSessionError(null);
  }, []);
  useEffect(() => {
    let active = true;
    api.session().then((account) => { if (active && account) acceptSession(account); })
      .catch((error) => { if (active) setSessionError(extractErrorMessage(error)); })
      .finally(() => { if (active) setChecking(false); });
    const expired = () => { setUser(null); setSessionError('Tu sesión ha caducado. Vuelve a ingresar.'); };
    window.addEventListener('medisync:session-expired', expired);
    return () => { active = false; clearTimeout(toastTimer.current); window.removeEventListener('medisync:session-expired', expired); };
  }, [acceptSession]);
  async function logout() {
    try { await api.logout(); setUser(null); setToast(null); }
    catch (error) { showToast({ type: 'error', message: extractErrorMessage(error) }); }
  }
  function navigate(tab, patientId = null) {
    if (!ROLES[user.role].tabs.includes(tab)) return;
    setBookingPatient(patientId); setCurrentTab(tab);
  }
  if (checking) return <div role="status" className="min-h-dvh flex items-center justify-center text-slate-600">Preparando tu espacio de trabajo…</div>;
  if (!user) return <LoginView key={sessionError || 'login'} onLogin={acceptSession} initialError={sessionError} />;
  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Saltar al contenido</a>
    <Navbar currentTab={currentTab} onSelectTab={navigate} user={user} onLogout={logout} />
    <main id="main-content" className="app-content">
      <div className="workspace-meta"><span className="eyebrow">ESPACIO DE TRABAJO / {ROLES[user.role].nombre}</span><span>{displayDate}</span></div>
      {currentTab === 'dashboard' && <DashboardView onNavigate={navigate} />}
      {currentTab === 'citas' && <CitasView onNavigate={navigate} onShowToast={showToast} currentRole={user.role} />}
      {currentTab === 'agendar' && <AgendarCitaView onShowToast={showToast} initialPatientId={bookingPatient} />}
      {currentTab === 'pacientes' && <PacientesView onNavigate={navigate} onShowToast={showToast} currentRole={user.role} />}
      {currentTab === 'medicamentos' && <MedicamentosView onShowToast={showToast} />}
      {currentTab === 'usuarios' && user.role === 'ADMIN' && <UsuariosView currentUser={user} onUserUpdated={setUser} onShowToast={showToast} />}
    </main>
    <Toast toast={toast} onClose={() => setToast(null)} />
    <footer className="app-footer"><span><strong>MediSync</strong> · Gestión clínica integral</span><span>Desarrollo de Aplicaciones Empresariales · 2026</span></footer>
  </div>;
}
export default App;
