import React, { useState, useEffect } from 'react';
import {
  Pill,
  Plus,
  MagnifyingGlass,
  WarningCircle,
  Package,
  CheckCircle,
} from '@phosphor-icons/react';
import { SkeletonLoader } from '../components/common/SkeletonLoader';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import api, { extractErrorMessage } from '../services/api';

export const MedicamentosView = ({ onShowToast }) => {
  const [medicamentos, setMedicamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // Modal para nuevo fármaco
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    codigo: '',
    nombre_generico: '',
    nombre_comercial: '',
    presentacion: '',
    laboratorio: '',
    stock_disponible: 100,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const fetchMedicamentos = async (query = '') => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getMedicamentos(query);
      setMedicamentos(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicamentos();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchMedicamentos(search);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError(null);

    try {
      const nuevo = await api.crearMedicamento(formData);
      onShowToast({
        type: 'success',
        message: `Fármaco ${nuevo.nombre_generico} registrado exitosamente.`,
      });
      setIsModalOpen(false);
      setFormData({
        codigo: '',
        nombre_generico: '',
        nombre_comercial: '',
        presentacion: '',
        laboratorio: '',
        stock_disponible: 100,
      });
      fetchMedicamentos();
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Pill size={24} className="text-emerald-600" weight="bold" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Farmacia e Inventario de Medicamentos
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Catálogo de fármacos disponibles para prescripción clínica en recetas médicas.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer w-fit"
        >
          <Plus size={16} weight="bold" />
          <span>Nuevo Medicamento</span>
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
              placeholder="Buscar por código, genérico o comercial..."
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
          Total: <strong className="text-slate-900">{medicamentos.length}</strong> fármacos registrados
        </span>
      </div>

      {/* Tabla de Medicamentos */}
      {loading ? (
        <SkeletonLoader type="table" count={5} />
      ) : medicamentos.length === 0 ? (
        <EmptyState
          title="No se encontraron medicamentos"
          description="Inicie el registro de insumos farmacéuticos en la clínica."
          actionLabel="Registrar Fármaco"
          onAction={() => setIsModalOpen(true)}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold text-[11px]">
                <tr>
                  <th className="py-3.5 px-6">Código</th>
                  <th className="py-3.5 px-6">Fármaco (Genérico / Comercial)</th>
                  <th className="py-3.5 px-6">Presentación</th>
                  <th className="py-3.5 px-6">Laboratorio</th>
                  <th className="py-3.5 px-6 text-right">Stock Disponible</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medicamentos.map((m) => {
                  let stockColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                  if (m.stock_disponible <= 10) {
                    stockColor = 'bg-rose-50 text-rose-700 border-rose-200';
                  } else if (m.stock_disponible <= 30) {
                    stockColor = 'bg-amber-50 text-amber-700 border-amber-200';
                  }

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-mono font-bold text-slate-600">
                        {m.codigo}
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900">{m.nombre_generico}</div>
                        {m.nombre_comercial && (
                          <div className="text-[11px] text-slate-400">
                            Comercial: {m.nombre_comercial}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-6 text-slate-600 font-medium">{m.presentacion}</td>
                      <td className="py-4 px-6 text-slate-500">{m.laboratorio || 'N/A'}</td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${stockColor}`}>
                          <Package size={14} />
                          {m.stock_disponible} unidades
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Registrar Medicamento */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Registrar Nuevo Medicamento"
        subtitle="Agregue un nuevo producto al vademécum de la clínica"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <WarningCircle size={16} weight="fill" className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Código de Fármaco *</label>
            <input
              type="text"
              required
              placeholder="ej. MED-010"
              value={formData.codigo}
              onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white font-mono uppercase"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Nombre Genérico *</label>
            <input
              type="text"
              required
              placeholder="ej. Azitromicina"
              value={formData.nombre_generico}
              onChange={(e) => setFormData({ ...formData, nombre_generico: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Nombre Comercial</label>
            <input
              type="text"
              placeholder="ej. Zitromax"
              value={formData.nombre_comercial}
              onChange={(e) => setFormData({ ...formData, nombre_comercial: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Presentación *</label>
              <input
                type="text"
                required
                placeholder="Tabletas 500mg"
                value={formData.presentacion}
                onChange={(e) => setFormData({ ...formData, presentacion: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Stock Inicial *</label>
              <input
                type="number"
                min={0}
                required
                value={formData.stock_disponible}
                onChange={(e) => setFormData({ ...formData, stock_disponible: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Laboratorio</label>
            <input
              type="text"
              placeholder="ej. Pfizer, Medifarma, Portugal"
              value={formData.laboratorio}
              onChange={(e) => setFormData({ ...formData, laboratorio: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer disabled:bg-slate-300"
            >
              {isSubmitting ? 'Guardando...' : 'Guardar Fármaco'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MedicamentosView;
