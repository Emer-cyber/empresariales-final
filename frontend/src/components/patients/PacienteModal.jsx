import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { WarningCircle } from '@phosphor-icons/react';
import api, { extractErrorMessage } from '../../services/api';

export const PacienteModal = ({ isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    dni: '',
    nombres: '',
    apellidos: '',
    fecha_nacimiento: '',
    genero: 'M',
    telefono: '',
    email: '',
    direccion: '',
    grupo_sanguineo: 'O+',
    alergias: 'Ninguna conocida',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.dni.trim().length < 8) {
      setError('El DNI o documento debe tener al menos 8 caracteres.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const nuevoPaciente = await api.crearPaciente(formData);
      onSuccess(`Paciente ${nuevoPaciente.nombre_completo} registrado exitosamente.`, nuevoPaciente);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Registrar Nuevo Paciente"
      subtitle="Complete la ficha clínica y datos de filiación del paciente"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <WarningCircle size={18} weight="fill" className="shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">DNI / Documento *</label>
            <input
              type="text"
              required
              maxLength={12}
              name="dni"
              value={formData.dni}
              onChange={handleChange}
              placeholder="8 dígitos"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Nombres *</label>
            <input
              type="text"
              required
              name="nombres"
              value={formData.nombres}
              onChange={handleChange}
              placeholder="Nombres completos"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Apellidos *</label>
            <input
              type="text"
              required
              name="apellidos"
              value={formData.apellidos}
              onChange={handleChange}
              placeholder="Apellidos completos"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Fecha Nacimiento *</label>
            <input
              type="date"
              required
              name="fecha_nacimiento"
              value={formData.fecha_nacimiento}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Género</label>
            <select
              name="genero"
              value={formData.genero}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
            >
              <option value="M">Masculino</option>
              <option value="F">Femenino</option>
              <option value="O">Otro</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Grupo Sanguíneo</label>
            <select
              name="grupo_sanguineo"
              value={formData.grupo_sanguineo}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white font-semibold"
            >
              <option value="O+">O Positivo (O+)</option>
              <option value="O-">O Negativo (O-)</option>
              <option value="A+">A Positivo (A+)</option>
              <option value="A-">A Negativo (A-)</option>
              <option value="B+">B Positivo (B+)</option>
              <option value="B-">B Negativo (B-)</option>
              <option value="AB+">AB Positivo (AB+)</option>
              <option value="AB-">AB Negativo (AB-)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Teléfono *</label>
            <input
              type="tel"
              required
              name="telefono"
              value={formData.telefono}
              onChange={handleChange}
              placeholder="ej. 958123456"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Correo Electrónico</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="ej. correo@dominio.com"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700">Dirección Residencial</label>
          <input
            type="text"
            name="direccion"
            value={formData.direccion}
            onChange={handleChange}
            placeholder="Calle, Número, Distrito, Ciudad"
            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700">Alergias Conocidas</label>
          <input
            type="text"
            name="alergias"
            value={formData.alergias}
            onChange={handleChange}
            placeholder="ej. Penicilina, AINEs, Ninguna conocida..."
            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs bg-white"
          />
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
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
            {isSubmitting ? 'Registrando...' : 'Guardar Paciente'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default PacienteModal;
