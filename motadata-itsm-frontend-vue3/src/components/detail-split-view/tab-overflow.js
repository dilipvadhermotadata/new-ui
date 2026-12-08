// Tab-strip overflow, as the reference does it: every tab is TAB_WIDTH wide and
// the strip shows as many as fit, folding the rest behind a "More (n)" button
// that needs MORE_RESERVE of room. Measured, not counted, so full and small
// views each show their own number of tabs.
export const TAB_WIDTH = 170
export const MORE_RESERVE = 96

export function visibleTabCount(stripWidth, tabCount) {
  if (stripWidth <= 0) return tabCount
  if (tabCount * TAB_WIDTH <= stripWidth) return tabCount
  return Math.max(1, Math.floor((stripWidth - MORE_RESERVE) / TAB_WIDTH))
}

// The active tab must never hide behind "More": when it falls in the overflow
// it takes the last visible slot and the tab it displaces leads the overflow.
export function splitTabs(tabs, activeKey, count, keyOf) {
  let visible = tabs.slice(0, count)
  let overflow = tabs.slice(count)
  const active = overflow.find((tab) => keyOf(tab) === activeKey)
  if (active && visible.length) {
    const displaced = visible[visible.length - 1]
    visible = [...visible.slice(0, -1), active]
    overflow = [displaced, ...overflow.filter((tab) => tab !== active)]
  }
  return { visible, overflow }
}
