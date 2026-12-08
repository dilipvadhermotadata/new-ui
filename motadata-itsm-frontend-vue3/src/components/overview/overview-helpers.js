/**
 * Shared building blocks for the per-asset-type Overview tabs.
 *
 * A type's overview returns an ordered array of section descriptors that
 * `overview-layout.vue` renders:
 *   { type: 'stats',  id, cards: [{ id, label, icon, value, unit, hint, tone, tab }] }
 *   { type: 'chips',  id, title, chips: [{ id, label, count, tab }] }
 *   { type: 'cards',  id, columns, cards: [{ id, title, tab, rows | tiles, split }] }
 *   { type: 'slot',   id }   // rendered by the type's own named slot
 */
export const NO_VALUE = '---'

export const DAY_MS = 86400000

/** null/undefined/'' all mean "nothing to show" — 0 is a real value. */
export const orNoValue = (value) =>
  value === undefined || value === null || value === '' ? NO_VALUE : value

export const daysUntil = (timestamp) =>
  timestamp ? Math.ceil((timestamp - Date.now()) / DAY_MS) : null

export const expiryTone = (days) => {
  if (days === null) return undefined
  if (days <= 0) return 'error'
  return days <= 30 ? 'warning' : 'success'
}

// Module glyph + accent for a related-record chip; the prototype tints each
// chip's icon and count with the module's own colour.
const RELATED_CHIP_ACCENT = {
  request: { icon: 'lucide-ticket', color: 'var(--secondary-red)' },
  problem: { icon: 'problem', color: 'var(--secondary-yellow)' },
  change: { icon: 'change', color: 'var(--page-link-color)' },
}
const DEFAULT_CHIP_ACCENT = { icon: 'lucide-ticket', color: 'var(--page-link-color)' }

/** `/relation/getcount` payload → chips, dropping modules with nothing linked. */
export const relatedChipsFrom = (counts, tc, tab) =>
  Object.entries(counts || {})
    .filter(([, count]) => Number(count) > 0)
    .map(([moduleName, count]) => ({
      id: moduleName,
      label: tc(moduleName, Number(count)),
      count: Number(count),
      tab,
      ...(RELATED_CHIP_ACCENT[moduleName] || DEFAULT_CHIP_ACCENT),
    }))

/** The "Open related records" card, or null when nothing is linked. */
export const relatedSection = (title, chips) =>
  chips?.length ? { type: 'chips', id: 'related', title, chips } : null
