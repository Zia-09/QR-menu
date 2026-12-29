import { describe, expect, it } from 'vitest';
import rawConfig from '../src/data/config.json';
import rawMenu from '../src/data/menu.json';
import type { MenuItem, OrderSummary, RestaurantConfig } from '../src/types/menu';
import {
  addItemToCart,
  calculateTotals,
  getCartCount,
  getLineTotal,
  updateCartItemQuantity,
} from '../src/utils/cart';
import { escapeHtml, sanitizeNote } from '../src/utils/sanitize';
import { buildTableQrUrl, isLocalOrUnsafeUrl, parseTableFromSearch } from '../src/utils/table';
import { validateAppData } from '../src/utils/validation';
import {
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  isWhatsAppUrlLong,
} from '../src/utils/whatsapp';

const config = rawConfig as RestaurantConfig;
const karahi = (rawMenu.items as MenuItem[]).find((i) => i.id === 'chicken-karahi')!;
const lassiSoldOut = (rawMenu.items as MenuItem[]).find((i) => i.id === 'mango-lassi')!;
const roti = (rawMenu.items as MenuItem[]).find((i) => i.id === 'tandoori-roti')!;

describe('config.json and menu.json validation', () => {
  it('validates the default config and sample menu cleanly', () => {
    const result = validateAppData(rawConfig, rawMenu);
    expect('errors' in result).toBe(false);
  });

  it('uses the configured Pakistan WhatsApp number in digits-only format', () => {
    expect(config.whatsappNumber).toBe('923469794657');
  });

  it('rejects invalid WhatsApp numbers and duplicate tables', () => {
    const bad = validateAppData(
      { ...rawConfig, whatsappNumber: '+92 346 9794657', tables: [1, 1, 2] },
      rawMenu
    );
    expect('errors' in bad).toBe(true);
    if ('errors' in bad) {
      expect(bad.errors.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('table parsing and QR URL safety', () => {
  it('accepts valid listed tables from ?t=', () => {
    expect(parseTableFromSearch('?t=3', config.tables)).toEqual({ table: 3, error: null });
    expect(parseTableFromSearch('?t=8', config.tables)).toEqual({ table: 8, error: null });
  });

  it('rejects missing, non-numeric, or unlisted tables', () => {
    expect(parseTableFromSearch('', config.tables)).toEqual({ table: null, error: 'missing' });
    expect(parseTableFromSearch('?t=99', config.tables).error).toBe('invalid');
    expect(parseTableFromSearch('?t=abc', config.tables).error).toBe('invalid');
    expect(parseTableFromSearch('?t=0', config.tables).error).toBe('invalid');
  });

  it('blocks localhost and private LAN URLs for QR printing', () => {
    expect(isLocalOrUnsafeUrl('http://localhost:5173')).toBe(true);
    expect(isLocalOrUnsafeUrl('http://127.0.0.1:4173')).toBe(true);
    expect(isLocalOrUnsafeUrl('http://192.168.1.5:5173')).toBe(true);
    expect(isLocalOrUnsafeUrl('https://my-restaurant.pages.dev')).toBe(false);
  });

  it('builds table QR URLs with ?t=<number>', () => {
    expect(buildTableQrUrl('https://my-restaurant.pages.dev/#qr', 5)).toBe(
      'https://my-restaurant.pages.dev/?t=5'
    );
  });
});

describe('cart calculations and limits', () => {
  it('calculates sizes, add-ons, quantities, and service charge accurately', () => {
    const fullSize = karahi.sizes.find((s) => s.id === 'full')!;
    const ginger = karahi.addOns.find((a) => a.id === 'extra-ginger')!;

    let res = addItemToCart([], {
      item: karahi,
      size: fullSize,
      addOns: [ginger],
      quantity: 2,
      note: 'Less oil',
      maxItemQuantity: 20,
      maxCartItems: 50,
      maxNoteLength: 160,
    });
    expect(res.error).toBeNull();

    res = addItemToCart(res.cart, {
      item: roti,
      size: null,
      addOns: [],
      quantity: 4,
      note: '',
      maxItemQuantity: 20,
      maxCartItems: 50,
      maxNoteLength: 160,
    });

    expect(getCartCount(res.cart)).toBe(6);
    // Karahi Full (2350) + Extra Ginger (50) = 2400 * 2 = 4800
    expect(getLineTotal(res.cart[0])).toBe(4800);
    // Roti 30 * 4 = 120
    expect(getLineTotal(res.cart[1])).toBe(120);

    const noCharge = calculateTotals(res.cart, 0);
    expect(noCharge).toEqual({ subtotal: 4920, serviceCharge: 0, total: 4920 });

    const withCharge = calculateTotals(res.cart, 5);
    expect(withCharge).toEqual({ subtotal: 4920, serviceCharge: 246, total: 5166 });
  });

  it('blocks adding sold-out items and clamps quantity', () => {
    const blocked = addItemToCart([], {
      item: lassiSoldOut,
      size: null,
      addOns: [],
      quantity: 1,
      note: '',
      maxItemQuantity: 20,
      maxCartItems: 50,
      maxNoteLength: 160,
    });
    expect(blocked.error).toBe('soldOut');
    expect(blocked.cart).toHaveLength(0);

    const added = addItemToCart([], {
      item: roti,
      size: null,
      addOns: [],
      quantity: 50,
      note: 'x'.repeat(300),
      maxItemQuantity: 20,
      maxCartItems: 50,
      maxNoteLength: 160,
    });
    expect(added.cart[0].quantity).toBe(20);
    expect(added.cart[0].note.length).toBe(160);

    const reduced = updateCartItemQuantity(added.cart, added.cart[0].cartKey, -20, 20);
    expect(reduced).toHaveLength(0);
  });
});

describe('sanitization and escaping', () => {
  it('escapes HTML special characters and strips control chars in notes', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
    );
    expect(sanitizeNote('hello\n\tworld   \u0007!', 50)).toBe('hello world !');
  });
});

describe('WhatsApp message and encoding', () => {
  it('builds and properly URL-encodes English and Urdu orders', () => {
    const { cart } = addItemToCart([], {
      item: karahi,
      size: karahi.sizes[0],
      addOns: [karahi.addOns[0]],
      quantity: 1,
      note: 'کم مرچ & extra lemon',
      maxItemQuantity: 20,
      maxCartItems: 50,
      maxNoteLength: 160,
    });

    const order: OrderSummary = {
      orderRef: 'T3-123045',
      tableNumber: 3,
      items: cart,
      subtotal: 1300,
      serviceCharge: 0,
      serviceChargePercent: 0,
      total: 1300,
      createdAt: new Date('2026-12-29T12:30:00+05:00'),
    };

    const enMsg = buildWhatsAppMessage(order, config, 'en');
    expect(enMsg).toContain('T3-123045');
    expect(enMsg).toContain('Table: *3*');
    expect(enMsg).toContain('Rs 1,300');
    expect(enMsg).toContain('کم مرچ & extra lemon');

    const enUrl = buildWhatsAppUrl(config.whatsappNumber, enMsg);
    expect(enUrl.startsWith('https://wa.me/923469794657?text=')).toBe(true);
    const decodedEn = decodeURIComponent(enUrl.split('?text=')[1]);
    expect(decodedEn).toBe(enMsg);

    const urMsg = buildWhatsAppMessage(order, config, 'ur');
    expect(urMsg).toContain('نیا آرڈر');
    expect(urMsg).toContain('ٹیبل نمبر: *3*');
    expect(urMsg).toContain('چکن کڑاہی');

    const urUrl = buildWhatsAppUrl(config.whatsappNumber, urMsg);
    const decodedUr = decodeURIComponent(urUrl.split('?text=')[1]);
    expect(decodedUr).toBe(urMsg);
  });

  it('flags very long WhatsApp URLs so Copy Order is recommended', () => {
    const bigCart = Array.from({ length: 25 }, (_, i) => ({
      cartKey: `item-${i}`,
      itemId: `item-${i}`,
      name: { en: `Special Karahi Item Number ${i + 1}`, ur: `خاص کڑاہی آئٹم نمبر ${i + 1}` },
      sizeId: 'full',
      sizeName: { en: 'Full (1kg)', ur: 'فل (1 کلو)' },
      unitPrice: 2350,
      addOns: [{ id: 'a1', name: { en: 'Extra Ginger', ur: 'اضافی ادرک' }, price: 50 }],
      quantity: 2,
      note: 'Please make this freshly prepared with mild spice and extra lemon on the side',
    }));

    const order: OrderSummary = {
      orderRef: 'T8-200011',
      tableNumber: 8,
      items: bigCart,
      subtotal: 120000,
      serviceCharge: 0,
      serviceChargePercent: 0,
      total: 120000,
      createdAt: new Date('2026-12-29T20:00:00+05:00'),
    };

    const urMsg = buildWhatsAppMessage(order, config, 'ur');
    const urUrl = buildWhatsAppUrl(config.whatsappNumber, urMsg);
    expect(isWhatsAppUrlLong(urUrl)).toBe(true);
    expect(decodeURIComponent(urUrl.split('?text=')[1])).toBe(urMsg);
  });
});
