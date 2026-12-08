import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import api from '@api'
import FlotoPaginatedList from '@components/_base-paginated-list.vue'
import { TICKETS, arrayFetchFn } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Renderless paging/selection engine behind every product list (it powers
 * `FlotoCrudContainer`). It calls `fetchFn(limit, offset, sort)` — which must
 * resolve `{ items, total }` — and exposes items, page info, loading/error,
 * selection and sort helpers through its default scoped slot. It renders **no
 * markup of its own**; the host draws the rows and the `MPagination`.
 *
 * Reach for `FlotoCrudContainer` for a standard table page; use this directly
 * only for custom list layouts (cards, feeds, pickers).
 */
const meta = {
  title: 'App Components/Display/Paginated List',
  component: FlotoPaginatedList,
  argTypes: {
    fetchFn: { control: false, description: '`(limit, offset, sort) => Promise<{ items, total }>` — required.' },
    pageSize: { control: { type: 'number', min: 1 }, description: 'Items per page.' },
    page: { control: { type: 'number', min: 1 }, description: 'Initial page (one-shot restore target).' },
    paging: { control: 'boolean', description: '`true` = page navigation, `false` = "load more" (appends).' },
    immediate: { control: 'boolean', description: 'Fetch on mount.' },
    defaultSort: { control: 'text', description: 'Initial sort key; prefix `-` for descending.' },
    maxAllowedSelection: { control: 'number', description: 'Max selected ids (0 = unlimited; oldest dropped).' },
    defaultSelectedItemIds: { control: 'object' },
    allowKeyboardNavigation: { control: 'boolean', description: 'Listens to `next-page` / `previous-page` bus events.' },
    restoreThroughRefresh: { control: 'boolean' },
    itemKeyProp: { control: 'text', description: 'Identity key used to de-duplicate items.' },
    onPageChange: { action: 'pageChange', table: { category: 'Events' } },
    onItemsReceived: { action: 'itemsReceived', table: { category: 'Events' } },
    'onSelection-change': { action: 'selection-change', table: { category: 'Events' } },
    default: {
      control: false,
      description:
        'Scoped slot: `items, pageInfo, loading, loadingMore, error, navigateToPage, nextPage, previousPage, changePageSize, loadMoreItems, reset, refreshCurrentPage, toggleSelectItem, toggleSelectAll, selectedItemIds, applySort, sortedColumn, shouldRenderPagination, paginationMode …`',
      table: { category: 'Slots' },
    },
  },
  args: {
    pageSize: 5,
    page: 1,
    paging: true,
    immediate: true,
    defaultSort: undefined,
    maxAllowedSelection: 0,
    allowKeyboardNavigation: false,
    restoreThroughRefresh: true,
    itemKeyProp: 'id',
    fetchFn: arrayFetchFn(TICKETS),
    onPageChange: fn(),
    onItemsReceived: fn(),
    'onSelection-change': fn(),
  },
  render: (args) => ({
    components: { FlotoPaginatedList },
    setup: () => ({ args }),
    template: `
      <div style="max-width:820px">
        <FlotoPaginatedList v-bind="args" v-slot="{ items, loading, error, pageInfo, navigateToPage, changePageSize, shouldRenderPagination, applySort, sortedColumn, toggleSelectItem, selectedItemIds, loadMoreItems, paginationMode, loadingMore }">
          <div class="sb-frame" style="padding:0">
            <table class="w-full text-sm" data-testid="ticket-table">
              <thead>
                <tr class="text-left border-b border-[var(--border-color)]">
                  <th class="p-2 w-8"></th>
                  <th class="p-2 cursor-pointer" @click="applySort('name')">ID <span v-if="(sortedColumn||'').replace('-','')==='name'">{{ sortedColumn.startsWith('-') ? '↓' : '↑' }}</span></th>
                  <th class="p-2 cursor-pointer" @click="applySort('subject')">Subject <span v-if="(sortedColumn||'').replace('-','')==='subject'">{{ sortedColumn.startsWith('-') ? '↓' : '↑' }}</span></th>
                  <th class="p-2">Status</th>
                  <th class="p-2">Priority</th>
                  <th class="p-2">Technician</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="loading"><td colspan="6" class="p-4 text-center text-neutral-light">Loading tickets…</td></tr>
                <tr v-else-if="error"><td colspan="6"><FlotoLoadError size="small" /></td></tr>
                <tr v-else-if="!items.length"><td colspan="6"><FlotoNoData size="small" /></td></tr>
                <tr v-for="t in items" :key="t.id" class="border-b border-[var(--border-color)]">
                  <td class="p-2"><MCheckbox :checked="selectedItemIds.includes(t.id)" @change="toggleSelectItem(t)" /></td>
                  <td class="p-2 text-neutral-light">{{ t.name }}</td>
                  <td class="p-2">{{ t.subject }}</td>
                  <td class="p-2">{{ t.status }}</td>
                  <td class="p-2">{{ t.priority }}</td>
                  <td class="p-2">{{ t.technician }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="mt-3 flex items-center justify-between">
            <small class="text-neutral-light whitespace-nowrap mr-4" data-testid="page-info">
              Page {{ pageInfo.current }} · {{ pageInfo.total }} tickets · {{ selectedItemIds.length }} selected
            </small>
            <MPagination
              v-if="shouldRenderPagination && paginationMode === 'paging'"
              :model-value="pageInfo.current"
              :page-size="pageInfo.pageSize"
              :total="pageInfo.total"
              :page-size-options="['5', '10', '25']"
              @change="navigateToPage"
              @update:page-size="changePageSize"
            />
            <MButton v-else-if="shouldRenderPagination" :loading="loadingMore" variant="neutral-lightest" @click="loadMoreItems">Load more</MButton>
          </div>
        </FlotoPaginatedList>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Go to page 2 via the pagination: `pageChange` fires and the next five tickets render. */
export const Paging = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await canvas.findByText('INC-1001')
    await userEvent.click(canvas.getByTitle('2'))
    await waitFor(() => expect(canvas.getByText('INC-1006')).toBeInTheDocument())
    await expect(canvas.queryByText('INC-1001')).toBeNull()
    await expect(args.onPageChange).toHaveBeenLastCalledWith(2)
    await expect(canvas.getByTestId('page-info')).toHaveTextContent('Page 2')
  },
}

/** `paging: false` — "Load more" appends the next page under the current rows. */
export const LoadMore = {
  args: { paging: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await canvas.findByText('INC-1005')
    await userEvent.click(canvas.getByRole('button', { name: /load more/i }))
    await waitFor(() => expect(canvas.getByText('INC-1010')).toBeInTheDocument())
    await expect(canvas.getByText('INC-1001')).toBeInTheDocument()
  },
}

/** Click a header to sort; click again to reverse (`-subject`). */
export const Sorting = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await canvas.findByText('INC-1001')
    await userEvent.click(canvas.getByText('Subject'))
    await waitFor(() => expect(canvas.getByText(/^Access to SAP production/)).toBeInTheDocument())
    await userEvent.click(canvas.getByText('Subject'))
    await waitFor(() => expect(canvas.getByText(/^Zoom room display/)).toBeInTheDocument())
  },
}

/** Selecting rows emits `selection-change`; `maxAllowedSelection: 2` drops the oldest pick. */
export const Selection = {
  args: { maxAllowedSelection: 2 },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await canvas.findByText('INC-1001')
    const boxes = canvas.getAllByRole('checkbox')
    await userEvent.click(boxes[0])
    await userEvent.click(boxes[1])
    await userEvent.click(boxes[2])
    await waitFor(() => expect(canvas.getByTestId('page-info')).toHaveTextContent('2 selected'))
    await expect(args['onSelection-change']).toHaveBeenCalled()
  },
}

/** Fetching through the product API client — answered by `parameters.mockApi`. */
export const FromMockApi = {
  args: {
    pageSize: 10,
    fetchFn: (limit, offset) =>
      api
        .post('/request/search/byqual', { quals: [] }, { params: { offset, size: limit } })
        .then((data) => ({ items: data.objectList, total: data.totalCount })),
  },
  parameters: {
    mockApi: [
      {
        method: 'post',
        url: /\/request\/search/,
        response: (config) => {
          const { offset = 0, size = 10 } = config.params || {}
          return { objectList: TICKETS.slice(offset, offset + size), totalCount: TICKETS.length }
        },
      },
    ],
  },
}

export const Loading = {
  args: { fetchFn: () => new Promise(() => {}) },
}

export const Empty = {
  args: { fetchFn: () => Promise.resolve({ items: [], total: 0 }) },
}

export const ErrorState = {
  args: { fetchFn: () => Promise.reject(new Error('Server error')) },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoPaginatedList')
