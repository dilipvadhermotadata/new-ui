import { ref, computed, watch } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MSwitch from '@ui/components/Switch/Switch.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

/**
 * Turns a setting on or off with immediate effect (enable SLA, activate a
 * workflow). Bind with **`:checked` + `@change`** (`change` emits the new
 * boolean; `v-model` / `v-model:checked` also work). `indeterminate` gives a
 * third "leave as is" state for bulk edit — the click side picks the value.
 * For an option that is only applied on Save use **Checkbox**.
 */
const meta = {
  title: 'Components/Switch',
  component: MSwitch,
  argTypes: {
    checked: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    modelValue: { control: false, description: 'Optional `v-model`; wins over `checked` when boolean.' },
    indeterminate: { control: 'boolean', description: 'No-value state; left half sets false, right half true.' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    size: { control: 'inline-radio', options: ['default', 'small'], table: { defaultValue: { summary: 'default' } } },
    autoFocus: { control: 'boolean' },
    onChange: { action: 'change', description: 'New boolean value.', table: { category: 'Events' } },
    'onUpdate:checked': { action: 'update:checked', table: { category: 'Events' } },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    checkedSlot: { name: 'checked', control: false, description: 'Content shown inside when on.', table: { category: 'Slots' } },
    uncheckedSlot: { name: 'unchecked', control: false, description: 'Content shown inside when off.', table: { category: 'Slots' } },
  },
  args: {
    checked: true,
    indeterminate: false,
    disabled: false,
    loading: false,
    size: 'default',
    onChange: fn(),
  },
  render: (args) => ({
    components: { MSwitch },
    setup() {
      const checked = ref(args.checked)
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const rest = computed(() => { const { checked: _c, onChange, ...r } = args; return r })
      watch(() => args.checked, (v) => (checked.value = v))
      const handle = (v) => {
        checked.value = v
        args.onChange?.(v)
      }
      return { rest, checked, handle }
    },
    template: `
      <div class="sb-row">
        <MSwitch v-bind="rest" :checked="checked" @change="handle" aria-label="Enable SLA" />
        <span>Enable SLA for this request type</span>
        <code data-testid="value">{{ checked }}</code>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** MSwitch sizes and states, with product usage. */
export const Sizes = {
  render: () => ({
    components: { MSwitch },
    template: `
      <div class="sb-row">
        <MSwitch :checked="true" />
        <MSwitch :checked="true" size="small" />
        <MSwitch :checked="false" />
        <MSwitch :checked="false" size="small" />
      </div>`,
  }),
}

export const States = {
  render: () => ({
    components: { MSwitch },
    template: `
      <div class="sb-col">
        <div class="sb-row"><MSwitch :checked="false" /> Off</div>
        <div class="sb-row"><MSwitch :checked="true" /> On</div>
        <div class="sb-row"><MSwitch :checked="true" loading /> Saving…</div>
        <div class="sb-row"><MSwitch :checked="true" disabled /> Disabled on</div>
        <div class="sb-row"><MSwitch :checked="false" disabled /> Disabled off</div>
        <div class="sb-row"><MSwitch indeterminate /> Indeterminate (bulk edit — unchanged)</div>
      </div>`,
  }),
}

export const WithLabels = {
  render: () => ({
    components: { MSwitch },
    setup: () => ({ a: ref(true), b: ref(false) }),
    template: `
      <div class="sb-row">
        <MSwitch :checked="a" @change="a = $event">
          <template #checked>On</template>
          <template #unchecked>Off</template>
        </MSwitch>
        <MSwitch :checked="b" @change="b = $event">
          <template #checked>Active</template>
          <template #unchecked>Inactive</template>
        </MSwitch>
        <MSwitch :checked="true">
          <template #checked><MIcon name="check" /></template>
          <template #unchecked><MIcon name="times" /></template>
        </MSwitch>
      </div>`,
  }),
}

/** Bulk-edit pattern: starts indeterminate, the parent clears `indeterminate` once a side is chosen. */
export const IndeterminateBulkEdit = {
  render: () => ({
    components: { MSwitch },
    setup() {
      const value = ref(null)
      return { value }
    },
    template: `
      <div class="sb-row">
        <MSwitch :indeterminate="value === null" :checked="!!value" @change="value = $event" aria-label="Allow requester to close" />
        <span>Allow requester to close: <code data-testid="value">{{ value === null ? 'unchanged' : value }}</code></span>
        <MButton size="small" variant="default" @click="value = null">Reset</MButton>
      </div>`,
  }),
}

/** Interaction test: click and keyboard toggle the switch and emit the new boolean. */
export const ToggleBehaviour = {
  args: { checked: false },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const sw = canvas.getByRole('switch')
    await userEvent.click(sw)
    await expect(args.onChange).toHaveBeenLastCalledWith(true)
    await waitFor(() => expect(sw).toHaveAttribute('aria-checked', 'true'))
    await expect(canvas.getByTestId('value')).toHaveTextContent('true')
    await userEvent.keyboard(' ')
    await waitFor(() => expect(sw).toHaveAttribute('aria-checked', 'false'))
    await expect(args.onChange).toHaveBeenLastCalledWith(false)
  },
}

/** A disabled switch does not emit. */
export const DisabledIgnoresClick = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const sw = within(canvasElement).getByRole('switch')
    await userEvent.click(sw, { pointerEventsCheck: 0 })
    await expect(args.onChange).not.toHaveBeenCalled()
    await expect(sw).toHaveAttribute('aria-checked', 'true')
  },
}

export const AllVariants = allVariants({
  component: MSwitch,
  name: 'MSwitch',
  sections: [
    section('MSwitch', 'size', ['small', 'default'], { default: 'default', props: { checked: true } }),
    section('MSwitch', 'checked', [false, true], { default: false }),
    section('MSwitch', 'loading', [false, true], { default: false, props: { checked: true } }),
    section('MSwitch', 'disabled', [false, true], { default: false, props: { checked: true } }),
    section('MSwitch', 'indeterminate', [false, true], { default: false }),
    section('MSwitch', 'checkedChildren', ['(none)', 'ON'], {
      title: 'labels (checkedChildren / unCheckedChildren)',
      default: '(none)',
      props: { checked: true },
      itemProps: (v) => (v === '(none)' ? {} : { checkedChildren: 'ON', unCheckedChildren: 'OFF' }),
    }),
  ],
})
