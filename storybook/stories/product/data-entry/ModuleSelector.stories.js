import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoModuleSelector from '@components/_base-module-selector.vue'
import { withLicense, ACTIVE_LICENSE, ensureBaseComponentMessages } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

ensureBaseComponentMessages()

/**
 * Picks which ITSM module a record (approval rule, change model, workflow …)
 * applies to. Renders as a **button radio group** by default, or a searchable
 * `FlotoDropdownPicker` with `asDropdown`. Options come from the license, the
 * `availableModules` whitelist, or an explicit `options` list. With `confirm`
 * a "reset form?" modal guards the change.
 *
 * For switching the *page* between modules use `FlotoModuleTabs` instead.
 */
const meta = {
  title: 'App Components/Forms/Module Selector',
  component: FlotoModuleSelector,
  decorators: [withLicense(ACTIVE_LICENSE)],
  argTypes: {
    modelValue: { control: 'text', description: 'Selected module key (`v-model`). Required.' },
    asDropdown: { control: 'boolean', description: 'Dropdown picker instead of a radio button group.' },
    confirm: { control: 'boolean', description: 'Ask for confirmation before changing (form will reset).' },
    disabled: { control: 'boolean' },
    showAllOption: { control: 'boolean', description: 'Prepend an "All" option.' },
    availableModules: { control: 'object', description: 'Whitelist of module keys.' },
    options: { control: 'object', description: 'Explicit options `[{ text, key, value }]` — bypasses license filtering.' },
    additionalModules: { control: 'object', description: 'Options appended to the computed list.' },
    showAssetUpdateModule: { control: 'boolean' },
    'onUpdate:model-value': { action: 'update:model-value', table: { category: 'Events' } },
    trigger: { control: false, description: 'Dropdown trigger (`asDropdown` only); receives `selectedItem`.', table: { category: 'Slots' } },
  },
  args: {
    modelValue: 'request',
    asDropdown: false,
    confirm: false,
    disabled: false,
    showAllOption: false,
    availableModules: ['request', 'problem', 'change', 'release'],
    options: undefined,
    additionalModules: undefined,
    showAssetUpdateModule: false,
    'onUpdate:model-value': fn(),
  },
  render: (args) => ({
    components: { FlotoModuleSelector },
    setup() {
      const value = ref(args.modelValue)
      const onUpdate = (v) => {
        value.value = v
        args['onUpdate:model-value']?.(v)
      }
      return { args, value, onUpdate }
    },
    template: `
      <div :style="{ width: args.asDropdown ? '280px' : 'auto' }">
        <FlotoModuleSelector v-bind="args" :model-value="value" @update:model-value="onUpdate" />
        <p class="mt-3 text-neutral-light" data-testid="value">Module: <b>{{ value }}</b></p>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Click a radio button to switch module. */
export const SelectModule = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(await canvas.findByText('Problem'))
    await waitFor(() => expect(args['onUpdate:model-value']).toHaveBeenCalledWith('problem'))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('problem'))
  },
}

export const AsDropdown = { args: { asDropdown: true, availableModules: undefined } }

/** `confirm`: changing opens a confirmation modal; Cancel keeps the old value. */
export const WithConfirmation = {
  args: { confirm: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    await userEvent.click(await canvas.findByText('Change'))
    const cancel = await body.findByRole('button', { name: /cancel|no/i })
    await userEvent.click(cancel)
    await expect(args['onUpdate:model-value']).not.toHaveBeenCalled()
    await expect(canvas.getByTestId('value')).toHaveTextContent('request')
  },
}

export const WithAllOption = { args: { showAllOption: true, modelValue: 'all' } }

export const Disabled = { args: { disabled: true } }

/** Explicit options, as the approval form passes for asset sub-types. */
export const CustomOptions = {
  args: {
    modelValue: 'asset_hardware',
    options: [
      { text: 'Hardware', key: 'asset_hardware', value: 'asset_hardware' },
      { text: 'Software', key: 'asset_software', value: 'asset_software' },
      { text: 'Non-IT', key: 'asset_non_it', value: 'asset_non_it' },
      { text: 'Consumable', key: 'asset_consumable', value: 'asset_consumable' },
    ],
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoModuleSelector')
