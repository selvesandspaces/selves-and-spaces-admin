'use client';

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

// General-purpose modal on the native <dialog> (focus trap, Esc, top-layer backdrop), like ConfirmDialog.
// Controlled: the parent owns `open` and handles onClose. `footer` renders in a sticky action bar.
export default function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const width = size === 'lg' ? 'max-w-2xl' : size === 'sm' ? 'max-w-sm' : 'max-w-lg';

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault(); // Esc: the parent decides
        onClose?.();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose?.(); // click on the backdrop
      }}
      className={`m-auto w-[calc(100%-2rem)] ${width} max-h-[90vh] rounded-2xl bg-mist p-0 shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm`}
    >
      {open && (
        <div className="flex max-h-[90vh] flex-col">
          <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-3">
            <h2 id={titleId} className="text-lg font-serif font-semibold text-ink">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-1 text-muted hover:text-ink hover:bg-lilac/20 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 pb-4">{children}</div>
          {footer && <div className="flex justify-end gap-2 border-t border-lilac/40 px-6 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
