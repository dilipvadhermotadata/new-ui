import { ref } from 'vue'
import { expect, fn, userEvent, within, waitFor } from 'storybook/test'
import FlotoSearchSelector from '@components/search/_base-search-selector.vue'
import { REQUEST_SAVED_SEARCHES } from '@sb/fixtures/search.js'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoSearchSelector` is the saved-search ("view") switcher at the top of a
 * list page: a dropdown of the module's saved searches with an inline filter,
 * pin-as-default and delete for user-owned searches. It reads the page store
 * (`<module>Searches`) and falls back to `availableSearches`. With
 * `persist-search` off it simply emits `change` with the chosen search.
 * Pair it with `FlotoSearchBar` for ad-hoc criteria.
 */
const meta = {
  title: 'App Components/Search/Search Selector',
  component: FlotoSearchSelector,
  argTypes: {
    moduleName: { control: 'text', description: 'Module whose saved searches are listed — required.' },
    availableSearches: { control: 'object', description: 'Fallback list when the page store has none.' },
    value: { control: 'object', description: 'Selected search (defaults to the first).' },
    allowPin: { control: 'boolean', description: 'Show pin + delete actions per row.' },
    persistSearch: { control: 'boolean', description: 'Write the selection to the page store.' },
    excludeArchivedSpamQual: { control: 'boolean', description: 'Hide archive / spam / watched-by-me views.' },
    filterFn: { control: false, description: 'Extra `Array.filter` predicate.' },
    triggerClass: { control: 'text', description: "Trigger classes, e.g. 'dropdown-button'." },
    iconName: { control: 'text', description: 'Leading MIcon before the selected name.' },
    onChange: { action: 'change', table: { category: 'Events' }, description: 'Selected saved search.' },
  },
  args: {
    moduleName: 'request',
    availableSearches: REQUEST_SAVED_SEARCHES,
    persistSearch: false,
    allowPin: true,
    excludeArchivedSpamQual: false,
    onChange: fn(),
  },
  // Like a list page, keep the chosen search and pass it back as `value`; without
  // it the selector falls back to the first search once the filter box clears.
  render: (args) => ({
    setup() {
      const current = ref(args.value)
      const { onChange, ...rest } = args
      const handle = (search) => {
        current.value = search
        onChange?.(search)
      }
      return { rest, current, handle }
    },
    template: '<div style="min-height: 420px"><FlotoSearchSelector v-bind="rest" :value="current" @change="handle" /></div>',
  }),
}
export default meta

const openMenu = async (canvasElement) => {
  await userEvent.click(within(canvasElement).getByRole('button'))
  return waitFor(() => {
    const item = within(document.body).getByText('Overdue Requests')
    expect(item).toBeVisible()
    return item
  })
}

export const Playground = {
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByRole('button')).toHaveTextContent('All Requests')
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith(expect.objectContaining({ id: 1 })))
  },
}

export const Preselected = {
  args: { value: REQUEST_SAVED_SEARCHES[3] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button')).toHaveTextContent('Overdue Requests')
  },
}

export const AsDropdownButton = { args: { triggerClass: 'dropdown-button', iconName: 'filter' } }

export const ExcludeArchivedAndSpam = {
  args: { excludeArchivedSpamQual: true },
  play: async ({ canvasElement }) => {
    await openMenu(canvasElement)
    const body = within(document.body)
    await expect(body.queryByText('Archived Requests')).toBeNull()
    await expect(body.queryByText('Spam Requests')).toBeNull()
  },
}

export const WithoutPinActions = { args: { allowPin: false } }

/** Filter the menu with its search box, then pick a view → `change`. */
export const FilterAndSelect = {
  play: async ({ canvasElement, args }) => {
    await openMenu(canvasElement)
    const body = within(document.body)
    const box = body.getByPlaceholderText(/search/i)
    await userEvent.type(box, 'P1')
    await waitFor(() => expect(body.queryByText('Overdue Requests')).toBeNull())
    await userEvent.click(body.getByText('P1 Incidents This Week'))
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ id: 22 })))
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoSearchSelector')
