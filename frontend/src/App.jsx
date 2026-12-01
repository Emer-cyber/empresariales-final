import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import Navbar from './components/layout/Navbar';
import Toast from './components/layout/Toast';
import { LoginView } from './views/LoginView';
import { ROLES } from './config/navigation';
import api, { extractErrorMessage } from './services/api';

const DashboardView = lazy(() => import('./views/DashboardView'));
const CitasView = lazy(() => import('./views/CitasView'));
const AgendarCitaView = lazy(() => import('./views/AgendarCitaView'));
const PacientesView = lazy(() => import('./views/PacientesView'));
const MedicamentosView = lazy(() => import('./views/MedicamentosView'));
const UsuariosView = lazy(() => import('./views/UsuariosView'));
const PublicBookingView = lazy(() => import('./views/PublicBookingView').then((m) => ({ default: m.PublicBookingView })));
const SolicitudesWebView = lazy(() => import('./views/SolicitudesWebView').then((m) => ({ default: m.SolicitudesWebView })));
const pageLoading = <p role="status" className="p-8 text-center text-slate-500">Cargando vista…</p>;

export function App() {
  const [user, setUser] = useState(null);
  const [publicPage, setPublicPage] = useState(() => window.location.hash === '#reservar');
  const [pendingRequests, setPendingRequests] = useState(0);
  const [inboxRevision, setInboxRevision] = useState(0);
  const [displayDate] = useState(() => new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'America/Lima' }).format(new Date()));
  const [checking, setChecking] = useState(true);
  const [sessionError, setSessionError] = useState(null);
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [bookingPatient, setBookingPatient] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const accountId = user?.id;
  const accountRole = user?.role;
  const showToast = useCallback((value) => {
    clearTimeout(toastTimer.current); setToast(value);
    toastTimer.current = setTimeout(() => setToast(null), 6500);
  }, []);
  const acceptSession = useCallback((account) => {
    setUser(account); setCurrentTab(ROLES[account.role].tabs[0]); setSessionError(null);
  }, []);
  useEffect(() => {
    const changed = () => setPublicPage(window.location.hash === '#reservar');
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  useEffect(() => {
    if (!accountId || !['ADMIN', 'RECEPCION'].includes(accountRole)) return;
    let active = true;
    let latest = null;
    async function poll() {
      try {
        const data = await api.solicitudesWeb();
        if (!active) return;
        setPendingRequests(data.pendientes);
        const newest = data.results[0]?.id || 0;
        if (latest !== null && newest > latest) showToast({ type: 'success', message: 'Llegó una nueva solicitud de cita. Revísala en Solicitudes.' });
        latest = Math.max(latest || 0, newest);
      } catch { /* A transient polling failure must not interrupt clinical work. */ }
    }
    poll(); const timer = setInterval(poll, 30000);
    return () => { active = false; clearInterval(timer); };
  }, [accountId, accountRole, showToast, inboxRevision]);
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
    try { await api.logout(); setUser(null); setToast(null); setPendingRequests(0); }
    catch (error) { showToast({ type: 'error', message: extractErrorMessage(error) }); }
  }
  function navigate(tab, patientId = null) {
    if (!ROLES[user.role].tabs.includes(tab)) return;
    setBookingPatient(patientId); setCurrentTab(tab);
  }
  if (checking) return <div role="status" className="min-h-dvh flex items-center justify-center text-slate-600">Preparando tu espacio de trabajo…</div>;
  if (publicPage) return <Suspense fallback={pageLoading}><PublicBookingView onBack={() => { window.location.hash = ''; setPublicPage(false); }} /></Suspense>;
  if (!user) return <LoginView key={sessionError || 'login'} onLogin={acceptSession} initialError={sessionError} />;
  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Saltar al contenido</a>
    <Navbar currentTab={currentTab} onSelectTab={navigate} user={user} onLogout={logout} pendingRequests={pendingRequests} />
    <main id="main-content" className="app-content">
      <div className="workspace-meta"><span className="eyebrow">ESPACIO DE TRABAJO / {ROLES[user.role].nombre}</span><span>{displayDate}</span></div>
      {pendingRequests > 0 && currentTab !== 'solicitudes' && <div className="request-banner"><span>Tienes {pendingRequests} solicitud{pendingRequests === 1 ? '' : 'es'} de cita por revisar.</span><button onClick={() => navigate('solicitudes')} className="font-bold underline underline-offset-4">Revisar solicitudes</button></div>}
      <Suspense fallback={pageLoading}>
      {currentTab === 'dashboard' && <DashboardView onNavigate={navigate} />}
      {currentTab === 'citas' && <CitasView onNavigate={navigate} onShowToast={showToast} currentRole={user.role} />}
      {currentTab === 'agendar' && <AgendarCitaView onShowToast={showToast} initialPatientId={bookingPatient} />}
      {currentTab === 'pacientes' && <PacientesView onNavigate={navigate} onShowToast={showToast} currentRole={user.role} />}
      {currentTab === 'medicamentos' && <MedicamentosView onShowToast={showToast} currentRole={user.role} />}
      {currentTab === 'solicitudes' && ['ADMIN', 'RECEPCION'].includes(user.role) && <SolicitudesWebView onShowToast={showToast} onChanged={() => setInboxRevision((v) => v + 1)} />}
      {currentTab === 'usuarios' && user.role === 'ADMIN' && <UsuariosView currentUser={user} onUserUpdated={setUser} onShowToast={showToast} />}
      </Suspense>
    </main>
    <Toast toast={toast} onClose={() => setToast(null)} />
    <footer className="app-footer"><span><strong>MediSync</strong> · Gestión clínica integral</span><span>Desarrollo de Aplicaciones Empresariales · 2026</span></footer>
  </div>;
}
export default App;
