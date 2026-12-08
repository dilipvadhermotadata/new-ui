import { ref, reactive } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoValueInput from '@components/_base-value-input.vue'
import { autoVariants } from '../../_shared/AutoVariants'

const OPTIONS = [
  { key: 'email', text: 'Email' },
  { key: 'portal', text: 'Support Portal' },
  { key: 'phone', text: 'Phone' },
  { key: 'chat', text: 'Chat' },
]

const INPUT_TYPES = [
  'text', 'number', 'boolean', 'dropdown', 'multiSelectDropdown', 'priority', 'urgency', 'impact',
  'status', 'technician', 'technicianGroup', 'department', 'location', 'date', 'dateTime',
  'slaStatus', 'emails', 'tags', 'aiSentiment', 'nature_of_problem',
]

/**
 * Polymorphic value editor used by search/qualification builders, form rules,
 * workflows and bulk update: given an `inputType` (a field's type) it renders the
 * matching picker — priority, status, technician, department, date, switch,
 * tags, number … — and falls back to a plain `MInput`. Extra attrs (e.g.
 * `placeholder`, `multiple`, `module-name`) pass through to the picker.
 *
 * Use it when the field type is only known at runtime; when you know the field,
 * use the specific picker directly.
 */
const meta = {
  title: 'App Components/Forms/Value Input',
  component: FlotoValueInput,
  argTypes: {
    inputType: { control: 'select', options: INPUT_TYPES, description: 'Field type that selects the editor (~90 types; unknown → `MInput`).' },
    modelValue: { control: 'object', description: 'Value (`v-model`).' },
    valueType: { control: 'inline-radio', options: ['string', 'integer', 'long', 'double'], description: 'For `number`: integer/long → precision 0, step 1.' },
    operator: { control: 'text', description: 'Qualification operator (affects date/email editors).' },
    options: { control: 'object', description: 'Options for `dropdown` / `multiSelectDropdown`.' },
    asInput: { control: 'boolean', description: 'Pickers render as input-style triggers.' },
    useBooleanDropdown: { control: 'boolean', description: '`boolean` as Yes/No dropdown instead of a switch.' },
    onlyLeafNodeSelectable: { control: 'boolean', description: 'Tree pickers (category, location, department).' },
    directInput: { control: 'boolean' },
    value: { control: false, description: 'Legacy alias of `modelValue`.' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onChange: { action: 'change', table: { category: 'Events' } },
    onSelected: { action: 'selected', table: { category: 'Events' } },
  },
  args: {
    inputType: 'dropdown',
    modelValue: undefined,
    valueType: 'string',
    operator: undefined,
    options: OPTIONS,
    asInput: true,
    useBooleanDropdown: false,
    onlyLeafNodeSelectable: false,
    directInput: false,
    'onUpdate:modelValue': fn(),
    onChange: fn(),
  },
  render: (args) => ({
    components: { FlotoValueInput },
    setup() {
      const value = ref(args.modelValue)
      const onUpdate = (v) => {
        value.value = v
        args['onUpdate:modelValue']?.(v)
      }
      return { args, value, onUpdate }
    },
    template: `
      <div style="width:320px; min-height:300px">
        <FlotoValueInput :key="args.inputType" v-bind="args" :model-value="value" placeholder="Select value" @update:model-value="onUpdate" />
        <p class="mt-3 text-neutral-light" data-testid="value">Value: <code>{{ JSON.stringify(value) }}</code></p>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** One field per common input type, as in the qualification builder. */
export const InputTypes = {
  render: () => ({
    components: { FlotoValueInput },
    setup() {
      const v = reactive({
        text: 'VPN',
        number: 4,
        boolean: true,
        dropdown: 'portal',
        priority: 3,
        status: 2,
        technician: 101,
        department: 1,
        date: Date.UTC(2026, 10, 15),
        slaStatus: true,
        emails: ['priya.nair@example.com'],
      })
      const rows = [
        ['Subject contains', 'text'],
        ['Reopen count', 'number'],
        ['Is major incident', 'boolean'],
        ['Source', 'dropdown'],
        ['Priority', 'priority'],
        ['Status', 'status'],
        ['Assignee', 'technician'],
        ['Department', 'department'],
        ['Due by', 'date'],
        ['SLA status', 'slaStatus'],
        ['CC emails', 'emails'],
      ]
      return { v, rows, OPTIONS }
    },
    template: `
      <div style="display:grid; grid-template-columns:160px 300px; gap:12px 16px; align-items:center">
        <template v-for="[label, type] in rows" :key="type">
          <span class="sb-label">{{ label }} <code>({{ type }})</code></span>
          <FlotoValueInput v-model="v[type]" :input-type="type" :options="OPTIONS" value-type="integer" placeholder="Select value" />
        </template>
      </div>`,
  }),
}

/** Fallback: unknown/`text` type renders `MInput`; typing emits `update:modelValue`. */
export const TextFallback = {
  args: { inputType: 'text', modelValue: '' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const input = canvasElement.querySelector('input')
    await userEvent.type(input, 'Outlook')
    await waitFor(() => expect(args['onUpdate:modelValue']).toHaveBeenLastCalledWith('Outlook'))
    await expect(canvas.getByTestId('value')).toHaveTextContent('"Outlook"')
  },
}

export const NumberInput = { args: { inputType: 'number', valueType: 'integer', modelValue: 3 } }

/** `boolean` renders a Yes/No switch; toggling emits the new value. */
export const BooleanSwitch = {
  args: { inputType: 'boolean', modelValue: false },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('switch'))
    await waitFor(() => expect(args['onUpdate:modelValue']).toHaveBeenCalledWith(true))
  },
}

export const BooleanAsDropdown = { args: { inputType: 'boolean', useBooleanDropdown: true, modelValue: 'false' } }

export const MultiSelectDropdown = { args: { inputType: 'multiSelectDropdown', modelValue: ['email', 'chat'] } }

export const PriorityPicker = { args: { inputType: 'priority', modelValue: 4 } }

export const TechnicianPicker = { args: { inputType: 'technician', modelValue: 102 } }

export const SlaStatus = { args: { inputType: 'slaStatus', modelValue: false } }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoValueInput')
