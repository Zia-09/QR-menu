import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { AlertTriangle, ArrowLeft, Printer, Settings2 } from 'lucide-react';
import type { Language, RestaurantConfig } from '../types/menu';
import { buildTableQrUrl, isLocalOrUnsafeUrl } from '../utils/table';
import { getText } from '../utils/i18n';

interface QrPrintPageProps {
  config: RestaurantConfig;
  lang: Language;
  onBack: () => void;
  onOpenAdmin?: () => void;
}

interface GeneratedCard {
  tableNumber: number;
  url: string;
  dataUrl: string;
}

export function QrPrintPage({ config, lang, onBack, onOpenAdmin }: QrPrintPageProps) {
  const t = getText(lang);
  const [liveUrl, setLiveUrl] = useState(config.liveUrl || '');
  const [cards, setCards] = useState<GeneratedCard[]>([]);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const urlTrimmed = liveUrl.trim();
  const isBlocked = urlTrimmed === '' || isLocalOrUnsafeUrl(urlTrimmed);

  useEffect(() => {
    let cancelled = false;
    if (isBlocked) {
      setCards([]);
      setGenerationError(null);
      return;
    }

    async function generateAll() {
      try {
        const list = await Promise.all(
          config.tables.map(async (tableNumber) => {
            const url = buildTableQrUrl(urlTrimmed, tableNumber);
            const dataUrl = await QRCode.toDataURL(url, {
              width: 360,
              margin: 2,
              errorCorrectionLevel: 'M',
              color: {
                dark: '#1C1917',
                light: '#FFFFFF',
              },
            });
            return { tableNumber, url, dataUrl };
          })
        );
        if (!cancelled) {
          setCards(list);
          setGenerationError(null);
        }
      } catch {
        if (!cancelled) {
          setGenerationError(t.liveUrlError);
          setCards([]);
        }
      }
    }

    generateAll();
    return () => {
      cancelled = true;
    };
  }, [config.tables, isBlocked, t.liveUrlError, urlTrimmed]);

  return (
    <div className="min-h-screen bg-stone-100 pb-12">
      <div className="no-print border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[48px] items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 text-sm font-bold text-stone-800 hover:bg-stone-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t.backToMenu}</span>
            </button>

            <div className="flex items-center gap-2">
              {onOpenAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="flex min-h-[48px] items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 text-sm font-bold text-stone-800 hover:bg-stone-50"
                >
                  <Settings2 className="h-4 w-4" />
                  <span>{t.manageMenu}</span>
                </button>
              )}
              <button
                type="button"
                disabled={isBlocked || cards.length === 0}
                onClick={() => window.print()}
                className="flex min-h-[48px] items-center gap-2 rounded-xl bg-brand px-5 text-sm font-extrabold text-white shadow-sm hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                <Printer className="h-4 w-4" />
                <span>{t.printButton}</span>
              </button>
            </div>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold text-stone-900">{t.printTitle}</h1>
          <p className="mt-1 text-sm text-stone-600">{t.printSubtitle}</p>

          <div className="mt-4">
            <label htmlFor="live-url" className="block text-sm font-bold text-stone-800">
              {t.liveUrlLabel}
            </label>
            <input
              id="live-url"
              type="url"
              dir="ltr"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              placeholder={t.liveUrlPlaceholder}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-stone-300 bg-white px-4 text-sm text-stone-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          {isBlocked && (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <span>{t.liveUrlError}</span>
            </div>
          )}

          {generationError && (
            <p className="mt-2 text-sm font-semibold text-red-600">{generationError}</p>
          )}
        </div>
      </div>

      {cards.length > 0 && (
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 p-6 sm:grid-cols-2 print-grid">
          {cards.map((card) => (
            <div
              key={card.tableNumber}
              className="print-card flex flex-col items-center rounded-3xl border-2 border-stone-300 bg-white p-6 text-center shadow-sm"
            >
              <img
                src={config.logo}
                alt={config.restaurantName.en}
                onError={(e) => {
                  e.currentTarget.src = '/images/placeholder.svg';
                }}
                className="h-14 w-14 rounded-2xl border border-stone-200 object-cover"
              />
              <h2 className="mt-2 text-xl font-extrabold text-stone-900">
                {config.restaurantName.en}
              </h2>
              <p className="font-urdu text-lg font-bold text-stone-700" dir="rtl">
                {config.restaurantName.ur}
              </p>

              <div className="mt-3 inline-block rounded-full bg-brand px-6 py-1.5 text-lg font-extrabold text-white">
                Table {card.tableNumber} / ٹیبل {card.tableNumber}
              </div>

              <img
                src={card.dataUrl}
                alt={`QR code for table ${card.tableNumber}`}
                className="mt-4 h-56 w-56 rounded-2xl border border-stone-200 bg-white p-2"
              />

              <p className="mt-3 text-xs font-bold text-stone-800">{t.scanInstructionEn}</p>
              <p className="mt-1 font-urdu text-xs font-bold text-stone-700" dir="rtl">
                {t.scanInstructionUr}
              </p>
              <p className="mt-2 break-all text-[10px] text-stone-400" dir="ltr">
                {card.url}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
