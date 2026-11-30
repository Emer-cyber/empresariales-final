import { localDate } from '../utils/date';
import { ErrorState } from '../components/common/ErrorState';
import React, { useState, useEffect } from 'react';
import { EspecialidadPicker } from '../components/booking/EspecialidadPicker';
import { MedicoPicker } from '../components/booking/MedicoPicker';
import { TurnosGrid } from '../components/booking/TurnosGrid';
import { ResumenReserva } from '../components/booking/ResumenReserva';
import { PacienteModal } from '../components/patients/PacienteModal';
import { CalendarPlus } from '@phosphor-icons/react';
import api, { extractErrorMessage } from '../services/api';

export const AgendarCitaView = ({ onCitaCreada, onShowToast, initialPatientId = null }) => {
  // Estado levantado en el componente contenedor (Lifting State Up)
  const [especialidades, setEspecialidades] = useState([]);
  const [selectedEspecialidadId, setSelectedEspecialidadId] = useState(null);

  const [medicos, setMedicos] = useState([]);
  const [selectedMedicoId, setSelectedMedicoId] = useState(null);

  const [fecha, setFecha] = useState(() => {
    return localDate();
  });
  const [turnos, setTurnos] = useState([]);
  const [selectedHora, setSelectedHora] = useState(null);

  const [selectedPaciente, setSelectedPaciente] = useState(null);
  const selectedPacienteId = selectedPaciente?.id;

  const [motivo, setMotivo] = useState('');
  const [notasTriaje, setNotasTriaje] = useState('');

  // Estados visuales de carga y error (Feedback Visual 3 Estados)
  const [loadingEspecialidades, setLoadingEspecialidades] = useState(true);
  const [loadingMedicos, setLoadingMedicos] = useState(false);
  const [loadingTurnos, setLoadingTurnos] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [turnosError, setTurnosError] = useState(null);

  // Modal para registrar paciente en caliente
  const [isPacienteModalOpen, setIsPacienteModalOpen] = useState(false);

  // 1. Cargar especialidades; los pacientes se consultan solo al buscarlos.
  useEffect(() => {
    const initData = async () => {
      try {
        setLoadingEspecialidades(true);
        const espList = await api.getEspecialidades();
        setEspecialidades(espList);
        // Preseleccionar la primera especialidad para agilizar UX
        if (espList.length > 0) {
          setSelectedEspecialidadId(espList[0].id);
        }
      } catch (err) {
        onShowToast({ type: 'error', message: extractErrorMessage(err) });
      } finally {
        setLoadingEspecialidades(false);
      }
    };
    initData();
  }, [onShowToast]);

  // Conservar la selección al agendar desde el directorio de pacientes.
  useEffect(() => {
    if (!initialPatientId) return;
    let active = true;
    api.getPaciente(initialPatientId).then((patient) => { if (active) setSelectedPaciente(patient); })
      .catch((error) => { if (active) onShowToast({ type: 'error', message: extractErrorMessage(error) }); });
    return () => { active = false; };
  }, [initialPatientId, onShowToast]);

  // 2. Cuando cambia la especialidad, cargar médicos correspondientes
  useEffect(() => {
    if (!selectedEspecialidadId) return;

    let active = true;
    const fetchMedicos = async () => {
      try {
        setLoadingMedicos(true);
        const docs = await api.getMedicos(selectedEspecialidadId);
        if (!active) return;
        setMedicos(docs);
        if (docs.length > 0) {
          setSelectedMedicoId(docs[0].id);
        } else {
          setSelectedMedicoId(null);
          setTurnos([]);
          setSelectedHora(null);
        }
      } catch (err) {
        if (!active) return;
        onShowToast({ type: 'error', message: extractErrorMessage(err) });
      } finally {
        if (active) setLoadingMedicos(false);
      }
    };
    fetchMedicos();
    return () => { active = false; };
  }, [selectedEspecialidadId, onShowToast]);

  // 3. Cuando cambia el médico o la fecha, cargar turnos disponibles
  useEffect(() => {
    if (!selectedMedicoId || !fecha) return;

    let active = true;
    const fetchTurnos = async () => {
      try {
        setLoadingTurnos(true);
        setTurnosError(null);
        const res = await api.getTurnosDisponibles(selectedMedicoId, fecha);
        if (!active) return;
        setTurnos(res.turnos || []);
        setSelectedHora(null); // Resetear turno elegido
      } catch (err) {
        if (!active) return;
        setTurnosError(extractErrorMessage(err));
        setTurnos([]);
      } finally {
        if (active) setLoadingTurnos(false);
      }
    };
    fetchTurnos();
    return () => { active = false; };
  }, [selectedMedicoId, fecha]);

  // Callbacks para levantar estado desde componentes hijos
  const handleSelectEspecialidad = (espId) => {
    setSelectedEspecialidadId(espId);
    setSelectedMedicoId(null);
    setSelectedHora(null);
    setTurnos([]);
  };

  const handleSelectMedico = (medId) => {
    setSelectedMedicoId(medId);
    setSelectedHora(null);
    setTurnos([]);
  };

  const handleChangeFecha = (newFecha) => {
    setFecha(newFecha);
    setSelectedHora(null);
    setTurnos([]);
  };

  const handleSelectHora = (hora) => {
    setSelectedHora(hora);
  };

  const handlePacienteCreado = (mensaje, nuevoPaciente) => {
    setSelectedPaciente(nuevoPaciente);
    onShowToast({ type: 'success', message: mensaje });
  };

  // Enviar formulario al backend DRF
  const handleSubmitCita = async () => {
    if (isSubmitting || loadingTurnos || loadingMedicos || !selectedHora || !selectedPacienteId) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        paciente: selectedPacienteId,
        medico: selectedMedicoId,
        fecha: fecha,
        hora: selectedHora + ':00', // Formato HH:MM:SS
        motivo_consulta: motivo,
        notas_triaje: notasTriaje,
      };

      const nuevaCita = await api.crearCita(payload);
      onShowToast({
        type: 'success',
        message: `¡Cita Médica #${nuevaCita.id} agendada exitosamente para el ${fecha} a las ${selectedHora}!`,
      });

      // Limpiar campos
      setMotivo('');
      setNotasTriaje('');
      setSelectedHora(null);

      // Recargar turnos para que el recién elegido se muestre ocupado
      if (selectedMedicoId && fecha) {
        const res = await api.getTurnosDisponibles(selectedMedicoId, fecha);
        setTurnos(res.turnos || []);
      }

      if (onCitaCreada) onCitaCreada(nuevaCita);
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedEspObj = especialidades.find((e) => e.id === selectedEspecialidadId);
  const selectedMedObj = medicos.find((m) => m.id === selectedMedicoId);

  return (
    <div className="space-y-8 animate-in fade-in duration-150">
      {/* Header View */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <CalendarPlus size={24} className="text-emerald-600" weight="bold" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Agendar Nueva Cita Médica
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Flujo guiado de asignación clínica. Seleccione especialidad, profesional, fecha y paciente.
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm font-semibold px-3 py-1.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 w-fit">
          <span>✓ Validación en Servidor Activa</span>
        </div>
      </div>

      {/* Grid Principal: 2 Columnas (Pickers a la izquierda, Resumen a la derecha) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Columna Izquierda: Selectores con Lifting State Up */}
        <div className="lg:col-span-7 space-y-8">
          {/* Paso 1: Especialidad */}
          <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <EspecialidadPicker
              especialidades={especialidades}
              selectedId={selectedEspecialidadId}
              onSelect={handleSelectEspecialidad}
              loading={loadingEspecialidades}
            />
          </section>

          {/* Paso 2: Médico */}
          <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <MedicoPicker
              medicos={medicos}
              selectedId={selectedMedicoId}
              onSelect={handleSelectMedico}
              loading={loadingMedicos}
            />
          </section>

          {/* Paso 3: Turnos y Horarios */}
          <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            {turnosError && <ErrorState message={turnosError} />}
            <TurnosGrid
              fecha={fecha}
              onChangeFecha={handleChangeFecha}
              turnos={turnos}
              selectedHora={selectedHora}
              onSelectHora={handleSelectHora}
              loading={loadingTurnos}
            />
          </section>
        </div>

        {/* Columna Derecha: Resumen de Reserva y Confirmación */}
        <div className="lg:col-span-5 lg:sticky lg:top-28">
          <ResumenReserva
            selectedPaciente={selectedPaciente}
            onSelectPaciente={setSelectedPaciente}
            onNuevoPacienteClick={() => setIsPacienteModalOpen(true)}
            especialidad={selectedEspObj}
            medico={selectedMedObj}
            fecha={fecha}
            hora={selectedHora}
            motivo={motivo}
            onChangeMotivo={setMotivo}
            notasTriaje={notasTriaje}
            onChangeNotasTriaje={setNotasTriaje}
            onSubmit={handleSubmitCita}
            isSubmitting={isSubmitting}
            error={submitError}
          />
        </div>
      </div>

      {/* Modal para crear paciente si no existe */}
      {isPacienteModalOpen && <PacienteModal
        isOpen={isPacienteModalOpen}
        onClose={() => setIsPacienteModalOpen(false)}
        onSuccess={handlePacienteCreado}
      />}
    </div>
  );
};

export default AgendarCitaView;
