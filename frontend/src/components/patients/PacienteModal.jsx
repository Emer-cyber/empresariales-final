import React, { useEffect, useRef, useState } from 'react';
import { Modal } from '../common/Modal';
import { WarningCircle, MagnifyingGlass, CircleNotch, CheckCircle } from '@phosphor-icons/react';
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
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupMessage, setLookupMessage] = useState(null);
  const [existingPatient, setExistingPatient] = useState(null);
  const lookup = useRef(null);

  useEffect(() => {
    if (!isOpen) lookup.current?.abort();
    return () => lookup.current?.abort();
  }, [isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'dni') {
      lookup.current?.abort();
      setLookupMessage(null);
      setExistingPatient(null);
      setFormData((prev) => ({ ...prev, dni: value, nombres: '', apellidos: '' }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const consultDni = async () => {
    if (!/^[0-9]{8}$/.test(formData.dni) || isSubmitting || isLookingUp) return;
    const dni = formData.dni;
    const controller = new AbortController();
    lookup.current = controller;
    setIsLookingUp(true);
    setLookupMessage(null);
    setExistingPatient(null);
    setError(null);
    try {
      const result = await api.consultarDni(dni, controller.signal);
      if (controller.signal.aborted) return;
      setFormData((prev) => prev.dni === dni ? { ...prev, nombres: result.nombres, apellidos: result.apellidos } : prev);
      setExistingPatient(result.paciente || null);
      setLookupMessage({ ok: true, text: result.origen === 'medisync'
        ? 'Este paciente ya está registrado en MediSync. Puedes usar su ficha existente.'
        : 'Nombres y apellidos encontrados. Revisa los datos y completa la ficha antes de guardar.' });
    } catch (failure) {
      if (!controller.signal.aborted) setLookupMessage({ ok: false, text: extractErrorMessage(failure) });
    } finally {
      if (lookup.current === controller) setIsLookingUp(false);
    }
  };

  const close = () => {
    if (isSubmitting) return;
    lookup.current?.abort();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLookingUp || existingPatient) return;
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
      onClose={close}
      title="Registrar Nuevo Paciente"
      subtitle="Complete la ficha clínica y datos de filiación del paciente"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
            <WarningCircle size={18} weight="fill" className="shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="space-y-1">
            <label htmlFor="patient-dni" className="text-sm font-bold text-slate-700">DNI / Documento *</label>
            <input
              id="patient-dni"
              type="text"
              required
              maxLength={12}
              name="dni"
              inputMode="numeric"
              disabled={isSubmitting}
              value={formData.dni}
              onChange={handleChange}
              placeholder="8 dígitos"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm  font-mono"
            />
          </div>
          <button type="button" className="btn btn-primary shrink-0" disabled={isSubmitting || isLookingUp || !/^[0-9]{8}$/.test(formData.dni)} onClick={consultDni}>
            {isLookingUp ? <CircleNotch size={18} className="animate-spin" /> : <MagnifyingGlass size={18} />}
            {isLookingUp ? 'Consultando…' : 'Consultar DNI'}
          </button>
          </div>
          <p className="text-xs text-slate-600">Consulta nombres y apellidos con un DNI de 8 dígitos. También puedes completar los datos manualmente.</p>
          {lookupMessage && <div role="status" aria-live="polite" className={`flex gap-2 text-sm ${lookupMessage.ok ? 'text-emerald-900' : 'text-amber-900'}`}>
            {lookupMessage.ok ? <CheckCircle size={19} className="shrink-0" /> : <WarningCircle size={19} className="shrink-0" />}
            <p>{lookupMessage.text}</p>
          </div>}
          {existingPatient && <button type="button" className="btn btn-secondary" onClick={() => {
            onSuccess(`El paciente ${existingPatient.nombre_completo} ya está registrado. Se conservó su ficha existente.`, existingPatient);
            close();
          }}>Usar paciente registrado</button>}
        </div>

        <fieldset disabled={isSubmitting || isLookingUp || Boolean(existingPatient)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="patient-names" className="text-sm font-bold text-slate-700">Nombres *</label>
            <input
              id="patient-names"
              type="text"
              required
              name="nombres"
              maxLength={100}
              value={formData.nombres}
              onChange={handleChange}
              placeholder="Nombres completos"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm "
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="patient-surnames" className="text-sm font-bold text-slate-700">Apellidos *</label>
            <input
              id="patient-surnames"
              type="text"
              required
              name="apellidos"
              maxLength={100}
              value={formData.apellidos}
              onChange={handleChange}
              placeholder="Apellidos completos"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm "
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-sm font-bold text-slate-700">Fecha Nacimiento *</label>
            <input
              type="date"
              required
              name="fecha_nacimiento"
              value={formData.fecha_nacimiento}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm "
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-bold text-slate-700">Género</label>
            <select
              name="genero"
              value={formData.genero}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm "
            >
              <option value="M">Masculino</option>
              <option value="F">Femenino</option>
              <option value="O">Otro</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-bold text-slate-700">Grupo Sanguíneo</label>
            <select
              name="grupo_sanguineo"
              value={formData.grupo_sanguineo}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm  font-semibold"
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
            <label className="text-sm font-bold text-slate-700">Teléfono *</label>
            <input
              type="tel"
              required
              name="telefono"
              value={formData.telefono}
              onChange={handleChange}
              placeholder="ej. 958123456"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm "
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-bold text-slate-700">Correo Electrónico</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="ej. correo@dominio.com"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm "
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-bold text-slate-700">Dirección Residencial</label>
          <input
            type="text"
            name="direccion"
            value={formData.direccion}
            onChange={handleChange}
            placeholder="Calle, Número, Distrito, Ciudad"
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm "
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-bold text-slate-700">Alergias Conocidas</label>
          <input
            type="text"
            name="alergias"
            value={formData.alergias}
            onChange={handleChange}
            placeholder="ej. Penicilina, AINEs, Ninguna conocida..."
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm "
          />
        </div>
        </fieldset>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={close}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isLookingUp || Boolean(existingPatient)}
            className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer disabled:bg-slate-300"
          >
            {isSubmitting ? 'Registrando...' : 'Guardar Paciente'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default PacienteModal;
