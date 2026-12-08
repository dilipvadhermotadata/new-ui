import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoDeleteBtn from '@components/_base-delete-button.vue'
import { autoVariants, inline } from '../../_shared/AutoVariants'

/**
 * Trash button with an inline popconfirm (`FlotoDeleteBtn`). Use it for
 * deleting one row or item in place; `confirm` fires only after the user says
 * Yes. For bulk or high-impact deletes use `FlotoConfirmModal`.
 */
const meta = {
  title: 'App Components/Actions/Delete Button',
  component: FlotoDeleteBtn,
  argTypes: {
    message: { control: 'text', description: 'Popconfirm question (required)' },
    okText: { control: 'text', description: 'Defaults to “Yes”' },
    cancelText: { control: 'text', description: 'Defaults to “Cancel”' },
    placement: {
      control: 'select',
      options: ['top', 'topLeft', 'topRight', 'bottom', 'bottomLeft', 'bottomRight', 'left', 'right'],
    },
    maxWidth: { control: 'text', description: 'Popconfirm max width (CSS)' },
    showTooltip: { control: 'boolean', description: '“Delete” tooltip on the button' },
    onlyIcon: { control: 'boolean', description: 'Compact icon-only trigger' },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg', 'xl'], description: 'Icon size' },
    ariaLabel: { control: 'text' },
    disabled: { control: 'boolean' },
    border: { control: 'boolean', description: 'Declared but unused by the markup' },
    onConfirm: { action: 'confirm', table: { category: 'Events' } },
    onCancel: { action: 'cancel', table: { category: 'Events' } },
    onTrigger: { action: 'trigger', table: { category: 'Events' } },
    trigger: { control: false, description: 'Replaces the whole trigger', table: { category: 'Slots' } },
    default: { control: false, description: 'Replaces the icon/button inside the default link trigger', table: { category: 'Slots' } },
  },
  args: {
    message: 'Are you sure you want to delete technician group “Field Support”?',
    placement: 'bottomRight',
    showTooltip: true,
    onlyIcon: false,
    size: 'md',
    disabled: false,
    onConfirm: fn(),
    onCancel: fn(),
    onTrigger: fn(),
  },
  render: (args) => ({
    components: { FlotoDeleteBtn },
    setup: () => ({ args }),
    template: '<div style="padding:8px 0 0 360px"><FlotoDeleteBtn v-bind="args" /></div>',
  }),
}
export default meta

export const Playground = {}

export const OnlyIcon = { name: 'Only icon', args: { onlyIcon: true, size: 'lg' } }

export const NoTooltip = { name: 'No tooltip', args: { showTooltip: false } }

export const Disabled = { args: { disabled: true } }

/** In a table row, as `FlotoComputerList` renders it. */
export const InTableRow = {
  name: 'In a table row',
  render: () => ({
    components: { FlotoDeleteBtn },
    template: `
      <table style="width:560px">
        <tbody>
          <tr v-for="n in ['FIN-LT-0231', 'HR-DT-0112']" :key="n">
            <td class="py-2">{{ n }}</td><td>Windows 11 Enterprise</td>
            <td class="text-right"><FlotoDeleteBtn only-icon size="lg" :message="'Are you sure you want to delete endpoint ' + n + '?'" /></td>
          </tr>
        </tbody>
      </table>`,
  }),
}

/** Custom trigger via the `#trigger` slot, custom button labels. */
export const CustomTrigger = {
  name: 'Custom trigger',
  args: { okText: 'Delete', cancelText: 'Keep' },
  render: (args) => ({
    components: { FlotoDeleteBtn },
    setup: () => ({ args }),
    template: `
      <div style="padding-left:200px">
        <FlotoDeleteBtn v-bind="args" placement="bottom">
          <template #trigger><MButton variant="error">Delete group</MButton></template>
        </FlotoDeleteBtn>
      </div>`,
  }),
}

/** Click trash → popconfirm → Yes emits `confirm`. */
export const ConfirmFlow = {
  name: 'Confirm flow',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('link', { name: 'Delete' }))
    const body = within(document.body)
    await waitFor(() => expect(body.getByText(/Field Support/)).toBeVisible())
    expect(args.onConfirm).not.toHaveBeenCalled()
    await userEvent.click(body.getByRole('button', { name: 'Yes' }))
    await waitFor(() => expect(args.onConfirm).toHaveBeenCalledTimes(1))
  },
}

/** Click trash → Cancel emits `cancel`, not `confirm`. */
export const CancelFlow = {
  name: 'Cancel flow',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('link', { name: 'Delete' }))
    const body = within(document.body)
    await waitFor(() => expect(body.getByRole('button', { name: 'Cancel' })).toBeVisible())
    await userEvent.click(body.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(args.onCancel).toHaveBeenCalled())
    expect(args.onConfirm).not.toHaveBeenCalled()
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDeleteBtn', {
  only: ['onlyIcon', 'size', 'showTooltip', 'border', 'disabled'],
  wrap: inline(),
})
