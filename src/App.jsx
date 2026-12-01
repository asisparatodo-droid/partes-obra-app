import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ClipboardList, PlusCircle, Settings, HardHat, MapPin } from 'lucide-react';
import {
  createNewParte,
  createSampleParte,
  DEFAULT_SETTINGS,
  duplicateParteForToday,
  extractSuggestions,
} from './models/parteModel';
import {
  deleteParte,
  getAllPartes,
  getBudgetsState,
  getRecentPartidaCodes,
  getSettings,
  recordRecentPartidaCode,
  saveBudgetsState,
  saveParte,
  saveSettings,
} from './services/storage';
import { PartesList } from './components/PartesList';
import { ParteEditor } from './components/ParteEditor';
import { PdfPreviewSheet } from './components/PdfPreviewSheet';
import { SettingsView } from './components/SettingsView';
import { MapaObraDialog } from './components/MapaObraDialog';

export function App() {
  const [loading, setLoading] = useState(true);
  const [partes, setPartes] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [budgetsState, setBudgetsState] = useState({ activeBudgetId: '', budgets: [] });
  const [recentPartidaCodes, setRecentPartidaCodes] = useState([]);
  // view: 'list' | 'editor' | 'pdf' | 'settings'
  const [view, setView] = useState('list');
  const [activeParte, setActiveParte] = useState(null);
  const [isEditingNew, setIsEditingNew] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const reloadData = useCallback(async () => {
    const [loadedPartes, loadedSettings, loadedBudgets, loadedRecents] = await Promise.all([
      getAllPartes(),
      getSettings(),
      getBudgetsState(),
      getRecentPartidaCodes(),
    ]);
    setPartes(loadedPartes);
    setSettings(loadedSettings);
    setBudgetsState(loadedBudgets);
    setRecentPartidaCodes(loadedRecents);
  }, []);

  useEffect(() => {
    reloadData()
      .catch(() => showToast('Error cargando datos locales', 'error'))
      .finally(() => setLoading(false));
  }, [reloadData, showToast]);

  const suggestions = useMemo(() => extractSuggestions(partes), [partes]);

  const activeBudget = useMemo(() => {
    const list = budgetsState.budgets || [];
    return list.find((b) => b.id === budgetsState.activeBudgetId) || list[0] || null;
  }, [budgetsState]);

  const activePartidas = activeBudget?.partidas || [];

  const handleCreateNew = (tipoId = 'diario') => {
    const nuevo = createNewParte(tipoId, settings);
    setActiveParte(nuevo);
    setIsEditingNew(true);
    setView('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoadSample = async () => {
    try {
      const ejemplo = createSampleParte();
      await saveParte(ejemplo);
      await reloadData();
      showToast('Parte de ejemplo cargado');
    } catch {
      showToast('No se pudo cargar el parte de ejemplo', 'error');
    }
  };

  const handleDuplicate = (sourceParte) => {
    const copia = duplicateParteForToday(sourceParte);
    setActiveParte(copia);
    setIsEditingNew(false);
    setView('editor');
    showToast('Parte duplicado con fecha de hoy');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEdit = (parte) => {
    setActiveParte(parte);
    setIsEditingNew(false);
    setView('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveParte = async (parteToSave, { openPdfAfter = false } = {}) => {
    try {
      const saved = await saveParte(parteToSave);
      await reloadData();
      setActiveParte(saved);
      if (openPdfAfter) {
        setView('pdf');
      } else {
        setView('list');
      }
      showToast('Parte guardado');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      showToast('No se pudo guardar el parte', 'error');
    }
  };

  const handleDeleteParte = async (id) => {
    try {
      await deleteParte(id);
      await reloadData();
      showToast('Parte eliminado');
    } catch {
      showToast('No se pudo eliminar el parte', 'error');
    }
  };

  const handleOpenPdf = (parte) => {
    setActiveParte(parte);
    setView('pdf');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveSettings = async (nextSettings) => {
    const saved = await saveSettings(nextSettings);
    setSettings(saved);
  };

  const handleSaveBudgetsState = async (nextState) => {
    const saved = await saveBudgetsState(nextState);
    setBudgetsState(saved);
  };

  const handleChangeActiveBudget = async (budgetId) => {
    await handleSaveBudgetsState({ ...budgetsState, activeBudgetId: budgetId });
  };

  const handleSelectPartidaCode = async (codigo) => {
    const nextRecents = await recordRecentPartidaCode(codigo);
    setRecentPartidaCodes(nextRecents);
  };

  const handleQuickCreatePartida = async (partida) => {
    if (!activeBudget) return;
    const exists = activePartidas.some((p) => p.codigo === partida.codigo);
    const nextPartidas = exists
      ? activePartidas.map((p) => (p.codigo === partida.codigo ? partida : p))
      : [partida, ...activePartidas];
    await handleSaveBudgetsState({
      ...budgetsState,
      budgets: budgetsState.budgets.map((b) =>
        b.id === activeBudget.id ? { ...b, partidas: nextPartidas } : b
      ),
    });
    showToast(`Partida ${partida.codigo} guardada`);
  };

  const handleToggleFavoritePartida = async (codigo) => {
    if (!activeBudget) return;
    const nextPartidas = activePartidas.map((p) =>
      p.codigo === codigo ? { ...p, favorita: !p.favorita } : p
    );
    await handleSaveBudgetsState({
      ...budgetsState,
      budgets: budgetsState.budgets.map((b) =>
        b.id === activeBudget.id ? { ...b, partidas: nextPartidas } : b
      ),
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Cabecera compacta */}
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => setView('list')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
              <HardHat className="h-5 w-5 stroke-[2.2]" />
            </span>
            <div>
              <h1 className="text-base font-extrabold leading-tight tracking-tight">
                Partes de Obra
              </h1>
              <p className="text-[11px] font-medium text-slate-400">
                {view === 'editor'
                  ? isEditingNew
                    ? 'Nuevo parte'
                    : 'Editando parte'
                  : view === 'pdf'
                  ? 'Vista previa y envío PDF'
                  : view === 'settings'
                  ? 'Presupuestos y ajustes'
                  : `${partes.length} parte${partes.length === 1 ? '' : 's'} en este dispositivo`}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMapOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-amber-400 hover:bg-slate-800 active:scale-[0.98]"
          >
            <MapPin className="h-4 w-4" />
            Zonas
          </button>
        </div>
      </header>

      {/* Contenido */}
      <main className={`mx-auto max-w-2xl px-4 pt-4 ${view === 'editor' ? 'pb-8' : 'pb-24'}`}>
        {loading ? (
          <div className="py-20 text-center text-sm font-semibold text-slate-500">
            Cargando partes...
          </div>
        ) : view === 'list' ? (
          <PartesList
            partes={partes}
            onCreateNew={handleCreateNew}
            onLoadSample={handleLoadSample}
            onDuplicate={handleDuplicate}
            onEdit={handleEdit}
            onOpenPdf={handleOpenPdf}
            onDelete={handleDeleteParte}
          />
        ) : view === 'editor' && activeParte ? (
          <ParteEditor
            key={activeParte.id}
            initialParte={activeParte}
            suggestions={suggestions}
            budgets={budgetsState.budgets}
            activeBudgetId={activeBudget?.id || ''}
            onChangeActiveBudget={handleChangeActiveBudget}
            partidas={activePartidas}
            recentPartidaCodes={recentPartidaCodes}
            onSelectPartidaCode={handleSelectPartidaCode}
            onQuickCreatePartida={handleQuickCreatePartida}
            onToggleFavoritePartida={handleToggleFavoritePartida}
            onSave={handleSaveParte}
            onCancel={() => setView('list')}
            showToast={showToast}
          />
        ) : view === 'pdf' && activeParte ? (
          <PdfPreviewSheet
            parte={activeParte}
            settings={settings}
            onBack={() => setView('list')}
            onEdit={handleEdit}
            showToast={showToast}
          />
        ) : (
          <SettingsView
            settings={settings}
            budgetsState={budgetsState}
            onSaveSettings={handleSaveSettings}
            onSaveBudgetsState={handleSaveBudgetsState}
            onImportDone={reloadData}
            showToast={showToast}
          />
        )}
      </main>

      {/* Navegación inferior de 3 botones */}
      {view !== 'editor' && (
        <nav
          aria-label="Navegación principal"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur safe-pb"
        >
          <div className="mx-auto grid max-w-2xl grid-cols-3 px-2 pt-1.5">
            <button
              type="button"
              onClick={() => setView('list')}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-bold transition ${
                view === 'list' || view === 'pdf'
                  ? 'text-slate-950'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <ClipboardList className={`h-5 w-5 ${view === 'list' || view === 'pdf' ? 'text-amber-500' : ''}`} />
              Partes
            </button>

            <button
              type="button"
              onClick={() => handleCreateNew('diario')}
              className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-extrabold text-amber-600 hover:text-amber-700"
            >
              <PlusCircle className="h-6 w-6" />
              Nuevo
            </button>

            <button
              type="button"
              onClick={() => setView('settings')}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-bold transition ${
                view === 'settings'
                  ? 'text-slate-950'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <Settings className={`h-5 w-5 ${view === 'settings' ? 'text-amber-500' : ''}`} />
              Ajustes
            </button>
          </div>
        </nav>
      )}

      {/* Mapa de consulta rápida */}
      <MapaObraDialog open={mapOpen} onClose={() => setMapOpen(false)} />

      {/* Toast accesible */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-2xl px-4 py-2.5 text-xs font-bold shadow-lg ${
            toast.type === 'error'
              ? 'bg-red-600 text-white'
              : 'bg-slate-900 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
