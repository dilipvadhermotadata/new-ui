import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoLanguageSelector from '@components/_base-language-selector.vue'
import { ENABLED_LANGUAGES } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

const languagesRoute = { method: 'get', url: /\/enabled\/languages/, response: ENABLED_LANGUAGES }

/**
 * Language dropdown for the user profile and the organization account page.
 * Options are the languages the tenant enabled (`GET /enabled/languages`,
 * `[{ key, value }]`); the value is the language key (`en`, `ar`, `ja` …).
 *
 * Only for UI-language preferences — for content language fields use a
 * regular `FlotoDropdownPicker`.
 */
const meta = {
  title: 'App Components/Forms/Language Selector',
  component: FlotoLanguageSelector,
  parameters: { mockApi: [languagesRoute] },
  argTypes: {
    modelValue: { control: 'select', options: ['', ...ENABLED_LANGUAGES.map((l) => l.key)], description: 'Selected language key (`v-model`).' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { modelValue: 'en', 'onUpdate:modelValue': fn() },
  render: (args) => ({
    components: { FlotoLanguageSelector },
    setup() {
      const value = ref(args.modelValue)
      const onUpdate = (v) => {
        value.value = v
        args['onUpdate:modelValue']?.(v)
      }
      return { value, onUpdate }
    },
    template: `
      <div style="width:280px; min-height:320px">
        <FlotoLanguageSelector :model-value="value" @update:model-value="onUpdate" />
        <p class="mt-3 text-neutral-light" data-testid="value">Language: <b>{{ value || '—' }}</b></p>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Empty = { args: { modelValue: '' } }

/** Open the dropdown and pick Japanese. */
export const SelectLanguage = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    // The picker shows the current language inside an input, not as text.
    const shown = () => [canvasElement.innerText, ...[...canvasElement.querySelectorAll('input')].map((i) => i.value)].join(' ')
    await waitFor(() => expect(shown()).toContain('English'))
    const trigger = canvasElement.querySelector('.dropdown-trigger, [role="combobox"], input, .ant-input') || canvas.getByText('English')
    await userEvent.click(trigger)
    await userEvent.click(await body.findByText('日本語 (Japanese)'))
    await waitFor(() => expect(args['onUpdate:modelValue']).toHaveBeenCalledWith('ja'))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('ja'))
  },
}

/** API failure: no options, the field still renders. */
export const LoadFailed = {
  parameters: { mockApi: [{ url: /\/enabled\/languages/, status: 500, response: { userMessage: 'Server error' } }] },
  args: { modelValue: '' },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoLanguageSelector')
