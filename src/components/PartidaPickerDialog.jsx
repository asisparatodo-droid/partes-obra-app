import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Clock, Hash, Plus, Search, Star, X } from 'lucide-react';

function normalize(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function PartidaPickerDialog({
  open,
  budgets = [],
  activeBudgetId,
  onChangeActiveBudget,
  partidas,
  recentCodes = [],
  suggestedHint = '',
  onSelect,
  onQuickCreatePartida,
  onToggleFavorite,
  onClose,
}) {
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const titleId = useId();
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [newCodigo, setNewCodigo] = useState('');
  const [newResumen, setNewResumen] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setQuery('');
      setCreating(false);
      setNewCodigo('');
      setNewResumen('');
      dialog.showModal();
      setTimeout(() => inputRef.current?.focus(), 40);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      onClose?.();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const { filtered, recents, favorites } = useMemo(() => {
    const tokens = normalize(query).split(/\s+/).filter(Boolean);

    if (tokens.length > 0) {
      const matches = partidas.filter((p) => {
        const haystack = normalize(
          `${p.codigo} ${p.resumen} ${p.capitulo || ''} ${p.keywords || ''}`
        );
        return tokens.every((tok) => haystack.includes(tok));
      });
      return { filtered: matches, recents: [], favorites: [] };
    }

    const byCode = new Map(partidas.map((p) => [p.codigo, p]));
    const recList = recentCodes.map((c) => byCode.get(c)).filter(Boolean);
    const recSet = new Set(recList.map((p) => p.codigo));
    const favList = partidas.filter((p) => p.favorita && !recSet.has(p.codigo));
    const favSet = new Set(favList.map((p) => p.codigo));
    const rest = partidas.filter((p) => !recSet.has(p.codigo) && !favSet.has(p.codigo));

    return { filtered: rest, recents: recList, favorites: favList };
  }, [partidas, recentCodes, query]);

  const startCreating = () => {
    setCreating(true);
    const trimmed = query.trim();
    if (/^[A-Za-z0-9._-]+$/.test(trimmed) && /\d/.test(trimmed)) {
      setNewCodigo(trimmed);
      setNewResumen('');
    } else {
      setNewCodigo('');
      setNewResumen(trimmed);
    }
  };

  const handleQuickCreateSubmit = async () => {
    if (!newCodigo.trim() || !newResumen.trim()) return;
    const created = {
      codigo: newCodigo.trim(),
      resumen: newResumen.trim(),
      unidad: '',
      capitulo: 'Añadidas en obra',
      keywords: '',
      favorita: true,
    };
    await onQuickCreatePartida?.(created);
    onSelect(created);
  };

  const renderItem = (p) => (
    <li key={p.codigo} className="flex items-stretch gap-1.5">
      <button
        type="button"
        onClick={() => onSelect(p)}
        className="flex flex-1 flex-col items-start rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left hover:border-amber-400 hover:bg-amber-50/50 active:scale-[0.99] transition"
      >
        <div className="flex w-full items-center justify-between gap-2">
          <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-extrabold text-amber-400">
            {p.codigo}
          </span>
          <span className="truncate text-[11px] font-semibold text-slate-500">
            {p.capitulo} {p.unidad ? `· ${p.unidad}` : ''}
          </span>
        </div>
        <span className="mt-1 text-xs font-bold text-slate-900 leading-snug">
          {p.resumen}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onToggleFavorite?.(p.codigo)}
        aria-label={p.favorita ? 'Quitar de favoritas' : 'Marcar como favorita'}
        aria-pressed={Boolean(p.favorita)}
        className={`flex min-w-[44px] items-center justify-center rounded-xl border transition ${
          p.favorita
            ? 'border-amber-300 bg-amber-50 text-amber-500'
            : 'border-slate-200 bg-white text-slate-300 hover:text-amber-500'
        }`}
      >
        <Star className={`h-4 w-4 ${p.favorita ? 'fill-amber-400' : ''}`} />
      </button>
    </li>
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m-auto w-[min(95vw,540px)] max-h-[85vh] overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 p-0 text-slate-900 shadow-2xl"
    >
      <div className="flex max-h-[85vh] flex-col">
        {/* Cabecera fija del buscador */}
        <div className="border-b border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h1 id={titleId} className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Hash className="h-5 w-5 text-amber-500" />
              Buscar partida
            </h1>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => (creating ? setCreating(false) : startCreating())}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
              >
                <Plus className="h-3.5 w-3.5 text-amber-600" />
                {creating ? 'Volver' : 'Nueva partida'}
              </button>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Cerrar buscador"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Selector de presupuesto si hay más de uno */}
          {budgets.length > 1 && (
            <select
              aria-label="Presupuesto activo"
              value={activeBudgetId}
              onChange={(e) => onChangeActiveBudget?.(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800"
            >
              {budgets.map((b) => (
                <option key={b.id} value={b.id}>
                  Presupuesto: {b.nombre} ({b.partidas.length})
                </option>
              ))}
            </select>
          )}

          {creating ? (
            <div className="space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50/50 p-3">
              <p className="text-xs font-bold text-slate-700">
                Crear partida rápida y usarla en esta fila:
              </p>
              <input
                type="text"
                aria-label="Código de partida"
                value={newCodigo}
                onChange={(e) => setNewCodigo(e.target.value)}
                placeholder="Código (ej. 03.02.01)"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold"
              />
              <input
                type="text"
                aria-label="Descripción de la partida"
                value={newResumen}
                onChange={(e) => setNewResumen(e.target.value)}
                placeholder="Descripción (ej. Muro hormigón armado HA-30)"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleQuickCreateSubmit}
                disabled={!newCodigo.trim() || !newResumen.trim()}
                className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Guardar y seleccionar partida
              </button>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ej: roca, martillo, bulón, gunita, giratoria, 02.04..."
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:bg-white"
                />
              </div>

              {suggestedHint && !query && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">Sugerencia:</span>
                  <button
                    type="button"
                    onClick={() => setQuery(suggestedHint.split(/\s+/).slice(0, 2).join(' '))}
                    className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 hover:bg-amber-200"
                  >
                    Buscar “{suggestedHint.split(/\s+/).slice(0, 2).join(' ')}”
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Resultados */}
        {!creating && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {query.trim() ? (
              filtered.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-sm text-slate-500">
                    No hay partidas que coincidan con “{query}”.
                  </p>
                  <button
                    type="button"
                    onClick={startCreating}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                  >
                    <Plus className="h-4 w-4" />
                    Crear nueva partida ahora
                  </button>
                </div>
              ) : (
                <ul className="space-y-2">{filtered.map(renderItem)}</ul>
              )
            ) : (
              <>
                {recents.length > 0 && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      Usadas recientemente
                    </p>
                    <ul className="space-y-2">{recents.map(renderItem)}</ul>
                  </div>
                )}

                {favorites.length > 0 && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      En curso / Favoritas
                    </p>
                    <ul className="space-y-2">{favorites.map(renderItem)}</ul>
                  </div>
                )}

                {filtered.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Todas las partidas ({partidas.length})
                    </p>
                    <ul className="space-y-2">{filtered.map(renderItem)}</ul>
                  </div>
                )}

                {partidas.length === 0 && (
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm text-slate-500">
                      Este presupuesto aún no tiene partidas.
                    </p>
                    <button
                      type="button"
                      onClick={startCreating}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                    >
                      <Plus className="h-4 w-4" />
                      Añadir primera partida
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
