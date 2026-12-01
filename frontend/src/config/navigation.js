export const ROLES = {
  ADMIN: { nombre: 'Administración', tabs: ['dashboard', 'citas', 'agendar', 'pacientes', 'medicamentos', 'usuarios', 'solicitudes'] },
  RECEPCION: { nombre: 'Recepción', tabs: ['dashboard', 'citas', 'agendar', 'pacientes', 'solicitudes'] },
  MEDICO: { nombre: 'Profesional médico', tabs: ['citas', 'pacientes'] },
  FARMACIA: { nombre: 'Farmacia', tabs: ['medicamentos'] },
};
export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Resumen' }, { id: 'citas', label: 'Agenda' },
  { id: 'agendar', label: 'Nueva cita' }, { id: 'pacientes', label: 'Pacientes' },
  { id: 'medicamentos', label: 'Farmacia' },
  { id: 'usuarios', label: 'Usuarios' },
  { id: 'solicitudes', label: 'Solicitudes' },
];
