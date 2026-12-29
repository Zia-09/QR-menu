import type { CartItem, Language, MenuData, RestaurantConfig } from '../types/menu';

const CART_STORAGE_KEY = 'qr_menu_cart_v1';
const LANG_STORAGE_KEY = 'qr_menu_lang_v1';
const ADMIN_DRAFT_STORAGE_KEY = 'qr_menu_admin_draft_v1';

export interface AdminDraft {
  config: RestaurantConfig;
  menu: MenuData;
  updatedAt: string;
}

export function loadCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is CartItem =>
        entry &&
        typeof entry.cartKey === 'string' &&
        typeof entry.itemId === 'string' &&
        typeof entry.unitPrice === 'number' &&
        typeof entry.quantity === 'number' &&
        entry.quantity > 0 &&
        Array.isArray(entry.addOns)
    );
  } catch {
    return [];
  }
}

export function saveCart(cart: CartItem[]): void {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Ignore storage quota or private-mode failures safely.
  }
}

export function clearStoredCart(): void {
  try {
    window.localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    // Ignore safely.
  }
}

export function loadLanguage(fallback: Language): Language {
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'en' || raw === 'ur') return raw;
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveLanguage(lang: Language): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore safely.
  }
}

export function loadAdminDraft(): AdminDraft | null {
  try {
    const raw = window.localStorage.getItem(ADMIN_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.config || !parsed.menu) {
      return null;
    }
    return {
      config: parsed.config as RestaurantConfig,
      menu: parsed.menu as MenuData,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return null;
  }
}

export function saveAdminDraft(config: RestaurantConfig, menu: MenuData): void {
  try {
    const draft: AdminDraft = {
      config,
      menu,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(ADMIN_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota or private-mode failures safely.
  }
}

export function clearAdminDraft(): void {
  try {
    window.localStorage.removeItem(ADMIN_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore safely.
  }
}
