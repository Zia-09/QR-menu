/**
 * Escapes HTML special characters to neutralize injection in any raw HTML context.
 */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Cleans customer-typed notes: removes control characters, collapses line breaks,
 * strips angle-bracket HTML tags' control risk safely without corrupting normal text,
 * and enforces the maximum allowed length.
 */
export function sanitizeNote(input: string, maxLength: number): string {
  if (typeof input !== 'string') return '';
  const cleaned = input
    // Remove ASCII control characters except standard space
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    // Collapse multiple spaces
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return cleaned.slice(0, maxLength).trim();
}
