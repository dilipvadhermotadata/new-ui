import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoColorSelect from '@components/_base-color-select.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Colour field: a dropdown of theme presets (Default, Gray, Green, Blue, Yellow,
 * Orange, Red) beside a custom picker whose value lands only on Apply. Value is
 * a hex string (rgba once it has transparency); `''` means “Default”. Used for
 * tag, status and category colours. For a fixed palette of swatches only, use
 * a select with `FlotoDot` options.
 */
const meta = {
  title: 'App Components/Forms/Color Select',
  component: FlotoColorSelect,
  argTypes: {
    modelValue: { control: 'text', description: 'Hex/rgba colour; `\'\'` = default (`v-model`)' },
    getPopupContainer: { control: false, description: 'Defaults to the trigger’s parent so drawers/modals don’t close' },
    onChange: { action: 'change', table: { category: 'Events' } },
  },
  args: { modelValue: '', onChange: fn() },
  render: (args) => ({
    components: { FlotoColorSelect },
    setup() {
      const value = ref(args.modelValue)
      return { args, value }
    },
    template: `
      <div style="width:240px; min-height:380px">
        <div class="mb-1 font-medium">Status colour</div>
        <FlotoColorSelect v-model="value" @change="args.onChange" />
        <div class="mt-2 text-sm text-neutral-regular">Value: <code data-testid="value">{{ value === '' ? "''" : value }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const CustomColor = { name: 'Custom colour', args: { modelValue: '#8e44ad' } }

export const Transparent = { args: { modelValue: 'rgba(30, 136, 229, 0.4)' } }

/** Open the menu and pick a preset. */
export const PickPreset = {
  name: 'Pick a preset',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /Default/ }))
    // The colour list opens in a popup on document.body; a preset applies at once.
    const body = within(document.body)
    await waitFor(() => expect(body.getByText('Green')).toBeVisible())
    await userEvent.click(body.getByText('Green'))
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith(expect.stringMatching(/^#[0-9a-f]{6}$/i)))
    await waitFor(() => expect(canvas.getByRole('button', { name: /Green/ })).toBeVisible())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoColorSelect')
