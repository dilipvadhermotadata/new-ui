import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoReadMore from '@components/_base-read-more.vue'
import { LONG_DESCRIPTION, waitForLucide } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Clamps long content (ticket descriptions, remarks, approval notes) to a fixed
 * height and adds a **Read more / Read less** link. The toggle only appears when
 * the measured content is taller than `height` (measured ~450 ms after mount and
 * on every resize).
 *
 * Use `viewOnly` when the surface is too narrow to expand in place — the toggle
 * then emits `view` so the host can open a dialog. For one-line truncation use
 * CSS `truncate` + tooltip instead.
 */
const meta = {
  title: 'App Components/Display/Read More',
  component: FlotoReadMore,
  // the chevron (lucide-only glyph) renders during the first measurement pass
  loaders: [waitForLucide('lucide-chevron-up')],
  argTypes: {
    height: { control: { type: 'number', min: 20, step: 20 }, description: 'Collapsed max height in px.' },
    withIcon: { control: 'boolean', description: 'Add a chevron that flips on expand.' },
    readMoreTitle: { control: 'text', description: 'Overrides the translated "Read more" label.' },
    readLessTitle: { control: 'text', description: 'Overrides the translated "Read less" label.' },
    viewOnly: { control: 'boolean', description: 'Toggle emits `view` instead of expanding in place.' },
    'onUpdate:expanded': { action: 'update:expanded', table: { category: 'Events' } },
    onView: { action: 'view', table: { category: 'Events' } },
    default: { control: false, description: 'Content to clamp.', table: { category: 'Slots' } },
  },
  args: {
    height: 80,
    withIcon: false,
    readMoreTitle: undefined,
    readLessTitle: undefined,
    viewOnly: false,
    'onUpdate:expanded': fn(),
    onView: fn(),
  },
  render: (args) => ({
    components: { FlotoReadMore },
    setup: () => ({ args, text: LONG_DESCRIPTION }),
    template: `
      <div style="max-width:560px">
        <FlotoReadMore v-bind="args">
          <p v-for="(p, i) in text.split('\\n\\n')" :key="i" class="mb-2">{{ p }}</p>
        </FlotoReadMore>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Click the toggle: content expands, label flips, `update:expanded` fires. */
export const ExpandAndCollapse = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const more = await canvas.findByText('Read More', {}, { timeout: 3000 })
    await userEvent.click(more)
    await waitFor(() => expect(args['onUpdate:expanded']).toHaveBeenCalledWith(true))
    const less = await canvas.findByText('Read Less')
    await waitFor(() => expect(canvas.getByText(/Business impact/)).toBeVisible())
    await userEvent.click(less)
    await waitFor(() => expect(args['onUpdate:expanded']).toHaveBeenLastCalledWith(false))
    await expect(await canvas.findByText('Read More')).toBeInTheDocument()
  },
}

export const WithIcon = { args: { withIcon: true, height: 92 } }

export const CustomLabels = {
  args: { withIcon: true, readMoreTitle: 'View full message', readLessTitle: 'Hide message' },
}

/** `viewOnly`: the toggle asks the host to open the value elsewhere. */
export const ViewOnly = {
  args: { viewOnly: true, readMoreTitle: 'View full description', height: 40 },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(await canvas.findByText('View full description', {}, { timeout: 3000 }))
    await expect(args.onView).toHaveBeenCalledTimes(1)
    await expect(args['onUpdate:expanded']).not.toHaveBeenCalled()
  },
}

/** Content shorter than `height`: no toggle is rendered. */
export const ShortContent = {
  render: (args) => ({
    components: { FlotoReadMore },
    setup: () => ({ args }),
    template: `
      <div style="max-width:560px">
        <FlotoReadMore v-bind="args">
          <p>Printer on 3rd floor shows paper jam. Cleared by Daniel Brooks at 10:42.</p>
        </FlotoReadMore>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await canvas.findByText(/Printer on 3rd floor/)
    await new Promise((r) => setTimeout(r, 700))
    await expect(canvas.queryByText('Read More')).toBeNull()
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoReadMore')
