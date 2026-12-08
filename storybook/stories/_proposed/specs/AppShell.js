/**
 * Suggested: App shell. The frame every page sits in. Replaces MLayout,
 * MLayoutContent, MLayoutSider, MAffix and FlotoNavList.
 */
import { h } from 'vue'
import DsAppShell from '../DsAppShell.vue'
import DsPageHeader from '../DsPageHeader.vue'
import DsFilterBar from '../DsFilterBar.vue'
import DsButton from '../DsButton.vue'
import DsIcon from '../DsIcon.vue'
import DsSkeleton from '../DsSkeleton.vue'
import DsMenu from '../DsMenu.vue'
import { used, usesOf, usesOfAll, cell } from '../helpers'

// A product template rendered as-is (the real components, globally registered).
const tpl = (template, data = {}) => { const C = { template, setup: () => data }; return () => h(C) }
// Whole-page frames are drawn at a smaller scale so they fit the use-case cell.
const scaled = (w, zoom, render) => () => h('div', { style: `width:${w}px;zoom:${zoom}` }, [render()])
const GROUP_ROWS = '<div v-for="n in [\'Service desk\', \'Network team\', \'Database team\']" :key="n" class="sb-frame mb-2" style="padding:8px 12px">{{ n }}</div>'
const miniShell = (props = {}, slots = {}) => scaled(1000, 0.36, () => h(DsAppShell, { nav: NAV, height: 380, ...props }, { header, default: page, ...slots }))
const adminHeader = () => h(DsPageHeader, { title: 'Technician groups', breadcrumb: [{ label: 'Admin' }, { label: 'Users' }], divider: false }, { actions: () => h(DsButton, { variant: 'primary' }, () => 'Add group') })

const REPLACES = ['AdminPage', 'MLayout', 'MLayoutContent', 'MLayoutSider', 'MAffix', 'FlotoNavList']

const NAV = [
  { group: 'Service desk', items: [
    { icon: 'lucide-ticket', label: 'Requests', active: true, count: 128 },
    { icon: 'exclamation-triangle', label: 'Problems', count: 6 },
    { icon: 'sync', label: 'Changes', count: 14 },
    { icon: 'list-checks', label: 'Tasks' },
  ] },
  { group: 'Assets', items: [
    { icon: 'monitor', label: 'Hardware' },
    { icon: 'package', label: 'Software' },
  ] },
  { group: 'Insights', items: [
    { icon: 'chart-bar', label: 'Reports' },
    { icon: 'lightbulb', label: 'Knowledge' },
  ] },
]

const header = () =>
  h(DsPageHeader, { title: 'Requests', breadcrumb: [{ label: 'Service desk' }, { label: 'Requests' }], divider: false }, {
    actions: () => h(DsButton, { variant: 'primary' }, { default: () => 'New request', leading: () => h(DsIcon, { name: 'plus' }) }),
  })
const page = () => h(DsSkeleton, { preset: 'table', rows: 5 })
const toolbar = () => h(DsFilterBar, { view: 'My open requests', filters: [{ field: 'Status', value: 'Open' }], searchPlaceholder: 'Search requests' })
const shell = (props = {}, slots = {}) => () => h('div', { style: 'width:1060px' }, [h(DsAppShell, { nav: NAV, ...props }, { header, default: page, ...slots })])

export default {
  id: 'AppShell',
  group: 'Layout',
  component: 'DsAppShell',
  replaces: REPLACES,
  title: 'App shell',
  summary:
    'One frame for every page: a 48px top bar with global search, a left navigation (224px, or a 56px icon rail when collapsed), and a scrolling content area with an optional sticky toolbar. Pages only fill the content slot, so every module has the same structure, spacing and scroll behaviour.',
  before: `MLayout / MLayoutContent / MLayoutSider (${usesOfAll(['MLayout', 'MLayoutContent', 'MLayoutSider'])} uses), MAffix for sticky bars (${usesOf('MAffix')} uses, offsetTop 0 or custom containers), FlotoNavList (${usesOf('FlotoNavList')}), plus per-module headers and scroll wrappers`,
  after: '1 shell · top bar 48px · nav 224px / 56px rail · sticky toolbar slot · content padding 24px',
  api: [
    { prop: 'nav', values: '[{ group?, items: [{ icon, label, active?, count? }] }]', default: '[]', note: 'Max 2 levels. Active item: brand subtle background + brand text.' },
    { prop: 'collapsed', values: 'boolean', default: 'false', note: 'Icon rail; labels become tooltips. Remembered per user.' },
    { prop: '#toolbar', values: 'slot', default: '—', note: 'Sticky under the page header (FilterBar, bulk actions). Replaces MAffix.' },
    { prop: '#header', values: 'slot', default: '—', note: 'PageHeader; scrolls away under the sticky toolbar.' },
    { prop: 'default slot', values: 'slot', default: '—', note: 'Page content. Padding 24px sides.' },
  ],
  useCases: [
    {
      title: 'Admin settings page',
      where: 'Technician groups, SLA policies, email settings',
      today: scaled(760, 0.47, tpl(`<div style="height:300px;display:flex;flex-direction:column"><AdminPage><template #header-content><div class="flex items-center justify-between px-4 pt-4"><h4 class="mb-1">Technician groups</h4><MButton>Add group</MButton></div></template><div class="px-4 w-full">${GROUP_ROWS}</div></AdminPage></div>`)),
      todayNote: 'Admin pages have their own frame and header; the breadcrumb and back link are switched off (the settings do nothing today).',
      suggested: miniShell({}, { header: adminHeader }),
      change: 'Admin pages sit in the same frame as every other page, with a breadcrumb in the page header.',
      count: usesOf('AdminPage'),
    },
    {
      title: 'Page whose list scrolls by itself',
      where: 'Admin lists with their own scrolling table',
      today: scaled(760, 0.47, tpl(`<div style="height:300px;display:flex;flex-direction:column"><AdminPage remove-scroll><template #header-content><div class="px-4 pt-4"><h4>Business hours</h4></div></template><div class="px-4 w-full">${GROUP_ROWS}</div></AdminPage></div>`)),
      todayNote: 'Each page decides who scrolls (removeScroll is set on 85 of 105 pages).',
      suggested: miniShell({}, { header: () => h(DsPageHeader, { title: 'Business hours', divider: false }) }),
      change: 'The content area always scrolls; pages never add their own scroll containers.',
      count: used('AdminPage', 'removeScroll', ['true']),
    },
    {
      title: 'Toolbar that stays visible',
      where: 'Work log toolbar, bulk actions while scrolling',
      from: ['MAffix'],
      today: tpl('<div style="width:340px;height:150px;overflow:auto;border:1px solid var(--border-color);border-radius:6px;background:var(--page-background-color)"><div style="padding:8px 12px;font-weight:600">INC-1042 · VPN disconnects</div><MAffix :offset-top="0"><div style="padding:6px 12px;background:var(--neutral-lightest);display:flex;gap:6px"><MButton size="small">Add work log</MButton></div></MAffix><div v-for="n in 6" :key="n" style="padding:6px 12px;border-top:1px solid var(--border-color);font-size:12px">Work log entry {{ n }}</div></div>'),
      todayNote: 'Each page pins its own toolbar with its own offset and scroll container.',
      suggested: miniShell({ height: 300 }, { toolbar: () => h(DsFilterBar, { view: 'My open requests', searchPlaceholder: 'Search requests' }) }),
      change: 'One sticky toolbar place under the page header, the same on every page.',
      count: usesOf('MAffix'),
    },
    {
      title: 'Frame of the app',
      where: 'Top bar, left navigation, page content',
      from: ['MLayout', 'MLayoutContent', 'MLayoutSider'],
      today: scaled(900, 0.4, tpl('<MLayout style="height:360px"><MLayoutHeader style="flex:0 0 52px;flex-direction:row;align-items:center;padding:0 16px;background:var(--page-background-color);border-bottom:1px solid var(--border-color)"><b>ServiceOps</b></MLayoutHeader><MLayout style="flex-direction:row"><MLayoutSider :width="200" style="background:var(--page-background-color);border-right:1px solid var(--border-color)"><MMenu :selected-keys="[\'r\']"><MMenuItem key="r">Requests</MMenuItem><MMenuItem key="p">Problems</MMenuItem><MMenuItem key="c">Changes</MMenuItem></MMenu></MLayoutSider><MLayoutContent style="padding:24px">Requests list</MLayoutContent></MLayout></MLayout>')),
      todayNote: 'The frame is put together from layout pieces; header and menu styling are set by hand.',
      suggested: miniShell(),
      change: 'One ready-made frame: 48px top bar with global search, grouped navigation with counts, 24px content padding.',
      count: usesOfAll(['MLayout', 'MLayoutContent', 'MLayoutSider']),
    },
    {
      title: 'Collapsed navigation',
      where: 'More room for wide lists and boards',
      from: ['MLayoutSider', 'MLayout'],
      today: scaled(900, 0.4, tpl('<MLayout style="height:360px;flex-direction:row"><MLayoutSider collapsed :collapsed-width="64" style="background:var(--page-background-color);border-right:1px solid var(--border-color)"><MMenu :selected-keys="[\'r\']" :inline-collapsed="true"><MMenuItem key="r"><template #icon><MIcon name="lucide-ticket" /></template>Requests</MMenuItem><MMenuItem key="p"><template #icon><MIcon name="exclamation-triangle" /></template>Problems</MMenuItem></MMenu></MLayoutSider><MLayoutContent style="padding:24px">Requests list</MLayoutContent></MLayout>')),
      todayNote: 'Collapse width and behaviour are set where the layout is built.',
      suggested: miniShell({ collapsed: true }),
      change: 'A 56px icon rail with tooltips, remembered per user.',
      count: usesOf('MLayoutSider'),
    },
    {
      title: 'Grouped list in a side panel',
      where: 'Groups with counts that open and close',
      from: ['FlotoNavList'],
      today: tpl('<div style="width:260px;height:180px;display:flex;flex-direction:column"><FlotoNavList :groups="groups" item-key="id"><template #row="{ item }">{{ item.name }}</template></FlotoNavList></div>', { groups: [{ key: 'h', name: 'Hardware', count: 2, items: [{ id: 1, name: 'Laptops' }, { id: 2, name: 'Printers' }] }, { key: 's', name: 'Software', count: 1, items: [{ id: 3, name: 'Licences' }] }] }),
      todayNote: 'A custom list with its own open/close groups and count chips.',
      suggested: () => h(DsMenu, { width: 220, items: [{ group: 'Hardware' }, { key: 'l', label: 'Laptops', active: true }, { key: 'p', label: 'Printers' }, { group: 'Software' }, { key: 's', label: 'Licences' }] }),
      change: 'Titled groups in the same list style as the app navigation and menus; no separate list component.',
      count: usesOf('FlotoNavList'),
    },
  ],
  sections: [
    {
      title: 'expanded',
      hint: 'top bar · grouped navigation with counts · page header · content',
      items: [cell('default', shell())],
    },
    {
      title: 'collapsed',
      items: [cell('56px icon rail', shell({ collapsed: true }))],
    },
    {
      title: 'sticky toolbar',
      hint: 'the toolbar stays while the content scrolls (was MAffix)',
      items: [cell('with #toolbar', shell({ height: 400 }, { toolbar }))],
    },
  ],
  guidance: {
    do: [
      'Put every page inside the shell; pages render only their content.',
      'Use a PageHeader as the first element of the content.',
      'Use the #toolbar slot for anything that must stay visible while scrolling.',
      'Keep navigation labels to one or two words; use counts only for work queues.',
    ],
    dont: [
      'Don’t build module-specific sidebars or headers.',
      'Don’t use MAffix with custom offsets per page.',
      'Don’t nest scroll containers inside the content; the content area scrolls.',
    ],
  },
  migration: [
    { from: '<AdminPage> (admin screen layout: fixed view + header slot)', to: '<AppShell> content area + <PageHeader>', count: usesOf('AdminPage') },
    { from: '<MLayout> · <MLayoutContent> · <MLayoutSider>', to: '<AppShell> (one per app)', count: usesOfAll(['MLayout', 'MLayoutContent', 'MLayoutSider']) },
    { from: '<MAffix :offset-top="0"> and custom containers', to: '#toolbar slot (sticky)', count: usesOf('MAffix') },
    { from: '<MAffix> with getAffixContainer', to: 'sticky DataTable header / Drawer footer', count: used('MAffix', 'getAffixContainer', ['(dynamic)']) },
    { from: '<FlotoNavList>', to: 'AppShell nav or Tabs (vertical)', count: usesOf('FlotoNavList') },
  ],
}
