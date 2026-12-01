import { localDate } from '../../utils/date';
import React from 'react';
import { Calendar, Clock, Check } from '@phosphor-icons/react';

export const TurnosGrid = ({
  fecha,
  onChangeFecha,
  turnos = [],
  selectedHora,
  onSelectHora,
  loading = false,
  title = '3. Seleccione Fecha y Turno de Atención',
  description = 'Los turnos en verde están disponibles para reserva inmediata.',
}) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <label className="text-sm font-bold text-slate-800">
            {title}
          </label>
          <p className="text-sm text-slate-500">
            {description}
          </p>
        </div>

        {/* Selector de Fecha */}
        <div className="flex items-center gap-2">
          <button type="button" className="text-xs font-semibold text-emerald-800 underline underline-offset-4" onClick={() => {
            const next = new Date(`${localDate()}T12:00:00Z`); next.setUTCDate(next.getUTCDate() + 1);
            onChangeFecha(next.toISOString().slice(0, 10));
          }}>Mañana</button>
          <Calendar size={18} className="text-slate-500" />
          <input
            type="date"
            aria-label="Fecha de la cita"
            value={fecha}
            min={localDate()}
            onChange={(e) => onChangeFecha(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
        <div className="p-4 text-center bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-500">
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
                  className="px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-500 text-sm font-medium text-center line-through cursor-not-allowed select-none"
                  title="Turno ocupado o no disponible"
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
                aria-pressed={isSelected}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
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
