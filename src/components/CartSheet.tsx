import { Minus, Plus, Trash2, UtensilsCrossed, X } from 'lucide-react';
import type { CartItem, Language, RestaurantConfig } from '../types/menu';
import { calculateTotals, getLineTotal } from '../utils/cart';
import { formatPrice } from '../utils/format';
import { getText } from '../utils/i18n';

interface CartSheetProps {
  open: boolean;
  cart: CartItem[];
  config: RestaurantConfig;
  lang: Language;
  tableNumber: number | null;
  onClose: () => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onClearCart: () => void;
  onOpenTablePicker: () => void;
  onReviewOrder: () => void;
}

export function CartSheet({
  open,
  cart,
  config,
  lang,
  tableNumber,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOpenTablePicker,
  onReviewOrder,
}: CartSheetProps) {
  if (!open) return null;
  const t = getText(lang);
  const { subtotal, serviceCharge, total } = calculateTotals(cart, config.serviceChargePercent);
  const canProceed = cart.length > 0 && config.isOpen && tableNumber !== null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/60 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.yourOrder}
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div>
            <h2 className="text-xl font-extrabold text-stone-900">{t.yourOrder}</h2>
            <button
              type="button"
              onClick={onOpenTablePicker}
              className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-brand-dark hover:underline"
            >
              <UtensilsCrossed className="h-3.5 w-3.5" />
              {tableNumber !== null ? `${t.table} ${tableNumber}` : t.chooseTable}
            </button>
          </div>

          <div className="flex items-center gap-1">
            {cart.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="min-h-[48px] rounded-xl px-3 text-sm font-bold text-red-600 hover:bg-red-50"
              >
                {t.clearCart}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-stone-700 hover:bg-stone-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-lg font-bold text-stone-700">{t.emptyCart}</p>
              <p className="mt-1 text-sm text-stone-500">{t.emptyCartHint}</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {cart.map((entry) => (
                <li
                  key={entry.cartKey}
                  className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-extrabold text-stone-900">
                        {entry.name[lang]}
                      </h3>
                      {entry.sizeName && (
                        <p className="text-xs font-semibold text-stone-600">
                          {entry.sizeName[lang]}
                        </p>
                      )}
                      {entry.addOns.length > 0 && (
                        <p className="mt-0.5 text-xs text-stone-600">
                          + {entry.addOns.map((a) => a.name[lang]).join(', ')}
                        </p>
                      )}
                      {entry.note && (
                        <p className="mt-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
                          “{entry.note}”
                        </p>
                      )}
                    </div>

                    <div className="text-end text-sm font-extrabold text-stone-900">
                      {formatPrice(getLineTotal(entry), config.currency)}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex items-center rounded-xl border border-stone-200 bg-stone-50">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => onUpdateQty(entry.cartKey, -1)}
                        className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-s-xl text-stone-700 hover:bg-stone-100 active:scale-95"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[32px] text-center text-sm font-extrabold text-stone-900">
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={entry.quantity >= config.limits.maxItemQuantity}
                        onClick={() => onUpdateQty(entry.cartKey, 1)}
                        className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-e-xl text-stone-700 hover:bg-stone-100 active:scale-95 disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(entry.cartKey)}
                      className="flex min-h-[48px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>{t.remove}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-stone-200 bg-white px-5 py-4">
          <div className="space-y-1.5 text-sm">
            {config.serviceChargePercent > 0 && (
              <>
                <div className="flex justify-between text-stone-600">
                  <span>{t.subtotal}</span>
                  <span className="font-semibold">{formatPrice(subtotal, config.currency)}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>
                    {t.serviceCharge} ({config.serviceChargePercent}%)
                  </span>
                  <span className="font-semibold">
                    {formatPrice(serviceCharge, config.currency)}
                  </span>
                </div>
              </>
            )}
            <div className="flex justify-between pt-1 text-lg font-extrabold text-stone-900">
              <span>{t.total}</span>
              <span>{formatPrice(total, config.currency)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={!canProceed}
            onClick={() => {
              if (tableNumber === null) {
                onOpenTablePicker();
              } else {
                onReviewOrder();
              }
            }}
            className="mt-3 flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-brand px-5 text-base font-extrabold text-white shadow-md transition hover:bg-brand-dark active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            {!config.isOpen
              ? t.closedButton
              : tableNumber === null
                ? t.chooseTable
                : t.reviewOrder}
          </button>
        </div>
      </div>
    </div>
  );
}
