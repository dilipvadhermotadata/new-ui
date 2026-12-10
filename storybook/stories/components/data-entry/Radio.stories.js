import { ref, computed, watch } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MRadioGroup from '@ui/components/Radio/RadioGroup.vue'
import MRadio from '@ui/components/Radio/Radio.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

const APPROVAL_TYPES = [
  { value: 'all', label: 'All approvers' },
  { value: 'any', label: 'Any one approver' },
  { value: 'majority', label: 'Majority' },
]

/**
 * Picks exactly one option from a short, always-visible list (2–5 items).
 * Use `MRadioGroup` with `options` or `MRadio` children and bind with
 * `v-model` (the group emits `update:modelValue`; this is what the product
 * uses). `as-button` renders a segmented button bar, `variant="white"` the
 * light segmented style. For longer lists use **Select**; for on/off use
 * **Switch**.
 */
const meta = {
  title: 'Components/Radio',
  component: MRadioGroup,
  subcomponents: { MRadio },
  argTypes: {
    modelValue: { control: 'select', options: [undefined, ...APPROVAL_TYPES.map((o) => o.value)], description: 'Selected value (`v-model`).' },
    options: { control: 'object', description: '`{ value, label | text | title, disabled }[]`' },
    asButton: { control: 'boolean', description: 'Render options as `Radio.Button`.', table: { defaultValue: { summary: 'false' } } },
    buttonStyle: { control: 'inline-radio', options: ['solid', 'outline'], table: { defaultValue: { summary: 'solid' } } },
    variant: { control: 'inline-radio', options: [undefined, 'white'], description: '`white` = light segmented style (forces outline).' },
    block: { control: 'boolean', description: 'Segmented bar stretches to full width.' },
    size: { control: 'inline-radio', options: ['small', 'default', 'large'], table: { defaultValue: { summary: 'default' } } },
    disabled: { control: 'boolean' },
    name: { control: 'text', description: 'Native `name` for all inputs.' },
    defaultValue: { control: false },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onChange: { action: 'change', description: 'Native change event (`event.target.value`).', table: { category: 'Events' } },
    default: { control: false, description: '`MRadio` children (replaces `options`).', table: { category: 'Slots' } },
    option: { control: false, description: 'Custom label, scoped `{ option }`.', table: { category: 'Slots' } },
  },
  args: {
    options: APPROVAL_TYPES,
    modelValue: 'all',
    name: 'approval-type',
    asButton: false,
    buttonStyle: 'solid',
    block: false,
    size: 'default',
    disabled: false,
    onChange: fn(),
    'onUpdate:modelValue': fn(),
  },
  render: (args) => ({
    components: { MRadioGroup },
    setup() {
      const value = ref(args.modelValue)
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const rest = computed(() => { const { modelValue, ...r } = args; return r })
      watch(() => args.modelValue, (v) => (value.value = v))
      return { rest, value }
    },
    template: `
      <div>
        <div class="sb-label">Approval type</div>
        <MRadioGroup v-bind="rest" v-model="value" />
        <div class="sb-label" style="margin-top:8px">Value: <code data-testid="value">{{ value }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

const RADIO_OPTIONS = [
  { value: 'auto', label: 'Automatic' },
  { value: 'manual', label: 'Manual' },
  { value: 'off', label: 'Off' },
]
const radioUse = usageOf('MRadio')
/** MRadioGroup (and MRadio) variants, with product usage. */
export const ButtonStyle = {
  render: () => ({
    components: { MRadioGroup },
    setup: () => ({ a: ref('all'), b: ref('any'), c: ref('majority'), options: APPROVAL_TYPES }),
    template: `
      <div class="sb-col">
        <div class="sb-label">as-button (solid)</div>
        <MRadioGroup v-model="a" as-button :options="options" />
        <div class="sb-label">as-button, button-style="outline"</div>
        <MRadioGroup v-model="b" as-button button-style="outline" :options="options" />
        <div class="sb-label">variant="white" (segmented)</div>
        <MRadioGroup v-model="c" as-button variant="white" :options="options" />
        <div class="sb-label">variant="white" block</div>
        <div style="width:480px"><MRadioGroup v-model="c" as-button variant="white" block :options="options" /></div>
      </div>`,
  }),
}

export const Sizes = {
  render: () => ({
    components: { MRadioGroup },
    setup: () => ({ options: [{ value: 'list', label: 'List' }, { value: 'kanban', label: 'Kanban' }, { value: 'calendar', label: 'Calendar' }] }),
    template: `
      <div class="sb-col">
        <MRadioGroup :model-value="'list'" as-button size="small" :options="options" />
        <MRadioGroup :model-value="'list'" as-button :options="options" />
        <MRadioGroup :model-value="'list'" as-button size="large" :options="options" />
      </div>`,
  }),
}

/** Vertical list with `MRadio` children and a description under each option. */
export const Vertical = {
  render: () => ({
    components: { MRadioGroup, MRadio },
    setup: () => ({ value: ref('round_robin') }),
    template: `
      <MRadioGroup v-model="value" class="!flex !flex-col" style="display:flex;flex-direction:column;gap:10px">
        <MRadio value="round_robin">Round robin <span class="text-neutral-light">— rotate through the group</span></MRadio>
        <MRadio value="load_balanced">Load balanced <span class="text-neutral-light">— fewest open requests first</span></MRadio>
        <MRadio value="manual">Manual <span class="text-neutral-light">— group lead assigns</span></MRadio>
      </MRadioGroup>`,
  }),
}

export const Disabled = {
  render: () => ({
    components: { MRadioGroup },
    setup: () => ({
      options: APPROVAL_TYPES,
      partial: APPROVAL_TYPES.map((o) => ({ ...o, disabled: o.value === 'majority' })),
    }),
    template: `
      <div class="sb-col">
        <div class="sb-label">Whole group disabled</div>
        <MRadioGroup :model-value="'any'" :options="options" disabled />
        <div class="sb-label">One option disabled</div>
        <MRadioGroup :model-value="'all'" :options="partial" />
        <div class="sb-label">Disabled buttons</div>
        <MRadioGroup :model-value="'any'" as-button :options="options" disabled />
      </div>`,
  }),
}

export const InfoVariant = {
  render: () => ({
    components: { MRadioGroup, MRadio },
    template: `
      <MRadioGroup :model-value="'yes'">
        <MRadio value="yes" variant="info">Yes</MRadio>
        <MRadio value="no" variant="info">No</MRadio>
      </MRadioGroup>`,
  }),
}

/** Interaction test: click an option, then use arrow keys to move the selection. */
export const SelectBehaviour = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const any = canvas.getByRole('radio', { name: 'Any one approver' })
    await userEvent.click(any)
    await expect(any).toBeChecked()
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('any'))
    await expect(args['onUpdate:modelValue']).toHaveBeenLastCalledWith('any')
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'Majority' })).toBeChecked())
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('majority'))
  },
}

/** Interaction test: a segmented button bar switches value on click. */
export const ButtonBarBehaviour = {
  args: { asButton: true, variant: 'white' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByText('Majority'))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('majority'))
    await expect(canvas.getByText('Majority').closest('.ant-radio-button-wrapper')).toHaveClass('ant-radio-button-wrapper-checked')
  },
}

export const AllVariants = allVariants({
  component: MRadioGroup,
  name: 'MRadioGroup',
  base: { options: RADIO_OPTIONS, modelValue: 'auto' },
  sections: compact([
    section('MRadioGroup', 'asButton', [false, true], { default: false }),
    section('MRadioGroup', 'variant', ['(none)', 'white'], {
      default: '(none)',
      props: { asButton: true },
      itemProps: (v) => (v === '(none)' ? {} : { variant: v }),
      hint: 'white = segmented control',
    }),
    section('MRadioGroup', 'buttonStyle', ['solid', 'outline'], { default: 'solid', props: { asButton: true } }),
    section('MRadioGroup', 'size', ['small', 'default', 'large'], { default: 'default', props: { asButton: true } }),
    section('MRadioGroup', 'block', [false, true], { default: false, props: { asButton: true, variant: 'white' }, wrap: width(360) }),
    section('MRadioGroup', 'disabled', [false, true], { default: false }),
    {
      title: 'MRadio (single radio)',
      hint: `${radioUse.uses} uses`,
      component: MRadio,
      slot: 'Automatic',
      items: [
        { label: 'default', props: { checked: true }, count: radioUse.uses },
        { label: 'variant info', props: { checked: true, variant: 'info' }, count: 0 },
      ],
    },
    notProps('MRadioGroup', ['searchable', 'asInput', 'rules', 'vid']),
  ]),
})
