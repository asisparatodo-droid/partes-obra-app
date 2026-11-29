import React, { useEffect, useId, useRef, useState } from 'react';
import { MapPin, X, Plus } from 'lucide-react';

export const ZONAS_OBRA = [
  {
    group: 'Estancias interiores',
    items: [
      { code: 'SALÓN / COMEDOR', label: 'Salón / Comedor', desc: 'Zona principal, suelos, techos y pintura' },
      { code: 'COCINA', label: 'Cocina', desc: 'Alicatado, fontanería, electricidad y mobiliario' },
      { code: 'BAÑO PRINCIPAL', label: 'Baño principal', desc: 'Ducha/bañera, sanitarios y revestimientos' },
      { code: 'ASEO / BAÑO 2', label: 'Aseo / Baño 2', desc: 'Baño secundario o aseo de cortesía' },
      { code: 'DORMITORIOS', label: 'Dormitorios', desc: 'Habitaciones, armarios y carpintería' },
      { code: 'PASILLO / RECIBIDOR', label: 'Pasillo / Recibidor', desc: 'Distribuidor, falsos techos e iluminación' },
    ],
  },
  {
    group: 'Niveles y estructura',
    items: [
      { code: 'PLANTA BAJA', label: 'Planta Baja', desc: 'Nivel de acceso y zonas de día' },
      { code: 'PLANTA 1', label: 'Planta 1', desc: 'Primera planta o entreplanta' },
      { code: 'PLANTA 2 / ÁTICO', label: 'Planta 2 / Ático', desc: 'Plantas superiores o buhardilla' },
      { code: 'SÓTANO / GARAJE', label: 'Sótano / Garaje', desc: 'Cimentación, soleras, humedad o aparcamiento' },
      { code: 'CUBIERTA / TEJADO', label: 'Cubierta / Tejado', desc: 'Impermeabilización, tejas y aislamiento' },
    ],
  },
  {
    group: 'Exteriores y zonas comunes',
    items: [
      { code: 'FACHADA', label: 'Fachada', desc: 'Enfoscado, SATE, pintura y carpintería exterior' },
      { code: 'TERRAZA / PORCHE', label: 'Terraza / Porche', desc: 'Solado exterior, barandillas y pérgolas' },
      { code: 'JARDÍN / PARCELA', label: 'Jardín / Parcela', desc: 'Muros de cierre, accesos y drenajes' },
      { code: 'PISCINA', label: 'Piscina', desc: 'Vaso, coronación, gresite y depuradora' },
      { code: 'ZONAS COMUNES / ACCESO', label: 'Zonas Comunes', desc: 'Portal, escalera, vallado y acopio de obra' },
    ],
  },
];

export function MapaObraDialog({ open, selectMode = false, onSelectZone, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [customZone, setCustomZone] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  const handlePick = (code) => {
    if (selectMode && onSelectZone) {
      onSelectZone(code);
      onClose?.();
    }
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const trimmed = customZone.trim().toUpperCase();
    if (!trimmed) return;
    handlePick(trimmed);
    setCustomZone('');
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose?.();
      }}
      className="m-auto w-[min(94vw,40rem)] max-h-[90vh] overflow-hidden rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-950 px-5 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
            <MapPin className="h-5 w-5" />
          </span>
          <div>
            <h2 id={titleId} className="text-base font-extrabold leading-tight">
              Zonas de Obra
            </h2>
            <p className="text-xs text-slate-300">
              {selectMode
                ? 'Toca una estancia o zona para etiquetar la tarea en el parte'
                : 'Referencia rápida de zonas y estancias habituales en obra'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar zonas de obra"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="max-h-[calc(90vh-5rem)] space-y-5 overflow-y-auto p-5">
        {selectMode && (
          <form onSubmit={handleCustomSubmit} className="flex gap-2">
            <input
              type="text"
              value={customZone}
              onChange={(e) => setCustomZone(e.target.value)}
              placeholder="Otra zona personalizada (ej. Local B, Escalera 2)..."
              className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-1 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              Usar
            </button>
          </form>
        )}

        {ZONAS_OBRA.map((section) => (
          <div key={section.group} className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              {section.group}
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {section.items.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  disabled={!selectMode}
                  onClick={() => handlePick(item.code)}
                  className={`rounded-2xl border p-3 text-left transition ${
                    selectMode
                      ? 'border-slate-200 bg-slate-50 hover:border-amber-400 hover:bg-amber-50/70 active:scale-[0.99]'
                      : 'cursor-default border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <p className="text-sm font-extrabold text-slate-900">{item.label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </dialog>
  );
}
