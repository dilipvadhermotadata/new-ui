import { describe, it, expect } from 'vitest'
import { rearrangeLayout, COLUMNS } from '../rearrange-layout'

const tile = (i, type) => ({ i, type, x: 5, y: 99, w: 1, h: 1 })

describe('rearrangeLayout', () => {
  it('leaves a single tile alone but still normalises its footprint', () => {
    expect(rearrangeLayout([tile('a', 'widget')])).toEqual([
      expect.objectContaining({ i: 'a', w: 2, h: 2 }),
    ])
  })

  it('does not mutate the input', () => {
    const input = [tile('a', 'kpi'), tile('b', 'kpi')]
    rearrangeLayout(input)
    expect(input[0]).toEqual({ i: 'a', type: 'kpi', x: 5, y: 99, w: 1, h: 1 })
  })

  it('fills every row to exactly COLUMNS', () => {
    const layout = rearrangeLayout(['a', 'b', 'c', 'd', 'e', 'f'].map((i) => tile(i, 'widget')))
    const rows = {}
    layout.forEach((t) => {
      rows[t.y] = (rows[t.y] || 0) + t.w
    })
    Object.values(rows).forEach((width) => expect(width).toBe(COLUMNS))
  })

  it('bands by height so a short tile never sits beside a tall one', () => {
    const layout = rearrangeLayout([
      tile('k1', 'kpi'),
      tile('w1', 'widget'),
      tile('k2', 'kpi'),
      tile('w2', 'widget'),
    ])
    const rowHeights = {}
    layout.forEach((t) => {
      rowHeights[t.y] = rowHeights[t.y] || new Set()
      rowHeights[t.y].add(t.h)
    })
    Object.values(rowHeights).forEach((heights) => expect(heights.size).toBe(1))
  })

  it('never orphans a trailing row of one', () => {
    const layout = rearrangeLayout(['a', 'b', 'c', 'd'].map((i) => tile(i, 'widget')))
    const counts = {}
    layout.forEach((t) => {
      counts[t.y] = (counts[t.y] || 0) + 1
    })
    expect(Object.values(counts)).not.toContain(1)
  })

  it('lays tiles out without overlap', () => {
    const layout = rearrangeLayout(
      ['a', 'b', 'c', 'd', 'e'].map((i, n) => tile(i, n % 2 ? 'kpi' : 'widget'))
    )
    const occupied = new Set()
    layout.forEach((t) => {
      for (let x = t.x; x < t.x + t.w; x++) {
        for (let y = t.y; y < t.y + t.h; y++) {
          const cell = `${x}:${y}`
          expect(occupied.has(cell)).toBe(false)
          occupied.add(cell)
        }
      }
    })
  })
})
