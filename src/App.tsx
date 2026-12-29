import { useEffect, useMemo, useState } from 'react';
import rawConfig from './data/config.json';
import rawMenu from './data/menu.json';
import type { CartItem, Language, MenuAddOn, MenuItem, MenuSize, OrderSummary } from './types/menu';
import { validateAppData } from './utils/validation';
import { applyThemeColor } from './utils/format';
import { parseTableFromSearch } from './utils/table';
import {
  addItemToCart,
  calculateTotals,
  getCartCount,
  removeCartItem,
  updateCartItemQuantity,
} from './utils/cart';
import {
  clearAdminDraft,
  clearStoredCart,
  loadAdminDraft,
  loadCart,
  loadLanguage,
  saveAdminDraft,
  saveCart,
  saveLanguage,
} from './utils/storage';
import { generateOrderRef } from './utils/whatsapp';
import { getText } from './utils/i18n';
import { Header } from './components/Header';
import { Banners } from './components/Banners';
import { SearchBar } from './components/SearchBar';
import { CategoryChips } from './components/CategoryChips';
import { FoodCard } from './components/FoodCard';
import { ItemSheet } from './components/ItemSheet';
import { StickyCartBar } from './components/StickyCartBar';
import { CartSheet } from './components/CartSheet';
import { SendOrderModal } from './components/SendOrderModal';
import { TablePickerModal } from './components/TablePickerModal';
import { QrPrintPage } from './components/QrPrintPage';
import { AdminPage } from './components/AdminPage';
import { fetchRemoteMenuState, isSupabaseConfigured } from './lib/supabase';
import type { MenuData, RestaurantConfig } from './types/menu';

type AppView = 'menu' | 'qr' | 'admin';

function readHashView(): AppView {
  if (window.location.hash === '#qr') return 'qr';
  if (window.location.hash === '#admin') return 'admin';
  return 'menu';
}

export default function App() {
  const validated = useMemo(() => validateAppData(rawConfig, rawMenu), []);

  if ('errors' in validated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface p-6">
        <div className="max-w-lg rounded-3xl border border-red-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-extrabold text-red-700">Menu Configuration Error</h1>
          <p className="mt-1 text-sm text-stone-600">
            Please fix the following issues in <code>src/data/config.json</code> or{' '}
            <code>src/data/menu.json</code>:
          </p>
          <ul className="mt-3 list-disc space-y-1 ps-5 text-sm text-red-800">
            {validated.errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  return <MenuApp bundledConfig={validated.config} bundledMenu={validated.menu} />;
}

function MenuApp({
  bundledConfig,
  bundledMenu,
}: {
  bundledConfig: RestaurantConfig;
  bundledMenu: MenuData;
}) {
  const [previewDraft, setPreviewDraft] = useState<{
    config: RestaurantConfig;
    menu: MenuData;
  } | null>(() => {
    const saved = loadAdminDraft();
    if (!saved) return null;
    const checked = validateAppData(saved.config, saved.menu);
    if ('errors' in checked) return null;
    return { config: checked.config, menu: checked.menu };
  });

  const [remoteState, setRemoteState] = useState<{
    config: RestaurantConfig | null;
    menu: MenuData | null;
  }>({ config: null, menu: null });

  const config = previewDraft?.config ?? remoteState.config ?? bundledConfig;
  const menu = previewDraft?.menu ?? remoteState.menu ?? bundledMenu;

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    fetchRemoteMenuState(bundledConfig, bundledMenu)
      .then((res) => {
        if (!cancelled && (res.config || res.menu)) {
          setRemoteState(res);
        }
      })
      .catch(() => {
        // Keep bundled fallback quietly when offline or unreachable.
      });
    return () => {
      cancelled = true;
    };
  }, [bundledConfig, bundledMenu]);

  const [lang, setLang] = useState<Language>(() => loadLanguage(config.defaultLanguage));
  const [view, setView] = useState<AppView>(() => readHashView());
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [activeItem, setActiveItem] = useState<MenuItem | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderSummary, setOrderSummary] = useState<OrderSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const initialTable = useMemo(
    () => parseTableFromSearch(window.location.search, config.tables),
    [config.tables]
  );
  const [tableNumber, setTableNumber] = useState<number | null>(initialTable.table);
  const [tableModalReason, setTableModalReason] = useState<'missing' | 'invalid' | 'manual' | null>(
    initialTable.table === null && view === 'menu' ? initialTable.error : null
  );

  const t = getText(lang);

  useEffect(() => {
    applyThemeColor(config.themeColor);
    document.title = `${config.restaurantName[lang]} — QR Menu`;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    saveLanguage(lang);
  }, [config.restaurantName, config.themeColor, lang]);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleHashChange = () => setView(readHashView());

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const handleToggleLanguage = () => {
    setLang((prev) => (prev === 'en' ? 'ur' : 'en'));
  };

  const handleOpenQr = () => {
    window.location.hash = 'qr';
    setView('qr');
  };

  const handleOpenAdmin = () => {
    window.location.hash = 'admin';
    setView('admin');
  };

  const handleSaveAdminPreview = (nextConfig: RestaurantConfig, nextMenu: MenuData) => {
    saveAdminDraft(nextConfig, nextMenu);
    setPreviewDraft({ config: nextConfig, menu: nextMenu });
    setSelectedCategoryId('all');
  };

  const handleResetAdminPreview = () => {
    clearAdminDraft();
    setPreviewDraft(null);
    setSelectedCategoryId('all');
  };

  const handleBackToMenu = () => {
    window.location.hash = '';
    setView('menu');
    if (tableNumber === null) {
      setTableModalReason(initialTable.error ?? 'missing');
    }
  };

  const handleSelectTable = (num: number) => {
    setTableNumber(num);
    setTableModalReason(null);
    const url = new URL(window.location.href);
    url.searchParams.set('t', String(num));
    window.history.replaceState({}, '', url.toString());
  };

  const handleAddToCart = (payload: {
    item: MenuItem;
    size: MenuSize | null;
    addOns: MenuAddOn[];
    quantity: number;
    note: string;
  }) => {
    const result = addItemToCart(cart, {
      ...payload,
      maxItemQuantity: config.limits.maxItemQuantity,
      maxCartItems: config.limits.maxCartItems,
      maxNoteLength: config.limits.maxNoteLength,
    });
    if (result.error === 'soldOut') {
      showToast(t.soldOut);
      return;
    }
    if (result.error === 'cartFull') {
      showToast(t.maxQtyHint);
      return;
    }
    setCart(result.cart);
    showToast(`${payload.item.name[lang]} — ${t.addToCart}`);
  };

  const handleReviewOrder = () => {
    if (cart.length === 0 || tableNumber === null || !config.isOpen) return;
    const { subtotal, serviceCharge, total } = calculateTotals(cart, config.serviceChargePercent);
    const now = new Date();
    setIsCartOpen(false);
    setOrderSummary({
      orderRef: generateOrderRef(tableNumber, now),
      tableNumber,
      items: cart,
      subtotal,
      serviceCharge,
      serviceChargePercent: config.serviceChargePercent,
      total,
      createdAt: now,
    });
  };

  const handleClearCart = () => {
    setCart([]);
    clearStoredCart();
  };

  const qtyByItemId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const entry of cart) {
      map[entry.itemId] = (map[entry.itemId] ?? 0) + entry.quantity;
    }
    return map;
  }, [cart]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.items.filter((item) => {
      if (selectedCategoryId !== 'all' && item.categoryId !== selectedCategoryId) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.en.toLowerCase().includes(q) ||
        item.name.ur.toLowerCase().includes(q) ||
        item.description.en.toLowerCase().includes(q) ||
        item.description.ur.toLowerCase().includes(q)
      );
    });
  }, [menu.items, searchQuery, selectedCategoryId]);

  const visibleCategories = useMemo(() => {
    if (selectedCategoryId === 'all') return menu.categories;
    return menu.categories.filter((c) => c.id === selectedCategoryId);
  }, [menu.categories, selectedCategoryId]);

  const cartCount = getCartCount(cart);
  const { total: cartTotal } = calculateTotals(cart, config.serviceChargePercent);

  if (view === 'qr') {
    return (
      <div className={lang === 'ur' ? 'dir-rtl' : ''}>
        <QrPrintPage
          config={config}
          lang={lang}
          onBack={handleBackToMenu}
          onOpenAdmin={handleOpenAdmin}
        />
      </div>
    );
  }

  if (view === 'admin') {
    return (
      <AdminPage
        bundledConfig={bundledConfig}
        bundledMenu={bundledMenu}
        activeConfig={config}
        activeMenu={menu}
        isPreviewActive={previewDraft !== null}
        lang={lang}
        onSavePreview={handleSaveAdminPreview}
        onResetPreview={handleResetAdminPreview}
        onBackToMenu={handleBackToMenu}
        onOpenQrPrint={handleOpenQr}
      />
    );
  }

  return (
    <div className={`min-h-screen bg-surface pb-28 ${lang === 'ur' ? 'dir-rtl' : ''}`}>
      <Header
        config={config}
        lang={lang}
        tableNumber={tableNumber}
        onToggleLanguage={handleToggleLanguage}
        onOpenTablePicker={() => setTableModalReason('manual')}
        onOpenQrPrint={handleOpenQr}
      />

      {previewDraft && (
        <div className="mx-auto max-w-3xl px-4 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-950">
            <span>{t.localPreviewBanner}</span>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleOpenAdmin}
                className="rounded-lg bg-blue-700 px-2.5 py-1.5 font-bold text-white hover:bg-blue-800"
              >
                {t.openAdmin}
              </button>
              <button
                type="button"
                onClick={handleResetAdminPreview}
                className="rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 font-bold text-blue-900 hover:bg-blue-100"
              >
                {t.resetPreview}
              </button>
            </div>
          </div>
        </div>
      )}

      <Banners config={config} lang={lang} isOnline={isOnline} />

      <SearchBar value={searchQuery} lang={lang} onChange={setSearchQuery} />

      <CategoryChips
        categories={menu.categories}
        selectedId={selectedCategoryId}
        lang={lang}
        onSelect={setSelectedCategoryId}
      />

      <main className="mx-auto max-w-3xl space-y-6 px-4 pt-1">
        {filteredItems.length === 0 ? (
          <div className="rounded-3xl border border-stone-200 bg-white py-14 text-center shadow-sm">
            <p className="text-base font-bold text-stone-700">{t.noResults}</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategoryId('all');
              }}
              className="mt-3 min-h-[48px] rounded-xl bg-brand-light px-5 text-sm font-bold text-brand-dark"
            >
              {t.all}
            </button>
          </div>
        ) : (
          visibleCategories.map((cat) => {
            const itemsInCat = filteredItems.filter((i) => i.categoryId === cat.id);
            if (itemsInCat.length === 0) return null;
            return (
              <section key={cat.id} aria-labelledby={`cat-${cat.id}`}>
                <h2
                  id={`cat-${cat.id}`}
                  className="mb-3 text-lg font-extrabold text-stone-900"
                >
                  {cat.name[lang]}
                </h2>
                <div className="space-y-3">
                  {itemsInCat.map((item) => (
                    <FoodCard
                      key={item.id}
                      item={item}
                      currency={config.currency}
                      lang={lang}
                      quantityInCart={qtyByItemId[item.id] ?? 0}
                      disabled={!config.isOpen}
                      onOpen={setActiveItem}
                    />
                  ))}
                </div>
              </section>
            );
          })
        )}

        <footer className="pb-4 pt-6 text-center text-xs text-stone-500">
          <p className="font-semibold text-stone-600">{config.tagline[lang]}</p>
          <p className="mt-1">{t.privacyFooter}</p>
          <div className="mt-3">
            <button
              type="button"
              onClick={handleOpenAdmin}
              className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-stone-400 underline decoration-stone-300 underline-offset-2 hover:text-stone-700"
            >
              {t.manageMenu}
            </button>
          </div>
        </footer>
      </main>

      <StickyCartBar
        itemCount={cartCount}
        total={cartTotal}
        currency={config.currency}
        lang={lang}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <ItemSheet
        item={activeItem}
        config={config}
        lang={lang}
        onClose={() => setActiveItem(null)}
        onAddToCart={handleAddToCart}
      />

      <CartSheet
        open={isCartOpen}
        cart={cart}
        config={config}
        lang={lang}
        tableNumber={tableNumber}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={(key, delta) =>
          setCart((prev) =>
            updateCartItemQuantity(prev, key, delta, config.limits.maxItemQuantity)
          )
        }
        onRemoveItem={(key) => setCart((prev) => removeCartItem(prev, key))}
        onClearCart={handleClearCart}
        onOpenTablePicker={() => {
          setIsCartOpen(false);
          setTableModalReason('manual');
        }}
        onReviewOrder={handleReviewOrder}
      />

      <SendOrderModal
        order={orderSummary}
        config={config}
        lang={lang}
        onClose={() => {
          setOrderSummary(null);
          setIsCartOpen(true);
        }}
        onClearAndClose={() => {
          setOrderSummary(null);
          handleClearCart();
        }}
      />

      <TablePickerModal
        open={tableModalReason !== null}
        tables={config.tables}
        selectedTable={tableNumber}
        reason={tableModalReason ?? 'missing'}
        lang={lang}
        onSelect={handleSelectTable}
        onClose={
          tableModalReason === 'manual' ? () => setTableModalReason(null) : undefined
        }
      />

      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 top-20 z-50 mx-auto w-fit max-w-[90vw] rounded-full bg-stone-900 px-5 py-2.5 text-center text-sm font-bold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
