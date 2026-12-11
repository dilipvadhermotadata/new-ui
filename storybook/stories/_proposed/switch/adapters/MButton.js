// <MButton> → <DsButton>. Mapping = the Button spec's migration table.
import { h } from 'vue'
import DsButton from '../../DsButton.vue'

const TERTIARY = ['transparent', 'text', 'ghost', 'neutral', 'neutral-light', 'neutral-lighter', 'neutral-lightest', 'icon', 'card-action']
const SECONDARY = ['default', 'outline', 'dashed', 'warning', 'info', 'secondary']
const SIZE = { small: 'sm', sm: 'sm', xs: 'sm', large: 'lg', lg: 'lg' }
// Product props that DsButton does not take; everything else (title, aria-*, id, data-*, href …) passes through.
const DROP = new Set(['variant', 'type', 'htmlType', 'size', 'block', 'danger', 'outline', 'loading', 'shape', 'shadow', 'disabled', 'rounded', 'ghost'])

export default (p, slots, { bool }) => {
  const v = p.variant || 'primary'
  let variant = 'primary'
  let danger = bool(p.danger)
  if (v === 'link') variant = 'link'
  else if (v === 'error' || v === 'danger') { variant = 'primary'; danger = true }
  else if (TERTIARY.includes(v)) variant = 'tertiary'
  else if (SECONDARY.includes(v)) variant = 'secondary'
  if (variant === 'primary' && bool(p.outline)) variant = 'secondary'

  const hasLabel = !!slots.default
  const iconOnly = p.shape === 'circle' || p.shape === 'square' || (!!slots.icon && !hasLabel)

  const rest = {}
  for (const [k, val] of Object.entries(p)) if (!DROP.has(k)) rest[k] = val

  return h(
    DsButton,
    {
      ...rest,
      // dashed keeps its dashed edge (same colours as secondary), so the name matches what is drawn
      class: [rest.class, v === 'dashed' && 'ds-btn--dashed'],
      variant,
      tone: danger ? 'danger' : 'default',
      size: SIZE[p.size] || 'md',
      iconOnly,
      loading: !!p.loading && p.loading !== 'false',
      disabled: bool(p.disabled),
      block: bool(p.block),
      type: p.htmlType || p.type || 'button',
    },
    {
      leading: !iconOnly && slots.icon ? () => slots.icon() : undefined,
      default: iconOnly ? () => (slots.icon ? slots.icon() : slots.default?.()) : slots.default,
    }
  )
}
