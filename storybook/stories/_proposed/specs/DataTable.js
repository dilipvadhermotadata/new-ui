/**
 * Suggested: Data table. One table (and one pagination) for every list of
 * records. Replaces FlotoCrudContainer and the other list/table wrappers.
 */
import { h, resolveComponent } from 'vue'
import DsDataTable from '../DsDataTable.vue'
import DsPagination from '../DsPagination.vue'
import DsButton from '../DsButton.vue'
import DsBadge from '../DsBadge.vue'
import DsAvatar from '../DsAvatar.vue'
import DsIcon from '../DsIcon.vue'
import DsEmptyState from '../DsEmptyState.vue'
import DsCard from '../DsCard.vue'
import usageData from '../../_shared/usage.json'
import { used, usesOf, usesOfAll, cell, today } from '../helpers'

const REPLACES = ['FlotoCrudContainer', 'FlotoCrud', 'FlotoPaginatedList', 'FlotoCardList', 'FlotoComputerList', 'MList', 'MPagination']
const propCount = (name) => Object.keys(usageData.components[name]?.props || {}).filter((k) => !/^(@|v-|#)/.test(k)).length

const COLUMNS = [
  { key: 'id', label: 'ID', sortable: true, width: 96 },
  { key: 'subject', label: 'Subject', sortable: true },
  { key: 'status', label: 'Status', width: 130 },
  { key: 'priority', label: 'Priority', width: 110 },
  { key: 'assignee', label: 'Assignee', width: 170 },
  { key: 'due', label: 'Due', sortable: true, align: 'end', width: 110 },
]
const ROWS = [
  { id: 'INC-1042', subject: 'VPN disconnects every 10 minutes', status: 'Open', priority: 'High', assignee: 'Priya Shah', due: 'Today 17:00' },
  { id: 'INC-1041', subject: 'Laptop does not boot after BIOS update', status: 'In progress', priority: 'Urgent', assignee: 'Rohan Iyer', due: 'Today 12:30' },
  { id: 'SR-2210', subject: 'New joiner: Adobe Acrobat licence', status: 'Pending', priority: 'Low', assignee: 'Aarav Mehta', due: 'Tomorrow' },
  { id: 'INC-1038', subject: 'Printer on 3rd floor shows paper jam', status: 'Resolved', priority: 'Medium', assignee: 'Sara Khan', due: '12 Dec' },
]
const STATUS_TONE = { Open: 'info', 'In progress': 'warning', Pending: 'neutral', Resolved: 'success', Closed: 'neutral' }
const PRIORITY_TONE = { Low: 'neutral', Medium: 'info', High: 'warning', Urgent: 'danger' }

const cellSlot = ({ row, column, value }) => {
  if (column.key === 'id') return h('a', { href: '#', style: 'color:var(--page-link-color);text-decoration:none;font-weight:500', onClick: (e) => e.preventDefault() }, value)
  if (column.key === 'status') return h(DsBadge, { tone: STATUS_TONE[value], dot: true }, () => value)
  if (column.key === 'priority') return h(DsBadge, { tone: PRIORITY_TONE[value], appearance: 'outline' }, () => value)
  if (column.key === 'assignee') return h('span', { style: 'display:inline-flex;align-items:center;gap:8px' }, [h(DsAvatar, { name: value, size: 'xs' }), value])
  if (column.key === 'due') return h('span', { style: value.startsWith('Today') ? 'color:var(--secondary-red)' : '' }, value)
  return value
}
const actionsSlot = () =>
  h('span', { style: 'display:inline-flex;gap:2px' }, [
    h(DsButton, { variant: 'tertiary', size: 'sm', iconOnly: true, 'aria-label': 'Edit' }, () => h(DsIcon, { name: 'pencil' })),
    h(DsButton, { variant: 'tertiary', size: 'sm', iconOnly: true, 'aria-label': 'More actions' }, () => h(DsIcon, { name: 'ellipsis-v' })),
  ])
const bulkSlot = () => [
  h(DsButton, { variant: 'secondary', size: 'sm' }, () => 'Assign'),
  h(DsButton, { variant: 'secondary', size: 'sm' }, () => 'Change status'),
  h(DsButton, { variant: 'secondary', tone: 'danger', size: 'sm' }, () => 'Delete'),
]
const pager = (props = {}) => () => h(DsPagination, { page: 1, pageSize: 25, total: 312, ...props })

const table = (props = {}, slots = {}, width = 1060) => () =>
  h('div', { style: `width:${width}px` }, [
    h(DsDataTable, { columns: COLUMNS, rows: ROWS, ...props }, { cell: cellSlot, actions: actionsSlot, ...slots }),
  ])

const smallCols = COLUMNS.filter((c) => ['id', 'subject', 'status'].includes(c.key))
const small = (props = {}, slots = {}) => () =>
  h('div', { style: 'width:500px' }, [h(DsDataTable, { columns: smallCols, rows: ROWS.slice(0, 3), ...props }, { cell: cellSlot, ...slots })])

const cardList = () =>
  h('div', { style: 'width:500px;display:flex;flex-direction:column;gap:8px' },
    ROWS.slice(0, 3).map((r) =>
      h(DsCard, { padding: 'sm', interactive: true }, () =>
        h('div', { style: 'display:flex;align-items:center;gap:12px' }, [
          h(DsAvatar, { name: r.assignee, size: 'sm' }),
          h('div', { style: 'flex:1;min-width:0' }, [
            h('div', { style: 'font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis' }, r.subject),
            h('div', { style: 'font-size:12px;color:var(--neutral-regular)' }, `${r.id} · ${r.assignee}`),
          ]),
          h(DsBadge, { tone: STATUS_TONE[r.status], dot: true }, () => r.status),
        ])
      )
    )
  )

// Use cases: the real product list page (FlotoCrudContainer) today vs the suggested DataTable.
const UC_ROWS = ROWS.slice(0, 3).map((r, i) => ({ ...r, id: i + 1, name: r.id }))
const UC_COLS = [{ key: 'name', name: 'ID', width: '90px' }, { key: 'subject', name: 'Subject' }, { key: 'status', name: 'Status', width: '100px' }]
const crud = (props = {}, rows = UC_ROWS, pending = false) => () =>
  h('div', { style: 'width:340px;overflow:hidden;font-size:13px' }, [
    h(resolveComponent('FlotoCrudContainer'), {
      fetchFn: () => (pending ? new Promise(() => {}) : Promise.resolve({ items: rows, total: rows.length })),
      asTable: true,
      columns: UC_COLS,
      ...props,
    }, {
      name: ({ item }) => h('td', null, item.name),
      subject: ({ item }) => h('td', { class: 'text-ellipsis' }, item.subject),
      status: ({ item }) => h('td', null, item.status),
    }),
  ])
const ucTable = (props = {}, slots = {}) => () =>
  h('div', { style: 'width:340px' }, [h(DsDataTable, { columns: smallCols, rows: ROWS.slice(0, 3), density: 'compact', ...props }, { cell: cellSlot, ...slots })])

export default {
  id: 'DataTable',
  group: 'Data display',
  component: 'DsDataTable',
  replaces: REPLACES,
  title: 'Data table',
  summary:
    'One table for every list of records: requests, assets, users, audit logs. Two densities, sortable columns, row selection with a bulk-action bar, row actions, status badges, and designed loading, empty and error states. Data fetching stays in the page (or a composable); the table only displays. A card list is the same data in a narrow space.',
  before: `FlotoCrudContainer (${usesOf('FlotoCrudContainer')} uses, ${propCount('FlotoCrudContainer')} props: asTable on/off, scrollable, usePadding, skeleton, perPage 1000/10000 to switch paging off …) + FlotoCrud, FlotoPaginatedList, FlotoCardList, FlotoComputerList, MList, MPagination, and the shared ResizableTable / ListTable (48 files)`,
  after: '1 table · 2 densities · selection + bulk bar · 4 states · 1 pagination · card list for narrow spaces',
  api: [
    { prop: 'columns', values: '[{ key, label, sortable?, align?, width? }]', default: '[]', note: 'Numbers and dates align end. Sortable only where sorting helps.' },
    { prop: 'rows / rowKey', values: 'array · string', default: "[] · 'id'", note: 'Records already fetched by the page or a composable (useRequests()).' },
    { prop: 'density', values: 'compact 36px · default 44px', default: 'default', note: 'compact for dense admin lists and side panels.' },
    { prop: 'selectable', values: 'boolean', default: 'false', note: 'Adds the checkbox column; the #bulk bar appears when rows are selected.' },
    { prop: 'sort', values: '{ key, dir }', default: '—', note: 'Header shows the arrow and aria-sort.' },
    { prop: 'state', values: 'ready · loading · empty · error', default: 'ready', note: 'loading = skeleton rows in the real layout; empty / error use EmptyState.' },
    { prop: 'stickyHeader / maxHeight', values: 'boolean · px', default: 'false', note: 'Header stays visible while the body scrolls.' },
    { prop: '#cell · #actions · #bulk · #footer', values: 'slots', default: '—', note: '#footer holds <Pagination>. Row actions: max 2 icon buttons, the rest in a ⋯ Menu.' },
    { prop: '<Pagination>', values: 'page · pageSize · total · pageSizes', default: '25 per page', note: '"1–25 of 312", rows per page 10/25/50/100. No "load 10,000" workaround.' },
  ],
  useCases: [
    {
      title: 'List page as a table',
      where: 'Requests, assets, users, settings lists',
      today: crud({}),
      todayNote: 'Each list page mixes 40+ options (scrollable, padding, skeleton, page size) its own way.',
      suggested: ucTable({}),
      change: 'One table: same row height, header, status badges and states on every list page.',
      count: used('FlotoCrudContainer', 'asTable', ['true']),
    },
    {
      title: 'Paging switched off',
      where: 'Lists that load everything at once',
      today: crud({ perPage: 1000 }),
      todayNote: 'Asks for 1,000–10,000 rows at once to hide the pages.',
      suggested: ucTable({}, { footer: pager() }),
      change: 'Real pagination, 25 rows per page, with "1–25 of 312".',
      count: used('FlotoCrudContainer', 'perPage', ['1000', '9999', '10000']),
    },
    {
      title: 'Loading',
      where: 'While a list is fetched',
      today: crud({ skeleton: 'list' }, UC_ROWS, true),
      todayNote: 'Three different loading skeletons (list, card list, audit).',
      suggested: ucTable({ state: 'loading', skeletonRows: 3 }),
      change: 'Grey placeholder rows in the real table layout.',
      count: used('FlotoCrudContainer', 'skeleton', ['list', 'card-list', 'audit', '(dynamic)']),
    },
    {
      title: 'No records',
      where: 'Empty list or no search results',
      today: crud({}, []),
      todayNote: 'Product "no data" picture inside the list.',
      suggested: ucTable({ state: 'empty' }),
      change: 'One empty state with a short message and, where useful, an action.',
    },
    {
      title: 'Selecting rows',
      where: 'Bulk assign, change status, delete',
      today: crud({ selectable: true }),
      todayNote: 'Checkbox column; a bulk-action header appears when rows are picked.',
      suggested: ucTable({ selectable: true, selected: ['INC-1042'] }, { bulk: bulkSlot }),
      change: 'Same idea; the bulk-action bar has one look on every page.',
      count: used('FlotoCrudContainer', 'selectable', ['true', '(dynamic)']),
    },
    {
      title: 'Page numbers',
      where: 'Under report and integration lists',
      from: ['MPagination'],
      today: () => h('div', { style: 'width:340px' }, [today('MPagination', { total: 312, pageSize: 25, size: 'small', showSizeChanger: true, current: 1 })()]),
      todayNote: 'Small page buttons with a rows-per-page box.',
      suggested: () => h('div', { style: 'width:340px' }, [pager()()]),
      change: '"1–25 of 312" plus rows per page, the same under every table.',
      count: usesOf('MPagination'),
    },
  ],
  sections: [
    {
      title: 'default',
      hint: 'sortable header, link ID, status and priority badges, avatar, overdue date, row actions, pagination',
      items: [cell('default · 44px rows', table({ sort: { key: 'due', dir: 'asc' } }, { footer: pager() }))],
    },
    {
      title: 'density',
      items: [
        cell('compact · 36px', small({ density: 'compact' })),
        cell('default · 44px', small({})),
      ],
    },
    {
      title: 'selection',
      hint: 'bulk-action bar replaces the header area while rows are selected',
      items: [cell('2 rows selected', table({ selectable: true, selected: ['INC-1042', 'INC-1041'] }, { bulk: bulkSlot }))],
    },
    {
      title: 'states',
      items: [
        cell('loading · skeleton rows', small({ state: 'loading', skeletonRows: 3 })),
        cell('empty', small({ state: 'empty' }, { empty: () => h(DsEmptyState, { size: 'sm', title: 'No open requests', description: 'New requests assigned to you appear here.' }) })),
        cell('error', small({ state: 'error' }, { error: () => h(DsEmptyState, { size: 'sm', variant: 'error', title: 'Could not load requests', description: 'Check your connection and try again.' }, { actions: () => h(DsButton, { variant: 'secondary', size: 'sm' }, () => 'Retry') }) })),
        cell('sticky header · scrolls', small({ stickyHeader: true, maxHeight: 130 })),
      ],
    },
    {
      title: 'pagination',
      items: [
        cell('sm (in table footer)', () => h('div', { style: 'width:620px' }, [h(DsPagination, { page: 5, pageSize: 25, total: 312 })])),
        cell('few pages', () => h('div', { style: 'width:620px' }, [h(DsPagination, { page: 1, pageSize: 10, total: 38 })])),
      ],
    },
    {
      title: 'card list',
      hint: 'same records in drawers, side panels and mobile widths (replaces FlotoCardList)',
      items: [cell('card list', cardList)],
    },
  ],
  guidance: {
    do: [
      'Put the most important column first and keep the ID as a link to the record.',
      'Show status with a Badge (dot + text), never colour alone.',
      'Keep at most two visible row actions; put the rest in a ⋯ menu.',
      'Use real pagination (25 per page); show the total.',
      'Use the loading skeleton in the real layout, not a spinner over an empty box.',
    ],
    dont: [
      'Don’t load 1,000 or 10,000 rows to avoid paging (36 lists do this today).',
      'Don’t add padding, scroll or header flags per page (usePadding, scrollable, hideTableHeaders); the table owns its layout.',
      'Don’t mix CRUD logic (fetchFn, createFn, deleteFn) into the table; pages call the API.',
      'Don’t use different row heights in different modules.',
    ],
  },
  migration: [
    { from: '<FlotoCrudContainer as-table>', to: '<DataTable> + <Pagination> in #footer', count: used('FlotoCrudContainer', 'asTable', ['true']) },
    { from: '<FlotoCrudContainer> as list (asTable off / not set)', to: 'card list (Card) or <DataTable density="compact">', count: used('FlotoCrudContainer', 'asTable', ['(not set)', 'false', '(dynamic)']) },
    { from: 'fetchFn / updateFn / createFn / deleteFn', to: 'page-level composable (useRequests()); table gets rows', count: used('FlotoCrudContainer', 'fetchFn', ['(dynamic)']) },
    { from: 'selectable (true / dynamic)', to: 'selectable + #bulk', count: used('FlotoCrudContainer', 'selectable', ['true', '(dynamic)']) },
    { from: 'perPage 1000 · 9999 · 10000 (paging switched off)', to: 'real pagination, 25 per page', count: used('FlotoCrudContainer', 'perPage', ['1000', '9999', '10000']) },
    { from: 'scrollable · usePadding flags', to: 'removed (stickyHeader / maxHeight)', count: used('FlotoCrudContainer', 'scrollable', ['true', 'false', '(dynamic)']) + used('FlotoCrudContainer', 'usePadding', ['true', 'false', '(dynamic)']) },
    { from: 'skeleton="list" · "card-list" · "audit"', to: 'state="loading" (skeleton rows)', count: used('FlotoCrudContainer', 'skeleton', ['list', 'card-list', 'audit', '(dynamic)']) },
    { from: '<FlotoPaginatedList> · <FlotoCrud> · <FlotoComputerList>', to: '<DataTable>', count: usesOfAll(['FlotoPaginatedList', 'FlotoCrud', 'FlotoComputerList']) },
    { from: '<FlotoCardList> · <MList>', to: 'card list', count: usesOfAll(['FlotoCardList', 'MList']) },
    { from: '<MPagination size="small" show-size-changer>', to: '<Pagination>', count: usesOf('MPagination') },
  ],
}

