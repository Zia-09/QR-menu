import { WifiOff, Clock, Info } from 'lucide-react';
import type { Language, RestaurantConfig } from '../types/menu';
import { getText } from '../utils/i18n';

interface BannersProps {
  config: RestaurantConfig;
  lang: Language;
  isOnline: boolean;
}

export function Banners({ config, lang, isOnline }: BannersProps) {
  const t = getText(lang);

  return (
    <div className="mx-auto max-w-3xl space-y-2 px-4 pt-3">
      {!isOnline && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <span>{t.offlineBanner}</span>
        </div>
      )}

      {!config.isOpen && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
        >
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p>{config.closedMessage[lang]}</p>
            <p className="mt-0.5 text-xs text-red-700">{config.openingHours[lang]}</p>
          </div>
        </div>
      )}

      {config.isSampleMenu && (
        <div
          role="note"
          className="flex items-start gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-sky-900"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
          <span>{t.sampleBanner}</span>
        </div>
      )}
    </div>
  );
}
