import { expect, userEvent, waitFor } from 'storybook/test'
import FlotoDaytimePicker from '@components/data-picker/_base-daytime-picker.vue'
import { renderPicker } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

const HOUR = 3600 * 1000

const visiblePopup = (selector) =>
  [...document.querySelectorAll(selector)].find(
    (el) => el.offsetParent !== null && !el.className.includes('hidden')
  )

/**
 * `FlotoDaytimePicker` enters a duration as "number + unit" (minutes, hours,
 * days …) and emits milliseconds — e.g. SLA targets or reminder offsets. Limit
 * the units with `allowedUnits`. For effort estimates with an inline
 * edit/confirm flow use the Estimated Time Picker.
 */
const meta = {
  title: 'App Components/Pickers/Daytime Picker',
  component: FlotoDaytimePicker,
  argTypes: {
    modelValue: { control: 'number', description: 'Duration in milliseconds.' },
    disabled: { control: 'boolean' },
    allowedUnits: { control: 'object', description: 'e.g. ["hours", "days"].' },
    maxDays: { control: 'number' },
    dayTimeTriggerStyle: { control: 'object' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onTimeUnit: { action: 'timeUnit', table: { category: 'Events' } },
  },
  args: { modelValue: 0 },
  render: renderPicker(FlotoDaytimePicker, 280),
}
export default meta

export const Default = {}
export const Preselected = { name: 'Preselected (8 hours)', args: { modelValue: 8 * HOUR } }
export const DaysOnly = { args: { allowedUnits: ['days'], modelValue: 48 * HOUR } }
export const Disabled = { args: { disabled: true, modelValue: 4 * HOUR } }

/** The unit dropdown lists the available units. */
export const OpenUnits = {
  play: async ({ canvasElement }) => {
    await userEvent.click(canvasElement.querySelector('.ant-select-selector'))
    await waitFor(() => expect(visiblePopup('.daytime-picker-dropdown')).toBeTruthy())
    await waitFor(() =>
      expect(
        visiblePopup('.daytime-picker-dropdown').querySelectorAll('.ant-select-item-option').length
      ).toBeGreaterThan(1)
    )
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDaytimePicker')
