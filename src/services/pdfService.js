import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateParts } from '../models/parteModel';

const GRAY_BG = [189, 189, 189];
const BLUE_BG = [159, 197, 232];
const BORDER_COLOR = [85, 85, 85];

function sanitizeFilename(str) {
  return (str || 'OBRA')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40)
    .toUpperCase();
}

export function buildPdfFilename(parte) {
  const dateInfo = formatDateParts(parte.fecha);
  const obraSlug = sanitizeFilename(parte.obra);
  return `PARTE_${dateInfo.fileSlug || 'SIN_FECHA'}_${obraSlug}.pdf`;
}

export function buildTextSummary(parte) {
  const dateInfo = formatDateParts(parte.fecha);
  const lines = [
    `*${parte.tituloPdf || 'PARTE DIARIO DE OBRA'}*`,
    `Obra: ${parte.obra || '-'}`,
    `Fecha: ${dateInfo.full}`,
  ];
  if (parte.empresa || parte.encargado) {
    lines.push(
      [parte.empresa, parte.encargado ? `Encargado: ${parte.encargado}` : '']
        .filter(Boolean)
        .join(' | ')
    );
  }
  lines.push('');

  if (parte.bloques?.subcontratas) {
    for (const sub of parte.subcontratas || []) {
      const filasValidas = (sub.filas || []).filter(
        (f) => f.nombre?.trim() || f.categoria?.trim() || f.descripcion?.trim()
      );
      if (!sub.nombre?.trim() && filasValidas.length === 0) continue;
      lines.push(`*${(sub.nombre || 'SUBCONTRATA').toUpperCase()}*`);
      for (const f of filasValidas) {
        const part = f.categoria?.trim() ? ` [${f.categoria.trim()}]` : '';
        const desc = f.descripcion?.trim() ? ` - ${f.descripcion.trim()}` : '';
        lines.push(`• ${f.nombre || '-'}${part}${desc}`);
      }
      lines.push('');
    }
  }

  if (parte.bloques?.albaranes) {
    const albs = (parte.albaranes || []).filter(
      (a) => a.numero?.trim() || a.descripcion?.trim()
    );
    if (albs.length > 0) {
      lines.push('*ALBARANES RECIBIDOS*');
      for (const a of albs) {
        lines.push(`• Nº ${a.numero || '-'} (${a.fecha || ''}): ${a.descripcion || ''}`);
      }
      lines.push('');
    }
  }

  if (parte.bloques?.horas) {
    const hs = (parte.horas || []).filter((h) => h.persona?.trim());
    if (hs.length > 0) {
      lines.push('*HORAS*');
      for (const h of hs) {
        lines.push(`• ${h.persona}: ${h.horas || '0'}h${h.notas ? ` (${h.notas})` : ''}`);
      }
      lines.push('');
    }
  }

  if (parte.bloques?.incidencias && parte.incidencias?.trim()) {
    lines.push(`*INCIDENCIAS:* ${parte.incidencias.trim()}`);
  }

  return lines.join('\n').trim();
}

export function generatePartePdf(parte, settings = {}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const dateInfo = formatDateParts(parte.fecha);

  let y = 12;

  // Logo opcional en la parte superior derecha
  if (settings.logoDataUrl) {
    try {
      doc.addImage(settings.logoDataUrl, 'JPEG', pageWidth - marginX - 28, y, 28, 12, undefined, 'FAST');
      y += 14;
    } catch {
      // Si el formato del logo fallara, continuamos sin bloquear el PDF
    }
  }

  const baseTableStyles = {
    theme: 'grid',
    margin: { left: marginX, right: marginX },
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: [0, 0, 0],
      lineColor: BORDER_COLOR,
      lineWidth: 0.25,
      cellPadding: { top: 1.6, right: 2.2, bottom: 1.6, left: 2.2 },
      valign: 'middle',
      overflow: 'linebreak',
    },
  };

  const colA = contentWidth * 0.30;
  const colB = contentWidth * 0.23;
  const colC = contentWidth * 0.47;

  // 1. TABLA CABECERA (OBRA + FECHA)
  autoTable(doc, {
    ...baseTableStyles,
    startY: y,
    body: [
      [
        { content: 'OBRA', styles: { fillColor: GRAY_BG, fontStyle: 'bold' } },
        {
          content: `(${parte.obra || 'SIN OBRA'})`,
          colSpan: 2,
          styles: { fillColor: GRAY_BG, fontStyle: 'bolditalic', halign: 'center' },
        },
      ],
      [
        { content: 'FECHA', styles: { fillColor: GRAY_BG, fontStyle: 'bold' } },
        { content: dateInfo.dayMonth, styles: { fillColor: GRAY_BG, fontStyle: 'bold', halign: 'center' } },
        { content: dateInfo.year, styles: { fillColor: GRAY_BG, fontStyle: 'bold', halign: 'center' } },
      ],
    ],
    columnStyles: {
      0: { cellWidth: colA },
      1: { cellWidth: colB },
      2: { cellWidth: colC },
    },
  });
  y = doc.lastAutoTable.finalY + 3;

  // 2. BANNER TÍTULO + EMPRESA / ENCARGADO
  const subtitulo = [
    parte.empresa?.trim(),
    parte.encargado?.trim() ? `ENCARGADO: ${parte.encargado.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const titleRows = [
    [
      {
        content: (parte.tituloPdf || 'PARTE DIARIO DE OBRA').toUpperCase(),
        styles: { fillColor: GRAY_BG, fontStyle: 'bold', fontSize: 10.5, halign: 'center' },
      },
    ],
  ];
  if (subtitulo) {
    titleRows.push([
      {
        content: subtitulo.toUpperCase(),
        styles: { fillColor: GRAY_BG, fontStyle: 'bold', fontSize: 9, halign: 'center' },
      },
    ]);
  }

  autoTable(doc, {
    ...baseTableStyles,
    startY: y,
    body: titleRows,
  });
  y = doc.lastAutoTable.finalY + 3;

  // 3. SUBCONTRATAS
  if (parte.bloques?.subcontratas) {
    for (const sub of parte.subcontratas || []) {
      const filasValidas = (sub.filas || []).filter(
        (f) => f.nombre?.trim() || f.categoria?.trim() || f.descripcion?.trim()
      );
      if (!sub.nombre?.trim() && filasValidas.length === 0) continue;

      const bodyRows = filasValidas.length
        ? filasValidas.map((f) => [
            (f.nombre || '').toUpperCase(),
            (f.categoria || '').toUpperCase(),
            (f.descripcion || '').toUpperCase(),
          ])
        : [['', '', '']];

      autoTable(doc, {
        ...baseTableStyles,
        startY: y,
        head: [
          [
            { content: (sub.nombre || 'SUBCONTRATA').toUpperCase(), styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0] } },
            { content: 'Nº Partida', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0], halign: 'center' } },
            { content: 'Descripción trabajos', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0] } },
          ],
        ],
        body: bodyRows,
        columnStyles: {
          0: { cellWidth: colA },
          1: { cellWidth: colB, halign: 'center' },
          2: { cellWidth: colC },
        },
      });
      y = doc.lastAutoTable.finalY + 3;
    }
  }

  // 4. HORAS / PERSONAL PROPIO
  if (parte.bloques?.horas) {
    const hs = (parte.horas || []).filter((h) => h.persona?.trim() || h.notas?.trim());
    if (hs.length > 0) {
      const total = hs.reduce((acc, h) => {
        const n = parseFloat(String(h.horas || '0').replace(',', '.'));
        return acc + (Number.isFinite(n) ? n : 0);
      }, 0);

      autoTable(doc, {
        ...baseTableStyles,
        startY: y,
        head: [
          [
            { content: 'PERSONAL / HORAS', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0] } },
            { content: 'Oficio', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0] } },
            { content: 'Horas', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0], halign: 'center' } },
            { content: 'Trabajo realizado', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0] } },
          ],
        ],
        body: [
          ...hs.map((h) => [
            h.persona || '',
            h.oficio || '',
            { content: h.horas ? `${h.horas} h` : '', styles: { halign: 'center' } },
            h.notas || '',
          ]),
          [
            { content: 'TOTAL HORAS', colSpan: 2, styles: { fillColor: [241, 245, 249], fontStyle: 'bold' } },
            {
              content: `${total % 1 === 0 ? total : total.toFixed(1)} h`,
              styles: { fillColor: [241, 245, 249], fontStyle: 'bold', halign: 'center' },
            },
            { content: '', styles: { fillColor: [241, 245, 249] } },
          ],
        ],
        columnStyles: {
          0: { cellWidth: contentWidth * 0.28 },
          1: { cellWidth: contentWidth * 0.20 },
          2: { cellWidth: contentWidth * 0.12 },
          3: { cellWidth: contentWidth * 0.40 },
        },
      });
      y = doc.lastAutoTable.finalY + 3;
    }
  }

  // 5. MATERIALES
  if (parte.bloques?.materiales) {
    const mats = (parte.materiales || []).filter((m) => m.concepto?.trim());
    if (mats.length > 0) {
      autoTable(doc, {
        ...baseTableStyles,
        startY: y,
        head: [
          [
            { content: 'MATERIAL / SUMINISTRO', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0] } },
            { content: 'Cantidad', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0], halign: 'center' } },
            { content: 'Unidad', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0], halign: 'center' } },
          ],
        ],
        body: mats.map((m) => [
          m.concepto || '',
          { content: m.cantidad || '', styles: { halign: 'center' } },
          { content: m.unidad || '', styles: { halign: 'center' } },
        ]),
        columnStyles: {
          0: { cellWidth: contentWidth * 0.64 },
          1: { cellWidth: contentWidth * 0.18 },
          2: { cellWidth: contentWidth * 0.18 },
        },
      });
      y = doc.lastAutoTable.finalY + 3;
    }
  }

  // 6. ALBARANES RECIBIDOS
  if (parte.bloques?.albaranes) {
    const albs = (parte.albaranes || []).filter(
      (a) => a.numero?.trim() || a.descripcion?.trim()
    );
    autoTable(doc, {
      ...baseTableStyles,
      startY: y,
      head: [
        [
          { content: 'ALBARANES RECIBIDOS: Nº', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0] } },
          { content: 'FECHA', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0], halign: 'center' } },
          { content: 'DESCRIPCIÓN / SUMINISTRO', styles: { fillColor: BLUE_BG, fontStyle: 'bold', textColor: [0, 0, 0] } },
        ],
      ],
      body: albs.length
        ? albs.map((a) => [
            (a.numero || '').toUpperCase(),
            { content: a.fecha || '', styles: { halign: 'center' } },
            (a.descripcion || '').toUpperCase(),
          ])
        : [['-', '-', 'SIN ALBARANES']],
      columnStyles: {
        0: { cellWidth: colA },
        1: { cellWidth: colB },
        2: { cellWidth: colC },
      },
    });
    y = doc.lastAutoTable.finalY + 3;
  }

  // 7. INCIDENCIAS / ANOTACIONES
  if (parte.bloques?.incidencias) {
    autoTable(doc, {
      ...baseTableStyles,
      startY: y,
      head: [
        [
          {
            content: 'INCIDENCIAS / ANOTACIONES DEL ENCARGADO',
            styles: { fillColor: GRAY_BG, fontStyle: 'bold', textColor: [0, 0, 0], halign: 'center' },
          },
        ],
      ],
      body: [
        [
          {
            content: (parte.incidencias || 'SIN INCIDENCIAS').trim(),
            styles: { minCellHeight: 14, valign: 'top' },
          },
        ],
      ],
    });
    y = doc.lastAutoTable.finalY + 4;
  }

  // 8. FOTOS DE OBRA (2 por fila)
  if (parte.bloques?.fotos && (parte.fotos || []).length > 0) {
    if (y > pageHeight - 65) {
      doc.addPage();
      y = 14;
    }

    autoTable(doc, {
      ...baseTableStyles,
      startY: y,
      body: [
        [
          {
            content: 'REPORTAJE FOTOGRÁFICO',
            styles: { fillColor: GRAY_BG, fontStyle: 'bold', halign: 'center' },
          },
        ],
      ],
    });
    y = doc.lastAutoTable.finalY + 4;

    const gap = 4;
    const imgW = (contentWidth - gap) / 2;
    const imgH = 52;

    for (let i = 0; i < parte.fotos.length; i += 2) {
      if (y + imgH + 10 > pageHeight - 14) {
        doc.addPage();
        y = 14;
      }

      const pair = parte.fotos.slice(i, i + 2);
      pair.forEach((foto, idx) => {
        const x = marginX + idx * (imgW + gap);
        doc.setDrawColor(...BORDER_COLOR);
        doc.setLineWidth(0.25);
        doc.rect(x, y, imgW, imgH);
        try {
          doc.addImage(foto.dataUrl, 'JPEG', x + 0.5, y + 0.5, imgW - 1, imgH - 1, undefined, 'FAST');
        } catch {
          // ignore malformed photo
        }
        if (foto.caption?.trim()) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(40, 40, 40);
          const lines = doc.splitTextToSize(foto.caption.trim(), imgW);
          doc.text(lines.slice(0, 2), x, y + imgH + 3.5);
        }
      });

      y += imgH + 10;
    }
  }

  // 9. FIRMA
  if (parte.bloques?.firma && parte.firma?.dataUrl) {
    if (y > pageHeight - 40) {
      doc.addPage();
      y = 16;
    }
    const boxW = 68;
    const boxH = 24;
    const boxX = pageWidth - marginX - boxW;
    doc.setDrawColor(...BORDER_COLOR);
    doc.setLineWidth(0.25);
    doc.rect(boxX, y, boxW, boxH);
    try {
      doc.addImage(parte.firma.dataUrl, 'PNG', boxX + 2, y + 1, boxW - 4, boxH - 2, undefined, 'FAST');
    } catch {
      // ignore
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(0, 0, 0);
    doc.text(
      `Firmado: ${parte.firma.firmante || parte.encargado || ''}`.trim(),
      boxX + boxW / 2,
      y + boxH + 4,
      { align: 'center' }
    );
  }

  // Pie de página si hay más de una página
  const totalPages = doc.internal.getNumberOfPages();
  if (totalPages > 1) {
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 100, 100);
      doc.text(`Página ${i} de ${totalPages}`, pageWidth - marginX, pageHeight - 6, {
        align: 'right',
      });
    }
  }

  const filename = buildPdfFilename(parte);
  const blob = doc.output('blob');
  const file = new File([blob], filename, { type: 'application/pdf' });

  return { blob, file, filename };
}

export async function sharePdfFile({ file, parte }) {
  const title = `${parte.tituloPdf || 'Parte de Obra'} - ${parte.obra || ''}`.trim();
  const text = `Adjunto parte de obra (${formatDateParts(parte.fecha).full}) - ${parte.obra || ''}`;

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({
      title,
      text,
      files: [file],
    });
    return { method: 'native-share' };
  }

  // Fallback escritorio: descargar automáticamente
  downloadPdfBlob(file, file.name);
  return { method: 'download-fallback' };
}

export function downloadPdfBlob(blobOrFile, filename) {
  const url = URL.createObjectURL(blobOrFile);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
