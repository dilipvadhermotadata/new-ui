import { expect, within, waitFor } from 'storybook/test'
import FlotoPill from '@components/pill/_base-pill.vue'
import { PRIORITIES, STATUSES } from '@sb/fixtures'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoPill` is the product-wide chip: a muted neutral chip (optionally with an
 * accent dot or a selected state) or, with `background`, a filled pill tinted
 * from `color` — used for status / priority labels, type tags and counters.
 * For a dismissible tag use `MTag`; for a ticket ID use `.resource-name-pill`.
 */
const meta = {
  title: 'App Components/Display/Pill',
  component: FlotoPill,
  argTypes: {
    label: { control: 'text', description: 'Fallback text when no default slot is given.' },
    background: { control: 'boolean', description: 'Filled pill tinted from `color` (text + border take `color`).' },
    color: { control: 'color', description: 'Pill colour (filled) or dot colour (neutral).' },
    dot: { control: 'boolean', description: 'Neutral chip: accent dot before the label (needs `color`).' },
    truncate: { control: 'boolean', description: 'Bound the width and ellipsize overflowing text.' },
    selected: { control: 'boolean', description: 'Neutral chip: primary-tinted selected state.' },
    accent: { control: 'boolean', description: 'Neutral chip: larger accent capsule used on detail surfaces.' },
    default: { control: false, table: { category: 'Slots' }, description: 'Pill content (overrides `label`).' },
  },
  args: { label: 'In Progress', background: false, color: '#8E44AD', dot: false, truncate: false, selected: false, accent: false },
}
export default meta

export const Playground = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByText('In Progress')).toBeVisible())
  },
}

export const Neutral = { args: { label: 'Incident' } }
export const WithDot = { args: { label: 'High', dot: true, color: '#F26B3A' } }
export const Filled = { args: { label: 'Resolved', background: true, color: '#3BB273' } }
export const Selected = { args: { label: 'Assigned to me', selected: true } }
export const Accent = { args: { label: 'Current Stage: Planning', accent: true } }
export const Truncated = {
  args: { label: 'Waiting for third-party vendor confirmation on replacement hardware', truncate: true },
}

/** Status column look: filled pills from the server's `colourCode`. */
export const StatusSet = {
  render: () => ({
    setup: () => ({ STATUSES }),
    template: `<div class="sb-row" style="display:flex;gap:8px;flex-wrap:wrap">
      <FlotoPill v-for="s in STATUSES" :key="s.id" background :color="s.colourCode" :label="s.name" />
    </div>`,
  }),
  play: async ({ canvasElement }) => {
    const pill = within(canvasElement).getByText('Resolved').closest('.floto-pill')
    await expect(pill.className).toMatch(/floto-pill--filled/)
    await expect(pill.style.borderColor).not.toBe('')
  },
}

/** Priority column look: neutral chip + coloured dot. */
export const PrioritySet = {
  render: () => ({
    setup: () => ({ PRIORITIES }),
    template: `<div style="display:flex;gap:8px;flex-wrap:wrap">
      <FlotoPill v-for="p in PRIORITIES" :key="p.id" dot :color="p.colourCode" :label="p.name" />
    </div>`,
  }),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('.floto-pill__dot').length).toBe(4)
  },
}

/** Default slot wins over `label`. */
export const SlotContent = {
  render: () => ({
    template: `<FlotoPill selected><MIcon name="user" class="mr-1" />3 watchers</FlotoPill>`,
  }),
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoPill', {
  only: ['background', 'dot', 'selected', 'accent', 'truncate'],
  args: { color: 'var(--primary)' },
})
