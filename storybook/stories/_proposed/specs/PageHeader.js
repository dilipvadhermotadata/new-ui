/**
 * Suggested: Page header. Replaces FlotoPageHeader and MLayoutHeader.
 */
import { h } from 'vue'
import DsPageHeader from '../DsPageHeader.vue'
import DsButton from '../DsButton.vue'
import DsBadge from '../DsBadge.vue'
import DsIcon from '../DsIcon.vue'
import DsTabs from '../DsTabs.vue'
import { used, usesOf } from '../helpers'

// A product template rendered as-is (the real components, globally registered).
const tpl = (template) => { const C = { template }; return () => h(C) }
const box = (render) => () => h('div', { style: 'width:360px;max-width:100%;border:1px solid var(--border-color);border-radius:6px;overflow:hidden;background:var(--page-background-color)' }, [render()])

const frame = (child) => () => h('div', { style: 'width:880px;border:1px dashed var(--border-color);border-radius:8px;overflow:hidden' }, [child()])
const actions = () => [
  h(DsButton, { variant: 'secondary' }, () => 'Export'),
  h(DsButton, { variant: 'primary' }, { default: () => 'New request', leading: () => h(DsIcon, { name: 'plus' }) }),
]

export default {
  id: 'PageHeader',
  group: 'Navigation',
  component: 'DsPageHeader',
  replaces: ['FlotoPageHeader', 'MLayoutHeader'],
  title: 'Page header',
  summary:
    'The top of every list and detail page: where am I (breadcrumb or back), what is this (title, status), what can I do (one primary action). Optional tabs sit directly under it.',
  before: `${usesOf('FlotoPageHeader') + usesOf('MLayoutHeader')} uses · useDivider on/off · usePadding on/off/unset · title, back link and actions laid out per page`,
  after: '1 layout · breadcrumb or back · meta · actions · tabs',
  api: [
    { prop: 'title', values: 'string', default: '—', note: '20px semibold, one line, truncates.' },
    { prop: 'breadcrumb', values: '[{ label, href }]', default: '—', note: 'For pages deeper than one level (Admin › SLA › Edit).' },
    { prop: 'back', values: 'href', default: '—', note: 'For detail views opened from a list. Use breadcrumb or back, not both.' },
    { prop: 'description', values: 'string', default: '—', note: 'One line under the title.' },
    { prop: '#meta · #actions · #tabs', values: 'slots', default: '—', note: 'meta: status badges after the title. actions: max one primary. tabs: line tabs, replaces the divider.' },
    { prop: 'divider', values: 'boolean', default: 'true', note: 'Padding is fixed (16 / 24px), so no usePadding.' },
  ],
  useCases: [
    {
      title: 'List page',
      where: 'Requests, Incidents, Assets: title and the main action',
      today: tpl('<div style="width:360px;background:var(--page-background-color)"><FlotoPageHeader title="Incidents" use-divider><template #after-title><MButton>Create</MButton></template></FlotoPageHeader></div>'),
      todayNote: 'Title, actions on the right, divider below (turned on per page).',
      suggested: box(() => h(DsPageHeader, { title: 'Incidents', description: '128 open' }, { actions: () => h(DsButton, { variant: 'primary' }, () => 'Create') })),
      change: 'A bolder 20px title, fixed spacing, an optional one-line description, and the divider on by default.',
      count: used('FlotoPageHeader', 'useDivider', ['true']),
    },
    {
      title: 'Detail page with a back link',
      where: 'A request opened from the list',
      today: tpl('<div style="width:360px;background:var(--page-background-color)"><FlotoPageHeader back-link="/tickets" title="VPN not connecting" use-divider><template #resource-name><span class="text-neutral-light mr-2 font-normal">INC-1042</span></template></FlotoPageHeader></div>'),
      todayNote: 'Back arrow, ID and title; status tags are added by each page in its own way.',
      suggested: box(() => h(DsPageHeader, { title: 'INC-1042 · VPN not connecting', back: '#' }, { meta: () => h(DsBadge, { tone: 'info', label: 'In progress' }) })),
      change: 'Back link, title and status in fixed places on every detail page; long titles end in … instead of wrapping.',
      count: used('FlotoPageHeader', 'backLink', ['(dynamic)']),
    },
    {
      title: 'Header without side padding',
      where: 'Headers inside drawers and panels',
      today: tpl('<div style="width:360px;background:var(--page-background-color)"><FlotoPageHeader title="Edit workflow" :use-padding="false" /></div>'),
      todayNote: 'Padding is switched on or off per page (usePadding true / false / not set), so titles do not line up.',
      suggested: box(() => h(DsPageHeader, { title: 'Edit workflow', divider: false })),
      change: 'One fixed padding, so titles line up on every page and panel.',
      count: used('FlotoPageHeader', 'usePadding', ['true', 'false']),
    },
    {
      title: 'Header with tabs',
      where: 'Detail pages with Details, Conversation, Tasks',
      today: tpl('<div style="width:360px;background:var(--page-background-color)"><FlotoPageHeader title="REQ-1042" /><MTab size="small" active-key="d"><MTabPane key="d" tab="Details" /><MTabPane key="c" tab="Conversation" /></MTab></div>'),
      todayNote: 'Header and tabs are two separate pieces placed by each page.',
      suggested: box(() => h(DsPageHeader, { title: 'REQ-1042' }, { tabs: () => h(DsTabs, { size: 'sm', items: [{ key: 'd', label: 'Details' }, { key: 'c', label: 'Conversation' }] }) })),
      change: 'Tabs sit in the header itself and replace the divider.',
    },
  ],
  sections: [
    {
      title: 'list page',
      items: [{ label: 'title + description + actions', render: frame(() => h(DsPageHeader, { title: 'Requests', description: '128 open · 14 overdue' }, { actions })) }],
    },
    {
      title: 'detail page',
      items: [
        {
          label: 'back + meta + actions + tabs',
          render: frame(() =>
            h(DsPageHeader, { title: 'REQ-1042 · Laptop not booting after BIOS update', back: '#' }, {
              meta: () => [h(DsBadge, { tone: 'info', label: 'In progress' }), h(DsBadge, { tone: 'warning', appearance: 'outline', label: 'High' })],
              actions: () => [
                h(DsButton, { variant: 'tertiary', iconOnly: true, 'aria-label': 'More' }, () => h(DsIcon, { name: 'ellipsis-vertical' })),
                h(DsButton, { variant: 'secondary' }, () => 'Assign'),
                h(DsButton, { variant: 'primary' }, () => 'Resolve'),
              ],
              tabs: () => h(DsTabs, { items: [{ key: 'd', label: 'Details' }, { key: 'c', label: 'Conversation', count: 12 }, { key: 't', label: 'Tasks', count: 3 }, { key: 'a', label: 'Approvals' }] }),
            })
          ),
        },
      ],
    },
    {
      title: 'admin page',
      items: [
        {
          label: 'breadcrumb',
          render: frame(() =>
            h(DsPageHeader, { title: 'Edit SLA policy', breadcrumb: [{ label: 'Admin' }, { label: 'SLA policies' }] }, {
              actions: () => [h(DsButton, { variant: 'secondary' }, () => 'Cancel'), h(DsButton, { variant: 'primary' }, () => 'Save')],
            })
          ),
        },
      ],
    },
  ],
  guidance: {
    do: ['One primary action per header, on the far right.', 'Put object status in #meta next to the title.', 'Use tabs under the header for detail views.'],
    dont: ['Don’t build headers by hand with MRow/MCol.', 'Don’t show both breadcrumb and back.', 'Don’t put filters or search in the page header; they belong to the list toolbar.'],
  },
  migration: [
    { from: 'useDivider="true"', to: 'divider (default)', count: used('FlotoPageHeader', 'useDivider', ['true']) },
    { from: 'useDivider not set / false', to: ':divider="false" or #tabs', count: used('FlotoPageHeader', 'useDivider', ['(not set)', 'false', '(dynamic)']) },
    { from: 'backLink', to: 'back', count: used('FlotoPageHeader', 'backLink', ['(dynamic)']) },
    { from: 'usePadding true / false', to: 'removed (fixed padding)', count: used('FlotoPageHeader', 'usePadding', ['true', 'false']) },
    { from: '<MLayoutHeader>', to: '<PageHeader>', count: usesOf('MLayoutHeader') },
  ],
}
