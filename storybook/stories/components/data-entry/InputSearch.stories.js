import { ref, computed, watch } from 'vue'
import { fn, expect, userEvent, within, waitFor, fireEvent } from 'storybook/test'
import MInputSearch from '@ui/components/Input/InputSearch.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

/**
 * Text box with a search action: emits `search` when the search button is
 * clicked or Enter is pressed. Usually reached through `<MInput type="search">`.
 * List pages should use the product's `FlotoSearchBar`, which wraps this with
 * debouncing; use this directly for small in-panel searches.
 */
const meta = {
  title: 'Components/Input Search',
  component: MInputSearch,
  argTypes: {
    modelValue: { control: 'text', description: 'Bound value (`v-model`).' },
    type: { control: 'text', description: 'When `"search"`, Enter is swallowed and re-emitted as `search`.', table: { defaultValue: { summary: 'text' } } },
    defaultValue: { control: 'text' },
    placeholder: { control: 'text' },
    enterButton: { control: 'boolean', description: 'Shows a filled primary search button (ant prop).' },
    loading: { control: 'boolean', description: 'Spinner on the search button (ant prop).' },
    allowClear: { control: 'boolean' },
    disabled: { control: 'boolean' },
    size: { control: 'inline-radio', options: ['small', 'middle', 'large'] },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onSearch: { action: 'search', description: 'Search button / Enter — receives the current text.', table: { category: 'Events' } },
    onEnterKey: { action: 'enterKey', description: 'Declared, but ant `Input.Search` consumes Enter (it fires `search`), so this does not fire.', table: { category: 'Events' } },
  },
  args: {
    placeholder: 'Search requests by subject or ID',
    enterButton: false,
    loading: false,
    allowClear: true,
    disabled: false,
    size: 'middle',
    onSearch: fn(),
    onEnterKey: fn(),
  },
  render: (args) => ({
    components: { MInputSearch },
    setup() {
      const value = ref(args.modelValue ?? '')
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const rest = computed(() => { const { modelValue, ...r } = args; return r })
      watch(() => args.modelValue, (v) => (value.value = v))
      return { rest, value }
    },
    template: `
      <div style="width:380px">
        <MInputSearch v-bind="rest" v-model="value" />
        <div class="sb-label" style="margin-top:8px">Value: <code data-testid="value">{{ value }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** MInputSearch variants. The product never renders it directly (search inputs use FlotoSearchBar). */
export const EnterButton = { args: { enterButton: true } }

export const Loading = { args: { enterButton: true, loading: true, modelValue: 'printer' } }

export const Variants = {
  render: () => ({
    components: { MInputSearch },
    template: `
      <div class="sb-col" style="width:380px">
        <MInputSearch size="small" placeholder="Small" />
        <MInputSearch placeholder="Search knowledge base" />
        <MInputSearch size="large" placeholder="Large with button" enter-button />
        <MInputSearch placeholder="Disabled" disabled />
        <MInput type="search" placeholder='Via <MInput type="search">' />
      </div>`,
  }),
}

/** Interaction test: typing updates v-model; the search button and Enter both emit `search` with the text. */
export const SearchBehaviour = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByPlaceholderText(/search requests/i)
    await userEvent.type(input, 'VPN')
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('VPN'))
    await userEvent.click(canvasElement.querySelector('.ant-input-search-button'))
    await expect(args.onSearch).toHaveBeenCalledWith('VPN')
    await fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', keyCode: 13 })
    // ant's Input.Search handles Enter itself and calls search; `enterKey` is not reached.
    await expect(args.onSearch).toHaveBeenCalledTimes(2)
  },
}

export const AllVariants = allVariants({
  component: MInputSearch,
  name: 'MInputSearch',
  base: { placeholder: 'Search requests' },
  wrap: width(240),
  sections: [
    section('MInputSearch', 'enterButton', [false, true], { default: false }),
    section('MInputSearch', 'size', ['small', 'middle', 'large'], { default: 'middle' }),
    section('MInputSearch', 'loading', [false, true], { default: false, props: { enterButton: true } }),
    section('MInputSearch', 'disabled', [false, true], { default: false }),
  ],
})
