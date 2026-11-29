import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  FileUp,
  FolderPlus,
  Hash,
  ImagePlus,
  Plus,
  RotateCcw,
  Smartphone,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { compressImageFile } from '../services/imageUtils';
import { createEmptyBudget, exportBackupJson, importBackupJson } from '../services/storage';
import { importPartidasFromFile, parseCsvOrText } from '../services/budgetImporter';
import { PRESUPUESTO_BASE_REFORMAS } from '../data/presupuestoIbiza';

export function SettingsView({
  settings,
  budgetsState,
  onSaveSettings,
  onSaveBudgetsState,
  onImportDone,
  showToast,
}) {
  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);

  // Gestión de presupuestos
  const [creatingBudget, setCreatingBudget] = useState(false);
  const [newBudgetName, setNewBudgetName] = useState('');
  const [newCodigo, setNewCodigo] = useState('');
  const [newResumen, setNewResumen] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [showAllList, setShowAllList] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importingFile, setImportingFile] = useState(false);

  const budgetFileInputRef = useRef(null);
  const logoInputRef = useRef(null);
  const importInputRef = useRef(null);

  const budgets = budgetsState?.budgets || [];
  const activeBudget =
    budgets.find((b) => b.id === budgetsState?.activeBudgetId) || budgets[0] || null;
  const partidas = activeBudget?.partidas || [];

  const updateActiveBudgetPartidas = async (nextPartidas) => {
    if (!activeBudget) return;
    const nextState = {
      ...budgetsState,
      budgets: budgets.map((b) =>
        b.id === activeBudget.id ? { ...b, partidas: nextPartidas } : b
      ),
    };
    await onSaveBudgetsState(nextState);
  };

  const handleCreateBudget = async () => {
    if (!newBudgetName.trim()) {
      showToast('Escribe un nombre para el presupuesto', 'error');
      return;
    }
    const created = createEmptyBudget(newBudgetName.trim(), []);
    const nextState = {
      activeBudgetId: created.id,
      budgets: [...budgets, created],
    };
    await onSaveBudgetsState(nextState);
    setNewBudgetName('');
    setCreatingBudget(false);
    showToast(`Presupuesto "${created.nombre}" creado`);
  };

  const handleDeleteActiveBudget = async () => {
    if (!activeBudget || budgets.length <= 1) return;
    const remaining = budgets.filter((b) => b.id !== activeBudget.id);
    await onSaveBudgetsState({
      activeBudgetId: remaining[0].id,
      budgets: remaining,
    });
    showToast(`Presupuesto "${activeBudget.nombre}" eliminado`);
  };

  const handleUploadBudgetFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportingFile(true);
    try {
      const imported = await importPartidasFromFile(file);
      const map = new Map(partidas.map((p) => [p.codigo, p]));
      for (const item of imported) {
        map.set(item.codigo, { ...(map.get(item.codigo) || {}), ...item });
      }
      await updateActiveBudgetPartidas(Array.from(map.values()));
      showToast(`Importadas ${imported.length} partidas desde ${file.name}`);
    } catch (err) {
      showToast(err.message || 'No se pudo leer el archivo', 'error');
    } finally {
      setImportingFile(false);
      e.target.value = '';
    }
  };

  const handleSubmitSettings = async (e) => {
    e.preventDefault();
    await onSaveSettings(form);
    setSaved(true);
    showToast('Ajustes guardados en este dispositivo');
    setTimeout(() => setSaved(false), 2000);
  };

  const handleLogoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, { maxWidth: 400, quality: 0.85 });
      setForm((prev) => ({ ...prev, logoDataUrl: dataUrl }));
    } catch {
      showToast('No se pudo cargar el logo', 'error');
    }
    e.target.value = '';
  };

  const handleExportBackup = async () => {
    try {
      const json = await exportBackupJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `copia-partes-obra-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Copia de seguridad descargada');
    } catch {
      showToast('Error al exportar la copia de seguridad', 'error');
    }
  };

  const handleImportBackup = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const count = await importBackupJson(text);
      await onImportDone();
      showToast(`Importados ${count} partes correctamente`);
    } catch (err) {
      showToast(err.message || 'No se pudo importar la copia', 'error');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* 1. PRESUPUESTOS Y PARTIDAS (PRIMERO Y BIEN VISIBLE) */}
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <Hash className="h-5 w-5 text-amber-500" />
              Presupuestos y partidas
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Elige o crea un presupuesto por obra y carga sus partidas para el buscador rápido.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreatingBudget((v) => !v)}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
          >
            <FolderPlus className="h-4 w-4" />
            Nuevo
          </button>
        </div>

        {/* Crear nuevo presupuesto */}
        {creatingBudget && (
          <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50/60 p-3">
            <label htmlFor="new-budget-name" className="block text-xs font-bold text-slate-700">
              Nombre del nuevo presupuesto / obra
            </label>
            <div className="flex gap-2">
              <input
                id="new-budget-name"
                type="text"
                value={newBudgetName}
                onChange={(e) => setNewBudgetName(e.target.value)}
                placeholder="Ej. 26015 - Villa Marina"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              />
              <button
                type="button"
                onClick={handleCreateBudget}
                className="min-h-[48px] rounded-xl bg-slate-900 px-4 text-xs font-extrabold text-white hover:bg-slate-800"
              >
                Crear
              </button>
            </div>
          </div>
        )}

        {/* Selector de presupuesto activo */}
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <label htmlFor="active-budget-select" className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Presupuesto activo
            </label>
            <select
              id="active-budget-select"
              value={activeBudget?.id || ''}
              onChange={(e) =>
                onSaveBudgetsState({ ...budgetsState, activeBudgetId: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-900"
            >
              {budgets.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nombre} ({b.partidas.length} partidas)
                </option>
              ))}
            </select>
          </div>
          {budgets.length > 1 && (
            <button
              type="button"
              onClick={handleDeleteActiveBudget}
              title="Eliminar este presupuesto"
              aria-label="Eliminar presupuesto activo"
              className="mt-5 flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Subir archivo CSV / PDF / TXT / JSON */}
        <input
          ref={budgetFileInputRef}
          type="file"
          accept=".csv,.txt,.pdf,.json,text/csv,text/plain,application/pdf,application/json"
          onChange={handleUploadBudgetFile}
          className="visually-hidden"
        />
        <button
          type="button"
          disabled={importingFile}
          onClick={() => budgetFileInputRef.current?.click()}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50/70 px-4 py-3 text-sm font-extrabold text-amber-950 hover:bg-amber-100"
        >
          <FileUp className="h-5 w-5 text-amber-600" />
          {importingFile
            ? 'Leyendo archivo...'
            : 'Subir presupuesto (.CSV, .PDF con texto o .TXT)'}
        </button>

        {/* Añadir 1 partida rápida */}
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-xs font-bold text-slate-700">Añadir una partida manual</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              aria-label="Código de partida"
              value={newCodigo}
              onChange={(e) => setNewCodigo(e.target.value)}
              placeholder="Código (ej. 03.02.01)"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold"
            />
            <input
              type="text"
              aria-label="Descripción de partida"
              value={newResumen}
              onChange={(e) => setNewResumen(e.target.value)}
              placeholder="Descripción de la partida"
              className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!newCodigo.trim() || !newResumen.trim()) {
                showToast('Escribe código y descripción', 'error');
                return;
              }
              const exists = partidas.some((p) => p.codigo === newCodigo.trim());
              const next = exists
                ? partidas.map((p) =>
                    p.codigo === newCodigo.trim() ? { ...p, resumen: newResumen.trim() } : p
                  )
                : [
                    {
                      codigo: newCodigo.trim(),
                      resumen: newResumen.trim(),
                      unidad: '',
                      capitulo: 'Añadidas',
                      keywords: '',
                      favorita: true,
                    },
                    ...partidas,
                  ];
              await updateActiveBudgetPartidas(next);
              setNewCodigo('');
              setNewResumen('');
              showToast('Partida añadida');
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4 text-amber-400" />
            Añadir partida
          </button>
        </div>

        {/* Acciones secundarias: Pegar líneas + Ver listado */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowPasteBox((v) => !v)}
            className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            {showPasteBox ? 'Ocultar pegar texto' : 'Pegar líneas desde Excel/PDF'}
          </button>
          <button
            type="button"
            onClick={() => setShowAllList((v) => !v)}
            className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            {showAllList ? 'Ocultar lista' : `Ver lista (${partidas.length})`}
          </button>
        </div>

        {showPasteBox && (
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <label htmlFor="paste-partidas" className="block text-xs font-bold text-slate-700">
              Pega varias líneas (ej. <code className="font-mono">03.02.01 - Muro hormigón</code> o copiadas de Excel):
            </label>
            <textarea
              id="paste-partidas"
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={'03.02.01 - Muro de hormigón armado HA-30\n03.02.02 - Forjado losa maciza e=30 cm'}
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  const parsed = parseCsvOrText(pasteText);
                  if (parsed.length === 0) {
                    showToast('No se detectaron partidas válidas', 'error');
                    return;
                  }
                  const map = new Map(partidas.map((p) => [p.codigo, p]));
                  for (const item of parsed) {
                    map.set(item.codigo, { ...(map.get(item.codigo) || {}), ...item });
                  }
                  await updateActiveBudgetPartidas(Array.from(map.values()));
                  setPasteText('');
                  setShowPasteBox(false);
                  showToast(`Importadas ${parsed.length} partidas`);
                }}
                className="min-h-[42px] rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
              >
                Importar líneas
              </button>

              {activeBudget?.id === 'reformas-base' && (
                <button
                  type="button"
                  onClick={async () => {
                    await updateActiveBudgetPartidas(PRESUPUESTO_BASE_REFORMAS);
                    showToast('Restaurada la plantilla base de reformas');
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar plantilla base
                </button>
              )}
            </div>
          </div>
        )}

        {showAllList && (
          <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {partidas.length === 0 ? (
              <li className="py-4 text-center text-xs text-slate-500">
                Este presupuesto aún no tiene partidas.
              </li>
            ) : (
              partidas.map((p) => (
                <li
                  key={p.codigo}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span className="mr-2 font-mono font-extrabold text-slate-900">{p.codigo}</span>
                    <span className="text-slate-700">{p.resumen}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveBudgetPartidas(
                          partidas.map((x) =>
                            x.codigo === p.codigo ? { ...x, favorita: !x.favorita } : x
                          )
                        )
                      }
                      aria-label="Marcar favorita"
                      className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          p.favorita ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveBudgetPartidas(partidas.filter((x) => x.codigo !== p.codigo))
                      }
                      aria-label={`Eliminar partida ${p.codigo}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        )}
      </section>

      {/* 2. DATOS POR DEFECTO DEL PDF */}
      <form onSubmit={handleSubmitSettings} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Datos por defecto del PDF</h2>
          <p className="mt-1 text-xs text-slate-500">
            Se rellenan solos cada vez que creas un parte nuevo.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="set-obra" className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Obra habitual
            </label>
            <input
              id="set-obra"
              name="obraDefault"
              type="text"
              value={form.obraDefault}
              onChange={(e) => setForm({ ...form, obraDefault: e.target.value })}
              placeholder="Ej. Reforma Vivienda C/ Mayor 14"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="set-empresa" className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Empresa / Responsable
            </label>
            <input
              id="set-empresa"
              name="empresaDefault"
              type="text"
              value={form.empresaDefault}
              onChange={(e) => setForm({ ...form, empresaDefault: e.target.value })}
              placeholder="Ej. OCN - MIGUEL SOLER"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="set-encargado" className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Encargado
            </label>
            <input
              id="set-encargado"
              name="encargadoDefault"
              type="text"
              value={form.encargadoDefault}
              onChange={(e) => setForm({ ...form, encargadoDefault: e.target.value })}
              placeholder="Ej. JAVIER PEDROSA"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="set-email" className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Email destino habitual (opcional)
            </label>
            <input
              id="set-email"
              name="defaultEmail"
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={form.defaultEmail}
              onChange={(e) => setForm({ ...form, defaultEmail: e.target.value })}
              placeholder="oficina@empresa.com"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Logo en el PDF (opcional)
            </span>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoChange}
              className="visually-hidden"
            />
            {form.logoDataUrl ? (
              <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <img
                  src={form.logoDataUrl}
                  alt="Logo de empresa"
                  className="h-14 max-w-[140px] rounded-lg bg-white object-contain p-1"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700"
                  >
                    Cambiar
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, logoDataUrl: '' })}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                    Quitar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-600 hover:border-amber-400 hover:bg-amber-50/40"
              >
                <ImagePlus className="h-5 w-5" />
                Subir logo (opcional)
              </button>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-extrabold text-white hover:bg-slate-800 active:scale-[0.99]"
        >
          {saved ? <Check className="h-5 w-5 text-emerald-400" /> : null}
          {saved ? 'Guardado' : 'Guardar ajustes'}
        </button>
      </form>

      {/* 3. COPIA DE SEGURIDAD LOCAL */}
      <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold text-slate-900">Copia de seguridad (datos locales)</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Tus partes y presupuestos se guardan solo en este dispositivo. Exporta una copia cuando quieras pasarlos a otro móvil u ordenador.
        </p>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExportBackup}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Exportar copia (.json)
          </button>

          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportBackup}
            className="visually-hidden"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" />
            Importar copia
          </button>
        </div>
      </div>

      {/* Tip instalar en móvil */}
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
        <div className="flex items-start gap-3">
          <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Instálala como app en tu móvil</p>
            <p className="mt-1 leading-relaxed text-amber-900">
              En Android (Chrome): menú <strong>⋮ → Añadir a pantalla de inicio</strong>. En iPhone (Safari): botón <strong>Compartir → Añadir a pantalla de inicio</strong>. Funciona incluso sin cobertura en obra.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
