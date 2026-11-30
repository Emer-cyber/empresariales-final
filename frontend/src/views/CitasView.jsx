import { ErrorState } from '../components/common/ErrorState';
import { useState, useCallback } from 'react';
import { useApiResource } from '../hooks/useApiResource';
import {
  CalendarCheck,
  MagnifyingGlass,
  Plus,
  FileText,
  Clock,
  Stethoscope,
  CalendarBlank,
  } from '@phosphor-icons/react';
import { BadgeStatus } from '../components/common/BadgeStatus';
import { SkeletonLoader } from '../components/common/SkeletonLoader';
import { EmptyState } from '../components/common/EmptyState';
import { HistorialDrawer } from '../components/patients/HistorialDrawer';
import { AtencionModal } from '../components/appointments/AtencionModal';
import { ReprogramarModal } from '../components/appointments/ReprogramarModal';
import api, { extractErrorMessage } from '../services/api';

export const CitasView = ({ onNavigate, onShowToast, currentRole = 'RECEPCION' }) => {
  // Filtros
  const [estadoFilter, setEstadoFilter] = useState('');
  const [fechaFilter, setFechaFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Cita seleccionada para atender en modal
  const [citaParaAtencion, setCitaParaAtencion] = useState(null);
  const [historyPatient, setHistoryPatient] = useState(null);
  const [isAtencionModalOpen, setIsAtencionModalOpen] = useState(false);
  const [citaParaReprogramar, setCitaParaReprogramar] = useState(null);
  const canManage = currentRole === 'RECEPCION' || currentRole === 'ADMIN';

  const [submittedSearch, setSubmittedSearch] = useState('');
  const loader = useCallback(() => api.getCitas({ estado: estadoFilter, fecha: fechaFilter, search: submittedSearch }), [estadoFilter, fechaFilter, submittedSearch]);
  const { data: citas, loading, error, reload: fetchCitas } = useApiResource(loader, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSubmittedSearch(searchQuery);
    fetchCitas();
  };

  const handleCambiarEstado = async (citaId, nuevoEstado) => {
    try {
      await api.cambiarEstadoCita(citaId, nuevoEstado);
      onShowToast({
        type: 'success',
        message: `Estado de la Cita #${citaId} actualizado a ${nuevoEstado}.`,
      });
      fetchCitas();
    } catch (err) {
      onShowToast({
        type: 'error',
        message: extractErrorMessage(err),
      });
    }
  };

  const handleAbrirAtencion = (cita) => {
    if (cita.estado === 'ATENDIDA') { setHistoryPatient(cita.paciente); return; }
    setCitaParaAtencion(cita);
    setIsAtencionModalOpen(true);
  };

  const handleAtencionSuccess = (msg) => {
    onShowToast({ type: 'success', message: msg });
    fetchCitas();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <CalendarCheck size={24} className="text-emerald-600" weight="bold" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Agenda y Gestión de Citas
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {canManage ? 'Recepción confirma la reserva con el paciente. Reprogramar cambia el horario y cancelar libera el turno.' : 'Consulta tu agenda y registra la atención de tus citas confirmadas.'}
          </p>
        </div>

        {currentRole !== 'MEDICO' && <button
          onClick={() => onNavigate('agendar')}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-xs transition-colors cursor-pointer w-fit"
        >
          <Plus size={16} weight="bold" />
          <span>Agendar Cita</span>
        </button>}
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Selector de Estados */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {[
            { id: '', label: 'Todas' },
            { id: 'PENDIENTE', label: 'Pendientes' },
            { id: 'CONFIRMADA', label: 'Confirmadas' },
            { id: 'ATENDIDA', label: 'Atendidas' },
            { id: 'CANCELADA', label: 'Canceladas' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setEstadoFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                estadoFilter === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filtro Fecha y Buscador */}
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <input
            type="date"
            aria-label="Filtrar citas por fecha"
            value={fechaFilter}
            onChange={(e) => setFechaFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-700"
          />
          {fechaFilter && (
            <button
              type="button"
              onClick={() => setFechaFilter('')}
              className="text-xs text-slate-500 hover:text-slate-600 underline"
            >
              Limpiar
            </button>
          )}

          <div className="relative flex-1 min-w-[150px] sm:w-64">
            <MagnifyingGlass
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="text"
              aria-label="Buscar citas"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por DNI o Paciente..."
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 "
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-colors cursor-pointer"
          >
            Buscar
          </button>
        </form>
      </div>

      {/* Tabla de Citas */}
      {loading ? (
        <SkeletonLoader type="table" count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchCitas()} />
      ) : citas.length === 0 ? (
        <EmptyState
          title="No se encontraron citas médicas"
          description="Intente modificar los filtros o registre una nueva cita médica."
          actionLabel="Agendar Cita Ahora"
          onAction={() => onNavigate('agendar')}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="responsive-table w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold text-xs">
                <tr>
                  <th className="py-3.5 px-6">Fecha y hora</th>
                  <th className="py-3.5 px-6">Paciente</th>
                  <th className="py-3.5 px-6">Médico & Especialidad</th>
                  <th className="py-3.5 px-6">Motivo</th>
                  <th className="py-3.5 px-6">Estado</th>
                  <th className="py-3.5 px-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {citas.map((c) => {
                  const tieneHistorial = !!c.historial_consulta;

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                      {/* Fecha y hora de atención */}
                      <td data-label="Fecha y hora" className="py-4 px-6 whitespace-nowrap">
                        <time dateTime={c.fecha} className="block font-semibold text-slate-900">
                          {c.fecha.split('-').reverse().join('/')}
                        </time>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock size={13} />
                          <time dateTime={`${c.fecha}T${c.hora}`}>{c.hora.substring(0, 5)}</time>
                        </div>
                      </td>

                      {/* Paciente */}
                      <td data-label="Paciente" className="py-4 px-6">
                        <div className="font-bold text-slate-900">
                          {c.paciente_detalle?.nombre_completo}
                        </div>
                        <div className="text-xs text-slate-500 font-mono">
                          DNI: {c.paciente_detalle?.dni}
                        </div>
                      </td>

                      {/* Médico */}
                      <td data-label="Profesional" className="py-4 px-6">
                        <div className="font-bold text-slate-800">
                          {c.medico_detalle?.nombre_completo}
                        </div>
                        <div className="text-xs text-emerald-700 font-medium">
                          {c.medico_detalle?.especialidad_nombre}
                        </div>
                      </td>

                      {/* Motivo */}
                      <td data-label="Motivo" className="py-4 px-6 max-w-xs">
                        <p className="line-clamp-2 text-slate-600">{c.motivo_consulta}</p>
                        {c.notas_triaje && (
                          <span className="text-xs text-slate-500 block mt-0.5">
                            Triaje: {c.notas_triaje}
                          </span>
                        )}
                      </td>

                      {/* Estado */}
                      <td data-label="Estado" className="py-4 px-6 whitespace-nowrap">
                        <BadgeStatus estado={c.estado} />
                      </td>

                      {/* Acciones Condicionadas por Rol */}
                      <td data-label="Acciones" className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {c.estado === 'PENDIENTE' && (
                            <>
                              {(currentRole === 'RECEPCION' || currentRole === 'ADMIN') ? (
                                <>
                                  <button
                                    onClick={() => handleCambiarEstado(c.id, 'CONFIRMADA')}
                                    className="px-2.5 py-1 text-sm font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg border border-sky-200 transition-colors cursor-pointer"
                                    title="Confirmar la reserva con el paciente"
                                  >
                                    Confirmar
                                  </button>
                                </>
                              ) : (
                                <span className="text-xs text-slate-500 italic">
                                  Pendiente de confirmación
                                </span>
                              )}
                            </>
                          )}

                          {canManage && (c.estado === 'PENDIENTE' || c.estado === 'CONFIRMADA') && <>
                            <button type="button" onClick={() => setCitaParaReprogramar(c)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-100 rounded-lg border border-slate-300 transition-colors cursor-pointer"
                              title="Cambiar la fecha y hora de esta cita">
                              <CalendarBlank size={14} aria-hidden="true" />Reprogramar
                            </button>
                            <button type="button" onClick={() => handleCambiarEstado(c.id, 'CANCELADA')}
                              className="px-2.5 py-1 text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors cursor-pointer"
                              title="Cancelar la reserva y liberar el turno">Cancelar</button>
                          </>}

                          {(c.estado === 'CONFIRMADA' || c.estado === 'EN_ATENCION') && (
                            <>
                              {(currentRole === 'MEDICO' || currentRole === 'ADMIN') ? (
                                <button
                                  onClick={() => handleAbrirAtencion(c)}
                                  className="flex items-center gap-1 px-3 py-1 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-all cursor-pointer ring-2 ring-emerald-500/30"
                                  title="Iniciar Atención Clínica y Emitir Receta"
                                >
                                  <Stethoscope size={14} weight="bold" />
                                  <span>Atender Cita</span>
                                </button>
                              ) : c.estado === 'EN_ATENCION' ? (
                                <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                  En atención
                                </span>
                              ) : null}
                            </>
                          )}

                          {c.estado === 'ATENDIDA' && tieneHistorial && (
                            <button
                              onClick={() => handleAbrirAtencion(c)}
                              className={`flex items-center gap-1 px-2.5 py-1 text-sm font-semibold rounded-lg border transition-colors cursor-pointer ${
                                currentRole === 'FARMACIA'
                                  ? 'text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border-indigo-200 ring-2 ring-indigo-500/20'
                                  : 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                              }`}
                              title="Ver ficha clínica y receta emitida"
                            >
                              <FileText size={14} />
                              <span>{currentRole === 'FARMACIA' ? 'Ver Receta' : 'Ver Historial'}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de Atención */}
      {citaParaReprogramar && <ReprogramarModal cita={citaParaReprogramar}
        onClose={() => setCitaParaReprogramar(null)}
        onSuccess={message => { setCitaParaReprogramar(null); onShowToast({ type: 'success', message }); fetchCitas(); }} />}
      <HistorialDrawer key={historyPatient} isOpen={!!historyPatient} onClose={() => setHistoryPatient(null)} pacienteId={historyPatient} />
      {isAtencionModalOpen && <AtencionModal
        isOpen={isAtencionModalOpen}
        onClose={() => setIsAtencionModalOpen(false)}
        cita={citaParaAtencion}
        onSuccess={handleAtencionSuccess}
      />}
    </div>
  );
};

export default CitasView;
