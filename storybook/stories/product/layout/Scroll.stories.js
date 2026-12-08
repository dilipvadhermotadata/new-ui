import { expect, within, waitFor } from 'storybook/test'
import FlotoScrollView from '@components/_base-scroll.vue'
import { TICKETS } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * The product's scroll container (`_base-scroll.vue`, registered as
 * **`FlotoScrollView`**): perfect-scrollbar with overlay thumbs that fade in on
 * scroll, nested-scroll wheel hand-off, RTL-correct horizontal scrolling and
 * auto re-measure when content resizes. Give it a bounded height (flex child or
 * explicit height). Exposes `scrollToTop()`, `update()`, `getScrollElement()`.
 *
 * Use it for every scrollable panel/page region instead of `overflow: auto`.
 */
const meta = {
  title: 'App Components/Layout/Scroll',
  component: FlotoScrollView,
  argTypes: {
    showDuration: { control: { type: 'number', step: 100 }, description: 'Thumb fade duration (ms). `0` keeps the thumbs always visible.' },
    disabled: { control: 'boolean', description: 'No scrolling at all (content clipped).' },
    suppressX: { control: 'boolean', description: 'Disable horizontal scrolling.' },
    suppressY: { control: 'boolean', description: 'Disable vertical scrolling.' },
    thin: { control: 'boolean', description: '4 px thumb (tiles, tight spaces).' },
    default: { control: false, description: 'Scrollable content.', table: { category: 'Slots' } },
  },
  args: { showDuration: 0, disabled: false, suppressX: false, suppressY: false, thin: false },
  render: (args) => ({
    components: { FlotoScrollView },
    setup: () => ({ args, rows: TICKETS }),
    template: `
      <div class="sb-frame" style="width:420px; height:280px; padding:0; display:flex; flex-direction:column">
        <FlotoScrollView v-bind="args" class="flex-1 min-h-0" data-testid="scroller">
          <ul class="p-3">
            <li v-for="t in rows" :key="t.id" class="py-2 border-b border-[var(--border-color)] text-sm">
              <span class="text-neutral-light mr-2">{{ t.name }}</span>{{ t.subject }}
            </li>
          </ul>
        </FlotoScrollView>
      </div>`,
  }),
}
export default meta

/** Thumbs always visible (`showDuration: 0`). */
export const Playground = {
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('.ps')
    await waitFor(() => expect(el.classList.contains('ps--active-y')).toBe(true))
    el.scrollTop = 400
    await waitFor(() => expect(el.scrollTop).toBeGreaterThan(0))
  },
}

/** Default: thumbs hidden until scrolling (fade 500 ms). */
export const FadingThumbs = { args: { showDuration: 500 } }

export const Thin = { args: { thin: true } }

/** `disabled`: content is clipped, no rails. */
export const Disabled = { args: { disabled: true } }

/** Wide content scrolls horizontally (try RTL in the toolbar). */
export const Horizontal = {
  render: (args) => ({
    components: { FlotoScrollView },
    setup: () => ({ args, rows: TICKETS.slice(0, 6) }),
    template: `
      <div class="sb-frame" style="width:420px; height:220px; padding:0; display:flex; flex-direction:column">
        <FlotoScrollView v-bind="args" class="flex-1 min-h-0">
          <table class="text-sm" style="width:900px">
            <tr v-for="t in rows" :key="t.id" class="border-b border-[var(--border-color)]">
              <td class="p-2 whitespace-nowrap">{{ t.name }}</td><td class="p-2 whitespace-nowrap">{{ t.subject }}</td>
              <td class="p-2 whitespace-nowrap">{{ t.status }}</td><td class="p-2 whitespace-nowrap">{{ t.priority }}</td>
              <td class="p-2 whitespace-nowrap">{{ t.technician }}</td>
            </tr>
          </table>
        </FlotoScrollView>
      </div>`,
  }),
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoScrollView')
