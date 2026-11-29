import { DEFAULT_SETTINGS, newId } from '../models/parteModel';
import { PRESUPUESTO_BASE_REFORMAS } from '../data/presupuestoIbiza';

const DB_NAME = 'partes_obra_local_v1';
const DB_VERSION = 1;
const STORE_PARTES = 'partes';
const STORE_META = 'meta';

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PARTES)) {
        const store = db.createObjectStore(STORE_PARTES, { keyPath: 'id' });
        store.createIndex('fecha', 'fecha', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function runTx(storeName, mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const request = fn(store);
        let result;
        if (request) {
          request.onsuccess = () => {
            result = request.result;
          };
        }
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      })
  );
}

export async function getAllPartes() {
  const items = (await runTx(STORE_PARTES, 'readonly', (s) => s.getAll())) || [];
  return items.sort((a, b) => {
    const dateCmp = (b.fecha || '').localeCompare(a.fecha || '');
    if (dateCmp !== 0) return dateCmp;
    return (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '');
  });
}

export async function saveParte(parte) {
  const record = {
    ...parte,
    updatedAt: new Date().toISOString(),
  };
  await runTx(STORE_PARTES, 'readwrite', (s) => s.put(record));
  return record;
}

export async function deleteParte(id) {
  await runTx(STORE_PARTES, 'readwrite', (s) => s.delete(id));
}

export async function getSettings() {
  const row = await runTx(STORE_META, 'readonly', (s) => s.get('settings'));
  return { ...DEFAULT_SETTINGS, ...(row?.value || {}) };
}

export async function saveSettings(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  await runTx(STORE_META, 'readwrite', (s) => s.put({ key: 'settings', value: merged }));
  return merged;
}

export async function getBudgetsState() {
  const row = await runTx(STORE_META, 'readonly', (s) => s.get('budgetsState'));
  if (row?.value && Array.isArray(row.value.budgets) && row.value.budgets.length > 0) {
    // Limpieza automática de plantillas antiguas privadas si existieran en el dispositivo
    const cleanedBudgets = row.value.budgets.filter((b) => b.id !== 'ibiza-26011');
    if (cleanedBudgets.length !== row.value.budgets.length) {
      const nextBudgets =
        cleanedBudgets.length > 0
          ? cleanedBudgets
          : [
              {
                id: 'reformas-base',
                nombre: 'Plantilla Reformas y Obra General',
                partidas: PRESUPUESTO_BASE_REFORMAS,
              },
            ];
      const nextState = {
        activeBudgetId:
          row.value.activeBudgetId === 'ibiza-26011'
            ? nextBudgets[0].id
            : row.value.activeBudgetId,
        budgets: nextBudgets,
      };
      await saveBudgetsState(nextState);
      return nextState;
    }
    return row.value;
  }

  // Carga inicial con catálogo genérico de reformas y obra general
  const initialState = {
    activeBudgetId: 'reformas-base',
    budgets: [
      {
        id: 'reformas-base',
        nombre: 'Plantilla Reformas y Obra General',
        partidas: PRESUPUESTO_BASE_REFORMAS,
      },
    ],
  };
  await saveBudgetsState(initialState);
  return initialState;
}

export async function saveBudgetsState(budgetsState) {
  await runTx(STORE_META, 'readwrite', (s) =>
    s.put({ key: 'budgetsState', value: budgetsState })
  );
  return budgetsState;
}

export function createEmptyBudget(nombre, partidas = []) {
  return {
    id: newId(),
    nombre: nombre.trim() || 'Nuevo presupuesto',
    partidas,
  };
}

export async function getRecentPartidaCodes() {
  const row = await runTx(STORE_META, 'readonly', (s) => s.get('recentPartidas'));
  return Array.isArray(row?.value) ? row.value : [];
}

export async function recordRecentPartidaCode(codigo) {
  if (!codigo?.trim()) return [];
  const current = await getRecentPartidaCodes();
  const next = [codigo.trim(), ...current.filter((c) => c !== codigo.trim())].slice(0, 12);
  await runTx(STORE_META, 'readwrite', (s) => s.put({ key: 'recentPartidas', value: next }));
  return next;
}

export async function exportBackupJson() {
  const [partes, settings, budgetsState] = await Promise.all([
    getAllPartes(),
    getSettings(),
    getBudgetsState(),
  ]);
  return JSON.stringify(
    {
      version: 3,
      exportedAt: new Date().toISOString(),
      settings,
      budgetsState,
      partes,
    },
    null,
    2
  );
}

export async function importBackupJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || !Array.isArray(parsed.partes)) {
    throw new Error('El archivo no tiene el formato de copia de seguridad válido.');
  }
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_PARTES, STORE_META], 'readwrite');
    const partesStore = tx.objectStore(STORE_PARTES);
    for (const p of parsed.partes) {
      if (p && p.id) partesStore.put(p);
    }
    if (parsed.settings && typeof parsed.settings === 'object') {
      tx.objectStore(STORE_META).put({
        key: 'settings',
        value: { ...DEFAULT_SETTINGS, ...parsed.settings },
      });
    }
    if (parsed.budgetsState && Array.isArray(parsed.budgetsState.budgets)) {
      tx.objectStore(STORE_META).put({
        key: 'budgetsState',
        value: parsed.budgetsState,
      });
    } else if (Array.isArray(parsed.partidas)) {
      tx.objectStore(STORE_META).put({
        key: 'budgetsState',
        value: {
          activeBudgetId: 'imported-1',
          budgets: [
            {
              id: 'imported-1',
              nombre: 'Presupuesto importado',
              partidas: parsed.partidas,
            },
          ],
        },
      });
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return parsed.partes.length;
}
