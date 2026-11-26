import { parsePartidasText } from '../data/presupuestoIbiza';

function cleanCsvCell(cell) {
  return (cell || '').replace(/^"(.*)"$/, '$1').replace(/""/g, '"').trim();
}

export function parseCsvOrText(rawText) {
  const lines = (rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  // Detectar si es CSV con comas o punto y coma o tabuladores
  const sample = lines.slice(0, 5).join('\n');
  const hasTabs = sample.includes('\t');
  const hasSemicolons = sample.includes(';');

  if (hasTabs || hasSemicolons) {
    const sep = hasTabs ? '\t' : ';';
    const items = [];
    for (const line of lines) {
      const cols = line.split(sep).map(cleanCsvCell);
      const codigo = cols[0];
      const resumen = cols[1];
      if (!codigo || !resumen) continue;
      // Saltar fila de cabecera típica
      if (/^(c[oó]digo|cod|partida|ref)$/i.test(codigo)) continue;
      items.push({
        codigo,
        resumen,
        unidad: cols[2] || '',
        capitulo: cols[3] || 'Importadas',
        keywords: '',
        favorita: false,
      });
    }
    if (items.length > 0) return items;
  }

  // Fallback a CSV con comas si tiene formato "codigo,descripcion,..."
  const commaItems = [];
  for (const line of lines) {
    const match = line.match(/^"?([A-Za-z0-9][A-Za-z0-9._-]{1,20})"?\s*,\s*"?([^"]+)"?(?:\s*,\s*"?([^",]*)"?)?/);
    if (match) {
      const codigo = match[1].trim();
      const resumen = match[2].trim();
      if (/^(c[oó]digo|cod|partida|ref)$/i.test(codigo)) continue;
      commaItems.push({
        codigo,
        resumen,
        unidad: (match[3] || '').trim(),
        capitulo: 'Importadas',
        keywords: '',
        favorita: false,
      });
    }
  }
  if (commaItems.length >= 2) return commaItems;

  return parsePartidasText(rawText);
}

export async function extractPartidasFromPdfFile(file) {
  // Carga diferida para no engordar el arranque inicial de la app
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const allLines = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    // Agrupar fragmentos por coordenada Y aproximada para reconstruir líneas
    const rows = new Map();
    for (const item of content.items) {
      const str = (item.str || '').trim();
      if (!str) continue;
      const yKey = Math.round((item.transform?.[5] || 0) / 3) * 3;
      if (!rows.has(yKey)) rows.set(yKey, []);
      rows.get(yKey).push({ x: item.transform?.[4] || 0, str });
    }

    const sortedY = Array.from(rows.keys()).sort((a, b) => b - a);
    for (const y of sortedY) {
      const line = rows
        .get(y)
        .sort((a, b) => a.x - b.x)
        .map((c) => c.str)
        .join(' ')
        .trim();
      if (line) allLines.push(line);
    }
  }

  if (allLines.length === 0) {
    throw new Error(
      'Este PDF es escaneado (solo imágenes, sin texto seleccionable). Expórtalo desde Excel/Presto a CSV o pega las líneas manualmente.'
    );
  }

  // Extraer líneas que empiezan por código típico de presupuesto (ej. 01.02.03, E01.02, 02.04.01)
  const items = [];
  const seen = new Set();
  const codeLineRegex =
    /^(\d{2}(?:\.\d{1,3}){1,5}|[A-Z]{1,4}\d{1,3}(?:\.\d{1,3}){1,4})\s+(?:(m2|m3|m²|m³|ml|m|ud|u|h|kg|pa|t)\s+)?(.{4,})$/i;

  for (const line of allLines) {
    const m = line.match(codeLineRegex);
    if (!m) continue;
    const codigo = m[1].trim();
    const unidad = (m[2] || '').trim();
    // Limpiar posibles importes al final de la línea
    const resumen = m[3]
      .replace(/\s+\d{1,3}(?:\.\d{3})*,\d{2}(?:\s+€)?$/g, '')
      .trim();

    if (!resumen || resumen.length < 4 || seen.has(codigo)) continue;
    seen.add(codigo);
    items.push({
      codigo,
      resumen: resumen.slice(0, 140),
      unidad,
      capitulo: `Cap. ${codigo.slice(0, 2)}`,
      keywords: '',
      favorita: false,
    });
  }

  if (items.length === 0) {
    throw new Error(
      'No se detectaron códigos de partida en el PDF (ej. 01.02.03). Prueba a copiar y pegar las líneas o subir un CSV.'
    );
  }

  return items;
}

export async function importPartidasFromFile(file) {
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    return extractPartidasFromPdfFile(file);
  }
  if (name.endsWith('.json')) {
    const parsed = JSON.parse(await file.text());
    const arr = Array.isArray(parsed) ? parsed : parsed?.partidas;
    if (!Array.isArray(arr)) throw new Error('El JSON no contiene una lista de partidas.');
    return arr.filter((p) => p && p.codigo && p.resumen);
  }
  const text = await file.text();
  const items = parseCsvOrText(text);
  if (items.length === 0) {
    throw new Error('No se encontraron partidas válidas en el archivo.');
  }
  return items;
}
