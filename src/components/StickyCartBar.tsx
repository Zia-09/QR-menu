import { ShoppingBag } from 'lucide-react';
import type { Language } from '../types/menu';
import { formatPrice } from '../utils/format';
import { getText } from '../utils/i18n';

interface StickyCartBarProps {
  itemCount: number;
  total: number;
  currency: string;
  lang: Language;
  onOpenCart: () => void;
}

export function StickyCartBar({
  itemCount,
  total,
  currency,
  lang,
  onOpenCart,
}: StickyCartBarProps) {
  if (itemCount <= 0) return null;
  const t = getText(lang);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-4 pt-2 pointer-events-none">
      <div className="mx-auto max-w-3xl pointer-events-auto">
        <button
          type="button"
          onClick={onOpenCart}
          className="flex min-h-[56px] w-full items-center justify-between rounded-2xl bg-brand px-5 text-white shadow-xl shadow-brand/30 transition hover:bg-brand-dark active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-8 min-w-[32px] items-center justify-center rounded-xl bg-white/20 px-2 text-sm font-extrabold">
              {itemCount}
            </span>
            <span className="text-base font-extrabold">
              {t.viewCart}
              <span className="ms-1.5 text-xs font-medium text-white/85">
                ({itemCount} {itemCount === 1 ? t.item : t.items})
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 text-base font-extrabold">
            <span>{formatPrice(total, currency)}</span>
            <ShoppingBag className="h-5 w-5" />
          </div>
        </button>
      </div>
    </div>
  );
}
