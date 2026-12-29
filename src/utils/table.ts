export type TableParseResult =
  | { table: number; error: null }
  | { table: null; error: 'missing' | 'invalid'; rawValue?: string };

/**
 * Reads ?t=3 from URL search params and accepts only tables listed in config.tables.
 */
export function parseTableFromSearch(
  search: string,
  allowedTables: number[]
): TableParseResult {
  const params = new URLSearchParams(search);
  const raw = params.get('t');
  if (raw === null || raw.trim() === '') {
    return { table: null, error: 'missing' };
  }

  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return { table: null, error: 'invalid', rawValue: trimmed };
  }

  const num = Number(trimmed);
  if (!Number.isInteger(num) || !allowedTables.includes(num)) {
    return { table: null, error: 'invalid', rawValue: trimmed };
  }

  return { table: num, error: null };
}

/**
 * Returns true if the URL points to localhost or a private local network address.
 * Used to block printing unusable QR cards.
 */
export function isLocalOrUnsafeUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return true;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.startsWith('192.168.') ||
      host.startsWith('10.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

export function buildTableQrUrl(baseUrl: string, tableNumber: number): string {
  const parsed = new URL(baseUrl.trim());
  parsed.hash = '';
  parsed.search = '';
  parsed.searchParams.set('t', String(tableNumber));
  return parsed.toString();
}
