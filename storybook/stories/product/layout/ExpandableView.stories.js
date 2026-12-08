import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoExpandableView from '@components/_base-expandable-view.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Show/hide a block under a trigger with a height animation (`FlotoExpand`).
 * The trigger slot receives `{ toggle, expand, collapse, expanded }`, so the
 * caller draws its own header. For several sibling sections with one open at a
 * time use `MCollapse`.
 */
const meta = {
  title: 'App Components/Layout/Expandable View',
  component: FlotoExpandableView,
  argTypes: {
    defaultExpanded: { control: 'boolean', description: 'Initial (and externally reset) state' },
    onChange: { action: 'change', description: 'Emits the new expanded state (also once on mount)', table: { category: 'Events' } },
    trigger: { control: false, description: 'Header; receives `{ toggle, expand, collapse, expanded }`', table: { category: 'Slots' } },
    default: { control: false, description: 'Body shown when expanded', table: { category: 'Slots' } },
  },
  args: { defaultExpanded: false, onChange: fn() },
  render: (args) => ({
    components: { FlotoExpandableView },
    setup: () => ({ args }),
    template: `
      <div class="sb-frame" style="width:520px">
        <FlotoExpandableView v-bind="args">
          <template #trigger="{ toggle, expanded }">
            <FlotoAnchorLink class="flex items-center gap-2 font-medium" @click="toggle">
              <MIcon :name="expanded ? 'chevron-down' : 'chevron-right'" />
              Resolution details
            </FlotoAnchorLink>
          </template>
          <div class="pt-3 text-neutral-regular">
            Re-imaged the VPN profile on FIN-LT-0231 and updated AnyConnect to 5.1.2. Tunnel has stayed up for 4 hours; requester confirmed.
          </div>
        </FlotoExpandableView>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Expanded = { args: { defaultExpanded: true } }

/** Click the header to open, again to close; `change` reports each state. */
export const ToggleInteraction = {
  name: 'Toggle interaction',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    expect(canvas.queryByText(/Re-imaged the VPN profile/)).toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: /Resolution details/ }))
    await waitFor(() => expect(canvas.getByText(/Re-imaged the VPN profile/)).toBeVisible())
    await expect(args.onChange).toHaveBeenLastCalledWith(true)
    await userEvent.click(canvas.getByRole('button', { name: /Resolution details/ }))
    await waitFor(() => expect(canvas.queryByText(/Re-imaged the VPN profile/)).toBeNull())
    await expect(args.onChange).toHaveBeenLastCalledWith(false)
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoExpandableView')
