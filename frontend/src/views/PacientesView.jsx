import React, { useState, useEffect } from 'react';
import {
  UsersThree,
  Plus,
  MagnifyingGlass,
  FileText,
  CalendarPlus,
  Phone,
  EnvelopeSimple,
  ShieldWarning,
  IdentificationCard,
} from '@phosphor-icons/react';
import { SkeletonLoader } from '../components/common/SkeletonLoader';
import { EmptyState } from '../components/common/EmptyState';
import { PacienteModal } from '../components/patients/PacienteModal';
import { HistorialDrawer } from '../components/patients/HistorialDrawer';
import api, { extractErrorMessage } from '../services/api';

export const PacientesView = ({ onNavigate, onShowToast }) => {
  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // Modales
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedHistorialId, setSelectedHistorialId] = useState(null);

  const fetchPacientes = async (searchVal = '') => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getPacientes(searchVal);
      setPacientes(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPacientes();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchPacientes(search);
  };

  const handlePacienteCreado = (msg, nuevo) => {
    onShowToast({ type: 'success', message: msg });
    fetchPacientes();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <UsersThree size={24} className="text-emerald-600" weight="bold" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Directorio de Pacientes
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Fichas clínicas maestras, historial de atenciones y prescripciones médicas.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer w-fit"
        >
          <Plus size={16} weight="bold" />
          <span>Registrar Paciente</span>
        </button>
      </div>

      {/* Buscador */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-4">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-md flex items-center gap-2">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por DNI, Nombres, Apellidos o Teléfono..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            Buscar
          </button>
        </form>

        <span className="text-xs font-medium text-slate-500 hidden sm:block">
          Total: <strong className="text-slate-900">{pacientes.length}</strong> pacientes
        </span>
      </div>

      {/* Grid de Tarjetas de Pacientes */}
      {loading ? (
        <SkeletonLoader type="cards" count={6} />
      ) : pacientes.length === 0 ? (
        <EmptyState
          title="No se encontraron pacientes"
          description="Registre al primer paciente para iniciar su expediente clínico."
          actionLabel="Registrar Nuevo Paciente"
          onAction={() => setIsModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pacientes.map((p) => (
            <div
              key={p.id}
              className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{p.nombre_completo}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 font-bold">
                        DNI {p.dni}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-600">{p.edad} años</span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                        {p.grupo_sanguineo}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-slate-400" />
                    <span>{p.telefono}</span>
                  </div>
                  {p.email && (
                    <div className="flex items-center gap-2 truncate">
                      <EnvelopeSimple size={14} className="text-slate-400" />
                      <span className="truncate">{p.email}</span>
                    </div>
                  )}
                  {p.alergias && p.alergias !== 'Ninguna conocida' && (
                    <div className="flex items-center gap-1.5 text-rose-700 bg-rose-50 px-2 py-1 rounded-lg mt-2">
                      <ShieldWarning size={14} className="shrink-0" />
                      <span className="truncate font-medium">Alergias: {p.alergias}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => setSelectedHistorialId(p.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
                >
                  <FileText size={15} />
                  <span>Historial Clínico</span>
                </button>
                <button
                  onClick={() => onNavigate('agendar')}
                  className="p-2 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl border border-emerald-200 transition-colors cursor-pointer"
                  title="Agendar cita para este paciente"
                >
                  <CalendarPlus size={16} weight="bold" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Registrar Paciente */}
      <PacienteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handlePacienteCreado}
      />

      {/* Drawer / Modal Historial Clínico */}
      <HistorialDrawer
        isOpen={!!selectedHistorialId}
        onClose={() => setSelectedHistorialId(null)}
        pacienteId={selectedHistorialId}
      />
    </div>
  );
};

export default PacientesView;
