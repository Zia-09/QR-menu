import { useState } from 'react';
import { AlertTriangle, Check, Copy, MessageCircle, X } from 'lucide-react';
import type { Language, OrderSummary, RestaurantConfig } from '../types/menu';
import { buildWhatsAppMessage, buildWhatsAppUrl, isWhatsAppUrlLong } from '../utils/whatsapp';
import { getText } from '../utils/i18n';

interface SendOrderModalProps {
  order: OrderSummary | null;
  config: RestaurantConfig;
  lang: Language;
  onClose: () => void;
  onClearAndClose: () => void;
}

export function SendOrderModal({
  order,
  config,
  lang,
  onClose,
  onClearAndClose,
}: SendOrderModalProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');

  if (!order) return null;
  const t = getText(lang);
  const message = buildWhatsAppMessage(order, config, lang);
  const whatsappUrl = buildWhatsAppUrl(config.whatsappNumber, message);
  const isLong = isWhatsAppUrlLong(whatsappUrl);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 2500);
    } catch {
      setCopyState('error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/65 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.sendTitle}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 className="text-xl font-extrabold text-stone-900">{t.sendTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-stone-700 hover:bg-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <span>{t.sendWarning}</span>
          </div>

          {isLong && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-900">
              {t.longOrderWarning}
            </div>
          )}

          <div>
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-stone-500">
              {t.previewLabel}
            </p>
            <pre
              dir={lang === 'ur' ? 'rtl' : 'ltr'}
              className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words rounded-2xl border border-stone-200 bg-white p-4 font-sans text-sm leading-relaxed text-stone-800 shadow-inner select-all"
            >
              {message}
            </pre>
          </div>

          <p className="text-xs text-stone-600">{t.staffNote}</p>

          {copyState === 'error' && (
            <p className="text-xs font-semibold text-red-600">{t.copyFailed}</p>
          )}
        </div>

        <div className="space-y-2.5 border-t border-stone-200 bg-white px-5 py-4">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-base font-extrabold text-white shadow-md transition hover:bg-emerald-700 active:scale-[0.99]"
          >
            <MessageCircle className="h-5 w-5" />
            <span>{t.openWhatsApp}</span>
          </a>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold text-stone-800 hover:bg-stone-50"
            >
              {copyState === 'copied' ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span className="text-emerald-700">{t.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>{t.copyOrder}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm font-bold text-stone-700 hover:bg-stone-100"
            >
              {t.backToCart}
            </button>
          </div>

          <button
            type="button"
            onClick={onClearAndClose}
            className="min-h-[44px] w-full rounded-xl text-xs font-bold text-stone-500 underline hover:text-stone-800"
          >
            {t.clearAfterSend}
          </button>
        </div>
      </div>
    </div>
  );
}
