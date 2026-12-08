/**
 * Suggested: Search & filter. One search field and one filter bar for every
 * list. Replaces FlotoSearchBar and FlotoSearchSelector.
 */
import { h } from 'vue'
import DsSearchField from '../DsSearchField.vue'
import DsFilterBar from '../DsFilterBar.vue'
import DsButton from '../DsButton.vue'
import DsMenu from '../DsMenu.vue'
import DsIcon from '../DsIcon.vue'
import { used, usesOf, cell } from '../helpers'
import { REQUEST_SAVED_SEARCHES } from '../../_shared/fixtures/search.js'

// A product template rendered as-is (the real components, globally registered).
const tpl = (template, data = {}) => { const C = { template, setup: () => data }; return () => h(C) }
// The full-width filter bar shown at half size so it fits the use-case cell.
const mini = (props) => () => h('div', { style: 'width:500px;zoom:.72' }, [h(DsFilterBar, { searchPlaceholder: 'Search requests', ...props })])

const box = (w, render) => () => h('div', { style: `width:${w}px` }, [render()])
const search = (props = {}, w = 280) => box(w, () => h(DsSearchField, { placeholder: 'Search requests', ...props }))
const FILTERS = [
  { field: 'Status', value: 'Open, In progress' },
  { field: 'Priority', value: 'High' },
  { field: 'Assignee', value: 'Me' },
]
const actions = () => [
  h(DsButton, { variant: 'secondary', size: 'sm' }, { default: () => 'Export', leading: () => h(DsIcon, { name: 'download' }) }),
  h(DsButton, { variant: 'primary', size: 'sm' }, { default: () => 'New request', leading: () => h(DsIcon, { name: 'plus' }) }),
]
const ADD_MENU = [
  { group: 'Common' },
  { key: 'status', label: 'Status' },
  { key: 'priority', label: 'Priority' },
  { key: 'assignee', label: 'Assignee' },
  { key: 'group', label: 'Technician group' },
  { divider: true },
  { key: 'more', label: 'More fields…' },
]
const VIEWS = [
  { group: 'My views' },
  { key: 'mine', label: 'My open requests', active: true },
  { key: 'overdue', label: 'Overdue (team)' },
  { group: 'System' },
  { key: 'open', label: 'All open requests' },
  { key: 'unassigned', label: 'Unassigned' },
  { divider: true },
  { key: 'save', label: 'Save current filters as view', icon: 'plus' },
]

export default {
  id: 'SearchFilter',
  group: 'Navigation',
  component: 'DsFilterBar',
  replaces: ['FlotoSearchBar', 'FlotoSearchSelector'],
  title: 'Search & filter',
  summary:
    'One filter bar above every list: a saved-view selector, a search field, applied filters as removable chips, and "Add filter". Power users can switch to keyword mode (query language). The search field is the same component everywhere: list toolbars, menus, pickers and the global search.',
  before: `FlotoSearchBar (${usesOf('FlotoSearchBar')} uses, flags per screen: allowSaveSearch, persistCriteria, allowKeywords, preventSupportedApi, excludeSearchParams …) + FlotoSearchSelector (${usesOf('FlotoSearchSelector')} uses, saved-search menu with allowPin / persistSearch)`,
  after: '1 search field (sm / md) · 1 filter bar · saved views · basic or keyword mode',
  api: [
    { prop: '<SearchField> placeholder', values: 'string', default: '"Search"', note: 'Name what is searched: "Search requests".' },
    { prop: '<SearchField> size · shortcut · loading', values: 'sm · md · "/" · boolean', default: 'md', note: 'sm in list toolbars, md for page-level search. "/" focuses the list search.' },
    { prop: 'view', values: 'string', default: '—', note: 'Saved view (replaces FlotoSearchSelector). Views are saved per user, pinning = favourite view.' },
    { prop: 'filters', values: '[{ field, value }]', default: '[]', note: 'Every applied filter is a chip; × removes it, "Clear all" resets.' },
    { prop: 'mode / query', values: 'basic · keyword', default: 'basic', note: 'keyword = query language for power users (replaces allowKeywords).' },
    { prop: '#actions', values: 'slot', default: '—', note: 'Right side: Export, New … Primary action last.' },
  ],
  useCases: [
    {
      title: 'Search a list',
      where: 'Requests, problems, assets: type a word, press Enter',
      today: tpl('<div style="width:340px"><FlotoSearchBar search-bar-placeholder="Search requests" module-name="request" only-keywords :allow-save-search="false" /></div>'),
      todayNote: 'A plain box with no search icon; search starts only after Enter.',
      suggested: () => h('div', { style: 'width:280px' }, [h(DsSearchField, { placeholder: 'Search requests', size: 'sm', shortcut: '/' })]),
      change: 'A search icon, results that update while typing, and "/" to jump to the box.',
      count: usesOf('FlotoSearchBar'),
    },
    {
      title: 'Filter by a field',
      where: 'Status is Open, Priority is High, Assignee is me',
      today: tpl('<div style="width:340px"><FlotoSearchBar search-bar-placeholder="Search requests" module-name="request" :allow-save-search="false" /></div>'),
      todayNote: 'Looks the same as plain search; fields are picked inside the box after clicking it.',
      suggested: mini({ filters: FILTERS }),
      change: 'Each applied filter is a chip you can remove, with "Add filter" and "Clear all" next to them.',
      count: usesOf('FlotoSearchBar') - used('FlotoSearchBar', 'onlyKeywords', ['true']),
    },
    {
      title: 'Save a search for later',
      where: 'My open requests, Overdue (team)',
      today: tpl('<div style="width:340px"><FlotoSearchBar search-bar-placeholder="Search requests" module-name="request" only-keywords :allow-save-search="true" /></div>'),
      todayNote: 'Saving is switched off on most screens (allowSaveSearch is false in 56 of 74).',
      suggested: mini({ view: 'My open requests', filters: FILTERS.slice(0, 1) }),
      change: 'Every list can save its filters as a view; the view name sits at the start of the bar.',
      count: used('FlotoSearchBar', 'allowSaveSearch', ['false', 'true']),
    },
    {
      title: 'Advanced search (query)',
      where: 'Power users: status in (Open) AND priority = High',
      today: tpl('<div style="width:340px"><FlotoSearchBar search-bar-placeholder="Search requests" module-name="request" only-keywords :allow-keywords="true" /></div>'),
      todayNote: 'Keyword search is switched on or off per screen (allowKeywords).',
      suggested: mini({ mode: 'keyword', query: 'status in ("Open") AND priority = "High"' }),
      change: 'One "keyword mode" switch in the same bar on every list.',
      count: used('FlotoSearchBar', 'allowKeywords', ['false', '(dynamic)']),
    },
    {
      title: 'Switch the saved view',
      where: 'All requests, My open requests, Overdue',
      from: ['FlotoSearchSelector'],
      today: tpl('<FlotoSearchSelector module-name="request" :available-searches="list" :persist-search="false" />', { list: REQUEST_SAVED_SEARCHES }),
      todayNote: 'A separate view dropdown, placed and styled by each page (plain text here, a bordered button on other pages).',
      suggested: mini({ view: 'All requests' }),
      change: 'The view selector is part of the filter bar, in the same place on every list.',
      count: usesOf('FlotoSearchSelector'),
    },
    {
      title: 'Pin a favourite view',
      where: 'Make a view the default when the list opens',
      from: ['FlotoSearchSelector'],
      today: tpl('<FlotoSearchSelector module-name="request" :available-searches="list" :persist-search="false" allow-pin trigger-class="dropdown-button" icon-name="filter" />', { list: REQUEST_SAVED_SEARCHES }),
      todayNote: 'Pin and delete buttons are shown or hidden per page (allowPin).',
      suggested: mini({ view: 'My open requests' }),
      change: 'Pinning becomes "favourite view" inside the same view selector, on every list.',
      count: used('FlotoSearchSelector', 'allowPin', ['true', 'false']),
    },
  ],
  sections: [
    {
      title: 'search field',
      items: [
        cell('empty · shortcut hint', search({ shortcut: '/' })),
        cell('with text · clear', search({ modelValue: 'vpn' })),
        cell('loading', search({ modelValue: 'vpn', loading: true })),
        cell('focus', search({ forceState: 'focus' })),
        cell('sm · in toolbars and menus', search({ size: 'sm', placeholder: 'Search' }, 220)),
      ],
    },
    {
      title: 'filter bar',
      hint: 'view selector · search · chips · add filter · actions',
      items: [
        cell('no filters', box(1060, () => h(DsFilterBar, { view: 'My open requests', searchPlaceholder: 'Search requests' }, { actions }))),
        cell('3 filters applied', box(1060, () => h(DsFilterBar, { view: 'My open requests', filters: FILTERS, search: 'vpn', searchPlaceholder: 'Search requests' }, { actions }))),
        cell('keyword mode', box(1060, () => h(DsFilterBar, { view: 'Custom', mode: 'keyword', query: 'status in ("Open","In progress") AND priority = "High" AND assignee = me()' }, { actions }))),
      ],
    },
    {
      title: 'menus',
      hint: 'drawn open for review',
      items: [
        cell('add filter', box(520, () => h('div', { style: 'padding-bottom:230px' }, [h(DsFilterBar, { filters: FILTERS.slice(0, 1), searchPlaceholder: 'Search requests' }, { addMenu: () => h(DsMenu, { items: ADD_MENU, width: 220 }) })]))),
        cell('saved views (was FlotoSearchSelector)', () => h(DsMenu, { items: VIEWS, width: 260 })),
      ],
    },
  ],
  guidance: {
    do: [
      'Use the same filter bar above every list, in the same order.',
      'Show every applied filter as a chip, including ones that come from a saved view.',
      'Keep search results live (debounced 300ms); show loading in the field.',
      'Let users save the current filters as a view; that replaces pinned searches.',
    ],
    dont: [
      'Don’t turn features on and off per screen with flags (allowSaveSearch, allowKeywords, persistCriteria); the bar behaves the same everywhere.',
      'Don’t hide applied filters inside a popover.',
      'Don’t build a separate search input for menus or pickers: use SearchField size sm.',
    ],
  },
  migration: [
    { from: '<FlotoSearchBar>', to: '<FilterBar>', count: usesOf('FlotoSearchBar') },
    { from: 'allowSaveSearch (false / true)', to: 'saved views always on', count: used('FlotoSearchBar', 'allowSaveSearch', ['false', 'true']) },
    { from: 'allowKeywords (false / dynamic)', to: 'mode="keyword" toggle', count: used('FlotoSearchBar', 'allowKeywords', ['false', '(dynamic)']) },
    { from: 'persistCriteria (true / false)', to: 'removed: filters persist per view', count: used('FlotoSearchBar', 'persistCriteria', ['true', 'false']) },
    { from: 'preventSupportedApi · excludeSearchParams · additionSearchParams', to: 'removed: filter config comes from the module', count: used('FlotoSearchBar', 'preventSupportedApi', ['true']) + used('FlotoSearchBar', 'excludeSearchParams', ['(dynamic)']) + used('FlotoSearchBar', 'additionSearchParams', ['(dynamic)']) },
    { from: '<FlotoSearchSelector>', to: 'view selector in <FilterBar>', count: usesOf('FlotoSearchSelector') },
    { from: 'allowPin · persistSearch', to: 'removed: favourite views', count: used('FlotoSearchSelector', 'allowPin', ['true', 'false']) },
  ],
}
