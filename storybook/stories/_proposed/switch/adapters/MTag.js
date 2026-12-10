// <MTag> → <DsBadge> (subtle). Same 4px corners, 1px border and tone colours as
// the product's tag; one height (24px) and one remove button.
import { h } from 'vue'
import DsBadge from '../../DsBadge.vue'

const TONE = {
  success: 'success', green: 'success',
  error: 'danger', red: 'danger', danger: 'danger',
  warning: 'warning', orange: 'warning',
  info: 'info', blue: 'info', processing: 'info',
  primary: 'brand',
}

/** A custom colour (hex, rgb, named) keeps its hue as a subtle tint. */
const custom = (c) =>
  c && !TONE[c] && !['default', 'neutral-lighter', 'dropdown-trigger'].includes(c)
    ? { '--ds-c': c, '--ds-c-bg': `color-mix(in srgb, ${c} 14%, var(--page-background-color))`, '--ds-c-solid': c }
    : null

export default (p, slots, { bool }) => {
  if (p.visible !== undefined && !bool(p.visible)) return null
  const key = p.color || p.variant
  const closable = p.closable === undefined ? true : bool(p.closable)
  return h(
    DsBadge,
    {
      tone: TONE[key] || 'neutral',
      appearance: 'subtle',
      removable: closable,
      class: p.class,
      style: [custom(key), p.style],
      onRemove: () => p.onClose?.(),
      onClick: p.onClick,
    },
    { default: slots.default }
  )
}
