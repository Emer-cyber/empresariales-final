import React, { useCallback, useId, useState } from 'react';
import { Modal } from '../common/Modal';
import { BadgeStatus } from '../common/BadgeStatus';
import { SkeletonLoader } from '../common/SkeletonLoader';
import { useApiResource } from '../../hooks/useApiResource';
import {
  FileText,
  Pill,
  Calendar,
  Clock,
  WarningCircle,
  ShieldWarning,
  CaretDown,
} from '@phosphor-icons/react';
import api from '../../services/api';

export const HistorialDrawer = ({ isOpen, onClose, pacienteId }) => {
  const fetchHistory = useCallback(() => isOpen && pacienteId ? api.getHistorialClinico(pacienteId) : Promise.resolve(null), [isOpen, pacienteId]);
  const { data, loading, error } = useApiResource(fetchHistory);
  const [expandedId, setExpandedId] = useState(undefined);
  const openId = expandedId === undefined ? data?.historial[0]?.id : expandedId;
  const panelPrefix = useId();

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={data ? `Historial Clínico: ${data.paciente.nombre_completo}` : 'Historial Clínico'}
      subtitle={data ? `DNI: ${data.paciente.dni} | ${data.paciente.edad} años | Grupo: ${data.paciente.grupo_sanguineo === 'NI' ? 'No informado' : data.paciente.grupo_sanguineo}` : ''}
      maxWidth="max-w-3xl"
    >
      {loading ? (
        <SkeletonLoader type="table" count={3} />
      ) : error ? (
        <div className="p-4 bg-rose-50 text-rose-700 text-sm rounded-xl flex items-center gap-2">
          <WarningCircle size={18} weight="fill" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Ficha Resumen Paciente */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div>
              <span className="text-slate-500 block text-xs uppercase font-bold">Teléfono</span>
              <span className="font-semibold text-slate-800">{data.paciente.telefono}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-xs uppercase font-bold">Dirección</span>
              <span className="font-semibold text-slate-800 truncate block">{data.paciente.direccion || 'No especificada'}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-xs uppercase font-bold">Alergias</span>
              <span className="font-semibold text-rose-700 flex items-center gap-1">
                <ShieldWarning size={14} />
                {data.paciente.alergias}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-xs uppercase font-bold">Total Citas</span>
              <span className="font-semibold text-emerald-700">{data.total_citas} consultas registradas</span>
            </div>
          </div>

          {/* Línea de tiempo de atenciones */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
              Consultas y recetas
            </h4>
            {data.historial.length > 0 && <p className="text-sm text-slate-500">Selecciona una consulta para ver su diagnóstico, tratamiento y receta.</p>}

            {data.historial.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
                El paciente aún no cuenta con citas o atenciones registradas en el sistema.
              </div>
            ) : (
              <div className="space-y-3">
                {data.historial.map((c) => {
                  const tieneHistorial = !!c.historial_consulta;
                  const receta = c.historial_consulta?.receta;
                  const expanded = openId === c.id;
                  const panelId = `${panelPrefix}-consulta-${c.id}`;
                  const triggerId = `${panelId}-boton`;

                  return (
                    <div
                      key={c.id}
                      className={`rounded-2xl border bg-white shadow-xs overflow-hidden ${expanded ? 'border-emerald-200' : 'border-slate-200'}`}
                    >
                      {/* Cabecera de la Cita */}
                      <button type="button" id={triggerId} aria-expanded={expanded} aria-controls={panelId}
                        onClick={() => setExpandedId(expanded ? null : c.id)}
                        className="w-full flex items-start sm:items-center gap-3 p-4 sm:p-5 text-left hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-emerald-700">
                        <span className="w-9 h-9 shrink-0 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center"><Calendar size={19} aria-hidden="true" /></span>
                        <span className="min-w-0 flex-1 flex flex-wrap items-center justify-between gap-3">
                          <span className="min-w-0">
                            <span className="flex items-center gap-3 text-sm font-bold text-slate-900">
                              {c.fecha.split('-').reverse().join('/')}
                              <span className="inline-flex items-center gap-1 font-normal text-xs text-slate-500"><Clock size={13} aria-hidden="true" />{c.hora.slice(0, 5)}</span>
                            </span>
                            <span className="block mt-1 text-sm font-semibold text-slate-800 break-words">
                              {c.medico_detalle?.nombre_completo}
                            </span>
                            <span className="block text-xs text-slate-500">
                              {c.medico_detalle?.especialidad_nombre}
                            </span>
                          </span>
                          <BadgeStatus estado={c.estado} />
                        </span>
                        <CaretDown size={19} aria-hidden="true" className={`shrink-0 text-slate-500 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                      </button>

                      <div id={panelId} role="region" aria-labelledby={triggerId} hidden={!expanded} className="mx-4 sm:mx-5 pb-5 pt-4 border-t border-slate-100 space-y-3.5">{expanded && <>

                      {/* Motivo y Triaje */}
                      <div className="text-sm space-y-1">
                        <div className="text-slate-500">
                          <strong className="text-slate-700">Motivo: </strong> {c.motivo_consulta}
                        </div>
                        {c.notas_triaje && (
                          <div className="text-slate-500">
                            <strong className="text-slate-700">Triaje: </strong> {c.notas_triaje}
                          </div>
                        )}
                      </div>

                      {/* Detalle Clínico si está Atendida */}
                      {tieneHistorial && (
                        <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-sm space-y-2 mt-2">
                          <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                            <FileText size={16} weight="bold" />
                            <span>Diagnóstico: {c.historial_consulta.diagnostico}</span>
                          </div>
                          {c.historial_consulta.sintomas_encontrados && (
                            <p className="text-slate-600">
                              <strong>Examen Físico:</strong> {c.historial_consulta.sintomas_encontrados}
                            </p>
                          )}
                          <p className="text-slate-600">
                            <strong>Plan de Tratamiento:</strong> {c.historial_consulta.plan_tratamiento}
                          </p>

                          {/* Receta Médica asociada */}
                          {receta && (
                            <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
                              <div className="flex flex-wrap gap-2 items-center justify-between text-sm font-bold text-slate-800">
                                <span className="flex items-center gap-1.5 text-indigo-700">
                                  <Pill size={15} weight="bold" />
                                  Receta N° {receta.codigo_receta}
                                </span>
                                <span className="text-xs text-slate-500 font-normal">
                                  Emitida el {new Date(receta.fecha_emision).toLocaleDateString()}
                                </span>
                              </div>

                              <div className="space-y-1.5 pl-2 border-l-2 border-indigo-200">
                                {receta.detalles.map((d) => (
                                  <div key={d.id} className="text-sm text-slate-700">
                                    <span className="font-semibold text-slate-900">
                                      • {d.medicamento_detalle?.nombre_generico}
                                    </span>
                                    <span className="text-slate-500"> ({d.medicamento_detalle?.presentacion}): </span>
                                    <span>{d.dosis} {d.frecuencia} por {d.duracion_dias} días. </span>
                                    {d.instrucciones_especificas && (
                                      <span className="text-slate-500 italic">[{d.instrucciones_especificas}]</span>
                                    )}
                                  </div>
                                ))}
                              </div>

                              {receta.indicaciones_generales && (
                                <p className="text-xs text-slate-500 italic mt-1">
                                  Indicaciones: {receta.indicaciones_generales}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      </>}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};

export default HistorialDrawer;
