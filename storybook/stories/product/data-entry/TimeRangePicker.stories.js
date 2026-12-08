import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoTimeRangePicker from '@components/_base-time-range-picker.vue'
import { getDateRangeFromOption } from '@/modules/dashboard/helpers/data-filters'
import { ensureBaseComponentMessages } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

ensureBaseComponentMessages()

const NOV_1 = Date.UTC(2026, 10, 1, 0, 0)
const NOV_30 = Date.UTC(2026, 10, 30, 23, 59)

/**
 * Dashboard / report time filter: a pill showing the active range that opens a
 * panel with an **absolute range** (From/To date pickers + Apply) and a
 * searchable list of **quick ranges** (Today, Last 7 Days, This Month …).
 *
 * `modelValue` is the board's data filter `{ timeType, startDate, endDate }`; the
 * picker never mutates it — it emits `change` with the new filter and the host
 * stores it. A preset shows its name; a custom range shows the resolved dates.
 * For a single date field use `FlotoDatePicker`.
 */
const meta = {
  title: 'App Components/Forms/Time Range Picker',
  component: FlotoTimeRangePicker,
  parameters: { layout: 'padded' },
  argTypes: {
    modelValue: { control: 'object', description: '`{ timeType, startDate, endDate }` (epoch ms). Required.' },
    onChange: { action: 'change', table: { category: 'Events' } },
    trigger: { control: false, description: 'Custom trigger; receives `label`, `resolvedRange`.', table: { category: 'Slots' } },
    header: { control: false, description: 'Content above the panel.', table: { category: 'Slots' } },
  },
  args: {
    modelValue: { timeType: 'last_7_days', ...getDateRangeFromOption('last_7_days') },
    onChange: fn(),
  },
  render: (args) => ({
    components: { FlotoTimeRangePicker },
    setup() {
      const filter = ref(args.modelValue)
      const onChange = (v) => {
        filter.value = v
        args.onChange?.(v)
      }
      return { filter, onChange }
    },
    template: `
      <div class="flex justify-end" style="width:760px; min-height:460px">
        <FlotoTimeRangePicker :model-value="filter" @change="onChange" />
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Open the panel and pick a quick range: `change` fires with `timeType` + resolved dates. */
export const PickQuickRange = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    await userEvent.click(await canvas.findByRole('button', { name: /last 7 days/i }))
    await userEvent.click(await body.findByText('This Month'))
    await waitFor(() =>
      expect(args.onChange).toHaveBeenCalledWith(expect.objectContaining({ timeType: 'this_month' }))
    )
    await expect(canvas.getByRole('button', { name: /this month/i })).toBeInTheDocument()
  },
}

/** Typing in the search box filters the quick ranges. */
export const SearchQuickRanges = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    await userEvent.click(await canvas.findByRole('button', { name: /last 7 days/i }))
    const search = await body.findByPlaceholderText(/search quick ranges/i)
    await userEvent.type(search, 'last')
    await waitFor(() => expect(body.queryByText('Today')).toBeNull())
    await expect(body.getByText('Last Month')).toBeInTheDocument()
    await userEvent.clear(search)
    await userEvent.type(search, 'fortnight')
    await expect(await body.findByText(/no result found/i)).toBeInTheDocument()
  },
}

/** A custom range has no name, so the pill shows the resolved dates. */
export const CustomRange = {
  args: { modelValue: { timeType: 'custom', startDate: NOV_1, endDate: NOV_30 } },
}

export const Today = {
  args: { modelValue: { timeType: 'today', ...getDateRangeFromOption('today') } },
}

/** Apply an absolute range seeded from the current window. */
export const ApplyAbsoluteRange = {
  args: { modelValue: { timeType: 'custom', startDate: NOV_1, endDate: NOV_30 } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    await userEvent.click(await canvas.findByRole('button'))
    const apply = await body.findByRole('button', { name: /apply time range/i })
    await waitFor(() => expect(apply).toBeEnabled())
    await userEvent.click(apply)
    await waitFor(() =>
      expect(args.onChange).toHaveBeenCalledWith({ timeType: 'custom', startDate: NOV_1, endDate: NOV_30 })
    )
  },
}

/** Custom trigger via the `trigger` slot. */
export const CustomTrigger = {
  render: (args) => ({
    components: { FlotoTimeRangePicker },
    setup() {
      const filter = ref(args.modelValue)
      return { filter }
    },
    template: `
      <div style="width:760px; min-height:460px">
        <FlotoTimeRangePicker :model-value="filter" @change="filter = $event">
          <template #trigger="{ label, resolvedRange }">
            <a class="cursor-pointer" :title="resolvedRange"><MIcon name="calendar" class="mr-1" />{{ label }}</a>
          </template>
        </FlotoTimeRangePicker>
      </div>`,
  }),
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTimeRangePicker')
