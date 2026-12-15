import { useEffect } from 'react';
import { ExpenseReceipt, Language } from '../types/expense';
import { getT } from '../i18n/translations';

interface ReceiptModalProps {
  lang: Language;
  receipt: ExpenseReceipt | null;
  note?: string;
  onClose: () => void;
}

export function ReceiptModal({ lang, receipt, note, onClose }: ReceiptModalProps) {
  const t = getT(lang);

  useEffect(() => {
    if (!receipt) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [receipt, onClose]);

  if (!receipt) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-lowest/80 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.receiptPreviewLabel}
    >
      <div
        className="w-full max-w-md bg-surface-container border border-outline-variant rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant">
          <div className="min-w-0">
            <h3 className="font-display text-base font-semibold text-on-surface truncate">
              {receipt.name}
            </h3>
            {note && (
              <p className="text-xs text-on-surface-variant truncate">{note}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-4 bg-surface-container-low flex items-center justify-center">
          <img
            src={receipt.dataUrl}
            alt={t.receiptFor(note || receipt.name)}
            referrerPolicy="no-referrer"
            className="max-h-[65vh] w-auto rounded-xl border border-outline-variant object-contain"
          />
        </div>
      </div>
    </div>
  );
}
