import type { Language, OrderSummary, RestaurantConfig } from '../types/menu';
import { getLineTotal } from './cart';
import { formatPrice, formatTime } from './format';

/**
 * Generates a short human-friendly order reference (e.g., T3-4829).
 */
export function generateOrderRef(tableNumber: number, now = new Date()): string {
  const timePart = String(now.getHours()).padStart(2, '0') + String(now.getMinutes()).padStart(2, '0');
  const rand = Math.floor(10 + Math.random() * 90);
  return `T${tableNumber}-${timePart}${rand}`;
}

/**
 * Builds the plain-text WhatsApp order message in English or Urdu.
 * Staff must always check the total and table because customers can edit before sending.
 */
export function buildWhatsAppMessage(
  order: OrderSummary,
  config: RestaurantConfig,
  lang: Language
): string {
  const currency = config.currency;
  const lines: string[] = [];

  if (lang === 'ur') {
    lines.push(`*نیا آرڈر — ${config.restaurantName.ur}*`);
    lines.push(`آرڈر ریفرنس: ${order.orderRef}`);
    lines.push(`ٹیبل نمبر: *${order.tableNumber}*`);
    lines.push(`وقت: ${formatTime(order.createdAt)}`);
    lines.push('--------------------');

    order.items.forEach((entry, idx) => {
      const sizeText = entry.sizeName ? ` (${entry.sizeName.ur})` : '';
      const lineTotal = getLineTotal(entry);
      lines.push(
        `${idx + 1}. ${entry.quantity}x ${entry.name.ur}${sizeText} — ${formatPrice(lineTotal, currency)}`
      );
      if (entry.addOns.length > 0) {
        const addOnText = entry.addOns
          .map((a) => `${a.name.ur} (+${formatPrice(a.price, currency)})`)
          .join('، ');
        lines.push(`   اضافی: ${addOnText}`);
      }
      if (entry.note) {
        lines.push(`   نوٹ: ${entry.note}`);
      }
    });

    lines.push('--------------------');
    if (order.serviceChargePercent > 0) {
      lines.push(`سب ٹوٹل: ${formatPrice(order.subtotal, currency)}`);
      lines.push(
        `سروس چارج (${order.serviceChargePercent}%): ${formatPrice(order.serviceCharge, currency)}`
      );
    }
    lines.push(`*کل رقم: ${formatPrice(order.total, currency)}*`);
    lines.push('');
    lines.push('براہ کرم واٹس ایپ پر اس آرڈر کی تصدیق کریں۔ شکریہ!');
  } else {
    lines.push(`*NEW ORDER — ${config.restaurantName.en}*`);
    lines.push(`Order Ref: ${order.orderRef}`);
    lines.push(`Table: *${order.tableNumber}*`);
    lines.push(`Time: ${formatTime(order.createdAt)}`);
    lines.push('--------------------');

    order.items.forEach((entry, idx) => {
      const sizeText = entry.sizeName ? ` (${entry.sizeName.en})` : '';
      const lineTotal = getLineTotal(entry);
      lines.push(
        `${idx + 1}. ${entry.quantity}x ${entry.name.en}${sizeText} — ${formatPrice(lineTotal, currency)}`
      );
      if (entry.addOns.length > 0) {
        const addOnText = entry.addOns
          .map((a) => `${a.name.en} (+${formatPrice(a.price, currency)})`)
          .join(', ');
        lines.push(`   Add-ons: ${addOnText}`);
      }
      if (entry.note) {
        lines.push(`   Note: ${entry.note}`);
      }
    });

    lines.push('--------------------');
    if (order.serviceChargePercent > 0) {
      lines.push(`Subtotal: ${formatPrice(order.subtotal, currency)}`);
      lines.push(
        `Service Charge (${order.serviceChargePercent}%): ${formatPrice(order.serviceCharge, currency)}`
      );
    }
    lines.push(`*TOTAL: ${formatPrice(order.total, currency)}*`);
    lines.push('');
    lines.push('Please reply to confirm this order. Thank you!');
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const cleanNumber = whatsappNumber.replace(/\D/g, '');
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${cleanNumber}?text=${encoded}`;
}

/**
 * Older Android/iOS browsers can truncate very long wa.me URLs.
 * When exceeded, the UI recommends using the Copy Order button as well.
 */
export function isWhatsAppUrlLong(url: string, threshold = 3500): boolean {
  return url.length > threshold;
}
