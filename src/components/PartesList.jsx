import React, { useMemo, useState } from 'react';
import {
  Copy,
  FileText,
  Pencil,
  Plus,
  Search,
  Share2,
  Trash2,
  Calendar,
  Building2,
} from 'lucide-react';
import { formatDateParts, TIPOS_PARTE } from '../models/parteModel';
import { ConfirmDialog } from './ConfirmDialog';

export function PartesList({
  partes,
  onCreateNew,
  onLoadSample,
  onDuplicate,
  onEdit,
  onOpenPdf,
  onDelete,
}) {
  const [query, setQuery] = useState('');
  const [toDelete, setToDelete] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return partes;
    return partes.filter((p) => {
      const dateFull = formatDateParts(p.fecha).full.toLowerCase();
      const subs = (p.subcontratas || []).map((s) => s.nombre).join(' ').toLowerCase();
      return (
        (p.obra || '').toLowerCase().includes(q) ||
        (p.empresa || '').toLowerCase().includes(q) ||
        (p.encargado || '').toLowerCase().includes(q) ||
        (p.tituloPdf || '').toLowerCase().includes(q) ||
        dateFull.includes(q) ||
        subs.includes(q)
      );
    });
  }, [partes, query]);

  const latestParte = partes[0] || null;

  const getTipoLabel = (tipoId) =>
    TIPOS_PARTE.find((t) => t.id === tipoId)?.label || 'Parte de Obra';

  const getSummary = (p) => {
    const bits = [];
    const subCount = (p.subcontratas || []).filter((s) => s.nombre?.trim()).length;
    const rowsCount = (p.subcontratas || []).reduce(
      (acc, s) => acc + (s.filas || []).filter((f) => f.nombre?.trim() || f.descripcion?.trim()).length,
      0
    );
    const albCount = (p.albaranes || []).filter((a) => a.numero?.trim() || a.descripcion?.trim()).length;
    const horasCount = (p.horas || []).filter((h) => h.persona?.trim()).length;
    const fotosCount = (p.fotos || []).length;

    if (subCount > 0) bits.push(`${subCount} subcontrata${subCount > 1 ? 's' : ''}`);
    if (rowsCount > 0) bits.push(`${rowsCount} registro${rowsCount > 1 ? 's' : ''}`);
    if (albCount > 0) bits.push(`${albCount} albarán${albCount > 1 ? 'es' : ''}`);
    if (horasCount > 0) bits.push(`${horasCount} operario${horasCount > 1 ? 's' : ''}`);
    if (fotosCount > 0) bits.push(`${fotosCount} foto${fotosCount > 1 ? 's' : ''}`);
    return bits.length > 0 ? bits.join(' · ') : 'Sin detalle añadido todavía';
  };

  return (
    <div className="space-y-4">
      {/* Acciones rápidas principales */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onCreateNew('diario')}
          className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl bg-amber-500 px-5 py-3.5 text-base font-extrabold text-slate-950 shadow-sm hover:bg-amber-400 active:scale-[0.99] transition"
        >
          <Plus className="h-5 w-5 stroke-[2.5]" />
          Nuevo parte de obra
        </button>

        {latestParte && (
          <button
            type="button"
            onClick={() => onDuplicate(latestParte)}
            className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl border-2 border-slate-900 bg-white px-5 py-3.5 text-sm font-bold text-slate-900 hover:bg-slate-100 active:scale-[0.99] transition"
          >
            <Copy className="h-4 w-4" />
            Duplicar último para hoy
          </button>
        )}
      </div>

      {/* Buscador */}
      {partes.length > 0 && (
        <search>
          <form onSubmit={(e) => e.preventDefault()} className="relative">
            <label htmlFor="buscar-partes" className="visually-hidden">
              Buscar partes por obra, fecha o subcontrata
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              id="buscar-partes"
              name="q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por obra, fecha o subcontrata..."
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="w-full rounded-2xl border border-slate-300 bg-white pl-11 pr-4 py-3 text-slate-900 placeholder:text-slate-400"
            />
          </form>
        </search>
      )}

      {/* Lista de partes */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <FileText className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {partes.length === 0 ? 'Todavía no hay partes' : 'No se encontraron partes'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-600">
            {partes.length === 0
              ? 'Crea tu primer parte en menos de un minuto y compártelo directamente en PDF por WhatsApp o Email.'
              : 'Prueba con otro nombre de obra, fecha o subcontrata.'}
          </p>
          {partes.length === 0 && onLoadSample && (
            <button
              type="button"
              onClick={onLoadSample}
              className="mt-5 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 active:scale-[0.98] transition"
            >
              <FileText className="h-4 w-4 text-amber-400" />
              Cargar parte de ejemplo
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((parte) => {
            const dateInfo = formatDateParts(parte.fecha);
            return (
              <li
                key={parte.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                        <Calendar className="h-3.5 w-3.5 text-amber-400" />
                        {dateInfo.full}
                      </span>
                      <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                        {getTipoLabel(parte.tipo)}
                      </span>
                    </div>

                    <h2 className="mt-2 truncate text-base font-extrabold text-slate-900">
                      {parte.obra || 'Obra sin nombre'}
                    </h2>

                    {(parte.empresa || parte.encargado) && (
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-medium text-slate-600">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>
                          {[parte.empresa, parte.encargado ? `Enc: ${parte.encargado}` : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </p>
                    )}

                    <p className="mt-1.5 text-xs text-slate-500">{getSummary(parte)}</p>
                  </div>
                </div>

                {/* Botonera directa de 1 toque */}
                <div className="mt-3.5 grid grid-cols-4 gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onOpenPdf(parte)}
                    className="col-span-2 flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 active:scale-[0.98]"
                  >
                    <Share2 className="h-4 w-4" />
                    PDF / Enviar
                  </button>

                  <button
                    type="button"
                    onClick={() => onEdit(parte)}
                    className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 active:scale-[0.98]"
                    aria-label="Editar parte"
                  >
                    <Pencil className="h-4 w-4" />
                    <span className="hidden sm:inline">Editar</span>
                  </button>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDuplicate(parte)}
                      title="Duplicar para hoy"
                      aria-label="Duplicar parte para hoy"
                      className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 active:scale-[0.98]"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(parte)}
                      title="Eliminar parte"
                      aria-label="Eliminar parte"
                      className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 active:scale-[0.98]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Banner discreto hacia la plataforma completa Control de Obras */}
      <aside className="rounded-3xl border border-amber-200 bg-gradient-to-br from-slate-950 to-slate-900 p-4 text-white shadow-sm">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
          ¿Llevas varias obras o cuadrillas?
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          Esta app es gratuita y guarda tus partes en este dispositivo. Si necesitas{' '}
          <strong className="text-white">
            sincronización en la nube, albaranes, control de costes y acceso para operarios por WhatsApp
          </strong>
          , prueba <strong className="text-amber-300">Control de Obras</strong> 30 días gratis sin tarjeta.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href="https://controldeobras.michel-ia.eu"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
          >
            Ver Demo Sin Registro
          </a>
          <a
            href="https://wa.me/34660942227?text=Hola%20Michel%2C%20estoy%20probando%20la%20app%20de%20partes%20y%20quiero%20ver%20Control%20de%20Obras"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-100 hover:bg-slate-700"
          >
            WhatsApp soporte
          </a>
        </div>
      </aside>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="¿Eliminar este parte?"
        description={
          toDelete
            ? `Se borrará el parte de "${toDelete.obra || 'Obra sin nombre'}" (${formatDateParts(toDelete.fecha).full}) de este dispositivo.`
            : ''
        }
        confirmLabel="Sí, eliminar"
        cancelLabel="Cancelar"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) onDelete(toDelete.id);
          setToDelete(null);
        }}
      />
    </div>
  );
}
