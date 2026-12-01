import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Mail,
  Pencil,
  Share2,
} from 'lucide-react';
import { formatDateParts } from '../models/parteModel';
import {
  buildTextSummary,
  downloadPdfBlob,
  generatePartePdf,
  sharePdfFile,
} from '../services/pdfService';

export function PdfPreviewSheet({ parte, settings, onBack, onEdit, showToast }) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const dateInfo = formatDateParts(parte.fecha);

  const pdfBundle = useMemo(() => {
    return generatePartePdf(parte, settings);
  }, [parte, settings]);

  const handleShare = async () => {
    setBusy(true);
    try {
      const res = await sharePdfFile({ file: pdfBundle.file, parte });
      if (res.method === 'download-fallback') {
        showToast('PDF descargado (tu navegador no soporta compartir archivos directo; adjúntalo en WhatsApp o Email)');
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        downloadPdfBlob(pdfBundle.blob, pdfBundle.filename);
        showToast('PDF descargado para que lo puedas enviar');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = () => {
    downloadPdfBlob(pdfBundle.blob, pdfBundle.filename);
    showToast(`Descargado ${pdfBundle.filename}`);
  };

  const handleEmail = () => {
    // Descargamos el PDF para que lo tenga a mano y abrimos el correo con asunto y cuerpo listos
    downloadPdfBlob(pdfBundle.blob, pdfBundle.filename);
    const subject = encodeURIComponent(
      `${parte.tituloPdf || 'Parte de Obra'} - ${parte.obra || ''} (${dateInfo.full})`
    );
    const body = encodeURIComponent(
      `Buenos días,\n\nAdjunto el parte de obra en PDF (${pdfBundle.filename}).\n\n${buildTextSummary(parte)}`
    );
    const to = encodeURIComponent(settings.defaultEmail || '');
    window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
    showToast('PDF descargado y borrador de correo abierto');
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(buildTextSummary(parte));
      setCopied(true);
      showToast('Resumen copiado (listo para pegar en WhatsApp)');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('No se pudo copiar al portapapeles', 'error');
    }
  };

  const subtitulo = [
    parte.empresa?.trim(),
    parte.encargado?.trim() ? `ENCARGADO: ${parte.encargado.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  return (
    <div className="space-y-4 pb-8">
      {/* Barra superior */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver
        </button>

        <button
          type="button"
          onClick={() => onEdit(parte)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
        >
          <Pencil className="h-4 w-4" />
          Editar
        </button>
      </div>

      {/* Panel de acciones rápidas de envío */}
      <div className="space-y-2.5 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <button
          type="button"
          onClick={handleShare}
          disabled={busy}
          className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-5 py-3.5 text-base font-extrabold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.99]"
        >
          <Share2 className="h-5 w-5" />
          Compartir PDF (WhatsApp / Email / Otros)
        </button>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleDownload}
            className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
          >
            <Download className="h-4 w-4 text-slate-700" />
            Descargar PDF
          </button>

          <button
            type="button"
            onClick={handleEmail}
            className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
          >
            <Mail className="h-4 w-4 text-slate-700" />
            Enviar Email
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Copy className="h-4 w-4 text-slate-700" />
            )}
            {copied ? 'Copiado' : 'Copiar texto'}
          </button>
        </div>

        <p className="break-all text-center text-[11px] font-medium text-slate-500">
          Archivo: <span className="font-mono text-slate-700">{pdfBundle.filename}</span>
        </p>
      </div>

      {/* Vista previa visual del documento A4 (siempre nítida en móvil y escritorio) */}
      <div className="overflow-x-auto rounded-3xl border border-slate-300 bg-white p-3 sm:p-6 shadow-sm">
        <div className="w-full min-w-0 space-y-2.5 text-[11px] text-black">
          {settings.logoDataUrl && (
            <div className="flex justify-end">
              <img src={settings.logoDataUrl} alt="Logo" className="h-10 object-contain" />
            </div>
          )}

          {/* Cabecera */}
          <table className="w-full border-collapse border border-slate-600">
            <tbody>
              <tr className="bg-[#bdbdbd] font-bold">
                <td className="w-[32%] border border-slate-600 px-2 py-1">OBRA</td>
                <td colSpan={2} className="border border-slate-600 px-2 py-1 text-center italic">
                  ({parte.obra || 'SIN OBRA'})
                </td>
              </tr>
              <tr className="bg-[#bdbdbd] font-bold">
                <td className="border border-slate-600 px-2 py-1">FECHA</td>
                <td className="w-[20%] border border-slate-600 px-2 py-1 text-center">{dateInfo.dayMonth}</td>
                <td className="w-[48%] border border-slate-600 px-2 py-1 text-center">{dateInfo.year}</td>
              </tr>
            </tbody>
          </table>

          {/* Título */}
          <table className="w-full border-collapse border border-slate-600">
            <tbody>
              <tr className="bg-[#bdbdbd] font-bold">
                <td className="border border-slate-600 px-2 py-1 text-center text-xs uppercase">
                  {parte.tituloPdf || 'PARTE DIARIO DE OBRA'}
                </td>
              </tr>
              {subtitulo && (
                <tr className="bg-[#bdbdbd] font-bold">
                  <td className="border border-slate-600 px-2 py-1 text-center uppercase">
                    {subtitulo}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Subcontratas */}
          {parte.bloques?.subcontratas &&
            (parte.subcontratas || []).map((sub) => {
              const filas = (sub.filas || []).filter(
                (f) => f.nombre?.trim() || f.categoria?.trim() || f.descripcion?.trim()
              );
              if (!sub.nombre?.trim() && filas.length === 0) return null;
              return (
                <table key={sub.id} className="w-full border-collapse border border-slate-600">
                  <thead>
                    <tr className="bg-[#9fc5e8] font-bold">
                      <th className="w-[32%] border border-slate-600 px-2 py-1 text-left uppercase">
                        {sub.nombre || 'SUBCONTRATA'}
                      </th>
                      <th className="w-[22%] border border-slate-600 px-2 py-1 text-center whitespace-nowrap">
                        Nº Partida
                      </th>
                      <th className="w-[46%] border border-slate-600 px-2 py-1 text-left">
                        Descripción trabajos
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(filas.length ? filas : [{ id: 'empty', nombre: '', categoria: '', descripcion: '' }]).map((f) => (
                      <tr key={f.id}>
                        <td className="border border-slate-600 px-2 py-1 uppercase">{f.nombre}</td>
                        <td className="border border-slate-600 px-2 py-1 text-center font-mono font-semibold uppercase whitespace-nowrap">{f.categoria}</td>
                        <td className="border border-slate-600 px-2 py-1 uppercase">{f.descripcion}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              );
            })}

          {/* Horas */}
          {parte.bloques?.horas &&
            (parte.horas || []).some((h) => h.persona?.trim() || h.notas?.trim()) && (
              <table className="w-full border-collapse border border-slate-600">
                <thead>
                  <tr className="bg-[#9fc5e8] font-bold">
                    <th className="border border-slate-600 px-2 py-1 text-left">PERSONAL</th>
                    <th className="border border-slate-600 px-2 py-1 text-left">Oficio</th>
                    <th className="border border-slate-600 px-2 py-1 text-center">Horas</th>
                    <th className="border border-slate-600 px-2 py-1 text-left">Trabajo</th>
                  </tr>
                </thead>
                <tbody>
                  {parte.horas
                    .filter((h) => h.persona?.trim() || h.notas?.trim())
                    .map((h) => (
                      <tr key={h.id}>
                        <td className="border border-slate-600 px-2 py-1">{h.persona}</td>
                        <td className="border border-slate-600 px-2 py-1">{h.oficio}</td>
                        <td className="border border-slate-600 px-2 py-1 text-center">{h.horas} h</td>
                        <td className="border border-slate-600 px-2 py-1">{h.notas}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

          {/* Materiales */}
          {parte.bloques?.materiales &&
            (parte.materiales || []).some((m) => m.concepto?.trim()) && (
              <table className="w-full border-collapse border border-slate-600">
                <thead>
                  <tr className="bg-[#9fc5e8] font-bold">
                    <th className="border border-slate-600 px-2 py-1 text-left">MATERIAL / SUMINISTRO</th>
                    <th className="border border-slate-600 px-2 py-1 text-center">Cant.</th>
                    <th className="border border-slate-600 px-2 py-1 text-center">Ud.</th>
                  </tr>
                </thead>
                <tbody>
                  {parte.materiales
                    .filter((m) => m.concepto?.trim())
                    .map((m) => (
                      <tr key={m.id}>
                        <td className="border border-slate-600 px-2 py-1">{m.concepto}</td>
                        <td className="border border-slate-600 px-2 py-1 text-center">{m.cantidad}</td>
                        <td className="border border-slate-600 px-2 py-1 text-center">{m.unidad}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

          {/* Albaranes */}
          {parte.bloques?.albaranes && (
            <table className="w-full border-collapse border border-slate-600">
              <thead>
                <tr className="bg-[#9fc5e8] font-bold">
                  <th className="w-[32%] border border-slate-600 px-2 py-1 text-left">ALBARANES RECIBIDOS: Nº</th>
                  <th className="w-[20%] border border-slate-600 px-2 py-1 text-center">FECHA</th>
                  <th className="w-[48%] border border-slate-600 px-2 py-1 text-left">DESCRIPCIÓN / SUMINISTRO</th>
                </tr>
              </thead>
              <tbody>
                {(parte.albaranes || []).some((a) => a.numero?.trim() || a.descripcion?.trim()) ? (
                  parte.albaranes
                    .filter((a) => a.numero?.trim() || a.descripcion?.trim())
                    .map((a) => (
                      <tr key={a.id}>
                        <td className="border border-slate-600 px-2 py-1 uppercase">{a.numero}</td>
                        <td className="border border-slate-600 px-2 py-1 text-center">{a.fecha}</td>
                        <td className="border border-slate-600 px-2 py-1 uppercase">{a.descripcion}</td>
                      </tr>
                    ))
                ) : (
                  <tr>
                    <td className="border border-slate-600 px-2 py-1">-</td>
                    <td className="border border-slate-600 px-2 py-1 text-center">-</td>
                    <td className="border border-slate-600 px-2 py-1">SIN ALBARANES</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {/* Incidencias */}
          {parte.bloques?.incidencias && (
            <table className="w-full border-collapse border border-slate-600">
              <thead>
                <tr className="bg-[#bdbdbd] font-bold">
                  <th className="border border-slate-600 px-2 py-1 text-center">
                    INCIDENCIAS / ANOTACIONES DEL ENCARGADO
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="min-h-[40px] whitespace-pre-wrap border border-slate-600 px-2 py-2 align-top">
                    {parte.incidencias || 'SIN INCIDENCIAS'}
                  </td>
                </tr>
              </tbody>
            </table>
          )}

          {/* Fotos */}
          {parte.bloques?.fotos && (parte.fotos || []).length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="border border-slate-600 bg-[#bdbdbd] px-2 py-1 text-center font-bold">
                REPORTAJE FOTOGRÁFICO
              </div>
              <div className="grid grid-cols-2 gap-2">
                {parte.fotos.map((f) => (
                  <figure key={f.id} className="border border-slate-400 p-1">
                    <img src={f.dataUrl} alt={f.caption || 'Foto de obra'} className="h-32 w-full object-cover" />
                    {f.caption && <figcaption className="mt-1 text-[10px] text-slate-700">{f.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </div>
          )}

          {/* Firma */}
          {parte.bloques?.firma && parte.firma?.dataUrl && (
            <div className="flex justify-end pt-2">
              <div className="w-44 text-center">
                <div className="border border-slate-600 p-1">
                  <img src={parte.firma.dataUrl} alt="Firma" className="mx-auto h-14 object-contain" />
                </div>
                <p className="mt-1 font-bold">
                  Firmado: {parte.firma.firmante || parte.encargado || ''}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
