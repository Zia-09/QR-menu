import type { MenuCategory, MenuData, MenuItem, RestaurantConfig } from '../types/menu';

export const AVAILABLE_IMAGES = [
  { label: 'Karahi', path: '/images/karahi.svg' },
  { label: 'Burger', path: '/images/burger.svg' },
  { label: 'Fries', path: '/images/fries.svg' },
  { label: 'Tea', path: '/images/tea.svg' },
  { label: 'Cold Drink', path: '/images/drink.svg' },
  { label: 'Lassi', path: '/images/lassi.svg' },
  { label: 'Daal', path: '/images/daal.svg' },
  { label: 'Roti', path: '/images/roti.svg' },
  { label: 'Placeholder', path: '/images/placeholder.svg' },
] as const;

export const CATEGORY_PRESETS: Array<{ id: string; en: string; ur: string }> = [
  { id: 'deals', en: 'Deals & Combos', ur: 'ڈیلز اور کومبوز' },
  { id: 'fast-food', en: 'Fast Food', ur: 'فاسٹ فوڈ' },
  { id: 'drinks', en: 'Tea & Drinks', ur: 'چائے اور مشروبات' },
  { id: 'bbq', en: 'BBQ & Grill', ur: 'باربی کیو اور گرل' },
  { id: 'desserts', en: 'Desserts', ur: 'میٹھا' },
];

export function slugifyId(input: string, existingIds: Iterable<string> = [], fallback = 'item'): string {
  const base =
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || fallback;

  const taken = new Set(existingIds);
  if (!taken.has(base)) return base;

  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

export function parseTablesInput(input: string): number[] | null {
  const tokens = input
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) return null;

  const numbers: number[] = [];
  for (const token of tokens) {
    if (!/^\d+$/.test(token)) return null;
    const n = Number(token);
    if (!Number.isInteger(n) || n <= 0) return null;
    numbers.push(n);
  }

  return Array.from(new Set(numbers)).sort((a, b) => a - b);
}

export function createEmptyCategory(existingIds: string[], name?: { en: string; ur: string }): MenuCategory {
  const en = name?.en ?? '';
  const ur = name?.ur ?? '';
  return {
    id: slugifyId(en || 'category', existingIds, 'category'),
    name: { en, ur },
  };
}

export function createEmptyItem(categoryId: string, existingIds: string[]): MenuItem {
  return {
    id: slugifyId('new-item', existingIds, 'item'),
    categoryId,
    name: { en: '', ur: '' },
    description: { en: '', ur: '' },
    price: 0,
    image: '/images/placeholder.svg',
    popular: false,
    spicy: false,
    soldOut: false,
    sizes: [],
    addOns: [],
  };
}

export function createDealPresetItem(categoryId: string, existingIds: string[]): MenuItem {
  return {
    id: slugifyId('combo-deal', existingIds, 'deal'),
    categoryId,
    name: {
      en: 'Zinger + Fries + Chai Deal',
      ur: 'زنگر + فرائز + چائے ڈیل',
    },
    description: {
      en: '1 Crispy Chicken Burger, 1 Regular Fries, and 1 Doodh Patti Tea.',
      ur: '1 کرسپی چکن برگر، 1 ریگولر فرائز، اور 1 دودھ پتی چائے۔',
    },
    price: 750,
    image: '/images/burger.svg',
    popular: true,
    spicy: true,
    soldOut: false,
    sizes: [],
    addOns: [],
  };
}

export function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function buildMenuExport(menu: MenuData): MenuData {
  const cleaned: MenuData = {
    categories: menu.categories.map((c) => ({
      id: c.id.trim(),
      name: { en: c.name.en.trim(), ur: c.name.ur.trim() },
    })),
    items: menu.items.map((item) => ({
      id: item.id.trim(),
      categoryId: item.categoryId.trim(),
      name: { en: item.name.en.trim(), ur: item.name.ur.trim() },
      description: { en: item.description.en.trim(), ur: item.description.ur.trim() },
      price: Number(item.price),
      image: item.image.trim(),
      popular: Boolean(item.popular),
      spicy: Boolean(item.spicy),
      soldOut: Boolean(item.soldOut),
      sizes: item.sizes.map((s) => ({
        id: s.id.trim(),
        name: { en: s.name.en.trim(), ur: s.name.ur.trim() },
        price: Number(s.price),
      })),
      addOns: item.addOns.map((a) => ({
        id: a.id.trim(),
        name: { en: a.name.en.trim(), ur: a.name.ur.trim() },
        price: Number(a.price),
      })),
    })),
  };
  if (menu._note) {
    return { _note: menu._note, ...cleaned };
  }
  return cleaned;
}

export function buildConfigExport(config: RestaurantConfig): RestaurantConfig {
  return {
    restaurantName: {
      en: config.restaurantName.en.trim(),
      ur: config.restaurantName.ur.trim(),
    },
    tagline: {
      en: config.tagline.en.trim(),
      ur: config.tagline.ur.trim(),
    },
    logo: config.logo.trim(),
    whatsappNumber: config.whatsappNumber.trim(),
    currency: config.currency.trim(),
    tables: config.tables.map((n) => Number(n)),
    openingHours: {
      en: config.openingHours.en.trim(),
      ur: config.openingHours.ur.trim(),
    },
    isOpen: Boolean(config.isOpen),
    closedMessage: {
      en: config.closedMessage.en.trim(),
      ur: config.closedMessage.ur.trim(),
    },
    serviceChargePercent: Number(config.serviceChargePercent),
    themeColor: config.themeColor.trim(),
    defaultLanguage: config.defaultLanguage,
    liveUrl: config.liveUrl.trim(),
    isSampleMenu: Boolean(config.isSampleMenu),
    limits: {
      maxItemQuantity: Number(config.limits.maxItemQuantity),
      maxCartItems: Number(config.limits.maxCartItems),
      maxNoteLength: Number(config.limits.maxNoteLength),
    },
  };
}

export function findDuplicateNestedIds(menu: MenuData): string[] {
  const errors: string[] = [];
  for (const item of menu.items) {
    const sizeIds = new Set<string>();
    for (const sz of item.sizes) {
      const id = sz.id.trim();
      if (sizeIds.has(id)) {
        errors.push(`Item "${item.id}": duplicate size id "${id}".`);
      }
      sizeIds.add(id);
    }

    const addOnIds = new Set<string>();
    for (const ao of item.addOns) {
      const id = ao.id.trim();
      if (addOnIds.has(id)) {
        errors.push(`Item "${item.id}": duplicate add-on id "${id}".`);
      }
      addOnIds.add(id);
    }
  }
  return errors;
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const json = `${JSON.stringify(data, null, 2)}\n`;
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
