import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoFormItem from '@components/_base-form-item.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * One validated field (`FlotoFormItem`): label, required mark (derived from
 * `rules`), error message and — by default — an `MInput`. Put any other control
 * (picker, date, switch) in the default slot and bind `v-model` on both. Rules
 * are vee-validate strings (`"required|email|max:100"`) or objects. Must live in
 * a `FlotoForm` for submit-time validation; it also validates as you type.
 * For a display-only label/value pair use `FlotoFormItemReadOnly`.
 */
const meta = {
  title: 'App Components/Forms/Form Item',
  component: FlotoFormItem,
  argTypes: {
    modelValue: { control: 'text', description: '`v-model`' },
    label: { control: 'text' },
    rules: { control: 'text', description: 'vee-validate rules string or object' },
    validationLabel: { control: 'text', description: 'Name used in messages when it differs from `label`' },
    type: { control: 'select', options: [undefined, 'text', 'textarea', 'password', 'number'] },
    inputType: { control: 'text', description: 'Overrides `type` on the input' },
    mode: { control: 'inline-radio', options: ['aggressive', 'lazy'], description: '`aggressive` validates on every change' },
    immediate: { control: 'boolean', description: 'Validate on mount' },
    hideMessage: { control: 'boolean', description: 'Red border only, no message' },
    bordered: { control: 'boolean' },
    placeholder: { control: 'text', description: 'Forwarded to the input' },
    disabled: { control: 'boolean', description: 'Forwarded to the input' },
    labelCol: { control: 'object' },
    wrapperCol: { control: 'object' },
    vid: { control: 'text' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onBlur: { action: 'blur', table: { category: 'Events' } },
    default: { control: false, description: 'Custom control instead of MInput', table: { category: 'Slots' } },
    'before-input': { control: false, table: { category: 'Slots' } },
    'after-input': { control: false, table: { category: 'Slots' } },
    prefix: { control: false, description: 'Forwarded to MInput', table: { category: 'Slots' } },
  },
  args: {
    modelValue: '',
    label: 'Subject',
    rules: 'required|max:60',
    placeholder: 'Briefly describe the issue',
    mode: 'aggressive',
    immediate: false,
    hideMessage: false,
    bordered: true,
    disabled: false,
    'onUpdate:modelValue': fn(),
  },
  render: (args) => ({
    components: { FlotoFormItem },
    setup() {
      const value = ref(args.modelValue)
      return { args, value }
    },
    template: `
      <div style="width:420px">
        <FlotoForm :show-notification="false">
          <FlotoFormItem v-bind="args" v-model="value" />
          <template #submit><span /></template>
        </FlotoForm>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Filled = { args: { modelValue: 'Laptop battery drains in two hours' } }

/** `immediate` validates on mount, so the error shows right away. */
export const InvalidOnMount = { name: 'Invalid on mount', args: { immediate: true } }

export const HiddenMessage = { name: 'Hidden message', args: { immediate: true, hideMessage: true } }

export const Textarea = { args: { label: 'Description', type: 'textarea', rules: '', rows: 4, placeholder: 'Steps to reproduce…' } }

export const Disabled = { args: { modelValue: 'REQ-2201', label: 'Request ID', disabled: true, rules: '' } }

export const WithPrefix = {
  name: 'With prefix icon',
  render: () => ({
    components: { FlotoFormItem },
    setup: () => ({ value: ref('') }),
    template: `
      <div style="width:420px">
        <FlotoFormItem v-model="value" label="Requester Email" rules="required|email" placeholder="name@example.com">
          <template #prefix><MIcon name="envelope" /></template>
        </FlotoFormItem>
      </div>`,
  }),
}

/** Any control can go in the default slot; validation still applies. */
export const CustomControl = {
  name: 'Custom control (picker)',
  render: () => ({
    components: { FlotoFormItem },
    setup: () => ({ priority: ref(undefined) }),
    template: `
      <div style="width:420px">
        <FlotoFormItem v-model="priority" label="Priority" rules="required" :immediate="true">
          <FlotoPriorityPicker v-model="priority" />
        </FlotoFormItem>
      </div>`,
  }),
}

/** Typing past the max length shows the error; fixing it clears the error. */
export const ValidatesWhileTyping = {
  name: 'Validates while typing',
  args: { rules: 'required|max:10' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByPlaceholderText('Briefly describe the issue')
    await userEvent.type(input, 'Printer jammed again')
    await waitFor(() => expect(canvasElement.querySelector('.ant-form-item-explain-error')).not.toBeNull())
    await userEvent.clear(input)
    await userEvent.type(input, 'Printer')
    await waitFor(() => expect(canvasElement.querySelector('.ant-form-item-explain-error')).toBeNull())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoFormItem', {
  only: ['type', 'size', 'disabled', 'readOnly', 'asInput', 'hideLabel', 'hideMessage', 'bordered'],
})
