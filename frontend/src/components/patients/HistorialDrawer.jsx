import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { BadgeStatus } from '../common/BadgeStatus';
import { SkeletonLoader } from '../common/SkeletonLoader';
import {
  FileText,
  Pill,
  Calendar,
  Clock,
  UserCircle,
  WarningCircle,
  ShieldWarning,
} from '@phosphor-icons/react';
import api from '../../services/api';

export const HistorialDrawer = ({ isOpen, onClose, pacienteId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && pacienteId) {
      setLoading(true);
      setError(null);
      api
        .getHistorialClinico(pacienteId)
        .then((res) => {
          setData(res);
          setLoading(false);
        })
        .catch((err) => {
          setError('No se pudo cargar el historial clínico del paciente.');
          setLoading(false);
        });
    }
  }, [isOpen, pacienteId]);

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={data ? `Historial Clínico: ${data.paciente.nombre_completo}` : 'Historial Clínico'}
      subtitle={data ? `DNI: ${data.paciente.dni} | ${data.paciente.edad} años | Grupo: ${data.paciente.grupo_sanguineo}` : ''}
      maxWidth="max-w-3xl"
    >
      {loading ? (
        <SkeletonLoader type="table" count={3} />
      ) : error ? (
        <div className="p-4 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2">
          <WarningCircle size={18} weight="fill" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Ficha Resumen Paciente */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Teléfono</span>
              <span className="font-semibold text-slate-800">{data.paciente.telefono}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Dirección</span>
              <span className="font-semibold text-slate-800 truncate block">{data.paciente.direccion || 'No especificada'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Alergias</span>
              <span className="font-semibold text-rose-700 flex items-center gap-1">
                <ShieldWarning size={14} />
                {data.paciente.alergias}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Citas</span>
              <span className="font-semibold text-emerald-700">{data.total_citas} consultas registradas</span>
            </div>
          </div>

          {/* Línea de tiempo de atenciones */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Línea de Tiempo de Consultas y Recetas
            </h4>

            {data.historial.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl text-xs text-slate-500">
                El paciente aún no cuenta con citas o atenciones registradas en el sistema.
              </div>
            ) : (
              <div className="space-y-4">
                {data.historial.map((c) => {
                  const tieneHistorial = !!c.historial_consulta;
                  const receta = c.historial_consulta?.receta;

                  return (
                    <div
                      key={c.id}
                      className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3.5"
                    >
                      {/* Cabecera de la Cita */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs">
                            #{c.id}
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-800">
                              Dr(a). {c.medico_detalle?.nombre_completo}
                            </span>
                            <span className="text-[11px] text-slate-400 ml-2">
                              ({c.medico_detalle?.especialidad_nombre})
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-xs">
                          <span className="text-slate-500 flex items-center gap-1">
                            <Calendar size={14} />
                            {c.fecha}
                          </span>
                          <span className="text-slate-500 flex items-center gap-1">
                            <Clock size={14} />
                            {c.hora}
                          </span>
                          <BadgeStatus estado={c.estado} />
                        </div>
                      </div>

                      {/* Motivo y Triaje */}
                      <div className="text-xs space-y-1">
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
                        <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-xs space-y-2 mt-2">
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
                              <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                                <span className="flex items-center gap-1.5 text-indigo-700">
                                  <Pill size={15} weight="bold" />
                                  Receta N° {receta.codigo_receta}
                                </span>
                                <span className="text-[10px] text-slate-400 font-normal">
                                  Emitida el {new Date(receta.fecha_emision).toLocaleDateString()}
                                </span>
                              </div>

                              <div className="space-y-1.5 pl-2 border-l-2 border-indigo-200">
                                {receta.detalles.map((d) => (
                                  <div key={d.id} className="text-xs text-slate-700">
                                    <span className="font-semibold text-slate-900">
                                      • {d.medicamento_detalle?.nombre_generico}
                                    </span>
                                    <span className="text-slate-500"> ({d.medicamento_detalle?.presentacion}): </span>
                                    <span>{d.dosis} {d.frecuencia} por {d.duracion_dias} días. </span>
                                    {d.instrucciones_especificas && (
                                      <span className="text-slate-400 italic">[{d.instrucciones_especificas}]</span>
                                    )}
                                  </div>
                                ))}
                              </div>

                              {receta.indicaciones_generales && (
                                <p className="text-[11px] text-slate-500 italic mt-1">
                                  Indicaciones: {receta.indicaciones_generales}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}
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
