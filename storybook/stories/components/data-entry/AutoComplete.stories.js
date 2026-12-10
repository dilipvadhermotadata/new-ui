import { rulesStory } from '../../_proposed/RulesView'
import { ref, computed } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MAutoComplete from '@ui/components/AutoComplete/AutoComplete.vue'
import { USERS } from '@sb/fixtures'
import { muteKnownAntWarnings } from './_known-ant-warnings'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

muteKnownAntWarnings()

const TAGS = ['vpn', 'vpn-access', 'printer', 'password-reset', 'onboarding', 'offboarding', 'outlook', 'network', 'hardware']
const toOptions = (list) => list.map((v) => ({ value: v, label: v }))

/**
 * Free-text input with suggestions — the typed text is always a valid value, the
 * list only helps (tags, e-mail recipients, mapping keys). Options come from the
 * `options` attribute (`{ value, label }`), usually recomputed in `@search`.
 * The wrapper does **not** forward `value` to ant (it is uncontrolled), so
 * listen to `@change` for the current text. When the value **must** be one of
 * the options, use **Select** with `showSearch` instead.
 */
const meta = {
  title: 'Components/AutoComplete',
  component: MAutoComplete,
  argTypes: {
    options: { control: 'object', description: 'Suggestion list `{ value, label }[]` (passed through to ant).' },
    placeholder: { control: 'text', table: { defaultValue: { summary: 'Search...' } } },
    allowClear: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    backfill: { control: 'boolean', description: 'Fill the input with the option under keyboard focus.' },
    defaultActiveFirstOption: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    defaultValue: { control: 'text' },
    disabled: { control: 'boolean' },
    autoFocus: { control: 'boolean' },
    filterOption: { control: false, description: 'Boolean or `(input, option) => boolean`.' },
    dropdownMatchSelectWidth: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    dropdownStyle: { control: 'object' },
    size: { control: 'inline-radio', options: ['small', 'middle', 'large'], description: 'Passed through.' },
    onChange: { action: 'change', description: 'Text typed or option chosen.', table: { category: 'Events' } },
    onSearch: { action: 'search', description: 'Text typed (use it to refresh `options`).', table: { category: 'Events' } },
    onPressEnter: { action: 'pressEnter', table: { category: 'Events' } },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
  },
  args: {
    placeholder: 'Add a tag',
    allowClear: true,
    backfill: false,
    disabled: false,
    onChange: fn(),
    onSearch: fn(),
  },
  render: (args) => ({
    components: { MAutoComplete },
    setup() {
      const text = ref('')
      const filtered = computed(() =>
        toOptions(text.value ? TAGS.filter((t) => t.includes(text.value.toLowerCase())) : TAGS)
      )
      const onChange = (v) => {
        text.value = v || ''
        args.onChange?.(v)
      }
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const rest = computed(() => { const { onChange: _c, ...r } = args; return r })
      const options = computed(() => args.options || filtered.value)
      return { rest, options, text, onChange }
    },
    template: `
      <div style="width:320px">
        <MAutoComplete v-bind="rest" :options="options" style="width:100%" @change="onChange" />
        <div class="sb-label" style="margin-top:8px">Text: <code data-testid="value">{{ text }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

const AC_OPTIONS = [{ value: 'aarav.shah@example.com' }, { value: 'priya.nair@example.com' }, { value: 'admin@example.com' }]
/** E-mail recipients: suggest `name@domain` completions as the user types. */
export const EmailSuggestions = {
  render: () => ({
    components: { MAutoComplete },
    setup() {
      const options = ref([])
      const onSearch = (text) => {
        const local = (text || '').split('@')[0]
        options.value = !local
          ? []
          : ['motadata.com', 'example.com', 'acme.io'].map((d) => ({ value: `${local}@${d}`, label: `${local}@${d}` }))
      }
      return { options, onSearch }
    },
    template: `
      <div style="width:320px">
        <MAutoComplete :options="options" placeholder="Notify e-mail" style="width:100%" @search="onSearch" />
      </div>`,
  }),
}

/** Suggest requesters from a static list, filtered by a custom `filterOption`. */
export const StaticFiltered = {
  render: () => ({
    components: { MAutoComplete },
    setup: () => ({
      options: USERS.map((u) => ({ value: u.email, label: `${u.name} <${u.email}>` })),
      filter: (input, option) => option.label.toLowerCase().includes((input || '').toLowerCase()),
    }),
    template: `
      <div style="width:360px">
        <MAutoComplete :options="options" :filter-option="filter" placeholder="Requester" style="width:100%" />
      </div>`,
  }),
}

export const States = {
  render: () => ({
    components: { MAutoComplete },
    setup: () => ({ options: toOptions(TAGS) }),
    template: `
      <div class="sb-col" style="width:320px">
        <div class="sb-label">With default value</div>
        <MAutoComplete :options="options" default-value="printer" />
        <div class="sb-label">Disabled</div>
        <MAutoComplete :options="options" default-value="vpn" disabled />
        <div class="sb-label">Small</div>
        <MAutoComplete :options="options" size="small" placeholder="Small" />
      </div>`,
  }),
}

/** Interaction test: type to narrow suggestions, choose one, `change` carries the chosen value. */
export const TypeAndChoose = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByPlaceholderText('Add a tag')
    await userEvent.type(input, 'pass')
    await expect(args.onSearch).toHaveBeenLastCalledWith('pass')
    const option = await within(document.body).findByText('password-reset', { selector: '.ant-select-item-option-content' })
    await userEvent.click(option)
    await waitFor(() => expect(input).toHaveValue('password-reset'))
    await expect(args.onChange).toHaveBeenLastCalledWith('password-reset')
    await expect(canvas.getByTestId('value')).toHaveTextContent('password-reset')
  },
}

/** Last on the page: which variant for which use case (CODE SUGGESTED; DEV SUGGESTED has its own page). */
export const Rules = rulesStory('AutoComplete')

/** MAutoComplete sizes and states, with product usage. */
export const AllVariants = allVariants({
  component: MAutoComplete,
  name: 'MAutoComplete',
  base: { options: AC_OPTIONS, placeholder: 'Email address' },
  wrap: width(220),
  sections: [
    section('MAutoComplete', 'size', ['small', 'middle', 'large'], { default: 'middle' }),
    section('MAutoComplete', 'bordered', [true, false], { default: true }),
    section('MAutoComplete', 'allowClear', [true, false], { default: true, props: { value: 'aarav.shah@example.com' } }),
    section('MAutoComplete', 'backfill', [false, true], { default: false }),
    section('MAutoComplete', 'disabled', [false, true], { default: false }),
  ],
})
