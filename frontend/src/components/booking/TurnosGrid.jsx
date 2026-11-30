import React from 'react';
import { Calendar, Clock, Check } from '@phosphor-icons/react';

export const TurnosGrid = ({
  fecha,
  onChangeFecha,
  turnos = [],
  selectedHora,
  onSelectHora,
  loading = false,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <label className="text-sm font-bold text-slate-800">
            3. Seleccione Fecha y Turno de Atención
          </label>
          <p className="text-xs text-slate-500">
            Los turnos en verde están disponibles para reserva inmediata.
          </p>
        </div>

        {/* Selector de Fecha */}
        <div className="flex items-center gap-2">
          <Calendar size={18} className="text-slate-500" />
          <input
            type="date"
            value={fecha}
            min={new Date().toISOString().split('T')[0]}
            onChange={(e) => onChangeFecha(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 animate-pulse">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-10 bg-slate-200 rounded-lg"></div>
          ))}
        </div>
      ) : turnos.length === 0 ? (
        <div className="p-4 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
          No hay turnos configurados para este día. Por favor elija otra fecha.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {turnos.map((t) => {
            const isSelected = selectedHora === t.hora;
            const isAvailable = t.disponible;

            if (!isAvailable) {
              return (
                <div
                  key={t.hora}
                  className="px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-400 text-xs font-medium text-center line-through cursor-not-allowed select-none"
                  title="Turno ya reservado"
                >
                  {t.hora}
                </div>
              );
            }

            return (
              <button
                key={t.hora}
                type="button"
                onClick={() => onSelectHora(t.hora)}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-600 text-white ring-2 ring-emerald-600/30 shadow-xs'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300'
                }`}
              >
                <Clock size={14} weight={isSelected ? 'bold' : 'regular'} />
                <span>{t.hora}</span>
                {isSelected && <Check size={14} weight="bold" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TurnosGrid;
