import { Flame, Plus, Sparkles } from 'lucide-react';
import type { Language, MenuItem } from '../types/menu';
import { formatPrice } from '../utils/format';
import { getText } from '../utils/i18n';

interface FoodCardProps {
  item: MenuItem;
  currency: string;
  lang: Language;
  quantityInCart: number;
  disabled: boolean;
  onOpen: (item: MenuItem) => void;
}

export function FoodCard({
  item,
  currency,
  lang,
  quantityInCart,
  disabled,
  onOpen,
}: FoodCardProps) {
  const t = getText(lang);
  const hasMultipleSizes = item.sizes.length > 0;
  const startingPrice = hasMultipleSizes
    ? Math.min(...item.sizes.map((s) => s.price))
    : item.price;

  return (
    <article
      className={`group flex items-stretch gap-3 rounded-2xl border bg-white p-3 shadow-sm transition ${
        item.soldOut
          ? 'border-stone-200 opacity-60 grayscale'
          : 'border-stone-200/80 hover:border-brand/40 hover:shadow-md'
      }`}
    >
      <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-32 sm:w-32">
        <img
          src={item.image || '/images/placeholder.svg'}
          alt={item.name[lang]}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            if (!e.currentTarget.src.endsWith('/images/placeholder.svg')) {
              e.currentTarget.src = '/images/placeholder.svg';
            }
          }}
          className="h-full w-full object-cover"
        />
        {item.soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-stone-900/55 px-2 text-center">
            <span className="rounded-full bg-stone-900/90 px-2.5 py-1 text-xs font-bold text-white">
              {t.soldOut}
            </span>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            {item.popular && !item.soldOut && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                <Sparkles className="h-3 w-3" />
                {t.popular}
              </span>
            )}
            {item.spicy && !item.soldOut && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
                <Flame className="h-3 w-3" />
                {t.spicy}
              </span>
            )}
          </div>

          <h3 className="mt-1 text-base font-extrabold leading-snug text-stone-900">
            {item.name[lang]}
          </h3>
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-stone-600 sm:text-sm">
            {item.description[lang]}
          </p>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="text-sm font-extrabold text-stone-900 sm:text-base">
            {hasMultipleSizes && (
              <span className="me-1 text-xs font-medium text-stone-500">{t.from}</span>
            )}
            {formatPrice(startingPrice, currency)}
          </div>

          <button
            type="button"
            disabled={item.soldOut || disabled}
            onClick={() => onOpen(item)}
            className={`relative flex min-h-[48px] min-w-[84px] items-center justify-center gap-1 rounded-xl px-4 text-sm font-bold transition active:scale-95 ${
              item.soldOut || disabled
                ? 'cursor-not-allowed bg-stone-200 text-stone-500'
                : 'bg-brand text-white shadow-sm hover:bg-brand-dark'
            }`}
          >
            {item.soldOut ? (
              <span>{t.soldOut}</span>
            ) : (
              <>
                <Plus className="h-4 w-4 shrink-0" />
                <span>{t.add}</span>
                {quantityInCart > 0 && (
                  <span className="ms-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1 text-[11px] font-extrabold text-brand-dark">
                    {quantityInCart}
                  </span>
                )}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
