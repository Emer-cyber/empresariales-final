import React, { useEffect, useState } from 'react';
import {
  CalendarCheck,
  HourglassMedium,
  UsersThree,
  FirstAidKit,
  CheckCircle,
  Clock,
  ArrowRight,
  Plus,
  Stethoscope,
  WarningCircle,
} from '@phosphor-icons/react';
import { BadgeStatus } from '../components/common/BadgeStatus';
import { SkeletonLoader } from '../components/common/SkeletonLoader';
import api, { extractErrorMessage } from '../services/api';

export const DashboardView = ({ onNavigate, onShowToast }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getDashboardStats();
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200"></div>
          ))}
        </div>
        <SkeletonLoader type="table" count={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-rose-200 space-y-3">
        <WarningCircle size={36} className="text-rose-500 mx-auto" weight="fill" />
        <h3 className="text-base font-bold text-slate-800">Error al cargar estadísticas</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">{error}</p>
        <button
          onClick={fetchStats}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
        >
          Reintentar Conexión
        </button>
      </div>
    );
  }

  const { metricas, distribucion_especialidades, ultimas_citas } = data;

  const cards = [
    {
      title: 'Citas Para Hoy',
      value: metricas.citas_hoy,
      subtext: 'Turnos agendados en la fecha',
      icon: CalendarCheck,
      color: 'text-emerald-700 bg-emerald-50 border-emerald-100',
    },
    {
      title: 'Citas Pendientes',
      value: metricas.citas_pendientes,
      subtext: 'Por confirmar o triaje',
      icon: HourglassMedium,
      color: 'text-amber-700 bg-amber-50 border-amber-100',
    },
    {
      title: 'Pacientes Registrados',
      value: metricas.total_pacientes,
      subtext: 'Fichas clínicas activas',
      icon: UsersThree,
      color: 'text-sky-700 bg-sky-50 border-sky-100',
    },
    {
      title: 'Médicos Activos',
      value: metricas.total_medicos,
      subtext: 'Profesionales disponibles',
      icon: Stethoscope,
      color: 'text-indigo-700 bg-indigo-50 border-indigo-100',
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-150">
      {/* Saludo y CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Panel de Control Clínico
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Resumen en tiempo real de operaciones, consultas y métricas de MediSync.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('agendar')}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Plus size={16} weight="bold" />
            <span>Agendar Cita</span>
          </button>
          <button
            onClick={() => onNavigate('citas')}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-medium transition-colors cursor-pointer"
          >
            <span>Ver Agenda</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Tarjetas Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-start justify-between"
            >
              <div>
                <span className="text-xs font-bold text-slate-500 block uppercase tracking-wider">
                  {card.title}
                </span>
                <span className="text-3xl font-extrabold text-slate-900 mt-1 block">
                  {card.value}
                </span>
                <span className="text-[11px] text-slate-400 mt-1 block">{card.subtext}</span>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center border ${card.color}`}>
                <Icon size={22} weight="bold" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Grid Central: Últimas Citas (col 8) y Distribución (col 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Tabla Últimas Citas */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Últimas Citas Registradas</h3>
              <p className="text-xs text-slate-400">Actividad reciente en recepción y agendamiento</p>
            </div>
            <button
              onClick={() => onNavigate('citas')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
            >
              <span>Ver todas</span>
              <ArrowRight size={13} weight="bold" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {ultimas_citas.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No hay citas recientes registradas.
              </div>
            ) : (
              ultimas_citas.map((cita) => (
                <div
                  key={cita.id}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-700">
                      #{cita.id}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">
                        {cita.paciente_detalle?.nombre_completo}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {cita.medico_detalle?.nombre_completo} • {cita.medico_detalle?.especialidad_nombre}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Clock size={13} />
                      {cita.fecha} {cita.hora.substring(0, 5)}
                    </span>
                    <BadgeStatus estado={cita.estado} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Distribución por Especialidad */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Demanda por Especialidad</h3>
            <p className="text-xs text-slate-400">Total de citas históricas por área</p>
          </div>

          <div className="space-y-3 pt-2">
            {distribucion_especialidades.map((item, i) => {
              const maxCitas = Math.max(...distribucion_especialidades.map((d) => d.total_citas), 1);
              const percentage = Math.round((item.total_citas / maxCitas) * 100);

              return (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{item.nombre}</span>
                    <span className="text-slate-500 font-mono text-[11px]">
                      {item.total_citas} citas
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(percentage, 8)}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
