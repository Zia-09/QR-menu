import { useEffect, useState } from 'react';
import { Flame, Minus, Plus, Sparkles, X } from 'lucide-react';
import type { Language, MenuAddOn, MenuItem, MenuSize, RestaurantConfig } from '../types/menu';
import { formatPrice } from '../utils/format';
import { getText } from '../utils/i18n';

interface ItemSheetProps {
  item: MenuItem | null;
  config: RestaurantConfig;
  lang: Language;
  onClose: () => void;
  onAddToCart: (payload: {
    item: MenuItem;
    size: MenuSize | null;
    addOns: MenuAddOn[];
    quantity: number;
    note: string;
  }) => void;
}

export function ItemSheet({ item, config, lang, onClose, onAddToCart }: ItemSheetProps) {
  const t = getText(lang);
  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(null);
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (item) {
      setSelectedSizeId(item.sizes.length > 0 ? item.sizes[0].id : null);
      setSelectedAddOnIds([]);
      setQuantity(1);
      setNote('');
    }
  }, [item]);

  if (!item) return null;

  const selectedSize =
    item.sizes.find((s) => s.id === selectedSizeId) ?? (item.sizes.length > 0 ? item.sizes[0] : null);
  const selectedAddOns = item.addOns.filter((a) => selectedAddOnIds.includes(a.id));
  const basePrice = selectedSize ? selectedSize.price : item.price;
  const addOnsPrice = selectedAddOns.reduce((sum, a) => sum + a.price, 0);
  const totalPrice = (basePrice + addOnsPrice) * quantity;

  const toggleAddOn = (id: string) => {
    setSelectedAddOnIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    onAddToCart({
      item,
      size: selectedSize,
      addOns: selectedAddOns,
      quantity,
      note,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/60 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={item.name[lang]}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 w-full shrink-0 bg-stone-100">
          <img
            src={item.image || '/images/placeholder.svg'}
            alt={item.name[lang]}
            onError={(e) => {
              if (!e.currentTarget.src.endsWith('/images/placeholder.svg')) {
                e.currentTarget.src = '/images/placeholder.svg';
              }
            }}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute end-3 top-3 flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-white/95 text-stone-800 shadow-md transition active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              {item.popular && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t.popular}
                </span>
              )}
              {item.spicy && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                  <Flame className="h-3.5 w-3.5" />
                  {t.spicy}
                </span>
              )}
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-stone-900">{item.name[lang]}</h2>
            <p className="mt-1 text-sm leading-relaxed text-stone-600">
              {item.description[lang]}
            </p>
          </div>

          {item.sizes.length > 0 && (
            <section>
              <h3 className="mb-2 text-sm font-bold text-stone-800">{t.size}</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {item.sizes.map((size) => {
                  const active = selectedSize?.id === size.id;
                  return (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => setSelectedSizeId(size.id)}
                      className={`flex min-h-[52px] items-center justify-between rounded-xl border-2 px-4 text-sm font-bold transition ${
                        active
                          ? 'border-brand bg-brand-light text-brand-dark'
                          : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-50'
                      }`}
                    >
                      <span>{size.name[lang]}</span>
                      <span>{formatPrice(size.price, config.currency)}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {item.addOns.length > 0 && (
            <section>
              <h3 className="mb-2 text-sm font-bold text-stone-800">{t.addOns}</h3>
              <div className="space-y-2">
                {item.addOns.map((addOn) => {
                  const checked = selectedAddOnIds.includes(addOn.id);
                  return (
                    <button
                      key={addOn.id}
                      type="button"
                      onClick={() => toggleAddOn(addOn.id)}
                      className={`flex min-h-[52px] w-full items-center justify-between rounded-xl border-2 px-4 text-sm font-semibold transition ${
                        checked
                          ? 'border-brand bg-brand-light text-brand-dark'
                          : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded border-2 text-xs font-bold ${
                            checked
                              ? 'border-brand bg-brand text-white'
                              : 'border-stone-300 bg-white'
                          }`}
                        >
                          {checked ? '✓' : ''}
                        </span>
                        {addOn.name[lang]}
                      </span>
                      <span className="font-bold">+{formatPrice(addOn.price, config.currency)}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          <section>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="item-note" className="text-sm font-bold text-stone-800">
                {t.noteLabel}
              </label>
              <span className="text-xs text-stone-500">
                {note.length}/{config.limits.maxNoteLength}
              </span>
            </div>
            <textarea
              id="item-note"
              rows={2}
              value={note}
              maxLength={config.limits.maxNoteLength}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.notePlaceholder}
              className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </section>
        </div>

        <div className="border-t border-stone-200 bg-white px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-stone-200 bg-stone-50">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-s-xl text-stone-700 hover:bg-stone-100 active:scale-95"
              >
                <Minus className="h-5 w-5" />
              </button>
              <span className="min-w-[36px] text-center text-base font-extrabold text-stone-900">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= config.limits.maxItemQuantity}
                onClick={() =>
                  setQuantity((q) => Math.min(config.limits.maxItemQuantity, q + 1))
                }
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-e-xl text-stone-700 hover:bg-stone-100 active:scale-95 disabled:opacity-40"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>

            <button
              type="button"
              disabled={item.soldOut || !config.isOpen}
              onClick={handleConfirm}
              className="flex min-h-[52px] flex-1 items-center justify-between rounded-xl bg-brand px-5 text-sm font-extrabold text-white shadow-md transition hover:bg-brand-dark active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              <span>{config.isOpen ? t.addToCart : t.closedButton}</span>
              <span>{formatPrice(totalPrice, config.currency)}</span>
            </button>
          </div>
          {quantity >= config.limits.maxItemQuantity && (
            <p className="mt-1.5 text-center text-xs text-amber-700">{t.maxQtyHint}</p>
          )}
        </div>
      </div>
    </div>
  );
}
