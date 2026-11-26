import React, { useEffect, useId, useRef } from 'react';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Eliminar',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      const value = dialog.returnValue;
      dialog.returnValue = '';
      if (value === 'confirm') {
        onConfirm?.();
      } else {
        onCancel?.();
      }
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onConfirm, onCancel]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      className="w-[min(92vw,400px)] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl"
    >
      <h1 id={titleId} className="text-lg font-bold text-slate-900">
        {title}
      </h1>
      {description && (
        <p id={descId} className="mt-2 text-sm text-slate-600 leading-relaxed">
          {description}
        </p>
      )}
      <form method="dialog" className="mt-6 flex items-center justify-end gap-3">
        <button
          type="submit"
          value="cancel"
          autoFocus
          className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98]"
        >
          {cancelLabel}
        </button>
        <button
          type="submit"
          value="confirm"
          className="min-h-[48px] rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 active:scale-[0.98]"
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
