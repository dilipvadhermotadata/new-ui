import { expect } from 'storybook/test'
import FlotoFixedView from '@components/_base-no-scroll.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Fixed-height page frame (`_base-no-scroll.vue`, registered as
 * **`FlotoFixedView`**). It fills its parent and clips overflow, so the page
 * itself never scrolls — only regions inside it (wrapped in `FlotoScrollView`)
 * do. That is how list/detail pages keep their header and toolbar pinned while
 * the table scrolls. Nested fixed views can collapse to a single box with
 * `flattenNested` (Safari layout cost).
 *
 * Use as the root of full-height pages; for normal flowing content use nothing.
 */
const meta = {
  title: 'App Components/Layout/No Scroll',
  component: FlotoFixedView,
  argTypes: {
    noHeight: { control: 'boolean', description: '`h-0` on the fill box so it takes the flex height instead of content height.' },
    hideVerticalOverflow: { control: 'boolean', description: 'Clip vertical overflow of the body.' },
    flattenNested: { control: 'boolean', description: 'Descendant fixed views render as one flat box.' },
    gutter: { control: 'number', description: 'Declared for API parity (unused in layout).' },
    default: { control: false, description: 'Page content.', table: { category: 'Slots' } },
  },
  args: { noHeight: true, hideVerticalOverflow: true, flattenNested: false, gutter: 46 },
  render: (args) => ({
    components: { FlotoFixedView },
    setup: () => ({ args, rows: Array.from({ length: 30 }, (_, i) => `INC-${1100 + i} · Laptop battery swelling — needs replacement`) }),
    template: `
      <div class="sb-frame" style="width:640px; height:340px; padding:0; display:flex; flex-direction:column" data-testid="host">
        <FlotoFixedView v-bind="args">
          <div class="flex flex-col h-full min-h-0">
            <div class="p-3 border-b border-[var(--border-color)] font-semibold flex-shrink-0" data-testid="pinned">
              Incidents · pinned header (does not scroll)
            </div>
            <FlotoScrollView class="flex-1 min-h-0" :show-duration="0">
              <div v-for="r in rows" :key="r" class="px-3 py-2 text-sm border-b border-[var(--border-color)]">{{ r }}</div>
            </FlotoScrollView>
          </div>
        </FlotoFixedView>
      </div>`,
  }),
}
export default meta

/** The page frame stays 340 px; only the list region scrolls. */
export const PinnedHeaderScrollingBody = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('[data-testid="host"]')
    await expect(host.scrollHeight).toBeLessThanOrEqual(host.clientHeight + 1)
    const scroller = canvasElement.querySelector('.ps')
    scroller.scrollTop = 300
    await expect(canvasElement.querySelector('[data-testid="pinned"]').getBoundingClientRect().top).toBeLessThan(
      host.getBoundingClientRect().top + 5
    )
  },
}

/** Without `noHeight` the fill box sizes to content (and the body clips it). */
export const ContentHeight = { args: { noHeight: false } }

/** Nested fixed views collapse to one flat box under `flattenNested`. */
export const FlattenNested = {
  args: { flattenNested: true },
  render: (args) => ({
    components: { FlotoFixedView },
    setup: () => ({ args }),
    template: `
      <div class="sb-frame" style="width:640px; height:200px; padding:0; display:flex; flex-direction:column">
        <FlotoFixedView v-bind="args">
          <FlotoFixedView>
            <div class="p-3 text-sm" data-testid="inner">Inner view rendered as <code>.floto-fixed-view--flat</code></div>
          </FlotoFixedView>
        </FlotoFixedView>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.floto-fixed-view--flat')).not.toBeNull()
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoFixedView')
