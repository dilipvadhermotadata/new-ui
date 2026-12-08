/**
 * MSelect always passes `dropdownClassName` (deprecated in ant-design-vue 4) and
 * always binds `@search`, so ant logs these dev-only deprecation warnings via
 * `console.error` for every MSelect — in the product too. They are a UI-library
 * issue (not fixable from a story), so stories that render MSelect mute exactly
 * these messages. Nothing else is filtered.
 */
const KNOWN = [
  /`dropdownClassName` is deprecated\. Please use `popupClassName` instead/,
  /`onSearch` should work with `showSearch` instead of use alone/,
]

export function muteKnownAntWarnings() {
  if (typeof window === 'undefined' || window.__sbMutedAntWarnings) return
  window.__sbMutedAntWarnings = true
  const original = console.error
  console.error = (...args) => {
    const text = args.map((a) => (typeof a === 'string' ? a : '')).join(' ')
    if (KNOWN.some((re) => re.test(text))) return
    original.apply(console, args)
  }
}
