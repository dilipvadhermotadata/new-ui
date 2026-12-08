import { expect, waitFor } from 'storybook/test'
import BaseScrollView from '@components/_base-scroll-view.vue'
import { TICKETS } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Legacy vertical-only perfect-scrollbar container (`_base-scroll-view.vue`,
 * registered as **`BaseScrollView`**) with the Vue 2 `vuescroll` feel:
 * horizontal scrolling suppressed, wheel events never propagate to the page.
 * Exposes `scrollToTop()` and `getScrollElement()`.
 *
 * New code should use `FlotoScrollView` (Product/Layout/Scroll), which adds
 * fading thumbs, nested-scroll hand-off and RTL support.
 */
const meta = {
  title: 'App Components/Layout/Scroll View',
  component: BaseScrollView,
  argTypes: {
    showDuration: { control: 'number', description: 'Declared for API parity; not used by this component.' },
    default: { control: false, description: 'Scrollable content.', table: { category: 'Slots' } },
  },
  args: { showDuration: 500 },
  render: (args) => ({
    components: { BaseScrollView },
    setup: () => ({ args, rows: TICKETS }),
    template: `
      <div class="sb-frame" style="width:420px; height:280px; padding:0">
        <BaseScrollView v-bind="args" style="height:278px" ref="sv">
          <ul class="p-3">
            <li v-for="t in rows" :key="t.id" class="py-2 border-b border-[var(--border-color)] text-sm">
              <span class="text-neutral-light mr-2">{{ t.name }}</span>{{ t.subject }}
            </li>
          </ul>
        </BaseScrollView>
      </div>`,
  }),
}
export default meta

export const Playground = {
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('.ps')
    await waitFor(() => expect(el.scrollHeight).toBeGreaterThan(el.clientHeight))
    el.scrollTop = 300
    await waitFor(() => expect(el.scrollTop).toBeGreaterThan(0))
  },
}

/** Wide content is clipped: horizontal scrolling is suppressed. */
export const NoHorizontalScroll = {
  render: () => ({
    components: { BaseScrollView },
    setup: () => ({ rows: TICKETS.slice(0, 8) }),
    template: `
      <div class="sb-frame" style="width:420px; height:200px; padding:0">
        <BaseScrollView style="height:198px">
          <div v-for="t in rows" :key="t.id" class="p-2 whitespace-nowrap text-sm" style="width:900px">
            {{ t.name }} · {{ t.subject }} · {{ t.status }} · {{ t.priority }} · {{ t.technician }}
          </div>
        </BaseScrollView>
      </div>`,
  }),
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'BaseScrollView')
