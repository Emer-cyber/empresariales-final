import React from 'react';
import {
  CalendarCheck,
  Plus,
  WarningCircle,
  } from '@phosphor-icons/react';

export const ResumenReserva = ({
  pacientes = [],
  selectedPacienteId,
  onSelectPaciente,
  onNuevoPacienteClick,
  especialidad,
  medico,
  fecha,
  hora,
  motivo,
  onChangeMotivo,
  notasTriaje,
  onChangeNotasTriaje,
  onSubmit,
  isSubmitting = false,
  error = null,
}) => {
  const isReady = selectedPacienteId && medico && fecha && hora && motivo.trim();

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <CalendarCheck size={20} className="text-emerald-600" weight="bold" />
          <h3 className="text-base font-bold text-slate-800">4. Datos del Paciente y Confirmación</h3>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
          <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5 text-rose-500" />
          <div className="font-medium leading-relaxed">{error}</div>
        </div>
      )}

      {/* Selector de Paciente */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="booking-patient" className="text-sm font-bold text-slate-700">Seleccionar Paciente *</label>
          <button
            type="button"
            onClick={onNuevoPacienteClick}
            className="flex items-center gap-1 text-sm font-semibold text-emerald-600 hover:text-emerald-700 hover:underline cursor-pointer"
          >
            <Plus size={13} weight="bold" />
            <span>Registrar Nuevo Paciente</span>
          </button>
        </div>
        <select id="booking-patient"
          value={selectedPacienteId || ''}
          onChange={(e) => onSelectPaciente(e.target.value ? Number(e.target.value) : null)}
          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 "
        >
          <option value="">-- Elija un paciente de la lista --</option>
          {pacientes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre_completo} (DNI: {p.dni}) - {p.edad} años
            </option>
          ))}
        </select>
      </div>

      {/* Motivo de Consulta */}
      <div className="space-y-1.5">
        <label htmlFor="booking-reason" className="text-sm font-bold text-slate-700">Motivo de Consulta / Síntomas *</label>
        <textarea id="booking-reason"
          rows={2}
          value={motivo}
          onChange={(e) => onChangeMotivo(e.target.value)}
          placeholder="Describa brevemente el malestar o motivo de la visita médica..."
          className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500  resize-none"
        />
      </div>

      {/* Triaje Inicial Opcional */}
      <div className="space-y-1.5">
        <label htmlFor="booking-triage" className="text-sm font-bold text-slate-700">Notas de Triaje (Opcional)</label>
        <input id="booking-triage"
          type="text"
          value={notasTriaje}
          onChange={(e) => onChangeNotasTriaje(e.target.value)}
          placeholder="ej. Presión 120/80, Temp 36.8°C, Peso 68kg"
          className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 "
        />
      </div>

      {/* Resumen Box */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Resumen de la Cita
        </div>
        <div className="grid grid-cols-2 gap-2 text-slate-700">
          <div>
            <span className="text-slate-500 block">Especialidad:</span>
            <span className="font-semibold">{especialidad ? especialidad.nombre : 'Por seleccionar'}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Médico:</span>
            <span className="font-semibold">{medico ? medico.nombre_completo : 'Por seleccionar'}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Fecha:</span>
            <span className="font-semibold">{fecha || 'Por seleccionar'}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Turno:</span>
            <span className="font-semibold text-emerald-700">{hora || 'Por seleccionar'}</span>
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="button"
        disabled={!isReady || isSubmitting}
        onClick={onSubmit}
        className={`w-full py-3 rounded-xl text-sm font-bold text-white tracking-wide transition-all shadow-sm ${
          isReady && !isSubmitting
            ? 'bg-emerald-600 hover:bg-emerald-700 cursor-pointer shadow-emerald-600/20'
            : 'bg-slate-300 cursor-not-allowed'
        }`}
      >
        {isSubmitting ? 'Confirmando Reserva...' : 'Confirmar reserva'}
      </button>
    </div>
  );
};

export default ResumenReserva;
