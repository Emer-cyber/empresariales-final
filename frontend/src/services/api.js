import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || `${import.meta.env.BASE_URL}api/v1`;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
  withCredentials: true,
});

apiClient.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 403 && error.response?.data?.detail?.includes('credenciales')) {
    window.dispatchEvent(new Event('medisync:session-expired'));
  }
  return Promise.reject(error);
});
function applyCsrf(data) { apiClient.defaults.headers.common['X-CSRFToken'] = data.csrfToken; }

// Helper para extraer mensajes de error limpios del backend DRF
export const extractErrorMessage = (error) => {
  if (!error.response) {
    return 'No se pudo conectar con el servidor backend (Django). Verifique que el servicio esté ejecutándose.';
  }
  const data = error.response.data;
  if (typeof data === 'string') {
    if (/<(?:!doctype|html|head|body)\b/i.test(data)) {
      return error.response.status === 404
        ? 'El recurso solicitado no está disponible. Intenta recargar la página.'
        : 'El servidor no pudo procesar la solicitud. Inténtalo nuevamente.';
    }
    return data;
  }
  if (!data || typeof data !== 'object') return 'No se pudo procesar la solicitud.';
  if (data.error) return data.error;
  if (data.detail) return data.detail;
  if (data.non_field_errors) return data.non_field_errors.join(' ');
  
  // Extraer el primer error por campo
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    return Array.isArray(val) ? `${firstKey}: ${val.join(' ')}` : `${firstKey}: ${val}`;
  }
  return 'Ocurrió un error inesperado al procesar la solicitud.';
};

export const api = {
  session: async () => {
    const { data } = await apiClient.get('/auth/session/'); applyCsrf(data); return data.user;
  },
  login: async (username, password) => {
    await api.session();
    const { data } = await apiClient.post('/auth/login/', { username, password }); applyCsrf(data); return data.user;
  },
  logout: async () => { await apiClient.post('/auth/logout/'); },
  // Dashboard
  getDashboardStats: async () => {
    const response = await apiClient.get('/dashboard/stats/');
    return response.data;
  },

  // Especialidades
  getEspecialidades: async () => {
    const response = await apiClient.get('/especialidades/?activa=true');
    return response.data;
  },

  // Médicos
  getMedicos: async (especialidadId = null) => {
    const url = especialidadId ? `/medicos/?especialidad=${especialidadId}&activo=true` : '/medicos/?activo=true';
    const response = await apiClient.get(url);
    return response.data;
  },

  getTurnosDisponibles: async (medicoId, fecha) => {
    const response = await apiClient.get(`/medicos/${medicoId}/turnos-disponibles/?fecha=${fecha}`);
    return response.data;
  },

  // Pacientes
  getPacientes: async (search = '') => {
    const url = search ? `/pacientes/?search=${encodeURIComponent(search)}` : '/pacientes/';
    const response = await apiClient.get(url);
    return response.data;
  },

  getPaciente: async (id) => {
    const { data } = await apiClient.get(`/pacientes/${id}/`);
    return data;
  },

  buscarPacientes: async (query, signal) => {
    const { data } = await apiClient.get('/pacientes/buscar/', { params: { q: query }, signal });
    return data;
  },

  crearPaciente: async (pacienteData) => {
    const response = await apiClient.post('/pacientes/', pacienteData);
    return response.data;
  },

  consultarDni: async (dni, signal) => {
    const { data } = await apiClient.post('/pacientes/consultar-dni/', { dni }, { signal });
    return data;
  },

  guardarPaciente: async (pacienteData) => {
    const { data } = await apiClient.post('/pacientes/registrar/', pacienteData);
    return data;
  },

  getHistorialClinico: async (pacienteId) => {
    const response = await apiClient.get(`/pacientes/${pacienteId}/historial-clinico/`);
    return response.data;
  },

  // Citas Médicas
  getCitas: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.estado) params.append('estado', filters.estado);
    if (filters.fecha) params.append('fecha', filters.fecha);
    if (filters.medico) params.append('medico', filters.medico);
    if (filters.search) params.append('search', filters.search);

    const queryString = params.toString();
    const url = queryString ? `/citas/?${queryString}` : '/citas/';
    const response = await apiClient.get(url);
    return response.data;
  },

  crearCita: async (citaData) => {
    const response = await apiClient.post('/citas/', citaData);
    return response.data;
  },

  cambiarEstadoCita: async (citaId, nuevoEstado) => {
    const response = await apiClient.post(`/citas/${citaId}/cambiar-estado/`, { estado: nuevoEstado });
    return response.data;
  },

  reprogramarCita: async (citaId, { fecha, hora }) => {
    const { data } = await apiClient.patch(`/citas/${citaId}/`, { fecha, hora });
    return data;
  },

  registrarAtencion: async (citaId, atencionData) => {
    const response = await apiClient.post(`/citas/${citaId}/registrar-atencion/`, atencionData);
    return response.data;
  },

  // Medicamentos
  getMedicamentos: async (search = '') => {
    const url = search ? `/medicamentos/?search=${encodeURIComponent(search)}` : '/medicamentos/';
    const response = await apiClient.get(url);
    return response.data;
  },

  crearMedicamento: async (medicamentoData) => {
    const response = await apiClient.post('/medicamentos/', medicamentoData, medicamentoData instanceof FormData ? { headers: { 'Content-Type': undefined } } : {});
    return response.data;
  },
  editarMedicamento: async (id, payload) => {
    const { data } = await apiClient.patch(`/medicamentos/${id}/`, payload, payload instanceof FormData ? { headers: { 'Content-Type': undefined } } : {});
    return data;
  },
  profesionalesPublicos: async () => (await apiClient.get('/publico/profesionales/')).data,
  consultarDniPublico: async (dni, signal) => (await apiClient.post('/publico/consultar-dni/', { dni }, { signal })).data,
  turnosPublicos: async (medico, fecha, signal) => (await apiClient.get('/publico/turnos/', { params: { medico, fecha }, signal })).data,
  solicitarCita: async (payload) => (await apiClient.post('/publico/solicitudes/', payload)).data,
  solicitudesWeb: async (page = 1, estado = 'PENDIENTE') => (await apiClient.get('/solicitudes-web/', { params: { page, estado } })).data,
  resolverSolicitud: async (id, accion) => (await apiClient.post(`/solicitudes-web/${id}/resolver/`, { accion })).data,

  getUsuarios: async (filters = {}) => {
    const { data } = await apiClient.get('/usuarios/', { params: filters });
    return data;
  },
  crearUsuario: async (payload) => {
    const { data } = await apiClient.post('/usuarios/', payload);
    return data;
  },
  editarUsuario: async (id, payload) => {
    const { data } = await apiClient.patch(`/usuarios/${id}/`, payload);
    return data;
  },
  cambiarContrasenaUsuario: async (id, payload) => {
    const { data } = await apiClient.post(`/usuarios/${id}/cambiar-contrasena/`, payload);
    applyCsrf(data);
    return data;
  },
};

export default api;
