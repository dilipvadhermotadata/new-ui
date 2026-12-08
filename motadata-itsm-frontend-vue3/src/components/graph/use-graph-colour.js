import { computed } from 'vue'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { resolveCssVar } from '@/utils/color'

/**
 * A design token resolved to a literal colour, re-resolved whenever the theme
 * flips — for SVG presentation attributes (Background's pattern, MiniMap's
 * fill), where `var()` is never substituted.
 */
export function useGraphColour(token) {
  const { theme } = usePreferenceComputed()
  return computed(() => {
    void theme.value
    return resolveCssVar(token)
  })
}
