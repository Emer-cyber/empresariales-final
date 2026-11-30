import React from 'react';
import { UserCircleCheck, Clock, IdentificationCard, Phone } from '@phosphor-icons/react';

export const MedicoPicker = ({
  medicos = [],
  selectedId,
  onSelect,
  loading = false,
}) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 bg-slate-200 rounded-xl"></div>
        ))}
      </div>
    );
  }

  if (medicos.length === 0) {
    return (
      <div className="p-6 text-center bg-slate-50 border border-dashed border-slate-300 rounded-xl text-sm text-slate-500">
        No hay médicos registrados para la especialidad seleccionada.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-bold text-slate-800">
          2. Seleccione al Profesional Médico
        </label>
        {selectedId && (
          <span className="text-xs font-semibold text-emerald-600">✓ Médico asignado</span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {medicos.map((med) => {
          const isSelected = selectedId === med.id;

          return (
            <button
              key={med.id}
              type="button"
              onClick={() => onSelect(med.id)}
              className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                isSelected
                  ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-600/20 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                      <UserCircleCheck size={20} weight={isSelected ? 'fill' : 'regular'} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{med.nombre_completo}</h4>
                      <p className="text-xs font-medium text-emerald-700">{med.especialidad_nombre}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                    {med.numero_colegiatura}
                  </span>
                </div>

                {med.biografia && (
                  <p className="mt-2.5 text-xs text-slate-600 line-clamp-2">{med.biografia}</p>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center gap-1">
                  <Clock size={13} />
                  {med.horario_inicio.substring(0, 5)} - {med.horario_fin.substring(0, 5)}
                </span>
                <span className="flex items-center gap-1">
                  <Phone size={13} />
                  {med.telefono}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MedicoPicker;
