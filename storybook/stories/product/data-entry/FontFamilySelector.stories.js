import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoFontFamilySelector from '@components/_base-font-family-selector.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Font picker for My Profile and branding: each option is previewed in its own
 * typeface. Options come from the bundled font catalog (no API). Clearing sends
 * `null` so the profile falls back to the organisation default.
 */
const meta = {
  title: 'App Components/Forms/Font Family Selector',
  component: FlotoFontFamilySelector,
  argTypes: {
    modelValue: { control: 'text', description: 'Font key, `\'\'`/`null` = organisation default (`v-model`)' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { modelValue: '', 'onUpdate:modelValue': fn() },
  render: (args) => ({
    components: { FlotoFontFamilySelector },
    setup() {
      const value = ref(args.modelValue)
      const update = (v) => {
        value.value = v
        args['onUpdate:modelValue'](v)
      }
      return { value, update }
    },
    template: `
      <div style="width:280px">
        <div class="mb-1 font-medium">Font family</div>
        <FlotoFontFamilySelector :model-value="value" @update:model-value="update" />
        <div class="mt-2 text-sm text-neutral-regular">Value: <code data-testid="value">{{ String(value) }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Preselected = { args: { modelValue: 'inter' } }

/** Open the list and pick the second font. */
export const PickFont = {
  name: 'Pick a font',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger =
      canvasElement.querySelector('.ant-select-selector, .dropdown-trigger, input, [role="combobox"]') ||
      canvas.getAllByRole('button')[0]
    await userEvent.click(trigger)
    const body = within(document.body)
    let item
    await waitFor(() => {
      item = document.querySelectorAll('.picker-overlay span.truncate')[1]
      expect(item).toBeTruthy()
    })
    await userEvent.click(item)
    await waitFor(() => expect(args['onUpdate:modelValue']).toHaveBeenCalledWith(expect.any(String)))
    expect(body).toBeTruthy()
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoFontFamilySelector')
