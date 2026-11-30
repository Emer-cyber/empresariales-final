import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Plus, Trash, Pill, WarningCircle, CheckCircle } from '@phosphor-icons/react';
import api, { extractErrorMessage } from '../../services/api';

export const AtencionModal = ({
  isOpen,
  onClose,
  cita,
  onSuccess,
}) => {
  const [diagnostico, setDiagnostico] = useState('');
  const [sintomas, setSintomas] = useState('');
  const [planTratamiento, setPlanTratamiento] = useState('');
  const [indicacionesReceta, setIndicacionesReceta] = useState('');
  
  // Lista dinámica de medicamentos prescritos
  const [medicamentosDisponibles, setMedicamentosDisponibles] = useState([]);
  const [itemsReceta, setItemsReceta] = useState([]);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setDiagnostico('');
      setSintomas(cita?.motivo_consulta || '');
      setPlanTratamiento('');
      setIndicacionesReceta('');
      setItemsReceta([]);
      setError(null);

      // Cargar catálogo de medicamentos
      api.getMedicamentos().then(setMedicamentosDisponibles).catch(console.error);
    }
  }, [isOpen, cita]);

  const handleAddItem = () => {
    if (medicamentosDisponibles.length === 0) return;
    setItemsReceta([
      ...itemsReceta,
      {
        medicamento_id: medicamentosDisponibles[0].id,
        dosis: '1 tableta',
        frecuencia: 'Cada 8 horas',
        duracion_dias: 5,
        instrucciones_especificas: 'Con alimentos',
      },
    ]);
  };

  const handleUpdateItem = (index, field, value) => {
    const updated = [...itemsReceta];
    updated[index][field] = value;
    setItemsReceta(updated);
  };

  const handleRemoveItem = (index) => {
    setItemsReceta(itemsReceta.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!diagnostico.trim() || !planTratamiento.trim()) {
      setError('El Diagnóstico Clínico y el Plan de Tratamiento son obligatorios.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        diagnostico,
        sintomas_encontrados: sintomas,
        plan_tratamiento: planTratamiento,
        indicaciones_receta: indicacionesReceta,
        medicamentos: itemsReceta,
      };

      await api.registrarAtencion(cita.id, payload);
      onSuccess(`Atención clínica registrada exitosamente para ${cita.paciente_detalle?.nombre_completo}`);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!cita) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Consulta Clínica - Cita #${cita.id}`}
      subtitle={`Paciente: ${cita.paciente_detalle?.nombre_completo} | Dr(a). ${cita.medico_detalle?.nombre_completo}`}
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <WarningCircle size={18} weight="fill" className="shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Datos Clínicos de la Atención */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Diagnóstico Clínico (CIE-10 o Detalle) *
            </label>
            <input
              type="text"
              required
              value={diagnostico}
              onChange={(e) => setDiagnostico(e.target.value)}
              placeholder="ej. Faringoamigdalitis aguda (J03.9) / Hipertensión esencial (I10)"
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-medium"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Examen Físico / Síntomas Encontrados
              </label>
              <textarea
                rows={3}
                value={sintomas}
                onChange={(e) => setSintomas(e.target.value)}
                placeholder="Hallazgos en triaje, auscultación, signos observados..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Plan de Tratamiento / Recomendaciones *
              </label>
              <textarea
                rows={3}
                required
                value={planTratamiento}
                onChange={(e) => setPlanTratamiento(e.target.value)}
                placeholder="Medidas higiénico-dietéticas, reposo, terapias recomendadas..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white resize-none"
              />
            </div>
          </div>
        </div>

        {/* Sección de Prescripción Farmacológica (Receta Médica) */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Pill size={18} className="text-emerald-600" weight="bold" />
              <h4 className="text-sm font-bold text-slate-800">Prescripción de Receta Médica</h4>
            </div>
            <button
              type="button"
              onClick={handleAddItem}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors cursor-pointer"
            >
              <Plus size={14} weight="bold" />
              <span>Agregar Medicamento</span>
            </button>
          </div>

          {itemsReceta.length === 0 ? (
            <div className="p-4 text-center rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
              No se han agregado fármacos a la receta. Pulse "+ Agregar Medicamento" si desea emitir una prescripción.
            </div>
          ) : (
            <div className="space-y-2.5">
              {itemsReceta.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
                >
                  <div className="md:col-span-4">
                    <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Medicamento</label>
                    <select
                      value={item.medicamento_id}
                      onChange={(e) => handleUpdateItem(idx, 'medicamento_id', Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-800"
                    >
                      {medicamentosDisponibles.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nombre_generico} - {m.presentacion}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Dosis</label>
                    <input
                      type="text"
                      value={item.dosis}
                      onChange={(e) => handleUpdateItem(idx, 'dosis', e.target.value)}
                      placeholder="1 tableta"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Frecuencia</label>
                    <input
                      type="text"
                      value={item.frecuencia}
                      onChange={(e) => handleUpdateItem(idx, 'frecuencia', e.target.value)}
                      placeholder="C/ 8 horas"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                    />
                  </div>

                  <div className="md:col-span-1">
                    <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Días</label>
                    <input
                      type="number"
                      min={1}
                      value={item.duracion_dias}
                      onChange={(e) => handleUpdateItem(idx, 'duracion_dias', Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Indicación</label>
                    <input
                      type="text"
                      value={item.instrucciones_especificas}
                      onChange={(e) => handleUpdateItem(idx, 'instrucciones_especificas', e.target.value)}
                      placeholder="Con alimentos"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                    />
                  </div>

                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Eliminar medicamento"
                    >
                      <Trash size={16} />
                    </button>
                  </div>
                </div>
              ))}

              <div className="space-y-1.5 mt-2">
                <label className="text-xs font-bold text-slate-700">
                  Indicaciones Generales de la Receta
                </label>
                <input
                  type="text"
                  value={indicacionesReceta}
                  onChange={(e) => setIndicacionesReceta(e.target.value)}
                  placeholder="ej. Ingerir abundante líquido y evitar exposición solar..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 bg-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer disabled:bg-slate-300"
          >
            {isSubmitting ? 'Guardando Atención...' : 'Finalizar Consulta y Emitir Receta'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default AtencionModal;
