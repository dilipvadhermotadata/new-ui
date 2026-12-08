import { expect, userEvent, waitFor } from 'storybook/test'
import FlotoDueDatePicker from '@components/data-picker/_base-due-date-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { renderPicker } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

const HOUR = 3600 * 1000
// Relative to "now" so the countdown text stays meaningful whenever the story is opened.
const inHours = (h) => Date.now() + h * HOUR

/**
 * `FlotoDueDatePicker` shows a ticket's due time as a live countdown ("Due in
 * 1 day 2 hours", red when overdue) and lets the user change it from a calendar
 * (pencil icon). The counter pauses when the ticket's status (`statusId`) is a
 * paused/stopped status of `moduleName` (from the status store).
 * `compactView` is the Kanban-card form; `asDropdown` the header tile.
 */
const meta = {
  title: 'App Components/Pickers/Due Date Picker',
  component: FlotoDueDatePicker,
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'date', description: 'Due time, epoch milliseconds.' },
    moduleName: { control: 'select', options: ['request', 'problem', 'change', 'release', 'task'] },
    statusId: { control: 'number', description: 'Current status id (drives pause/stop).' },
    disabled: { control: 'boolean' },
    asDropdown: { control: 'boolean' },
    compactView: { control: 'boolean' },
    isHumanize: { control: 'boolean' },
    showIcon: { control: 'boolean', description: 'Show the edit (pencil) icon.' },
    isShowAge: { control: 'boolean' },
    prefix: { control: 'text' },
    type: { control: 'select', options: [undefined, 'secondary'] },
    useMargin: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { modelValue: inHours(26), moduleName: 'request', statusId: 1 },
  render: renderPicker(FlotoDueDatePicker, 300),
}
export default meta

export const Default = {}
export const Overdue = { args: { modelValue: inHours(-5) } }
export const AsDropdown = { args: { asDropdown: true } }
export const Compact = { args: { compactView: true } }
export const Disabled = { args: { disabled: true } }

/** The pencil icon opens the calendar to pick a new due date. */
export const EditDueDate = {
  play: async ({ canvasElement }) => {
    // The pencil icon after the due text starts editing (the clock link does not).
    // It only responds once the component has finished loading, so retry briefly.
    const picker = () => canvasElement.querySelector('.mx-datepicker, .ant-picker')
    for (let i = 0; i < 10 && !picker(); i++) {
      const pencil = canvasElement.querySelector('.details i.cursor-pointer') || canvasElement.querySelector('a')
      if (pencil) await userEvent.click(pencil)
      await new Promise((r) => setTimeout(r, 500))
    }
    await waitFor(() => expect(picker()).toBeTruthy())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDueDatePicker')
