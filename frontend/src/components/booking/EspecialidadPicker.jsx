import React from 'react';
import {
  Stethoscope,
  Heartbeat,
  Baby,
  ShieldCheck,
  Pulse,
  Brain,
  CaretRight,
} from '@phosphor-icons/react';

export const EspecialidadPicker = ({
  especialidades = [],
  selectedId,
  onSelect,
  loading = false,
}) => {
  const iconMap = {
    Stethoscope: Stethoscope,
    HeartPulse: Heartbeat,
    Heartbeat: Heartbeat,
    Baby: Baby,
    ShieldCheck: ShieldCheck,
    Activity: Pulse,
    Pulse: Pulse,
    Brain: Brain,
  };

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-24 bg-slate-200 rounded-xl"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-bold text-slate-800">
          1. Seleccione la Especialidad Médica
        </label>
        {selectedId && (
          <span className="text-xs font-semibold text-emerald-600">✓ Seleccionado</span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {especialidades.map((esp) => {
          const Icon = iconMap[esp.icono] || Stethoscope;
          const isSelected = selectedId === esp.id;

          return (
            <button
              key={esp.id}
              type="button"
              onClick={() => onSelect(esp.id)}
              className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3.5 group cursor-pointer ${
                isSelected
                  ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-600/20 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200'
                }`}
              >
                <Icon size={22} weight={isSelected ? 'bold' : 'regular'} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-800 truncate">{esp.nombre}</h4>
                  <CaretRight
                    size={14}
                    className={`transition-transform ${
                      isSelected ? 'text-emerald-600 translate-x-0.5' : 'text-slate-300'
                    }`}
                  />
                </div>
                <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{esp.descripcion}</p>
                <div className="mt-2 text-[11px] font-medium text-slate-400">
                  {esp.total_medicos} {esp.total_medicos === 1 ? 'médico disponible' : 'médicos disponibles'}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default EspecialidadPicker;
