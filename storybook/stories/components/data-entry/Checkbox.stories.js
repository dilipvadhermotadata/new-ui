import { rulesStory } from '../../_proposed/RulesView'
import { ref, computed, watch } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MCheckbox from '@ui/components/Checkbox/Checkbox.vue'
import MCheckboxGroup from '@ui/components/Checkbox/CheckboxGroup.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

const NOTIFY_OPTIONS = [
  { label: 'Requester', value: 'requester' },
  { label: 'Assigned technician', value: 'technician' },
  { label: 'Technician group', value: 'group' },
  { label: 'Department head', value: 'department_head' },
]

/**
 * Turns an option on/off, or picks any number of options from a short visible
 * list (`MCheckboxGroup`). A standalone checkbox is bound with
 * **`:checked` + `@change`** (`change` emits the new boolean); a group uses
 * `v-model` (array). For an immediate on/off setting use **Switch**; for exactly
 * one choice use **Radio**; for long lists use **Select** with `mode="multiple"`.
 */
const meta = {
  title: 'Components/Checkbox',
  component: MCheckbox,
  subcomponents: { MCheckboxGroup },
  argTypes: {
    checked: { control: 'boolean', description: 'Checked state. Bind with `:checked` + `@change`.' },
    indeterminate: { control: 'boolean', description: 'Partially-selected look (select-all with some children).' },
    disabled: { control: 'boolean' },
    defaultChecked: { control: 'boolean' },
    autoFocus: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    variant: { control: 'inline-radio', options: [undefined, 'info'], description: '`info` adds the `checkbox-info` colour class.' },
    value: { control: 'text', description: 'Option value inside an `MCheckboxGroup`.' },
    modelValue: { control: false, description: 'Standalone `v-model` alternative (emits `update:modelValue` only when bound).' },
    default: { control: 'text', description: 'Label (default slot).', table: { category: 'Slots' } },
    onChange: { action: 'change', description: 'Emits the new `checked` boolean.', table: { category: 'Events' } },
  },
  args: {
    default: 'Send e-mail notification to requester',
    checked: false,
    indeterminate: false,
    disabled: false,
    onChange: fn(),
  },
  render: (args) => ({
    components: { MCheckbox },
    setup() {
      const checked = ref(args.checked)
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const rest = computed(() => { const { checked: _c, onChange, default: label, ...r } = args; return r })
      const label = computed(() => args.default)
      watch(() => args.checked, (v) => (checked.value = v))
      const handle = (v) => {
        checked.value = v
        args.onChange?.(v)
      }
      return { rest, checked, handle, label }
    },
    template: `
      <div>
        <MCheckbox v-bind="rest" :checked="checked" @change="handle">{{ label }}</MCheckbox>
        <div class="sb-label" style="margin-top:8px">Checked: <code data-testid="value">{{ checked }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

const CB_OPTIONS = [
  { label: 'Email', value: 'email' },
  { label: 'SMS', value: 'sms' },
  { label: 'Push', value: 'push' },
]
const cbGroup = usageOf('MCheckboxGroup')
/** MCheckbox and MCheckboxGroup, with product usage. */
export const States = {
  render: () => ({
    components: { MCheckbox },
    template: `
      <div class="sb-col">
        <MCheckbox :checked="false">Unchecked</MCheckbox>
        <MCheckbox :checked="true">Checked</MCheckbox>
        <MCheckbox indeterminate>Indeterminate</MCheckbox>
        <MCheckbox :checked="false" disabled>Disabled</MCheckbox>
        <MCheckbox :checked="true" disabled>Disabled checked</MCheckbox>
        <MCheckbox :checked="true" variant="info">Info variant</MCheckbox>
      </div>`,
  }),
}

export const WithoutLabel = {
  render: () => ({
    components: { MCheckbox },
    template: `<MCheckbox :checked="true" aria-label="Select REQ-1042" />`,
  }),
}

export const LongLabel = {
  args: {
    default:
      'Automatically close resolved requests after 7 days if the requester has not reopened them and no technician has added a note in the meantime',
  },
  decorators: [() => ({ template: '<div style="width:360px"><story /></div>' })],
}

/** `MCheckboxGroup` with `options` and `v-model` (array of values). */
export const Group = {
  render: () => ({
    components: { MCheckboxGroup },
    setup: () => ({ value: ref(['requester', 'technician']), options: NOTIFY_OPTIONS }),
    template: `
      <div>
        <div class="sb-label">Notify on status change</div>
        <MCheckboxGroup v-model="value" :options="options" />
        <div class="sb-label" style="margin-top:8px">Value: <code>{{ JSON.stringify(value) }}</code></div>
      </div>`,
  }),
}

/** Group with `MCheckbox` children laid out vertically, one option disabled. */
export const GroupVertical = {
  render: () => ({
    components: { MCheckboxGroup, MCheckbox },
    setup: () => ({ value: ref(['email']) }),
    template: `
      <MCheckboxGroup v-model="value">
        <div class="sb-col" style="gap:8px">
          <MCheckbox value="email">E-mail</MCheckbox>
          <MCheckbox value="portal">Self-service portal</MCheckbox>
          <MCheckbox value="sms" disabled>SMS (not configured)</MCheckbox>
          <MCheckbox value="teams">Microsoft Teams</MCheckbox>
        </div>
      </MCheckboxGroup>`,
  }),
}

export const GroupDisabled = {
  render: () => ({
    components: { MCheckboxGroup },
    setup: () => ({ options: NOTIFY_OPTIONS }),
    template: `<MCheckboxGroup :model-value="['requester']" :options="options" disabled />`,
  }),
}

/** Select-all pattern: the header checkbox is indeterminate while only some rows are selected. */
export const SelectAll = {
  render: () => ({
    components: { MCheckbox, MCheckboxGroup },
    setup() {
      const all = NOTIFY_OPTIONS.map((o) => o.value)
      const value = ref(['requester'])
      const allChecked = computed(() => value.value.length === all.length)
      const indeterminate = computed(() => value.value.length > 0 && !allChecked.value)
      const toggleAll = (checked) => {
        value.value = checked ? [...all] : []
      }
      return { value, allChecked, indeterminate, toggleAll, options: NOTIFY_OPTIONS }
    },
    template: `
      <div class="sb-col" style="gap:8px">
        <MCheckbox :checked="allChecked" :indeterminate="indeterminate" @change="toggleAll">Select all recipients</MCheckbox>
        <div style="border-top:1px solid var(--border-color, #e5e7eb);padding-top:8px">
          <MCheckboxGroup v-model="value" :options="options" />
        </div>
        <div class="sb-label">Selected: <code data-testid="value">{{ value.length }}</code></div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const selectAll = canvas.getByRole('checkbox', { name: /select all/i })
    await userEvent.click(selectAll)
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('4'))
    await expect(selectAll).toBeChecked()
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Department head' }))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('3'))
    await expect(selectAll.closest('.ant-checkbox')).toHaveClass('ant-checkbox-indeterminate')
    // A half-checked "Select all" is not checked, so a click selects everything…
    await userEvent.click(selectAll)
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('4'))
    // …and a second click clears it.
    await userEvent.click(selectAll)
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('0'))
  },
}

/** Interaction test: clicking and pressing Space toggle the checkbox; `change` emits the boolean. */
export const ToggleBehaviour = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const box = canvas.getByRole('checkbox')
    await userEvent.click(box)
    await expect(box).toBeChecked()
    await expect(args.onChange).toHaveBeenLastCalledWith(true)
    await userEvent.keyboard(' ')
    await expect(box).not.toBeChecked()
    await expect(args.onChange).toHaveBeenLastCalledWith(false)
    await expect(canvas.getByTestId('value')).toHaveTextContent('false')
  },
}

/** Disabled checkboxes ignore clicks. */
export const DisabledIgnoresClick = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole('checkbox')
    await userEvent.click(box, { pointerEventsCheck: 0 })
    await expect(box).not.toBeChecked()
    await expect(args.onChange).not.toHaveBeenCalled()
  },
}

// Last story: CODE SUGGESTED rules (stories/_proposed/rules-code-c.js).
export const Rules = rulesStory('Checkbox')

export const AllVariants = allVariants({
  component: MCheckbox,
  name: 'MCheckbox',
  slot: 'Notify requester',
  sections: compact([
    section('MCheckbox', 'variant', ['default', 'info'], { default: 'default', props: { checked: true } }),
    section('MCheckbox', 'checked', [false, true], { default: false }),
    section('MCheckbox', 'indeterminate', [false, true], { default: false }),
    section('MCheckbox', 'disabled', [false, true], { default: false, props: { checked: true } }),
    section('MCheckbox', 'size', [], { hint: 'MCheckbox has no size prop' }),
    {
      title: 'MCheckboxGroup',
      hint: `${cbGroup.uses} uses in ${cbGroup.files} files`,
      component: MCheckboxGroup,
      slot: '',
      items: [
        { label: 'options', props: { options: CB_OPTIONS, modelValue: ['email'] }, count: cbGroup.uses },
        { label: 'disabled', props: { options: CB_OPTIONS, modelValue: ['email'], disabled: true }, count: (cbGroup.props.disabled || {})['true'] || 0 },
      ],
    },
  ]),
})
