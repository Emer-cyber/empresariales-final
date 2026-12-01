import { useState, useCallback, useEffect, useRef } from 'react';
import { Pill, Plus, MagnifyingGlass, Package, PencilSimple, SquaresFour, List, UploadSimple, X } from '@phosphor-icons/react';
import { useApiResource } from '../hooks/useApiResource';
import { ErrorState } from '../components/common/ErrorState';
import { SkeletonLoader } from '../components/common/SkeletonLoader';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { MedicineImage } from '../components/common/MedicineImage';
import api, { extractErrorMessage } from '../services/api';

const blank = () => ({ codigo: '', nombre_generico: '', nombre_comercial: '', presentacion: '', laboratorio: '', stock_disponible: 100 });
export function MedicamentosView({ onShowToast, currentRole }) {
  const canManage = ['ADMIN', 'FARMACIA'].includes(currentRole);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [layout, setLayout] = useState('cards');
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const imageInput = useRef(null);
  const [formError, setFormError] = useState(null);
  const loader = useCallback(() => api.getMedicamentos(query), [query]);
  const { data: medicines, loading, error, reload } = useApiResource(loader, []);
  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview); };
  }, [preview]);
  function edit(item = null) {
    setEditing(item); setForm(item ? Object.fromEntries(Object.keys(blank()).map((key) => [key, item[key]])) : blank());
    setFile(null); setPreview(null); setRemoveImage(false); setFormError(null); setOpen(true);
  }
  function chooseFile(event) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(selected.type) || selected.size > 3 * 1024 * 1024) {
      setFormError('Selecciona una imagen JPG, PNG o WebP de hasta 3 MB.'); event.target.value = ''; return;
    }
    setFile(selected); setPreview(URL.createObjectURL(selected)); setRemoveImage(false); setFormError(null);
  }
  async function save(event) {
    event.preventDefault(); if (saving.current) return;
    saving.current = true; setBusy(true); setFormError(null);
    let payload = { ...form };
    if (file) { payload = new FormData(); Object.entries(form).forEach(([key, value]) => payload.append(key, value)); payload.append('imagen', file); }
    else if (removeImage) payload.imagen = null;
    try {
      if (editing) await api.editarMedicamento(editing.id, payload);
      else await api.crearMedicamento(payload);
      setOpen(false); setFile(null); setPreview(null); reload();
      onShowToast({ type: 'success', message: editing ? 'Medicamento actualizado.' : 'Medicamento registrado.' });
    } catch (failure) { setFormError(extractErrorMessage(failure)); }
    finally { saving.current = false; setBusy(false); }
  }
  const stock = (m) => <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${m.stock_disponible <= 10 ? 'bg-rose-50 text-rose-800 border-rose-200' : m.stock_disponible <= 30 ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-emerald-50 text-emerald-800 border-emerald-200'}`}><Package size={14} />{m.stock_disponible} unidades</span>;
  return <div className="space-y-6 page-enter">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
      <div><div className="flex items-center gap-2"><Pill size={26} className="text-emerald-700" /><h1 className="text-2xl font-bold tracking-tight">Farmacia e inventario</h1></div><p className="mt-2 text-sm text-slate-500">Medicamentos y presentaciones disponibles para la atención clínica.</p></div>
      {canManage && <button className="btn btn-primary" onClick={() => edit()}><Plus size={18} />Nuevo medicamento</button>}
    </div>
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4">
      <form className="flex flex-1 gap-2 min-w-0" onSubmit={(e) => { e.preventDefault(); setQuery(search); reload(); }}>
        <div className="relative flex-1"><MagnifyingGlass className="absolute left-3 top-3.5 text-slate-500" size={18} /><input aria-label="Buscar medicamentos" className="field pl-10" placeholder="Código, nombre genérico o comercial" value={search} onChange={(e) => setSearch(e.target.value)} /></div><button className="btn btn-secondary">Buscar</button>
      </form><span className="text-sm text-slate-500">{medicines.length} medicamentos</span>
      <div className="flex gap-1" aria-label="Vista del catálogo"><button className="icon-button" aria-label="Ver tarjetas" aria-pressed={layout === 'cards'} onClick={() => setLayout('cards')}><SquaresFour size={22} /></button><button className="icon-button" aria-label="Ver lista" aria-pressed={layout === 'list'} onClick={() => setLayout('list')}><List size={22} /></button></div>
    </div>
    {loading ? <SkeletonLoader type="table" count={5} /> : error ? <ErrorState message={error} onRetry={reload} /> : !medicines.length ? <EmptyState title="No se encontraron medicamentos" description="Prueba con otro nombre o código." /> : layout === 'cards' ?
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">{medicines.map((m) => <article key={m.id} className="medicine-card">
        <MedicineImage src={m.imagen_url} name={m.nombre_generico} large />
        <div className="p-5 space-y-3"><div className="flex items-start justify-between gap-2"><span className="text-xs text-slate-500 font-mono">{m.codigo}</span>{canManage && <button className="text-emerald-800 text-sm font-semibold flex items-center gap-1" aria-label={`Editar ${m.nombre_generico}`} onClick={() => edit(m)}><PencilSimple size={16} />Editar</button>}</div>
          <div><h2 className="font-bold text-lg text-slate-900">{m.nombre_generico}</h2><p className="text-sm text-slate-500 mt-1">{m.nombre_comercial || 'Denominación genérica'}</p></div>
          <p className="text-sm text-slate-700">{m.presentacion}</p><p className="text-xs text-slate-500">{m.laboratorio || 'Laboratorio no especificado'}</p><div className="pt-3 border-t border-slate-100">{stock(m)}</div>
        </div></article>)}</div> :
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white"><table className="responsive-table w-full text-sm text-left"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-4">Medicamento</th><th className="p-4">Presentación</th><th className="p-4">Laboratorio</th><th className="p-4">Stock</th>{canManage && <th className="p-4">Acciones</th>}</tr></thead><tbody>{medicines.map((m) => <tr key={m.id} className="border-t border-slate-100"><td data-label="Medicamento" className="p-4"><div className="flex items-center gap-3"><MedicineImage src={m.imagen_url} name={m.nombre_generico} /><div><strong>{m.nombre_generico}</strong><p className="text-xs text-slate-500 mt-1">{m.codigo} · {m.nombre_comercial || 'Genérico'}</p></div></div></td><td data-label="Presentación" className="p-4">{m.presentacion}</td><td data-label="Laboratorio" className="p-4">{m.laboratorio || '—'}</td><td data-label="Stock" className="p-4">{stock(m)}</td>{canManage && <td data-label="Acciones" className="p-4"><button className="btn btn-secondary" onClick={() => edit(m)} aria-label={`Editar ${m.nombre_generico}`}>Editar</button></td>}</tr>)}</tbody></table></div>}
    <Modal isOpen={open} onClose={() => { if (!saving.current) setOpen(false); }} title={editing ? 'Editar medicamento' : 'Nuevo medicamento'} subtitle="La fotografía es opcional." maxWidth="max-w-lg">
      <form onSubmit={save} className="space-y-4">
        {formError && <div role="alert" className="p-3 bg-rose-50 text-rose-800 rounded-xl text-sm">{formError}</div>}
        <div className="flex gap-4 items-center"><MedicineImage src={preview || (!removeImage && editing?.imagen_url)} name={form.nombre_generico || 'medicamento'} /><div><label htmlFor="medicine-photo" className="field-label flex items-center gap-2"><UploadSimple size={18} />Fotografía (opcional)</label><input ref={imageInput} key={`${open}-${editing?.id}`} id="medicine-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseFile} className="block w-full text-xs" /><p className="text-xs text-slate-500 mt-1">JPG, PNG o WebP. Máximo 3 MB.</p>{(file || (!removeImage && editing?.imagen_url)) && <button type="button" onClick={() => { setFile(null); setPreview(null); setRemoveImage(true); if (imageInput.current) imageInput.current.value = ''; }} className="mt-2 text-xs text-rose-700 flex gap-1 items-center"><X size={14} />Quitar imagen</button>}</div></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{[['codigo', 'Código', true, 30], ['nombre_generico', 'Nombre genérico', true, 150], ['nombre_comercial', 'Nombre comercial', false, 150], ['presentacion', 'Presentación', true, 100], ['laboratorio', 'Laboratorio', false, 100], ['stock_disponible', 'Stock disponible', true, null]].map(([key, label, required, max]) => <div key={key}><label htmlFor={`med-${key}`} className="field-label">{label}{required ? ' *' : ''}</label><input id={`med-${key}`} className="field" required={required} maxLength={max || undefined} type={key === 'stock_disponible' ? 'number' : 'text'} min={key === 'stock_disponible' ? 0 : undefined} step={key === 'stock_disponible' ? 1 : undefined} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></div>)}</div>
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100"><button type="button" disabled={busy} className="btn btn-secondary" onClick={() => setOpen(false)}>Cancelar</button><button disabled={busy} className="btn btn-primary">{busy ? 'Guardando…' : 'Guardar medicamento'}</button></div>
      </form>
    </Modal>
  </div>;
}
export default MedicamentosView;
