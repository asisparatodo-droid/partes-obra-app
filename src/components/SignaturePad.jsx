import React, { useEffect, useRef, useState } from 'react';
import { Eraser } from 'lucide-react';

export function SignaturePad({ value, onChange }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(Boolean(value?.dataUrl));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (value?.dataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = value.dataUrl;
      setHasStroke(true);
    } else {
      setHasStroke(false);
    }
  }, [value?.dataUrl]);

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const ctx = canvasRef.current.getContext('2d');
    const { x, y } = getCoords(e);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasStroke(true);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    onChange({ ...(value || {}), dataUrl });
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
    onChange({ ...(value || {}), dataUrl: '' });
  };

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="firma-firmante" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
          Nombre del firmante (opcional)
        </label>
        <input
          id="firma-firmante"
          name="firmante"
          type="text"
          value={value?.firmante || ''}
          onChange={(e) => onChange({ ...(value || {}), firmante: e.target.value })}
          placeholder="Ej. Javier Pedrosa"
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400"
        />
      </div>

      <div className="overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-white">
        <canvas
          ref={canvasRef}
          width={640}
          height={220}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="h-44 w-full touch-none cursor-crosshair block"
        />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{hasStroke ? 'Firma capturada' : 'Firma con el dedo o el ratón en el recuadro'}</span>
        <button
          type="button"
          onClick={clearSignature}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Eraser className="h-4 w-4" />
          Limpiar
        </button>
      </div>
    </div>
  );
}
