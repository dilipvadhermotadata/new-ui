import { expect, fn, userEvent, within, waitFor } from 'storybook/test'
import FlotoSearchBar from '@components/search/_base-search-bar.vue'
import { autoVariants } from '../../_shared/AutoVariants'
// Ant's input needs a browser-style Enter (keyCode 13); see _shared/keys.js.
import { pressEnter } from '../../_shared/keys'

/**
 * `FlotoSearchBar` is the list-page search: free-text keywords plus (unless
 * `only-keywords`) field qualifications built from the module's form
 * (Subject, Priority, Requester …). It emits the server-ready qualification on
 * `change` — wire it as `@change="handleSearchChange($event, refreshList)"`
 * inside `FlotoCrudContainer`'s `#add-controls`. There is no debounce: a
 * criterion is committed on Enter / selection, never per keystroke. For a
 * simple local filter box use `MInput` with a search prefix icon.
 */
const meta = {
  title: 'App Components/Search/Search Bar',
  component: FlotoSearchBar,
  argTypes: {
    moduleName: {
      control: 'select',
      options: ['request', 'problem', 'change', 'asset', 'knowledge'],
      description: 'Module whose search sources (fields) are offered — required.',
    },
    onlyKeywords: { control: 'boolean', description: 'Keywords only — skips loading field sources.' },
    preventSupportedApi: { control: 'boolean' },
    subModuleName: { control: 'text' },
    credentialProfileType: { control: 'text' },
    isRequester: { control: 'boolean', description: 'Support-portal flavour (requester fields).' },
    allowSaveSearch: { control: 'boolean', description: '(forwarded) Show save-search when criteria exist.' },
    allowKeywords: { control: 'boolean', description: '(forwarded) Allow free-text keywords on Enter.' },
    searchBarPlaceholder: { control: 'text', description: '(forwarded) Placeholder text.' },
    modelValue: { control: 'object', description: 'Current criteria (v-model).' },
    onChange: { action: 'change', table: { category: 'Events' }, description: 'Server-shaped qualification.' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: {
    moduleName: 'request',
    onlyKeywords: true,
    allowSaveSearch: false,
    onChange: fn(),
    'onUpdate:modelValue': fn(),
  },
  render: (args) => ({
    setup: () => ({ args }),
    template: '<div style="width: 520px"><FlotoSearchBar v-bind="args" /></div>',
  }),
}
export default meta

const input = (el) => el.querySelector('.search-param-selector input, input.search-param-selector')

export const Playground = {}

/** Full source list (fields from the request form) — focus to see them. */
export const WithFieldSources = {
  args: { onlyKeywords: false },
}

export const CustomPlaceholder = {
  args: { searchBarPlaceholder: 'Search by subject, requester or ID' },
  play: async ({ canvasElement }) => {
    await expect(input(canvasElement).getAttribute('placeholder')).toBe('Search by subject, requester or ID')
  },
}

/** Typing alone emits nothing; Enter commits a keyword and emits the qualification. */
export const TypeKeywordAndEnter = {
  play: async ({ canvasElement, args }) => {
    const box = input(canvasElement)
    await userEvent.type(box, 'VPN outage')
    await new Promise((r) => setTimeout(r, 400))
    await expect(args.onChange).not.toHaveBeenCalled()
    await pressEnter(box)
    await waitFor(() => expect(args.onChange).toHaveBeenCalledTimes(1))
    const payload = JSON.stringify(args.onChange.mock.calls[0][0])
    await expect(payload).toContain('KeywordQualificationRest')
    await expect(payload).toContain('VPN outage')
    await expect(args['onUpdate:modelValue']).toHaveBeenCalled()
    await waitFor(() => expect(within(canvasElement).getByText(/VPN outage/)).toBeVisible())
  },
}

/** Two keywords, then the clear (×) button asks to confirm and resets the criteria. */
export const ClearSearch = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.type(input(canvasElement), 'printer')
    await pressEnter(input(canvasElement))
    await waitFor(() => expect(args.onChange).toHaveBeenCalledTimes(1))
    await userEvent.type(input(canvasElement), 'floor 3')
    await pressEnter(input(canvasElement))
    await waitFor(() => expect(args.onChange).toHaveBeenCalledTimes(2))
    await expect(JSON.stringify(args.onChange.mock.calls[1][0])).toContain('floor 3')

    await userEvent.click(canvasElement.querySelector('.clear-search'))
    const body = within(document.body)
    const yes = await waitFor(() => {
      const btn = body.getAllByRole('button').find((b) => /^(yes|ok|confirm)$/i.test(b.textContent.trim()))
      expect(btn).toBeTruthy()
      return btn
    })
    await userEvent.click(yes)
    await waitFor(() => expect(args.onChange).toHaveBeenCalledTimes(3))
    await expect(JSON.stringify(args.onChange.mock.calls[2][0])).not.toContain('printer')
    await waitFor(() => expect(canvas.queryByText(/printer/)).toBeNull())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoSearchBar')
