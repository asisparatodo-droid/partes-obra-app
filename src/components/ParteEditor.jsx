import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  FileCheck2,
  Hash,
  MapPin,
  Mic,
  MicOff,
  Package,
  PenTool,
  Plus,
  Receipt,
  Save,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  createAlbaran,
  createFilaSubcontrata,
  createHoraRow,
  createMaterialRow,
  createSubcontrata,
  formatDateParts,
  newId,
} from '../models/parteModel';
import { compressImageFile } from '../services/imageUtils';
import { isVoiceSupported, startVoiceDictation } from '../services/voiceService';
import { SignaturePad } from './SignaturePad';
import { PartidaPickerDialog } from './PartidaPickerDialog';
import { MapaObraDialog } from './MapaObraDialog';

const EXTRAS_CONFIG = [
  { key: 'albaranes', label: 'Albaranes', icon: Receipt },
  { key: 'fotos', label: 'Fotos', icon: Camera },
  { key: 'horas', label: 'Horas', icon: Clock },
  { key: 'materiales', label: 'Materiales', icon: Package },
  { key: 'firma', label: 'Firma', icon: PenTool },
  { key: 'subcontratas', label: 'Subcontratas', icon: Users },
  { key: 'incidencias', label: 'Incidencias', icon: AlertCircle },
];

export function ParteEditor({
  initialParte,
  suggestions,
  budgets = [],
  activeBudgetId,
  onChangeActiveBudget,
  partidas = [],
  recentPartidaCodes = [],
  onSelectPartidaCode,
  onQuickCreatePartida,
  onToggleFavoritePartida,
  onSave,
  onCancel,
  showToast,
}) {
  const [parte, setParte] = useState(initialParte);
  // Si ya hay obra puesta por defecto o duplicada, arrancamos con cabecera plegada en 1 línea
  const [headerExpanded, setHeaderExpanded] = useState(!initialParte.obra?.trim());
  const [showExtrasMenu, setShowExtrasMenu] = useState(false);
  const [pickerTarget, setPickerTarget] = useState(null); // { subId, filaId, hint }
  const [zoneTarget, setZoneTarget] = useState(null); // { subId, filaId }
  const [listeningField, setListeningField] = useState(null);
  const [compressingPhotos, setCompressingPhotos] = useState(false);
  const recognitionRef = useRef(null);
  const photoInputRef = useRef(null);
  const formRef = useRef(null);
  const voiceAvailable = isVoiceSupported();

  const updateField = (field, value) => {
    setParte((prev) => ({ ...prev, [field]: value }));
  };

  const toggleBloque = (key, forceValue) => {
    const shortDate = formatDateParts(parte.fecha).short;
    setParte((prev) => {
      const nextActive = typeof forceValue === 'boolean' ? forceValue : !prev.bloques[key];
      const next = {
        ...prev,
        bloques: { ...prev.bloques, [key]: nextActive },
      };
      if (nextActive) {
        if (key === 'subcontratas' && prev.subcontratas.length === 0) {
          next.subcontratas = [createSubcontrata()];
        }
        if (key === 'albaranes' && prev.albaranes.length === 0) {
          next.albaranes = [createAlbaran(shortDate)];
        }
        if (key === 'horas' && prev.horas.length === 0) {
          next.horas = [createHoraRow()];
        }
        if (key === 'materiales' && prev.materiales.length === 0) {
          next.materiales = [createMaterialRow()];
        }
      }
      return next;
    });
  };

  // --- Subcontratas ---
  const addSubcontrata = () => {
    setParte((prev) => ({
      ...prev,
      subcontratas: [...prev.subcontratas, createSubcontrata()],
    }));
  };

  const removeSubcontrata = (subId) => {
    setParte((prev) => ({
      ...prev,
      subcontratas: prev.subcontratas.filter((s) => s.id !== subId),
    }));
  };

  const updateSubcontrataName = (subId, nombre) => {
    setParte((prev) => ({
      ...prev,
      subcontratas: prev.subcontratas.map((s) => (s.id === subId ? { ...s, nombre } : s)),
    }));
  };

  const addFilaSubcontrata = (subId) => {
    setParte((prev) => ({
      ...prev,
      subcontratas: prev.subcontratas.map((s) =>
        s.id === subId ? { ...s, filas: [...s.filas, createFilaSubcontrata()] } : s
      ),
    }));
  };

  const updateFilaSubcontrata = (subId, filaId, field, value) => {
    setParte((prev) => ({
      ...prev,
      subcontratas: prev.subcontratas.map((s) =>
        s.id === subId
          ? {
              ...s,
              filas: s.filas.map((f) => (f.id === filaId ? { ...f, [field]: value } : f)),
            }
          : s
      ),
    }));
  };

  const removeFilaSubcontrata = (subId, filaId) => {
    setParte((prev) => ({
      ...prev,
      subcontratas: prev.subcontratas.map((s) =>
        s.id === subId
          ? { ...s, filas: s.filas.filter((f) => f.id !== filaId) }
          : s
      ),
    }));
  };

  // --- Albaranes ---
  const addAlbaran = () => {
    const shortDate = formatDateParts(parte.fecha).short;
    setParte((prev) => ({
      ...prev,
      albaranes: [...prev.albaranes, createAlbaran(shortDate)],
    }));
  };

  const updateAlbaran = (id, field, value) => {
    setParte((prev) => ({
      ...prev,
      albaranes: prev.albaranes.map((a) => (a.id === id ? { ...a, [field]: value } : a)),
    }));
  };

  const removeAlbaran = (id) => {
    setParte((prev) => ({
      ...prev,
      albaranes: prev.albaranes.filter((a) => a.id !== id),
    }));
  };

  // --- Horas ---
  const addHora = () => {
    setParte((prev) => ({ ...prev, horas: [...prev.horas, createHoraRow()] }));
  };

  const updateHora = (id, field, value) => {
    setParte((prev) => ({
      ...prev,
      horas: prev.horas.map((h) => (h.id === id ? { ...h, [field]: value } : h)),
    }));
  };

  const removeHora = (id) => {
    setParte((prev) => ({ ...prev, horas: prev.horas.filter((h) => h.id !== id) }));
  };

  // --- Materiales ---
  const addMaterial = () => {
    setParte((prev) => ({
      ...prev,
      materiales: [...prev.materiales, createMaterialRow()],
    }));
  };

  const updateMaterial = (id, field, value) => {
    setParte((prev) => ({
      ...prev,
      materiales: prev.materiales.map((m) => (m.id === id ? { ...m, [field]: value } : m)),
    }));
  };

  const removeMaterial = (id) => {
    setParte((prev) => ({
      ...prev,
      materiales: prev.materiales.filter((m) => m.id !== id),
    }));
  };

  // --- Fotos ---
  const handleAddPhotos = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setCompressingPhotos(true);
    try {
      const processed = [];
      for (const file of files) {
        const dataUrl = await compressImageFile(file, { maxWidth: 1280, quality: 0.72 });
        processed.push({ id: newId(), dataUrl, caption: '' });
      }
      setParte((prev) => ({ ...prev, fotos: [...prev.fotos, ...processed] }));
    } catch {
      showToast('Alguna foto no se pudo procesar', 'error');
    } finally {
      setCompressingPhotos(false);
      e.target.value = '';
    }
  };

  const updatePhotoCaption = (id, caption) => {
    setParte((prev) => ({
      ...prev,
      fotos: prev.fotos.map((f) => (f.id === id ? { ...f, caption } : f)),
    }));
  };

  const removePhoto = (id) => {
    setParte((prev) => ({ ...prev, fotos: prev.fotos.filter((f) => f.id !== id) }));
  };

  // --- Voz ---
  const toggleVoice = (fieldKey, onTranscript) => {
    if (listeningField === fieldKey) {
      recognitionRef.current?.stop();
      setListeningField(null);
      return;
    }
    recognitionRef.current?.stop();
    setListeningField(fieldKey);
    recognitionRef.current = startVoiceDictation({
      onResult: (text) => onTranscript(text),
      onEnd: () => setListeningField(null),
      onError: (msg) => {
        setListeningField(null);
        showToast(msg, 'error');
      },
    });
  };

  const handleSaveAction = (openPdfAfter) => {
    if (!parte.obra?.trim()) {
      setHeaderExpanded(true);
      showToast('Escribe el nombre de la obra para guardar', 'error');
      setTimeout(() => {
        document.getElementById('p-obra')?.focus();
      }, 50);
      return;
    }
    if (formRef.current && !formRef.current.reportValidity()) {
      const firstInvalid = formRef.current.querySelector(':invalid');
      firstInvalid?.focus();
      return;
    }
    onSave(parte, { openPdfAfter });
  };

  const dateInfo = formatDateParts(parte.fecha);
  const inactiveExtras = EXTRAS_CONFIG.filter((item) => !parte.bloques?.[item.key]);

  const totalHoras = (parte.horas || []).reduce((acc, h) => {
    const n = parseFloat(String(h.horas || '0').replace(',', '.'));
    return acc + (Number.isFinite(n) ? n : 0);
  }, 0);

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        handleSaveAction(true);
      }}
      className="space-y-4 pb-28"
    >
      {/* Datalists para autocompletado instantáneo */}
      <datalist id="dl-obras">
        {(suggestions.obras || []).map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-empresas">
        {(suggestions.empresas || []).map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-encargados">
        {(suggestions.encargados || []).map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-subcontratas">
        {(suggestions.subcontratas || []).map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <datalist id="dl-personas">
        {(suggestions.personas || []).map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>

      {/* CABECERA ULTRA-COMPACTA EN 1 LÍNEA (expandible solo si pulsas "Cambiar") */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="truncate text-sm font-extrabold text-slate-900">
                {parte.obra?.trim() || 'Sin obra todavía'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                <Calendar className="h-3 w-3 text-amber-600" />
                {dateInfo.full}
              </span>
            </div>
            {!headerExpanded && (parte.empresa || parte.encargado) && (
              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                {[parte.empresa, parte.encargado ? `Enc: ${parte.encargado}` : '']
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-expanded={headerExpanded}
              onClick={() => setHeaderExpanded((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {headerExpanded ? 'Ocultar' : 'Cambiar'}
              {headerExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onCancel}
              aria-label="Cerrar editor"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {headerExpanded && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="p-obra" className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
                Obra <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <input
                id="p-obra"
                name="obra"
                type="text"
                list="dl-obras"
                required
                enterKeyHint="next"
                value={parte.obra}
                onChange={(e) => updateField('obra', e.target.value)}
                placeholder="Ej. Reforma Vivienda C/ Mayor 14"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400"
              />
            </div>

            <div>
              <label htmlFor="p-fecha" className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
                Fecha <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <input
                id="p-fecha"
                name="fecha"
                type="date"
                required
                value={parte.fecha}
                onChange={(e) => updateField('fecha', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="p-titulo" className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
                Título del PDF
              </label>
              <input
                id="p-titulo"
                name="tituloPdf"
                type="text"
                enterKeyHint="next"
                value={parte.tituloPdf}
                onChange={(e) => updateField('tituloPdf', e.target.value)}
                placeholder="PARTE DIARIO DE OBRA"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="p-empresa" className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
                Empresa / Responsable
              </label>
              <input
                id="p-empresa"
                name="empresa"
                type="text"
                list="dl-empresas"
                enterKeyHint="next"
                value={parte.empresa}
                onChange={(e) => updateField('empresa', e.target.value)}
                placeholder="Ej. OCN - MIGUEL SOLER"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="p-encargado" className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
                Encargado
              </label>
              <input
                id="p-encargado"
                name="encargado"
                type="text"
                list="dl-encargados"
                enterKeyHint="done"
                value={parte.encargado}
                onChange={(e) => updateField('encargado', e.target.value)}
                placeholder="Ej. JAVIER PEDROSA"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
              />
            </div>
          </div>
        )}
      </section>

      {/* BLOQUE PRINCIPAL: SUBCONTRATAS / EMPRESAS EN OBRA */}
      {parte.bloques?.subcontratas && (
        <section className="space-y-3">
          <div className="space-y-3">
            {(parte.subcontratas || []).map((sub, subIdx) => (
              <div
                key={sub.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex items-center gap-2 border-b border-sky-200 bg-sky-100/90 px-3 py-2">
                  <input
                    type="text"
                    list="dl-subcontratas"
                    aria-label={`Nombre de subcontrata ${subIdx + 1}`}
                    value={sub.nombre}
                    onChange={(e) => updateSubcontrataName(sub.id, e.target.value)}
                    placeholder="Empresa / Subcontrata (ej. DAVSA)"
                    className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-sm font-extrabold uppercase text-slate-900 placeholder:normal-case placeholder:font-normal placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => removeSubcontrata(sub.id)}
                    aria-label="Eliminar subcontrata"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-red-200 bg-white text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="divide-y divide-slate-100 p-3 space-y-2.5">
                  {(sub.filas || []).map((fila, fIdx) => (
                    <div key={fila.id} className={fIdx > 0 ? 'pt-2.5 space-y-2' : 'space-y-2'}>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          list="dl-personas"
                          aria-label="Nombre o máquina"
                          value={fila.nombre}
                          onChange={(e) =>
                            updateFilaSubcontrata(sub.id, fila.id, 'nombre', e.target.value)
                          }
                          placeholder="Operario o máquina"
                          className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
                        />
                        {sub.filas.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeFilaSubcontrata(sub.id, fila.id)}
                            aria-label="Eliminar fila"
                            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            aria-label="Número de partida"
                            value={fila.categoria}
                            onChange={(e) =>
                              updateFilaSubcontrata(sub.id, fila.id, 'categoria', e.target.value)
                            }
                            placeholder="Nº Partida (ej. 01.01.02.01.01)"
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-bold text-slate-900 focus:bg-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setPickerTarget({
                                subId: sub.id,
                                filaId: fila.id,
                                hint: fila.descripcion || fila.nombre || '',
                              })
                            }
                            title="Buscar partida del presupuesto"
                            className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100 active:scale-[0.98]"
                          >
                            <Hash className="h-4 w-4 text-amber-600" />
                            Partida
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            aria-label="Descripción de trabajos"
                            value={fila.descripcion}
                            onChange={(e) =>
                              updateFilaSubcontrata(sub.id, fila.id, 'descripcion', e.target.value)
                            }
                            placeholder="Descripción trabajos"
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:bg-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setZoneTarget({ subId: sub.id, filaId: fila.id })
                            }
                            title="Elegir zona en el mapa de obra"
                            className="inline-flex min-h-[48px] shrink-0 items-center gap-1 rounded-xl border border-sky-300 bg-sky-50 px-3 text-xs font-extrabold text-sky-950 hover:bg-sky-100 active:scale-[0.98]"
                          >
                            <MapPin className="h-4 w-4 text-sky-600" />
                            Zona
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => addFilaSubcontrata(sub.id)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-sky-300 bg-sky-50/60 px-3 py-2 text-xs font-bold text-sky-900 hover:bg-sky-100"
                  >
                    <Plus className="h-4 w-4" />
                    Añadir operario / máquina
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addSubcontrata}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-sky-400 hover:bg-sky-50/40"
          >
            <Plus className="h-4 w-4 text-sky-600" />
            Añadir subcontrata
          </button>
        </section>
      )}

      {/* BLOQUE: INCIDENCIAS / ANOTACIONES */}
      {parte.bloques?.incidencias && (
        <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="p-incidencias" className="text-sm font-extrabold text-slate-900">
              Incidencias / Anotaciones
            </label>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateField('incidencias', 'SIN INCIDENCIAS')}
                className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Sin incidencias
              </button>

              {voiceAvailable && (
                <button
                  type="button"
                  onClick={() =>
                    toggleVoice('incidencias', (text) =>
                      updateField(
                        'incidencias',
                        parte.incidencias && parte.incidencias !== 'SIN INCIDENCIAS'
                          ? `${parte.incidencias}\n${text}`
                          : text
                      )
                    )
                  }
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                    listeningField === 'incidencias'
                      ? 'bg-red-600 text-white animate-pulse'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {listeningField === 'incidencias' ? (
                    <>
                      <MicOff className="h-3.5 w-3.5" />
                      Escuchando...
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5 text-amber-400" />
                      Dictar
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <textarea
            id="p-incidencias"
            name="incidencias"
            rows={3}
            value={parte.incidencias}
            onChange={(e) => updateField('incidencias', e.target.value)}
            placeholder="Escribe o dicta incidencias o notas del día..."
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-slate-900 placeholder:text-slate-400"
          />
        </section>
      )}

      {/* EXTRA: ALBARANES RECIBIDOS */}
      {parte.bloques?.albaranes && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Receipt className="h-4 w-4 text-sky-600" />
              Albaranes recibidos
            </h2>
            <button
              type="button"
              onClick={() => toggleBloque('albaranes', false)}
              className="text-xs font-bold text-slate-400 hover:text-red-600"
            >
              Quitar sección
            </button>
          </div>

          <div className="space-y-2.5">
            {(parte.albaranes || []).map((alb) => (
              <div
                key={alb.id}
                className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label="Número de albarán"
                    value={alb.numero}
                    onChange={(e) => updateAlbaran(alb.id, 'numero', e.target.value)}
                    placeholder="Nº Albarán"
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                  />
                  <input
                    type="text"
                    aria-label="Fecha del albarán"
                    value={alb.fecha}
                    onChange={(e) => updateAlbaran(alb.id, 'fecha', e.target.value)}
                    placeholder="DD/MM/AA"
                    className="w-24 shrink-0 rounded-xl border border-slate-300 bg-white px-2 py-2 text-center text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => removeAlbaran(alb.id)}
                    aria-label="Eliminar albarán"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <input
                  type="text"
                  aria-label="Descripción o suministro del albarán"
                  value={alb.descripcion}
                  onChange={(e) => updateAlbaran(alb.id, 'descripcion', e.target.value)}
                  placeholder="Proveedor / suministro"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addAlbaran}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <Plus className="h-4 w-4" />
            Añadir otro albarán
          </button>
        </section>
      )}

      {/* EXTRA: HORAS */}
      {parte.bloques?.horas && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Clock className="h-4 w-4 text-amber-500" />
              Control de horas
              <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-900">
                {totalHoras % 1 === 0 ? totalHoras : totalHoras.toFixed(1)} h
              </span>
            </h2>
            <button
              type="button"
              onClick={() => toggleBloque('horas', false)}
              className="text-xs font-bold text-slate-400 hover:text-red-600"
            >
              Quitar sección
            </button>
          </div>

          <div className="space-y-2.5">
            {(parte.horas || []).map((h) => (
              <div key={h.id} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    list="dl-personas"
                    aria-label="Nombre del trabajador"
                    value={h.persona}
                    onChange={(e) => updateHora(h.id, 'persona', e.target.value)}
                    placeholder="Trabajador"
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label="Horas trabajadas"
                    value={h.horas}
                    onChange={(e) => updateHora(h.id, 'horas', e.target.value)}
                    placeholder="8"
                    className="w-16 shrink-0 rounded-xl border border-slate-300 bg-white px-2 py-2 text-center text-sm font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => removeHora(h.id)}
                    aria-label="Eliminar registro de horas"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    aria-label="Oficio o categoría"
                    value={h.oficio}
                    onChange={(e) => updateHora(h.id, 'oficio', e.target.value)}
                    placeholder="Oficio (opc.)"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    aria-label="Trabajo realizado"
                    value={h.notas}
                    onChange={(e) => updateHora(h.id, 'notas', e.target.value)}
                    placeholder="Trabajo realizado"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addHora}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <Plus className="h-4 w-4" />
            Añadir trabajador
          </button>
        </section>
      )}

      {/* EXTRA: MATERIALES */}
      {parte.bloques?.materiales && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Package className="h-4 w-4 text-amber-500" />
              Materiales
            </h2>
            <button
              type="button"
              onClick={() => toggleBloque('materiales', false)}
              className="text-xs font-bold text-slate-400 hover:text-red-600"
            >
              Quitar sección
            </button>
          </div>

          <div className="space-y-2">
            {(parte.materiales || []).map((m) => (
              <div key={m.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2">
                <input
                  type="text"
                  aria-label="Concepto o material"
                  value={m.concepto}
                  onChange={(e) => updateMaterial(m.id, 'concepto', e.target.value)}
                  placeholder="Material"
                  className="min-w-[160px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="Cantidad"
                  value={m.cantidad}
                  onChange={(e) => updateMaterial(m.id, 'cantidad', e.target.value)}
                  placeholder="Cant."
                  className="w-20 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-sm"
                />
                <input
                  type="text"
                  aria-label="Unidad"
                  value={m.unidad}
                  onChange={(e) => updateMaterial(m.id, 'unidad', e.target.value)}
                  placeholder="ud"
                  className="w-16 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeMaterial(m.id)}
                  aria-label="Eliminar material"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addMaterial}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <Plus className="h-4 w-4" />
            Añadir material
          </button>
        </section>
      )}

      {/* EXTRA: FOTOS */}
      {parte.bloques?.fotos && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Camera className="h-4 w-4 text-amber-500" />
              Fotos ({(parte.fotos || []).length})
            </h2>
            <button
              type="button"
              onClick={() => toggleBloque('fotos', false)}
              className="text-xs font-bold text-slate-400 hover:text-red-600"
            >
              Quitar sección
            </button>
          </div>

          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleAddPhotos}
            className="visually-hidden"
          />

          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            disabled={compressingPhotos}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-amber-400 bg-amber-50/70 px-4 py-2.5 text-sm font-bold text-amber-950 hover:bg-amber-100"
          >
            <Camera className="h-5 w-5 text-amber-600" />
            {compressingPhotos ? 'Optimizando fotos...' : 'Hacer foto o elegir de galería'}
          </button>

          {(parte.fotos || []).length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {parte.fotos.map((foto, idx) => (
                <div key={foto.id} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <div className="relative aspect-[4/3] bg-slate-200">
                    <img
                      src={foto.dataUrl}
                      alt={foto.caption || `Foto ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(foto.id)}
                      aria-label="Eliminar foto"
                      className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="p-2">
                    <input
                      type="text"
                      aria-label={`Pie de foto ${idx + 1}`}
                      value={foto.caption}
                      onChange={(e) => updatePhotoCaption(foto.id, e.target.value)}
                      placeholder="Pie de foto (opcional)"
                      className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-sm"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* EXTRA: FIRMA */}
      {parte.bloques?.firma && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <PenTool className="h-4 w-4 text-amber-500" />
              Firma
            </h2>
            <button
              type="button"
              onClick={() => toggleBloque('firma', false)}
              className="text-xs font-bold text-slate-400 hover:text-red-600"
            >
              Quitar sección
            </button>
          </div>
          <SignaturePad
            value={parte.firma}
            onChange={(nextFirma) => updateField('firma', nextFirma)}
          />
        </section>
      )}

      {/* BOTÓN ÚNICO "+ AÑADIR EXTRA" AL FINAL (solo si queda algún bloque inactivo) */}
      {inactiveExtras.length > 0 && (
        <section className="space-y-2.5">
          <button
            type="button"
            aria-expanded={showExtrasMenu}
            onClick={() => setShowExtrasMenu((v) => !v)}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4 text-amber-600" />
            Añadir extra (Albarán, Fotos, Horas, Firma...)
            {showExtrasMenu ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {showExtrasMenu && (
            <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              {inactiveExtras.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    toggleBloque(key, true);
                    setShowExtrasMenu(false);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-amber-400 hover:bg-amber-50"
                >
                  <Icon className="h-4 w-4 text-amber-600" />
                  + {label}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Barra fija inferior de guardado */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur px-4 pt-3 safe-pb shadow-[0_-4px_20px_rgba(15,23,42,0.08)]">
        <div className="mx-auto flex max-w-2xl items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleSaveAction(false)}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-slate-900 bg-white px-4 py-3 text-sm font-extrabold text-slate-900 hover:bg-slate-100 active:scale-[0.98]"
          >
            <Save className="h-4 w-4" />
            Guardar
          </button>

          <button
            type="submit"
            className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98]"
          >
            <FileCheck2 className="h-5 w-5" />
            Guardar y ver PDF
          </button>
        </div>
      </div>

      {/* Buscador rápido de partidas del presupuesto */}
      <PartidaPickerDialog
        open={Boolean(pickerTarget)}
        budgets={budgets}
        activeBudgetId={activeBudgetId}
        onChangeActiveBudget={onChangeActiveBudget}
        partidas={partidas}
        recentCodes={recentPartidaCodes}
        suggestedHint={pickerTarget?.hint || ''}
        onQuickCreatePartida={onQuickCreatePartida}
        onToggleFavorite={onToggleFavoritePartida}
        onClose={() => setPickerTarget(null)}
        onSelect={(partida) => {
          if (!pickerTarget) return;
          const { subId, filaId } = pickerTarget;
          setParte((prev) => ({
            ...prev,
            subcontratas: prev.subcontratas.map((s) =>
              s.id === subId
                ? {
                    ...s,
                    filas: s.filas.map((f) =>
                      f.id === filaId
                        ? {
                            ...f,
                            categoria: partida.codigo,
                            descripcion: partida.resumen,
                          }
                        : f
                    ),
                  }
                : s
            ),
          }));
          onSelectPartidaCode?.(partida.codigo);
          setPickerTarget(null);
        }}
      />

      {/* Mapa interactivo de zonas de obra */}
      <MapaObraDialog
        open={Boolean(zoneTarget)}
        selectMode
        onClose={() => setZoneTarget(null)}
        onSelectZone={(zoneCode) => {
          if (!zoneTarget) return;
          const { subId, filaId } = zoneTarget;
          setParte((prev) => ({
            ...prev,
            subcontratas: prev.subcontratas.map((s) =>
              s.id === subId
                ? {
                    ...s,
                    filas: s.filas.map((f) => {
                      if (f.id !== filaId) return f;
                      const current = (f.descripcion || '').trim();
                      // Reemplaza prefijo de zona anterior "[...]" si existía
                      const withoutOldZone = current.replace(/^\[[^\]]+\]\s*[-–]?\s*/, '');
                      const nextDesc = withoutOldZone
                        ? `[${zoneCode}] ${withoutOldZone}`
                        : `[${zoneCode}] `;
                      return { ...f, descripcion: nextDesc };
                    }),
                  }
                : s
            ),
          }));
          setZoneTarget(null);
        }}
      />
    </form>
  );
}
