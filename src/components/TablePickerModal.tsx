import { AlertTriangle, UtensilsCrossed } from 'lucide-react';
import type { Language } from '../types/menu';
import { getText } from '../utils/i18n';

interface TablePickerModalProps {
  open: boolean;
  tables: number[];
  selectedTable: number | null;
  reason: 'missing' | 'invalid' | 'manual';
  lang: Language;
  onSelect: (tableNumber: number) => void;
  onClose?: () => void;
}

export function TablePickerModal({
  open,
  tables,
  selectedTable,
  reason,
  lang,
  onSelect,
  onClose,
}: TablePickerModalProps) {
  if (!open) return null;
  const t = getText(lang);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.selectTableTitle}
    >
      <div className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-light text-brand-dark">
            {reason === 'invalid' ? (
              <AlertTriangle className="h-6 w-6" />
            ) : (
              <UtensilsCrossed className="h-6 w-6" />
            )}
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-stone-900">{t.selectTableTitle}</h2>
            <p className="text-sm text-stone-600">
              {reason === 'invalid' ? t.selectTableInvalid : t.selectTableMissing}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-2.5">
          {tables.map((num) => {
            const active = selectedTable === num;
            return (
              <button
                key={num}
                type="button"
                onClick={() => onSelect(num)}
                className={`flex min-h-[56px] flex-col items-center justify-center rounded-2xl border-2 text-lg font-extrabold transition active:scale-95 ${
                  active
                    ? 'border-brand bg-brand text-white shadow-sm'
                    : 'border-stone-200 bg-white text-stone-800 hover:border-brand/50 hover:bg-brand-light/40'
                }`}
              >
                <span>{num}</span>
              </button>
            );
          })}
        </div>

        {reason === 'manual' && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="mt-4 min-h-[48px] w-full rounded-xl border border-stone-200 bg-white text-sm font-bold text-stone-700 hover:bg-stone-50"
          >
            {t.backToMenu}
          </button>
        )}
      </div>
    </div>
  );
}
