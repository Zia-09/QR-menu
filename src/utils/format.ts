export function formatPrice(amount: number, currency: string): string {
  const rounded = Math.round(amount);
  return `${currency} ${rounded.toLocaleString('en-PK')}`;
}

export function formatTime(date: Date): string {
  return date.toLocaleString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function clamp(n: number, min = 0, max = 255): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Applies config.themeColor and computes darker/lighter CSS variables safely.
 */
export function applyThemeColor(hex: string): void {
  if (typeof document === 'undefined') return;
  const rgb = hexToRgb(hex);
  if (!rgb) return;
  const dark = rgbToHex(rgb.r * 0.78, rgb.g * 0.78, rgb.b * 0.78);
  const light = rgbToHex(
    rgb.r + (255 - rgb.r) * 0.88,
    rgb.g + (255 - rgb.g) * 0.88,
    rgb.b + (255 - rgb.b) * 0.88
  );
  const root = document.documentElement;
  root.style.setProperty('--brand-color', hex);
  root.style.setProperty('--brand-color-dark', dark);
  root.style.setProperty('--brand-color-light', light);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', hex);
  }
}
