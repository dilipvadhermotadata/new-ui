import { ref, onUnmounted } from 'vue'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { expect, fn, userEvent, within, waitFor } from 'storybook/test'
import FlotoCrudContainer from '@components/crud/_base-crud-container.vue'
import api from '@/api'
import { searchTicketsApi } from '@modules/ticket/ticket-api'
import { transformTicketForDetail } from '@/data/ticket'
import datetime from '@/filters/datetime'
import { PRIORITIES, STATUSES } from '@sb/fixtures'
import { REQUEST_ROWS, buildRequestRows, searchRequestsResponse } from '@sb/fixtures/crud.js'
import { autoVariants } from '../../_shared/AutoVariants'
// Ant's input needs a browser-style Enter (keyCode 13); see _shared/keys.js.
import { pressEnter } from '../../_shared/keys'

/**
 * `FlotoCrudContainer` is THE list-page component of ServiceOps: it owns
 * fetching, paging, sorting, selection, the empty / loading / error states and
 * the create/edit drawer form. Use it with `as-table` and per-column named
 * slots (`#<columnKey>="{ item, edit, remove }"` → `<td>`) for every list page.
 * For a plain list without CRUD use `FlotoPaginatedList`; for a picker list use
 * the item-selection lists.
 *
 * Stories below feed it with the product's own `searchTicketsApi('request', …)`
 * against a mocked `POST /request/search/byqual` (server paging + sort).
 */
const COLUMNS = [
  { key: 'name', name: 'ID', width: '110px', sortable: true },
  { key: 'subject', name: 'Subject', minWidth: '260px', sortable: true },
  { key: 'requester', name: 'Requester', width: '160px' },
  { key: 'priorityId', name: 'Priority', width: '120px', sortable: true },
  { key: 'statusId', name: 'Status', width: '130px' },
  { key: 'createdAt', name: 'Created', width: '170px', sortable: true },
  { key: 'actions', name: 'Actions', width: '100px', resizable: false },
]

// The page size normally comes from the signed-in user's preference; pin it to 10
// so 42 rows span several pages. (`per-page` would also hide the pagination bar.)
const usePageSize = (size) => {
  const store = usePreferenceStore()
  const previous = store.preference.pageSize
  store.preference.pageSize = size
  onUnmounted(() => (store.preference.pageSize = previous))
}

const byId = (list, id) => list.find((x) => x.id === id) || {}

const searchRoute = (rows = REQUEST_ROWS, extra = {}) => ({
  method: 'post',
  url: /\/request\/search\/byqual/,
  response: searchRequestsResponse(rows),
  ...extra,
})

let nextId = 5000
const mutationRoutes = [
  {
    method: 'post',
    url: /^\/?request$/,
    response: (config) => {
      const body = JSON.parse(config.data || '{}')
      nextId += 1
      return {
        ...buildRequestRows(1)[0],
        ...body,
        id: nextId,
        name: `INC-${nextId}`,
        statusId: 1,
        createdTime: Date.now(),
      }
    },
  },
  {
    method: 'patch',
    url: /\/request\/\d+/,
    response: (config) => {
      const id = +config.url.split('/').pop()
      return { ...REQUEST_ROWS.find((r) => r.id === id), ...JSON.parse(config.data || '{}'), id }
    },
  },
  { method: 'delete', url: /\/request\/\d+/, response: {} },
]

// Story-local CRUD functions — same contract as the product's module APIs.
const fetchRequests = (searchCriteria) => (limit, offset, sortedColumn) =>
  searchTicketsApi('request', searchCriteria?.value, limit, offset, sortedColumn)
const createRequest = (item) =>
  api
    .post('/request', { subject: item.subject, priorityId: item.priorityId, requesterName: item.requester })
    .then(transformTicketForDetail)
const updateRequest = (item) =>
  api.patch(`/request/${item.id}`, { subject: item.subject, priorityId: item.priorityId }).then(transformTicketForDetail)
const deleteRequest = (item) => api.delete(`/request/${item.id}`)

const TEMPLATE = `
<div style="height: 620px; display: flex; flex-direction: column">
  <FlotoCrudContainer
    ref="crudRef"
    v-bind="args"
    :fetch-fn="fetchFn"
    :create-fn="createFn"
    :update-fn="updateFn"
    :delete-fn="deleteFn"
    :columns="args.columns"
    :default-item="{ priorityId: 2 }"
    @items-received="args.onItemsReceived"
    @submitted="args.onSubmitted"
    @selection-change="args.onSelectionChange"
  >
    <template #add-controls="{ create, refreshList }">
      <div class="flex items-center justify-between mb-2">
        <div style="width: 380px">
          <FlotoSearchBar module-name="request" only-keywords :allow-save-search="false" @change="(e) => { search = e; refreshList() }" />
        </div>
        <MButton id="add-request-btn" @click="create()">Add Request</MButton>
      </div>
    </template>

    <template #form-header="{ item }">{{ item.id ? 'Edit ' + item.name : 'Add Request' }}</template>
    <template #form-items="{ item }">
      <FlotoFormItem v-model="item.subject" label="Subject" rules="required" placeholder="Short summary of the issue" id="subject-input" />
      <FlotoFormItem v-model="item.priorityId" label="Priority">
        <FlotoPriorityPicker v-model="item.priorityId" as-input />
      </FlotoFormItem>
    </template>
    <template #form-actions="{ submit, cancel, item, processing }">
      <MButton id="form-submit-btn" class="mr-2" :loading="processing" @click="submit">{{ item.id ? 'Update' : 'Add' }}</MButton>
      <MButton variant="default" @click="cancel">Cancel</MButton>
    </template>

    <template #name="{ item }">
      <td><span class="resource-name-pill">{{ item.name }}</span></td>
    </template>
    <template #subject="{ item, edit }">
      <td class="text-ellipsis"><FlotoAnchorLink @click="edit">{{ item.subject }}</FlotoAnchorLink></td>
    </template>
    <template #requester="{ item }">
      <td class="text-ellipsis">{{ item.requester }}</td>
    </template>
    <template #priorityId="{ item }">
      <td><FlotoPill dot :color="priority(item.priorityId).colourCode" :label="priority(item.priorityId).name" /></td>
    </template>
    <template #statusId="{ item }">
      <td><FlotoPill background :color="status(item.statusId).colourCode" :label="status(item.statusId).name" /></td>
    </template>
    <template #createdAt="{ item }">
      <td class="text-ellipsis">{{ datetime(item.createdAt) }}</td>
    </template>
    <template #actions="{ item, edit, remove }">
      <td>
        <div class="flex items-center">
          <MTooltip>
            <template #trigger>
              <MButton variant="transparent" class="small-icon-button" :aria-label="'Edit ' + item.name" @click="edit">
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            Edit
          </MTooltip>
          <FlotoDeleteBtn only-icon size="lg" :message="'Delete ' + item.name + '?'" @confirm="remove" />
        </div>
      </td>
    </template>
  </FlotoCrudContainer>
</div>`

const meta = {
  title: 'App Components/Data/Crud Container',
  component: FlotoCrudContainer,
  parameters: { layout: 'padded', mockApi: [searchRoute(), ...mutationRoutes] },
  argTypes: {
    asTable: { control: 'boolean', description: 'Render rows as a resizable table driven by `columns`.' },
    columns: { control: 'object', description: '`{ key, name, width?, minWidth?, sortable?, resizable?, align?, class? }[]`' },
    paging: { control: 'boolean', description: 'Page-by-page (true) or append/load-more (false).' },
    perPage: { control: 'number', description: 'Fixed page size (defaults to the user preference `pageSize`). Setting it hides the pagination bar.' },
    defaultSort: { control: 'text', description: 'Initial sort key, `-` prefix for descending (e.g. `-createdAt`).' },
    selectable: { control: 'boolean', description: 'Adds a checkbox column + bulk-action bar.' },
    maxAllowedSelection: { control: 'number' },
    scrollable: { control: 'boolean', description: 'Wrap the list in its own `FlotoScrollView`.' },
    usePadding: { control: 'boolean' },
    immediate: { control: 'boolean', description: 'Fetch on mount.' },
    showNoData: { control: 'boolean' },
    hideTableHeaders: { control: 'boolean' },
    tableMinHeight: { control: 'number' },
    prependNewItem: { control: 'boolean', description: 'Created items go to the top instead of the bottom.' },
    resourceName: { control: 'text', description: 'Noun in the pagination total ("1-10 of 42 requests").' },
    sortable: { control: 'boolean', description: 'Drag-reorder rows (needs `bulkUpdateFn`).' },
    descendingSorting: { control: 'boolean' },
    formWidth: { control: 'text' },
    messageSize: { control: 'text' },
    skeleton: { control: 'text', description: 'Loader skeleton type.' },
    itemKeyProp: { control: 'text' },
    page: { control: 'number' },
    restoreThroughRefresh: { control: 'boolean' },
    allowKeyboardNavigation: { control: 'boolean' },
    selectedDisabled: { control: 'boolean' },
    defaultSelected: { control: 'object' },
    defaultSelectedItemIds: { control: 'object' },
    moduleName: { control: 'text' },
    allAvailableColumns: { control: 'object' },
    fetchFn: { control: false, description: '`(limit, offset, sortedColumn) => Promise<{ items, total }>` — required.' },
    createFn: { control: false, description: '`(item) => Promise<item>`' },
    updateFn: { control: false, description: '`(item) => Promise<item>`' },
    deleteFn: { control: false, description: '`(item) => Promise`' },
    getFn: { control: false, description: 'Loads the full item before editing.' },
    bulkUpdateFn: { control: false },
    defaultItem: { control: false },
    onItemsReceived: { action: 'items-received', table: { category: 'Events' } },
    onSubmitted: { action: 'submitted', table: { category: 'Events' } },
    onSelectionChange: { action: 'selection-change', table: { category: 'Events' } },
    'select-item': { table: { category: 'Events' }, control: false, description: 'Single row selected.' },
    'form-hide': { table: { category: 'Events' }, control: false },
    'drag-start': { table: { category: 'Events' }, control: false },
    'drag-end': { table: { category: 'Events' }, control: false },
    'add-controls': { table: { category: 'Slots' }, control: false, description: 'Toolbar above the list: `{ create, refreshList, items, … }`' },
    '<columnKey>': { table: { category: 'Slots' }, control: false, description: 'One per column (as-table): `{ item, edit, remove, update, index }` → render a `<td>`.' },
    'form-header': { table: { category: 'Slots' }, control: false },
    'form-items': { table: { category: 'Slots' }, control: false, description: '`{ item }` — fields of the drawer form.' },
    'form-actions': { table: { category: 'Slots' }, control: false, description: '`{ submit, cancel, item, processing }`' },
    item: { table: { category: 'Slots' }, control: false, description: 'Row renderer when not `as-table`.' },
    'bulk-actions': { table: { category: 'Slots' }, control: false },
    'no-data': { table: { category: 'Slots' }, control: false },
    error: { table: { category: 'Slots' }, control: false, description: '`{ error, refresh }`' },
    pagination: { table: { category: 'Slots' }, control: false },
  },
  args: {
    asTable: true,
    columns: COLUMNS,
    paging: true,
    prependNewItem: true,
    resourceName: 'requests',
    onItemsReceived: fn(),
    onSubmitted: fn(),
    onSelectionChange: fn(),
  },
  render: (args) => ({
    setup() {
      usePageSize(10)
      const search = ref(null)
      return {
        args,
        search,
        fetchFn: fetchRequests(search),
        createFn: createRequest,
        updateFn: updateRequest,
        deleteFn: deleteRequest,
        datetime,
        priority: (id) => byId(PRIORITIES, id),
        status: (id) => byId(STATUSES, id),
      }
    },
    template: TEMPLATE,
  }),
}
export default meta

const rows = (canvasElement) => canvasElement.querySelectorAll('table.item-list-table > tbody > tr')

export const Playground = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('INC-1000')).toBeVisible())
    await expect(rows(canvasElement).length).toBe(10)
    await expect(args.onItemsReceived).toHaveBeenCalled()
  },
}

/** Clicking a sortable header re-fetches with `sort_by` and toggles direction. */
export const Sorting = {
  args: { defaultSort: 'subject' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(rows(canvasElement).length).toBe(10))
    const firstAsc = rows(canvasElement)[0].textContent
    const subjectHeader = canvas.getByText('Subject').closest('td')
    await userEvent.click(subjectHeader.querySelector('.cursor-pointer') || subjectHeader.querySelector('svg, i'))
    await waitFor(() => expect(rows(canvasElement)[0]?.textContent).not.toBe(firstAsc))
    const sorted = window.__sbRequestLog.filter((r) => r.params?.sort_by)
    await expect(sorted.at(-1).params.sort_by).toMatch(/subject/)
  },
}

/** Page 2 requests offset=10; the footer shows "11-20 of 42". */
export const Paging = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('INC-1000')).toBeVisible())
    const page2 = canvasElement.querySelector('.ant-pagination-item-2, [title="2"]')
    await userEvent.click(page2)
    await waitFor(() => expect(canvas.getByText('INC-1010')).toBeVisible())
    await expect(canvas.queryByText('INC-1000')).toBeNull()
  },
}

/** Keyword search through `FlotoSearchBar` → re-fetch with a `keywordSet` qualification. */
export const Search = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('INC-1000')).toBeVisible())
    const input = canvasElement.querySelector('.search-param-selector input, input.search-param-selector')
    await userEvent.type(input, 'VPN')
    await pressEnter(input)
    await waitFor(() => expect(rows(canvasElement).length).toBe(2))
    await expect(canvas.getAllByText(/VPN disconnects/).length).toBe(2)
  },
}

export const Selectable = {
  args: { selectable: true },
  play: async ({ canvasElement, args }) => {
    await waitFor(() => expect(rows(canvasElement).length).toBe(10))
    const box = rows(canvasElement)[0].querySelector('input[type="checkbox"]')
    await userEvent.click(box)
    await waitFor(() => expect(args.onSelectionChange).toHaveBeenCalled())
    await waitFor(() => expect(within(canvasElement).getByText(/Total 1 records selected/)).toBeVisible())
  },
}

/** Server returned no rows — the container renders `FlotoNoData`. */
export const Empty = {
  parameters: { mockApi: [searchRoute([])] },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('table')).toBeTruthy())
    await waitFor(() => expect(rows(canvasElement).length).toBe(0))
  },
}

/** Request never resolves — skeleton loader stays up. */
export const Loading = {
  parameters: { mockApi: [searchRoute(REQUEST_ROWS, { delay: 10 * 60 * 1000 })] },
}

/** 500 from the server — `FlotoLoadError` with a Reload button. */
export const LoadError = {
  name: "Error",
  parameters: {
    mockApi: [{ method: 'post', url: /\/request\/search\/byqual/, status: 500, response: { userMessage: 'Internal server error' } }],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByRole('button', { name: /reload/i })).toBeVisible())
  },
}

/** Full flow: Add Request → validate → fill → submit → new row prepended; then edit it. */
export const CreateAndEdit = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    await waitFor(() => expect(canvas.getByText('INC-1000')).toBeVisible())

    await userEvent.click(canvas.getByRole('button', { name: 'Add Request' }))
    const drawer = await waitFor(() => {
      const el = document.querySelector('.ant-drawer-open .ant-drawer-content')
      expect(el).toBeTruthy()
      return el
    })
    await waitFor(() => expect(within(drawer).getByText('Add Request')).toBeVisible())

    // Submitting empty shows the required-field error
    await userEvent.click(within(drawer).getByRole('button', { name: 'Add' }))
    await waitFor(() => expect(drawer.querySelector('.ant-form-item-explain-error, .ant-form-item-has-error')).toBeTruthy())

    const subject = drawer.querySelector('input')
    await userEvent.type(subject, 'Laptop overheating during video calls')
    await userEvent.click(within(drawer).getByRole('button', { name: 'Add' }))

    await waitFor(() => expect(args.onSubmitted).toHaveBeenCalled())
    await waitFor(() => expect(canvas.getByText('Laptop overheating during video calls')).toBeVisible())
    await waitFor(() => expect(document.querySelector('.ant-drawer-open')).toBeNull())

    // Edit the first row through its pencil action
    await userEvent.click(canvas.getByRole('button', { name: /Edit INC-1000/ }))
    await waitFor(() => expect(body.getByText('Edit INC-1000')).toBeVisible())
  },
}

/** Without `as-table` each row comes from the `#item` slot (card list). */
export const CardList = {
  args: { asTable: false },
  render: (args) => ({
    setup: () => (usePageSize(5), { args, fetchFn: fetchRequests(), priority: (id) => byId(PRIORITIES, id), datetime }),
    template: `
      <div style="height: 560px; display: flex; flex-direction: column">
        <FlotoCrudContainer v-bind="args" :fetch-fn="fetchFn">
          <template #item="{ item }">
            <div class="flex items-center justify-between p-3 mb-2 rounded border border-solid border-neutral-lighter">
              <div class="min-w-0">
                <span class="resource-name-pill">{{ item.name }}</span>
                <span class="ml-2">{{ item.subject }}</span>
                <div class="text-neutral-light md-text-xs mt-1">{{ item.requester }} · {{ datetime(item.createdAt) }}</div>
              </div>
              <FlotoPill dot :color="priority(item.priorityId).colourCode" :label="priority(item.priorityId).name" />
            </div>
          </template>
        </FlotoCrudContainer>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByText('INC-1004')).toBeVisible())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoCrudContainer', {
  only: ['asTable', 'selectable', 'scrollable', 'showNoData'],
  max: 4,
})
