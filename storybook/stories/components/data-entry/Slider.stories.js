import { ref, computed, watch } from 'vue'
import { fn, expect, userEvent, within, waitFor, fireEvent } from 'storybook/test'
import MSlider from '@ui/components/Slider/Slider.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

/**
 * Picks a value on a bounded scale where the exact number matters less than
 * its position — AI confidence threshold, dashboard refresh, graph depth.
 * Bind with `v-model`. Defaults: `min` 0, **`max` 10**, `step` 1. `marks`,
 * `range`, `tooltipOpen`, `vertical` … fall through to ant `Slider`. When the
 * user needs to type an exact value use **Input Number** (or pair them).
 */
const meta = {
  title: 'Components/Slider',
  component: MSlider,
  argTypes: {
    modelValue: { control: 'number', description: 'Bound value (`v-model`). The prop is typed Number; `range` sliders pass `[from, to]`.' },
    min: { control: 'number', table: { defaultValue: { summary: '0' } } },
    max: { control: 'number', table: { defaultValue: { summary: '10' } } },
    step: { control: 'number', table: { defaultValue: { summary: '1' } } },
    dots: { control: 'boolean', description: 'Dot on every step.' },
    disabled: { control: 'boolean' },
    marks: { control: 'object', description: 'Labelled points `{ [value]: label }` (pass-through).' },
    range: { control: 'boolean', description: 'Two handles (pass-through).' },
    vertical: { control: 'boolean', description: 'Pass-through.' },
    tooltipOpen: { control: 'boolean', description: 'Force the value tooltip open / hidden (pass-through).' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: {
    modelValue: 7,
    min: 0,
    max: 10,
    step: 1,
    dots: false,
    disabled: false,
    'onUpdate:modelValue': fn(),
  },
  render: (args) => ({
    components: { MSlider },
    setup() {
      const value = ref(args.modelValue)
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const rest = computed(() => { const { modelValue, ...r } = args; return r })
      watch(() => args.modelValue, (v) => (value.value = v))
      return { rest, value }
    },
    template: `
      <div style="width:420px;padding:8px 12px">
        <div class="sb-label">Graph depth</div>
        <MSlider v-bind="rest" v-model="value" />
        <div class="sb-label">Value: <code data-testid="value">{{ JSON.stringify(value) }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** AI suggestion confidence threshold with marks (as in AI Management). */
export const Marks = {
  args: {
    modelValue: 70,
    min: 0,
    max: 100,
    step: 5,
    marks: { 0: '0%', 50: '50%', 70: 'Recommended', 100: '100%' },
  },
}

export const StepsWithDots = {
  args: { modelValue: 4, min: 1, max: 8, step: 1, dots: true },
}

/** `range` gives two handles, e.g. an SLA-breach window in hours. */
export const Range = {
  args: { range: true, modelValue: [4, 24], min: 0, max: 48, marks: { 0: '0h', 24: '24h', 48: '48h' } },
}

export const Disabled = { args: { disabled: true, modelValue: 3 } }

export const Vertical = {
  render: () => ({
    components: { MSlider },
    setup: () => ({ v: ref(6) }),
    template: `<div style="height:220px;padding:8px"><MSlider v-model="v" vertical :marks="{ 0: 'Low', 10: 'High' }" /></div>`,
  }),
}

/** Slider paired with Input Number for exact entry. */
export const WithInputNumber = {
  render: () => ({
    components: { MSlider },
    setup: () => ({ v: ref(30) }),
    template: `
      <div class="sb-row" style="width:460px;flex-wrap:nowrap">
        <div style="flex:1"><MSlider v-model="v" :min="5" :max="120" :step="5" /></div>
        <MInputNumber v-model="v" :min="5" :max="120" :step="5" :precision="0" style="width:90px" />
        <span>min refresh</span>
      </div>`,
  }),
}

/** Interaction test: keyboard on the handle moves by `step` and updates `v-model`. */
export const KeyboardBehaviour = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const handle = canvas.getByRole('slider')
    handle.focus()
    // ant's Slider reads `keyCode`, which user-event does not set.
    await fireEvent.keyDown(handle, { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 })
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('8'))
    await expect(args['onUpdate:modelValue']).toHaveBeenLastCalledWith(8)
    await fireEvent.keyDown(handle, { key: 'End', code: 'End', keyCode: 35 })
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '10'))
  },
}

/** Interaction test: clicking the track jumps the handle to that position. */
export const ClickTrack = {
  args: { modelValue: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const rail = canvasElement.querySelector('.ant-slider')
    const box = rail.getBoundingClientRect()
    await fireEvent.mouseDown(rail, { clientX: box.left + box.width * 0.5, clientY: box.top + box.height / 2, button: 0 })
    await fireEvent.mouseUp(document, { clientX: box.left + box.width * 0.5, clientY: box.top + box.height / 2 })
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('5'))
    await userEvent.unhover(rail)
  },
}

/** MSlider options, with product usage. */
export const AllVariants = allVariants({
  component: MSlider,
  name: 'MSlider',
  base: { modelValue: 4, min: 0, max: 10 },
  wrap: width(220),
  sections: compact([
    section('MSlider', 'dots', [false, true], { default: false }),
    section('MSlider', 'disabled', [false, true], { default: false }),
    section('MSlider', 'marks', ['(none)', 'marks'], {
      default: '(none)',
      itemProps: (v) => (v === '(none)' ? {} : { marks: { 0: '0', 5: '5', 10: '10' } }),
    }),
    notProps('MSlider', ['tooltipOpen', 'tooltipVisible'], 'written in the product, passed through to Ant (tooltipVisible is deprecated)'),
  ]),
})
