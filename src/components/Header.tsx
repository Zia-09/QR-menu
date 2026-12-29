import { QrCode, UtensilsCrossed, Globe } from 'lucide-react';
import type { Language, RestaurantConfig } from '../types/menu';
import { getText } from '../utils/i18n';

interface HeaderProps {
  config: RestaurantConfig;
  lang: Language;
  tableNumber: number | null;
  onToggleLanguage: () => void;
  onOpenTablePicker: () => void;
  onOpenQrPrint: () => void;
}

export function Header({
  config,
  lang,
  tableNumber,
  onToggleLanguage,
  onOpenTablePicker,
  onOpenQrPrint,
}: HeaderProps) {
  const t = getText(lang);

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={config.logo}
            alt={config.restaurantName[lang]}
            onError={(e) => {
              e.currentTarget.src = '/images/placeholder.svg';
            }}
            className="h-12 w-12 shrink-0 rounded-2xl border border-stone-200 bg-white object-cover shadow-sm"
          />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-extrabold leading-tight text-stone-900">
              {config.restaurantName[lang]}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-600">
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  config.isOpen ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    config.isOpen ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                />
                {config.isOpen ? t.openStatus : t.closedStatus}
              </span>
              <span className="hidden truncate sm:inline">{config.openingHours[lang]}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenTablePicker}
            title={t.tableWarningChange}
            className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-brand/30 bg-brand-light px-3 text-sm font-bold text-brand-dark transition active:scale-95"
          >
            <UtensilsCrossed className="h-4 w-4 shrink-0" />
            <span>{tableNumber !== null ? `${t.table} ${tableNumber}` : t.chooseTable}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={lang === 'en' ? 'Switch to Urdu' : 'Switch to English'}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 text-sm font-bold text-stone-800 shadow-sm transition hover:bg-stone-50 active:scale-95"
          >
            <Globe className="h-4 w-4 shrink-0" />
            <span>{lang === 'en' ? 'اردو' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenQrPrint}
            aria-label={t.qrPrint}
            title={t.qrPrint}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 shadow-sm transition hover:bg-stone-50 active:scale-95"
          >
            <QrCode className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
