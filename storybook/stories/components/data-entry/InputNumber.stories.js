import { ref, computed, watch } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MInputNumber from '@ui/components/Input/InputNumber.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

/**
 * Numeric entry with stepper buttons and min/max clamping — SLA hours, retry
 * counts, cost, percentages. Bind with `v-model`. Note the defaults: `precision`
 * is **2** and `defaultValue` is **0**, so pass `:precision="0"` for whole
 * numbers. For a value picked on a scale use **Slider**.
 */
const meta = {
  title: 'Components/Input Number',
  component: MInputNumber,
  argTypes: {
    modelValue: { control: 'number', description: 'Bound value (`v-model`). `value` is also accepted.' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number', table: { defaultValue: { summary: '1' } } },
    precision: { control: 'number', table: { defaultValue: { summary: '2' } } },
    decimalSeparator: { control: 'text', table: { defaultValue: { summary: '.' } } },
    defaultValue: { control: 'number', table: { defaultValue: { summary: '0' } } },
    size: { control: 'inline-radio', options: [undefined, 'small', 'middle', 'large'] },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    autoFocus: { control: 'boolean' },
    placeholder: { control: 'text', description: 'Passed through to ant `InputNumber`.' },
    formatter: { control: false, description: 'Display formatter `(value) => string` (pass through).' },
    parser: { control: false, description: 'Inverse of `formatter` `(string) => value`.' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onChange: { action: 'change', table: { category: 'Events' } },
    onBlur: { action: 'blur', table: { category: 'Events' } },
  },
  args: {
    modelValue: 8,
    min: 0,
    max: 720,
    step: 1,
    precision: 0,
    disabled: false,
    readOnly: false,
    onChange: fn(),
    'onUpdate:modelValue': fn(),
  },
  render: (args) => ({
    components: { MInputNumber },
    setup() {
      const value = ref(args.modelValue)
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const rest = computed(() => { const { modelValue, ...r } = args; return r })
      watch(() => args.modelValue, (v) => (value.value = v))
      return { rest, value }
    },
    template: `
      <div style="width:240px">
        <div class="sb-label">Resolution SLA (hours)</div>
        <MInputNumber v-bind="rest" v-model="value" style="width:100%" />
        <div class="sb-label" style="margin-top:8px">Value: <code data-testid="value">{{ value }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Sizes, precision and states of MInputNumber, with product usage. */
export const Sizes = {
  render: () => ({
    components: { MInputNumber },
    template: `
      <div class="sb-row">
        <MInputNumber size="small" :model-value="1" :precision="0" />
        <MInputNumber :model-value="2" :precision="0" />
        <MInputNumber size="large" :model-value="3" :precision="0" />
      </div>`,
  }),
}

export const MinMaxStep = {
  name: 'Min / Max / Step',
  render: () => ({
    components: { MInputNumber },
    setup: () => ({ retries: ref(3), interval: ref(15) }),
    template: `
      <div class="sb-col" style="width:260px">
        <div class="sb-label">Retry count (1 – 5)</div>
        <MInputNumber v-model="retries" :min="1" :max="5" :precision="0" />
        <div class="sb-label">Poll interval (step 15, 0 – 120 min)</div>
        <MInputNumber v-model="interval" :min="0" :max="120" :step="15" :precision="0" />
      </div>`,
  }),
}

export const Precision = {
  render: () => ({
    components: { MInputNumber },
    template: `
      <div class="sb-col" style="width:260px">
        <div class="sb-label">Default precision (2)</div>
        <MInputNumber :model-value="1499.5" />
        <div class="sb-label">precision 0</div>
        <MInputNumber :model-value="12" :precision="0" />
        <div class="sb-label">precision 3, step 0.001</div>
        <MInputNumber :model-value="0.125" :precision="3" :step="0.001" />
      </div>`,
  }),
}

/** `formatter` + `parser` add currency / percent decorations while keeping the numeric value. */
export const Formatter = {
  render: () => ({
    components: { MInputNumber },
    setup: () => ({
      cost: ref(2500),
      sla: ref(95),
      money: (v) => (v === '' || v == null ? '' : `$ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')),
      unmoney: (v) => String(v).replace(/\$\s?|(,*)/g, ''),
      pct: (v) => (v === '' || v == null ? '' : `${v}%`),
      unpct: (v) => String(v).replace('%', ''),
    }),
    template: `
      <div class="sb-col" style="width:260px">
        <div class="sb-label">Asset cost</div>
        <MInputNumber v-model="cost" :formatter="money" :parser="unmoney" :precision="2" style="width:100%" />
        <div class="sb-label">SLA compliance target</div>
        <MInputNumber v-model="sla" :min="0" :max="100" :precision="0" :formatter="pct" :parser="unpct" style="width:100%" />
      </div>`,
  }),
}

export const States = {
  render: () => ({
    components: { MInputNumber },
    template: `
      <div class="sb-row">
        <div class="sb-col"><span class="sb-label">Disabled</span><MInputNumber :model-value="4" :precision="0" disabled /></div>
        <div class="sb-col"><span class="sb-label">Read-only</span><MInputNumber :model-value="4" :precision="0" read-only /></div>
        <div class="sb-col"><span class="sb-label">Error</span><MInputNumber :model-value="999" :precision="0" status="error" /></div>
        <div class="sb-col"><span class="sb-label">Placeholder</span><MInputNumber :model-value="null" :precision="0" placeholder="Hours" /></div>
      </div>`,
  }),
}

/** Interaction test: the step-up handler increments by `step`, ArrowUp too, and `max` clamps the value. */
export const StepAndClamp = {
  args: { modelValue: 4, max: 5, step: 1 },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('spinbutton')
    await userEvent.click(canvasElement.querySelector('.ant-input-number-handler-up'))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('5'))
    await expect(args.onChange).toHaveBeenLastCalledWith(5)
    await userEvent.click(input)
    await userEvent.keyboard('{ArrowUp}')
    await expect(input).toHaveValue('5')
    await userEvent.clear(input)
    await userEvent.type(input, '3')
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('3'))
  },
}

export const AllVariants = allVariants({
  component: MInputNumber,
  name: 'MInputNumber',
  base: { modelValue: 42 },
  wrap: width(160),
  sections: compact([
    section('MInputNumber', 'size', ['small', 'middle', 'large'], { default: 'middle' }),
    section('MInputNumber', 'precision', [0, 2], { default: 2 }),
    section('MInputNumber', 'disabled', [false, true], { default: false }),
    section('MInputNumber', 'readOnly', [false, true], { default: false }),
    notProps('MInputNumber', ['type', 'rules']),
  ]),
})
