import { useEffect, useId, useRef, useState } from 'react';
import { MagnifyingGlass, CircleNotch, CheckCircle, X, User } from '@phosphor-icons/react';
import api, { extractErrorMessage } from '../../services/api';

export function PatientSearch({ patient, onSelect, disabled = false }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [revision, setRevision] = useState(0);
  const [response, setResponse] = useState({ query: '', revision: -1, results: [], hasMore: false, error: null });
  const container = useRef(null);
  const input = useRef(null);
  const optionRefs = useRef([]);
  const listId = useId();
  const hintId = useId();
  const term = query.trim();
  const eligible = !patient && term.length >= 2;
  const loading = eligible && (response.query !== term || response.revision !== revision);
  const results = eligible && !loading && !response.error ? response.results : [];
  const expanded = open && !patient;

  useEffect(() => {
    if (!eligible) return;
    const controller = new AbortController();
    // Esperar una pausa al escribir y cancelar búsquedas que ya no corresponden.
    const timer = setTimeout(async () => {
      try {
        const data = await api.buscarPacientes(term, controller.signal);
        if (!controller.signal.aborted) {
          setResponse({ query: term, revision, results: data.results, hasMore: data.has_more, error: null });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResponse({ query: term, revision, results: [], hasMore: false, error: extractErrorMessage(error) });
        }
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [eligible, term, revision]);

  useEffect(() => {
    function outside(event) {
      if (!container.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);

  useEffect(() => {
    if (expanded) optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, expanded]);

  function select(value) {
    onSelect(value);
    setQuery('');
    setOpen(false);
    setActiveIndex(0);
    input.current?.focus();
  }

  function keyboard(event) {
    if (event.key === 'Escape') { setOpen(false); event.stopPropagation(); return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); setOpen(true);
      if (results.length) {
        setActiveIndex((index) => !open ? 0 : (index + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
      }
    }
    if (event.key === 'Enter' && expanded) {
      event.preventDefault();
      if (results[activeIndex]) select(results[activeIndex]);
    }
  }

  return <div ref={container} className="relative">
    <div className="relative">
      <MagnifyingGlass size={19} className="pointer-events-none absolute left-3.5 top-3.5 text-slate-500" />
      <input ref={input} id="booking-patient" role="combobox" type="text"
        aria-autocomplete="list" aria-expanded={expanded} aria-controls={listId} aria-describedby={hintId}
        aria-activedescendant={expanded && results[activeIndex] ? `${listId}-${results[activeIndex].id}` : undefined}
        autoComplete="off" spellCheck={false} maxLength={100} disabled={disabled}
        placeholder="Buscar por nombre, apellido o DNI…"
        value={patient ? patient.nombre_completo : query}
        onFocus={() => setOpen(true)}
        onBlur={(event) => { if (!container.current?.contains(event.relatedTarget)) setOpen(false); }}
        onChange={(event) => {
          setQuery(event.target.value); setOpen(true); setActiveIndex(0);
          if (patient) onSelect(null);
        }}
        onKeyDown={keyboard}
        className="field pl-11 pr-11 disabled:opacity-60" />
      {loading ? <CircleNotch aria-label="Buscando pacientes" size={19} className="absolute right-3.5 top-3.5 animate-spin text-emerald-700" />
        : (patient || query) && <button type="button" aria-label="Limpiar paciente" disabled={disabled}
          onClick={() => { onSelect(null); setQuery(''); setOpen(true); input.current?.focus(); }}
          className="absolute right-1 top-1 icon-button"><X size={17} /></button>}
    </div>

    {patient && <div className="mt-2 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800" role="status">
      <CheckCircle size={19} weight="fill" className="mt-0.5 shrink-0" />
      <div className="min-w-0"><p className="font-semibold">Paciente seleccionado</p>
        <p className="text-xs mt-0.5">DNI: {patient.dni} · {patient.edad} años</p></div>
    </div>}

    <p id={hintId} className="mt-2 text-xs text-slate-500">
      {patient ? 'Puedes limpiar el campo para elegir otro paciente.' : 'Escribe al menos 2 caracteres y selecciona una coincidencia.'}
    </p>

    {expanded && <div className="absolute left-0 right-0 top-[48px] z-30 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
      <ul id={listId} role="listbox" aria-label="Pacientes encontrados" aria-busy={loading}
        className="max-h-64 overflow-y-auto overscroll-contain p-1">
        {results.map((item, index) => <li key={item.id} id={`${listId}-${item.id}`} role="option"
          ref={(node) => { optionRefs.current[index] = node; }} aria-selected={index === activeIndex}
          onMouseDown={(event) => event.preventDefault()} onClick={() => select(item)}
          className={`flex cursor-pointer items-start gap-3 rounded-lg px-3 py-3 text-sm ${index === activeIndex ? 'bg-emerald-50 text-emerald-900' : 'text-slate-800 hover:bg-slate-50'}`}>
          <User size={19} className="mt-0.5 shrink-0 text-slate-500" />
          <div className="min-w-0"><p className="font-semibold break-words">{item.nombre_completo}</p>
            <p className="mt-1 text-xs text-slate-600">DNI: {item.dni} · {item.edad} años</p></div>
        </li>)}
      </ul>
      <div role="status" aria-live="polite" className="px-4 pb-3 pt-2 text-sm text-slate-600">
        {!eligible ? 'Busca por nombre, apellido o DNI.' : loading ? 'Buscando pacientes…'
          : response.error ? <><p className="text-rose-700">{response.error}</p><button type="button" onClick={() => setRevision((value) => value + 1)} className="mt-2 font-semibold text-emerald-700 underline">Reintentar búsqueda</button></>
            : results.length === 0 ? 'No se encontraron pacientes. Revisa los datos o registra uno nuevo.'
              : response.hasMore ? 'Hay más coincidencias. Escribe más datos para precisar la búsqueda.'
                : `${results.length} ${results.length === 1 ? 'paciente encontrado' : 'pacientes encontrados'}.`}
      </div>
    </div>}
  </div>;
}
