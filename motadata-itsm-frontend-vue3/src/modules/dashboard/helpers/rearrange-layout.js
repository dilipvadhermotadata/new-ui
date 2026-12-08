/**
 * Reset every dashlet to its default footprint, then pack the board gap-free.
 *
 * A row's height is set by its tallest tile, so a 1-row KPI beside a 2-row chart always
 * leaves a dead cell underneath. Tiles are therefore banded by height — KPIs first, then
 * charts/shortcuts — and each band's rows are widened to consume all `COLUMNS`, which is
 * what pushes the next band onto a fresh row. Author order is preserved inside each band.
 *
 * The trade: a row that cannot hold three tiles stretches the ones it has rather than
 * keeping the default width and leaving a hole.
 */

export const COLUMNS = 6

// (width : height) on the 6-column grid. Uniform width means three tiles tile a row exactly.
export const DEFAULT_SIZE = {
  kpi: { w: 2, h: 1 },
  widget: { w: 2, h: 2 },
  shortcut: { w: 2, h: 2 },
}

/**
 * Split n tiles into rows. Three-up is the default; four-up when that divides evenly.
 * A trailing row of one looks orphaned, so it borrows a tile from the row before it.
 */
function rowsFor(n) {
  const perRow = n % 3 === 0 ? 3 : n % 4 === 0 ? 4 : 3
  const rows = []
  for (let i = 0; i < n; i += perRow) rows.push(Math.min(perRow, n - i))
  const last = rows.length - 1
  if (last > 0 && rows[last] === 1) {
    rows[last - 1] -= 1
    rows[last] = 2
  }
  return rows
}

// Every row must consume all COLUMNS — a band that ends mid-row lets the next band's
// first tile flow into the leftover columns.
function widthsFor(len) {
  const base = Math.floor(COLUMNS / len)
  const remainder = COLUMNS - base * len
  return Array.from({ length: len }, (_, i) => base + (i < remainder ? 1 : 0))
}

/** @returns {Array} a new layout; the input is never mutated. */
export function rearrangeLayout(layout) {
  const tiles = (layout || []).map((tile) => {
    const size = DEFAULT_SIZE[tile.type] || DEFAULT_SIZE.widget
    return { ...tile, w: size.w, h: size.h }
  })
  if (tiles.length < 2) return tiles

  const bands = new Map()
  tiles.forEach((tile) => {
    if (!bands.has(tile.h)) bands.set(tile.h, [])
    bands.get(tile.h).push(tile)
  })

  const ordered = []
  for (const height of [...bands.keys()].sort((a, b) => a - b)) {
    const band = bands.get(height)
    let i = 0
    for (const len of rowsFor(band.length)) {
      widthsFor(len).forEach((w) => {
        band[i++].w = w
      })
    }
    ordered.push(...band)
  }

  // place left-to-right, wrapping when the row is full
  let x = 0
  let y = 0
  let rowHeight = 0
  ordered.forEach((tile) => {
    if (x + tile.w > COLUMNS) {
      x = 0
      y += rowHeight
      rowHeight = 0
    }
    tile.x = x
    tile.y = y
    x += tile.w
    rowHeight = Math.max(rowHeight, tile.h)
  })

  return ordered
}
