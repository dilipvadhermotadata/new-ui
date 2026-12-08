/**
 * A consumable's stock against its reorder threshold: 'out' | 'low' | 'in', or
 * null while availability is unknown. Mirrors the server's
 * ConsumableAssetServiceImpl.isBelowMinimumQuantity: a 'percentage' threshold
 * compares the rounded share of total stock still available.
 */
export function stockLevel({ available, total, minQuantity, minQuantityType }) {
  if (available === undefined || available === null) return null
  if (available <= 0) return 'out'
  if (!minQuantity) return 'in'
  const measured =
    minQuantityType === 'percentage'
      ? total > 0
        ? Math.round((available / total) * 100)
        : null
      : available
  return measured !== null && measured <= minQuantity ? 'low' : 'in'
}

/** stockLevel's input read straight off a consumable asset record. */
export const stockLevelOf = (asset = {}) =>
  stockLevel({
    available: asset.availableQuantity,
    total: asset.totalQuantity,
    minQuantity: asset.minQuantity,
    minQuantityType: asset.minQuantityType,
  })

export const STOCK_LEVEL_LABEL_KEY = {
  out: 'out_of_stock',
  low: 'low_stock',
  in: 'in_stock',
}

/** Overview tone per level; the meta-row colour is derived from it so they match. */
export const STOCK_LEVEL_TONE = {
  out: 'error',
  low: 'warning',
  in: 'success',
}

// Same tokens as the .text-success/-warning/-error classes the tones render with.
const TONE_COLOR = {
  success: 'var(--secondary-green)',
  warning: 'var(--secondary-yellow)',
  error: 'var(--secondary-red)',
}

export const STOCK_LEVEL_COLOR = Object.fromEntries(
  Object.entries(STOCK_LEVEL_TONE).map(([level, tone]) => [level, TONE_COLOR[tone]])
)
