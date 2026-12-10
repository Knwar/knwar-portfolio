// Date formatting must give the same text on the server (build time) and in
// every visitor's browser, otherwise hydration reports a mismatch. So the
// locale and time zone are pinned instead of using the visitor's.

/** 2025.03.12 */
export function formatLogDate(iso?: string): string {
  if (!iso) return '';
  return new Date(iso)
    .toLocaleDateString('en-CA', { timeZone: 'UTC' })
    .replace(/-/g, '.');
}

/** 3/12/2025 */
export function formatLongDate(iso?: string): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-US', { timeZone: 'UTC' });
}
