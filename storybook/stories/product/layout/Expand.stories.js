import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoExpand from '@components/_base-expand.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Height transition for a single child that is added/removed with `v-if`.
 * It has no state of its own — wrap the element you toggle. When you also want
 * a trigger and open/closed state, use `FlotoExpandableView`, which is built on this.
 */
const meta = {
  title: 'App Components/Layout/Expand',
  component: FlotoExpand,
  argTypes: {
    default: { control: false, description: 'Single element toggled with `v-if`', table: { category: 'Slots' } },
  },
  render: () => ({
    components: { FlotoExpand },
    setup: () => ({ show: ref(false) }),
    template: `
      <div style="width:520px" class="sb-col">
        <div><MButton size="small" variant="default" @click="show = !show">{{ show ? 'Hide' : 'Show' }} SLA breakdown</MButton></div>
        <FlotoExpand>
          <div v-if="show" class="sb-frame" data-testid="panel">
            <div class="flex justify-between"><span>First response</span><span>45 min of 1 h</span></div>
            <div class="flex justify-between"><span>Resolution</span><span>6 h 10 min of 8 h</span></div>
            <div class="flex justify-between"><span>Paused (awaiting requester)</span><span>1 h 20 min</span></div>
          </div>
        </FlotoExpand>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const ToggleInteraction = {
  name: 'Toggle interaction',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    expect(canvas.queryByTestId('panel')).toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: /Show SLA breakdown/ }))
    await waitFor(() => expect(canvas.getByText('First response')).toBeVisible())
    await userEvent.click(canvas.getByRole('button', { name: /Hide SLA breakdown/ }))
    await waitFor(() => expect(canvas.queryByTestId('panel')).toBeNull())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoExpand')
