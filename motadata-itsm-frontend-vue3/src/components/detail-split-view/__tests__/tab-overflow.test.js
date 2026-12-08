import { describe, it, expect } from 'vitest'
import { visibleTabCount, splitTabs, TAB_WIDTH, MORE_RESERVE } from '../tab-overflow'

const tabs = (n) => Array.from({ length: n }, (_, i) => ({ key: `t${i + 1}` }))
const keyOf = (t) => t.key

describe('visibleTabCount', () => {
  it('shows every tab when they all fit, ignoring the More reserve', () => {
    expect(visibleTabCount(5 * TAB_WIDTH, 5)).toBe(5)
    expect(visibleTabCount(5 * TAB_WIDTH - 1, 5)).toBe(
      Math.floor((5 * TAB_WIDTH - 1 - MORE_RESERVE) / TAB_WIDTH)
    )
  })

  it('reserves room for More once tabs overflow, and never drops below one', () => {
    // The reference's 1080px small view: ~982px of strip beside the window controls.
    expect(visibleTabCount(982, 19)).toBe(5)
    expect(visibleTabCount(1700, 19)).toBe(9)
    expect(visibleTabCount(200, 19)).toBe(1)
    expect(visibleTabCount(50, 19)).toBe(1)
  })

  it('treats an unmeasured strip as fitting everything', () => {
    expect(visibleTabCount(0, 19)).toBe(19)
  })
})

describe('splitTabs', () => {
  it('splits in order when the active tab is already visible', () => {
    const { visible, overflow } = splitTabs(tabs(6), 't2', 4, keyOf)
    expect(visible.map(keyOf)).toEqual(['t1', 't2', 't3', 't4'])
    expect(overflow.map(keyOf)).toEqual(['t5', 't6'])
  })

  it('promotes a hidden active tab into the last slot and leads the overflow with the displaced one', () => {
    const { visible, overflow } = splitTabs(tabs(6), 't6', 4, keyOf)
    expect(visible.map(keyOf)).toEqual(['t1', 't2', 't3', 't6'])
    expect(overflow.map(keyOf)).toEqual(['t4', 't5'])
  })

  it('leaves everything visible when nothing overflows', () => {
    const { visible, overflow } = splitTabs(tabs(3), 't3', 3, keyOf)
    expect(visible).toHaveLength(3)
    expect(overflow).toEqual([])
  })
})
