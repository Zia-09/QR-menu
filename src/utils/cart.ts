import type { CartItem, MenuAddOn, MenuItem, MenuSize } from '../types/menu';
import { sanitizeNote } from './sanitize';

export function buildCartKey(
  itemId: string,
  sizeId: string | null,
  addOns: MenuAddOn[],
  note: string
): string {
  const sortedAddOns = addOns
    .map((a) => a.id)
    .sort()
    .join(',');
  return `${itemId}__${sizeId ?? 'default'}__${sortedAddOns}__${note.trim().toLowerCase()}`;
}

export function getUnitPrice(item: MenuItem, size: MenuSize | null): number {
  return size ? size.price : item.price;
}

export function getLineTotal(item: CartItem): number {
  const addOnsTotal = item.addOns.reduce((sum, a) => sum + a.price, 0);
  return (item.unitPrice + addOnsTotal) * item.quantity;
}

export function getCartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function calculateTotals(
  items: CartItem[],
  serviceChargePercent: number
): { subtotal: number; serviceCharge: number; total: number } {
  const subtotal = items.reduce((sum, item) => sum + getLineTotal(item), 0);
  const safePercent = Math.max(0, Number.isFinite(serviceChargePercent) ? serviceChargePercent : 0);
  const serviceCharge = Math.round((subtotal * safePercent) / 100);
  const total = subtotal + serviceCharge;
  return { subtotal, serviceCharge, total };
}

export function addItemToCart(
  cart: CartItem[],
  params: {
    item: MenuItem;
    size: MenuSize | null;
    addOns: MenuAddOn[];
    quantity: number;
    note: string;
    maxItemQuantity: number;
    maxCartItems: number;
    maxNoteLength: number;
  }
): { cart: CartItem[]; error: 'soldOut' | 'cartFull' | null } {
  const { item, size, addOns, quantity, note, maxItemQuantity, maxCartItems, maxNoteLength } = params;

  if (item.soldOut) {
    return { cart, error: 'soldOut' };
  }

  const safeNote = sanitizeNote(note, maxNoteLength);
  const safeQty = Math.max(1, Math.min(maxItemQuantity, Math.floor(quantity) || 1));
  const cartKey = buildCartKey(item.id, size?.id ?? null, addOns, safeNote);

  const existingIndex = cart.findIndex((entry) => entry.cartKey === cartKey);
  if (existingIndex >= 0) {
    const nextCart = cart.map((entry, idx) =>
      idx === existingIndex
        ? { ...entry, quantity: Math.min(maxItemQuantity, entry.quantity + safeQty) }
        : entry
    );
    return { cart: nextCart, error: null };
  }

  if (cart.length >= maxCartItems) {
    return { cart, error: 'cartFull' };
  }

  const nextEntry: CartItem = {
    cartKey,
    itemId: item.id,
    name: item.name,
    sizeId: size?.id ?? null,
    sizeName: size?.name ?? null,
    unitPrice: getUnitPrice(item, size),
    addOns: [...addOns].sort((a, b) => a.id.localeCompare(b.id)),
    quantity: safeQty,
    note: safeNote,
  };

  return { cart: [...cart, nextEntry], error: null };
}

export function updateCartItemQuantity(
  cart: CartItem[],
  cartKey: string,
  delta: number,
  maxItemQuantity: number
): CartItem[] {
  return cart
    .map((entry) => {
      if (entry.cartKey !== cartKey) return entry;
      const nextQty = entry.quantity + delta;
      if (nextQty <= 0) return null;
      return { ...entry, quantity: Math.min(maxItemQuantity, nextQty) };
    })
    .filter((entry): entry is CartItem => entry !== null);
}

export function removeCartItem(cart: CartItem[], cartKey: string): CartItem[] {
  return cart.filter((entry) => entry.cartKey !== cartKey);
}

export function updateCartItemNote(
  cart: CartItem[],
  cartKey: string,
  note: string,
  maxNoteLength: number
): CartItem[] {
  const safeNote = sanitizeNote(note, maxNoteLength);
  return cart.map((entry) => (entry.cartKey === cartKey ? { ...entry, note: safeNote } : entry));
}
