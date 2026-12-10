import { ref, computed, watch } from 'vue'
import { fn, expect, userEvent, within, fireEvent } from 'storybook/test'
import MInput from '@ui/components/Input/Input.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

/**
 * Single-line text entry (subjects, names, e-mail addresses). `type` switches the
 * rendered control: `textarea` for descriptions, `search` for an input with a
 * search button (see **Input Search**) and `number` for numeric values (prefer
 * **Input Number** directly). Bind with `v-model` — never `v-model:value`.
 * For picking from a known list use **Select**; for free text with suggestions
 * use **AutoComplete**.
 */
const meta = {
  title: 'Components/Input',
  component: MInput,
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'password', 'email', 'textarea', 'search', 'number'],
      description: 'Picks the rendered control: ant `Input`, `Input.TextArea`, `MInputSearch` or `MInputNumber`.',
      table: { defaultValue: { summary: 'text' } },
    },
    modelValue: { control: 'text', description: 'Bound value (`v-model`). `value` is accepted for backward compatibility.' },
    defaultValue: { control: 'text', description: 'Initial value for an uncontrolled input.' },
    autoFocus: { control: 'boolean', description: 'Focuses the input ~100 ms after mount.', table: { defaultValue: { summary: 'false' } } },
    placeholder: { control: 'text', description: 'Passed through to ant `Input`.' },
    size: { control: 'inline-radio', options: ['small', 'middle', 'large'], description: 'Passed through to ant `Input`.' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean', description: 'Native `readonly` attribute.' },
    allowClear: { control: 'boolean', description: 'Shows a clear (x) icon when the field has a value.' },
    maxlength: { control: 'number', description: 'Native max length.' },
    showCount: { control: 'boolean', description: 'Shows the `n / maxlength` counter.' },
    status: { control: 'inline-radio', options: [undefined, 'error', 'warning'], description: 'Validation status colouring.' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onChange: { action: 'change', description: 'Emits the new string value on every keystroke.', table: { category: 'Events' } },
    onEnterKey: { action: 'enterKey', description: 'Enter pressed (native KeyboardEvent).', table: { category: 'Events' } },
    onSearch: { action: 'search', description: 'Only for `type="search"`.', table: { category: 'Events' } },
    prefix: { control: false, description: 'Content inside the box, before the text.', table: { category: 'Slots' } },
    suffix: { control: false, description: 'Content inside the box, after the text.', table: { category: 'Slots' } },
    addonBefore: { control: false, description: 'Attached label before the box.', table: { category: 'Slots' } },
    addonAfter: { control: false, description: 'Attached label after the box.', table: { category: 'Slots' } },
  },
  args: {
    type: 'text',
    placeholder: 'Enter request subject',
    size: 'middle',
    disabled: false,
    readonly: false,
    allowClear: false,
    autoFocus: false,
    onChange: fn(),
    onEnterKey: fn(),
    'onUpdate:modelValue': fn(),
  },
  render: (args) => ({
    components: { MInput },
    setup() {
      const value = ref(args.modelValue ?? '')
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const rest = computed(() => { const { modelValue, ...r } = args; return r })
      watch(() => args.modelValue, (v) => (value.value = v))
      return { rest, value }
    },
    template: `
      <div style="width:360px">
        <MInput v-bind="rest" v-model="value" />
        <div class="sb-label" style="margin-top:8px">Value: <code data-testid="value">{{ value }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Every type, size and state of MInput, with how often the product uses each. */
export const Sizes = {
  render: () => ({
    components: { MInput },
    template: `
      <div class="sb-col" style="width:360px">
        <MInput size="small" placeholder="Small" />
        <MInput placeholder="Middle (default)" />
        <MInput size="large" placeholder="Large" />
      </div>`,
  }),
}

export const PrefixAndSuffix = {
  name: 'Prefix / Suffix',
  render: () => ({
    components: { MInput },
    template: `
      <div class="sb-col" style="width:360px">
        <MInput placeholder="Search requests">
          <template #prefix><MIcon name="search" class="text-neutral-light" /></template>
        </MInput>
        <MInput placeholder="Requester e-mail" model-value="john.doe@acme.com">
          <template #prefix><MIcon name="envelope" class="text-neutral-light" /></template>
          <template #suffix><MIcon name="check-circle" class="text-success" /></template>
        </MInput>
        <MInput placeholder="Assigned technician">
          <template #prefix><MIcon name="user" class="text-neutral-light" /></template>
        </MInput>
      </div>`,
  }),
}

export const Addons = {
  render: () => ({
    components: { MInput },
    template: `
      <div class="sb-col" style="width:420px">
        <MInput model-value="servicedesk">
          <template #addonBefore>https://</template>
          <template #addonAfter>.motadata.com</template>
        </MInput>
        <MInput model-value="REQ-1042" placeholder="Ticket ID">
          <template #addonBefore>Request</template>
        </MInput>
        <MInput model-value="48">
          <template #addonAfter>hours</template>
        </MInput>
      </div>`,
  }),
}

export const States = {
  render: () => ({
    components: { MInput },
    template: `
      <div class="sb-col" style="width:360px">
        <div class="sb-label">Empty</div>
        <MInput placeholder="Enter request subject" />
        <div class="sb-label">Filled</div>
        <MInput model-value="Unable to connect to VPN from home" />
        <div class="sb-label">Disabled</div>
        <MInput model-value="REQ-1042" disabled />
        <div class="sb-label">Read-only</div>
        <MInput model-value="Created by system on 12 Nov 2026" readonly />
        <div class="sb-label">Allow clear</div>
        <MInput model-value="Laptop battery drains quickly" allow-clear />
      </div>`,
  }),
}

/** Validation error: `status="error"` colours the border; the message lives below the field. */
export const Invalid = {
  render: () => ({
    components: { MInput },
    template: `
      <div class="sb-col" style="width:360px;gap:4px">
        <MInput model-value="john.doe@" status="error" placeholder="Requester e-mail">
          <template #prefix><MIcon name="envelope" /></template>
        </MInput>
        <div class="text-error" style="font-size:12px">Please enter a valid e-mail address.</div>
        <MInput model-value="" status="warning" placeholder="Subject (recommended)" style="margin-top:12px" />
      </div>`,
  }),
}

export const MaxLengthWithCount = {
  args: { maxlength: 80, showCount: true, modelValue: 'Outlook keeps asking for password' },
}

export const Password = {
  args: { type: 'password', placeholder: 'Enter password', modelValue: 'S3cret!pass' },
}

/** `type="textarea"` renders ant `Input.TextArea` (rows / autoSize pass through). */
export const Textarea = {
  args: {
    type: 'textarea',
    rows: 4,
    placeholder: 'Describe the issue',
    maxlength: 500,
    showCount: true,
    modelValue: 'Since this morning my laptop cannot connect to the office Wi-Fi. Other devices work fine.',
  },
}

export const LongContent = {
  args: {
    modelValue:
      'Users in the Finance department are unable to access the shared drive \\\\fs01\\finance after the weekend maintenance window and receive an access denied error',
  },
}

/** Interaction test: typing updates `v-model` and fires `change` per keystroke; Enter fires `enterKey`. */
export const TypingBehaviour = {
  args: { placeholder: 'Subject' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByPlaceholderText('Subject')
    await userEvent.type(input, 'Printer offline')
    await expect(input).toHaveValue('Printer offline')
    await expect(canvas.getByTestId('value')).toHaveTextContent('Printer offline')
    await expect(args.onChange).toHaveBeenLastCalledWith('Printer offline')
    await expect(args['onUpdate:modelValue']).toHaveBeenLastCalledWith('Printer offline')
    // ant's Input checks `keyCode === 13`, which user-event does not set.
    await fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', keyCode: 13 })
    await expect(args.onEnterKey).toHaveBeenCalledTimes(1)
  },
}

/** Interaction test: the clear icon empties the field. */
export const ClearBehaviour = {
  args: { allowClear: true, modelValue: 'VPN not working' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByDisplayValue('VPN not working')
    const clear = canvasElement.querySelector('.ant-input-clear-icon')
    await userEvent.click(clear)
    await expect(input).toHaveValue('')
    await expect(canvas.getByTestId('value')).toHaveTextContent('')
  },
}

export const AllVariants = allVariants({
  component: MInput,
  name: 'MInput',
  base: { placeholder: 'Type here' },
  wrap: width(200),
  sections: compact([
    section('MInput', 'type', ['text', 'password', 'textarea', 'number', 'search'], { default: 'text' }),
    section('MInput', 'size', ['small', 'middle', 'large'], { default: 'middle' }),
    section('MInput', 'bordered', [true, false], { default: true }),
    section('MInput', 'allowClear', [false, true], { default: false, props: { modelValue: 'VPN issue' } }),
    section('MInput', 'disabled', [false, true], { default: false, props: { modelValue: 'VPN issue' } }),
    section('MInput', 'readOnly', [false, true], { default: false, props: { modelValue: 'VPN issue' } }),
    notProps('MInput', ['clearable', 'readonly', 'loading'], 'not MInput props: clearable and loading do nothing (use allowClear); readonly only works as a plain HTML attribute (use readOnly)'),
  ]),
})
