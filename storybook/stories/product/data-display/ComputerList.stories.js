import { fn, expect, within, waitFor } from 'storybook/test'
import FlotoComputerList from '@components/_base-computer-list.vue'
import { ENDPOINTS, endpointRoutes } from '@sb/fixtures/endpoints'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Searchable list of managed endpoints (patch agents) — table or card view —
 * backed by `FlotoCrudContainer`. Used wherever endpoints are picked or shown:
 * patch deployments, packages, remote offices, CMDB. Rows come from
 * `POST /endpoint/search/byqual` (or a custom `fetchFn`); poller and remote
 * office names are resolved by id afterwards.
 */
const meta = {
  title: 'App Components/Display/Computer List',
  component: FlotoComputerList,
  parameters: { mockApi: endpointRoutes(), layout: 'fullscreen' },
  argTypes: {
    moduleName: { control: 'text', description: 'Owning module; drives detail links and excluded search params' },
    searchable: { control: 'boolean', description: 'Show the search bar row' },
    selectable: { control: 'boolean', description: 'Row checkboxes; emits `selection-change`' },
    hasActions: { control: 'boolean', description: 'Add an Actions column (default: delete button)' },
    hoverableActions: { control: 'boolean' },
    scrollable: { control: 'boolean' },
    cardView: { control: 'boolean', description: 'Enable the card/list toggle (opens in card view)' },
    showAgentId: { control: 'boolean', description: 'Show the Agent ID instead of the Endpoint ID' },
    disableRoute: { control: 'boolean', description: 'Names are plain text, not links' },
    allowBulkAction: { control: 'boolean' },
    hiddenColumns: { control: 'object', description: 'Column keys to hide' },
    itemLabel: { control: 'text' },
    emptyTitle: { control: 'text' },
    emptySubtitle: { control: 'text' },
    emptyIcon: { control: 'text' },
    ids: { control: 'object' },
    excludedIds: { control: 'object' },
    fetchFn: { control: false },
    deleteFn: { control: false },
    'onSelection-change': { action: 'selection-change', table: { category: 'Events' } },
    onDelete: { action: 'delete', table: { category: 'Events' } },
    action: { control: false, description: 'Per-row action cell; receives `{ item }`', table: { category: 'Slots' } },
    'header-controls': { control: false, description: 'Extra buttons beside the search bar', table: { category: 'Slots' } },
    'no-data': { control: false, table: { category: 'Slots' } },
  },
  args: {
    searchable: false,
    selectable: false,
    hasActions: false,
    cardView: false,
    showAgentId: false,
    disableRoute: true,
    hiddenColumns: ['loggedOnUser'],
  },
  render: (args) => ({
    components: { FlotoComputerList },
    setup: () => ({ args }),
    template: '<div style="height:560px" class="p-4"><FlotoComputerList v-bind="args" /></div>',
  }),
}
export default meta

export const Playground = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('FIN-LT-0231')).toBeVisible(), { timeout: 8000 })
  },
}

export const Searchable = { args: { searchable: true } }

export const SelectableWithActions = {
  name: 'Selectable with actions',
  args: { selectable: true, hasActions: true, deleteFn: fn(() => Promise.resolve({})), 'onSelection-change': fn() },
}

export const CardView = { name: 'Card view', args: { cardView: true, searchable: true } }

export const AgentIds = { name: 'Agent IDs', args: { showAgentId: true } }

export const Empty = {
  args: { emptySubtitle: 'Install the ServiceOps agent on a machine to see it here.' },
  parameters: { mockApi: endpointRoutes([]) },
}

/** Rows from a caller-supplied `fetchFn` instead of the endpoint search API. */
export const CustomFetchFn = {
  name: 'Custom fetchFn',
  args: {
    fetchFn: () => Promise.resolve({ items: ENDPOINTS.slice(0, 2), total: 2 }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('HR-DT-0112')).toBeVisible(), { timeout: 8000 })
    expect(canvas.queryByText('web-prod-01')).toBeNull()
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoComputerList')
