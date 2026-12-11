/**
 * Suggested: Tabs. Replaces MTab, MTabPane and FlotoModuleTabs.
 */
import { h } from 'vue'
import DsTabs from '../DsTabs.vue'
import DsSegmented from '../DsSegmented.vue'
import { used, usesOf } from '../helpers'

// A product template rendered as-is (the real components, globally registered).
const tpl = (template) => { const C = { template }; return () => h(C) }
const w = (px, render) => () => h('div', { style: `width:${px}px;max-width:100%` }, [render()])

const TICKET = [
  { key: 'details', label: 'Details' },
  { key: 'conversation', label: 'Conversation', count: 12 },
  { key: 'tasks', label: 'Tasks', count: 3 },
  { key: 'approvals', label: 'Approvals' },
  { key: 'audit', label: 'Audit trail', disabled: true },
]
const RECORD = [
  { key: 'conversation', label: 'Conversation', count: 16 },
  { key: 'tasks', label: 'Tasks', count: 3 },
  { key: 'approvals', label: 'Approvals', count: 2 },
  { key: 'relations', label: 'Relations' },
  { key: 'audit', label: 'Audit Trails' },
  { key: 'resolution', label: 'Resolution' },
]
const ICONED = [
  { key: 'list', label: 'List', icon: 'list' },
  { key: 'board', label: 'Board', icon: 'layout-grid' },
  { key: 'calendar', label: 'Calendar', icon: 'calendar' },
]
const SETTINGS = [
  { key: 'general', label: 'General', icon: 'settings' },
  { key: 'users', label: 'Users', icon: 'users' },
  { key: 'sla', label: 'SLA policies', icon: 'clock' },
  { key: 'email', label: 'Email', icon: 'mail' },
  { key: 'security', label: 'Security', icon: 'shield', disabled: true },
]
const MANY = ['Request', 'Problem', 'Change', 'Release', 'Asset', 'Contract', 'Purchase', 'Project', 'Knowledge', 'Service catalog', 'Reports'].map((l) => ({ key: l, label: l }))
const t = (props, w = 520) => () => h('div', { style: `width:${w}px` }, [h(DsTabs, props)])

export default {
  id: 'Tabs',
  group: 'Navigation',
  component: 'DsTabs',
  replaces: ['MTab', 'MTabPane', 'FlotoModuleTabs'],
  title: 'Tabs',
  summary:
    'Switch between views of the same object. Line tabs for page sections, contained tabs for switching a view inside a card, vertical tabs for settings. Two sizes, counts and icons built in, arrow-key navigation. Same look as the product’s line tabs today (height, text, primary ink bar, hover fill).',
  before: `${usesOf('MTab') + usesOf('MTabPane') + usesOf('FlotoModuleTabs')} uses · 3 components · type card · position left/top · tabPosition · tabBarGutter · size small`,
  after: '2 variants · 2 sizes · horizontal / vertical · count · icon',
  api: [
    { prop: 'items', values: '[{ key, label, icon?, count?, disabled? }]', default: '—', note: 'Or <Tab> children.' },
    { prop: 'v-model', values: 'key', default: 'first item', note: 'Sync with the URL (?tab=) on pages.' },
    { prop: 'variant', values: 'line · contained', default: 'line', note: 'line under page headers. contained to switch views inside a card or toolbar (List / Board).' },
    { prop: 'size', values: 'sm 34 · md 48', default: 'md', note: 'sm inside cards, drawers and side panels.' },
    { prop: 'orientation', values: 'horizontal · vertical', default: 'horizontal', note: 'vertical for settings navigation (old position="left").' },
  ],
  useCases: [
    {
      title: 'Sections of a record',
      where: 'Request details: Details, Work log, Approvals',
      today: tpl('<div style="width:340px"><MTab active-key="w"><MTabPane key="d" tab="Details" /><MTabPane key="w" tab="Work log" /><MTabPane key="a" tab="Approvals" /></MTab></div>'),
      todayNote: 'Line tabs; the active tab is underlined and sits on a white box.',
      suggested: w(340, () => h(DsTabs, { items: [{ key: 'd', label: 'Details' }, { key: 'w', label: 'Work log' }, { key: 'a', label: 'Approvals' }], modelValue: 'w' })),
      change: 'Same line tabs, same height, text and ink bar as today, without the white box behind the active tab; arrow keys move between tabs.',
      count: used('MTab', 'size', ['(not set)']),
    },
    {
      title: 'Small tabs in a panel',
      where: 'Drawers, side panels, cards',
      today: tpl('<div style="width:340px"><MTab size="small" active-key="d"><MTabPane key="d" tab="Details" /><MTabPane key="h" tab="History" /><MTabPane key="r" tab="Relations" /></MTab></div>'),
      todayNote: 'size="small" looks almost the same as the normal size.',
      suggested: w(340, () => h(DsTabs, { size: 'sm', items: [{ key: 'd', label: 'Details' }, { key: 'h', label: 'History' }, { key: 'r', label: 'Relations' }], modelValue: 'd' })),
      change: 'One small size, 34px high, named "sm" like every other component.',
      count: used('MTab', 'size', ['small']),
    },
    {
      title: 'Settings navigation',
      where: 'Admin and profile pages with a list of sections on the left',
      today: tpl('<div style="width:340px"><MTab position="left" active-key="u"><MTabPane key="g" tab="General" /><MTabPane key="u" tab="Users" /><MTabPane key="s" tab="SLA policies" /></MTab></div>'),
      todayNote: 'Dark filled block with blue text for the active section; two settings do the same thing (position, tabPosition).',
      suggested: () => h(DsTabs, { orientation: 'vertical', items: [{ key: 'g', label: 'General' }, { key: 'u', label: 'Users' }, { key: 's', label: 'SLA policies' }], modelValue: 'u' }),
      change: 'A light grey highlight with a dark marker, and one setting (orientation="vertical").',
      count: used('MTab', 'position', ['left']) + used('MTab', 'tabPosition', ['left']),
    },
    {
      title: 'Tab with a count',
      where: 'Conversation 12, Tasks 3',
      today: tpl('<div style="width:340px"><MTab active-key="c"><MTabPane key="d" tab="Details" /><MTabPane key="c" tab="Conversation (12)" /><MTabPane key="t" tab="Tasks (3)" /></MTab></div>'),
      todayNote: 'Counts are typed into the label text by each screen.',
      suggested: w(340, () => h(DsTabs, { items: [{ key: 'd', label: 'Details' }, { key: 'c', label: 'Conversation', count: 12 }, { key: 't', label: 'Tasks', count: 3 }], modelValue: 'c' })),
      change: 'A built-in count badge, so counts look the same on every page.',
    },
    {
      title: 'Disabled tab',
      where: 'Sections that need extra rights',
      today: tpl('<div style="width:340px"><MTab active-key="p"><MTabPane key="p" tab="Profile" /><MTabPane key="r" tab="Preferences" /><MTabPane key="s" tab="Security" disabled /></MTab></div>'),
      todayNote: 'The disabled tab looks the same as the other inactive tabs.',
      suggested: w(340, () => h(DsTabs, { items: [{ key: 'p', label: 'Profile' }, { key: 'r', label: 'Preferences' }, { key: 's', label: 'Security', disabled: true }], modelValue: 'p' })),
      change: 'The disabled tab is clearly lighter, so users can tell it cannot be opened.',
      count: used('MTabPane', 'disabled', ['(dynamic)', 'true']),
    },
    {
      title: 'Switch the view inside a card',
      where: 'List / Board, Chart / Table',
      today: tpl('<div style="width:340px"><MTab type="card" active-key="l"><MTabPane key="l" tab="List" /><MTabPane key="b" tab="Board" /></MTab></div>'),
      todayNote: 'Card-style tabs (folder look).',
      suggested: () => h(DsTabs, { variant: 'contained', size: 'sm', items: [{ key: 'l', label: 'List', icon: 'list' }, { key: 'b', label: 'Board', icon: 'layout-grid' }], modelValue: 'l' }),
      change: 'A compact segmented switch instead of folder tabs.',
      count: used('MTab', 'type', ['card']),
    },
    {
      title: 'Switch between modules',
      where: 'Admin pages per module: Request, Problem, Change …',
      from: ['FlotoModuleTabs'],
      today: tpl('<div style="width:360px"><FlotoModuleTabs model-value="request" :available-modules="[\'request\', \'problem\', \'change\', \'asset\']" /></div>'),
      todayNote: 'A separate tab component just for module names, with the white box behind the active tab.',
      suggested: w(360, () => h(DsTabs, { items: ['Request', 'Problem', 'Change', 'Asset'].map((l) => ({ key: l, label: l })), modelValue: 'Request' })),
      change: 'The same Tabs as every other page, fed with the licensed modules.',
      count: usesOf('FlotoModuleTabs'),
    },
    {
      title: 'Modules as a side list',
      where: 'Pages that list modules on the left',
      from: ['FlotoModuleTabs'],
      today: tpl('<div style="width:360px;height:150px"><FlotoModuleTabs model-value="problem" position="left" :available-modules="[\'request\', \'problem\', \'change\']" /></div>'),
      todayNote: 'Dark filled block with blue text for the active module.',
      suggested: () => h(DsTabs, { orientation: 'vertical', items: ['Request', 'Problem', 'Change'].map((l) => ({ key: l, label: l })), modelValue: 'Problem' }),
      change: 'Vertical Tabs with a light highlight, the same as on settings pages.',
      count: used('FlotoModuleTabs', 'position', ['left']),
    },
  ],
  sections: [
    {
      title: 'record tabs with counts',
      hint: 'approved prototype: 48px, ink underline, square neutral count that does not change when active; sub-filter row underneath',
      items: [
        {
          label: 'ticket detail: tabs + sub-filter',
          render: () => h('div', { style: 'width:640px;max-width:100%' }, [
            h(DsTabs, { items: RECORD, modelValue: 'conversation' }),
            h('div', { style: 'padding-top:12px' }, [h(DsSegmented, { appearance: 'subtle', options: [{ value: 'all', label: 'All Activities' }, { value: 'tech', label: 'Technician' }, { value: 'req', label: 'Requester' }], modelValue: 'all' })]),
          ]),
        },
      ],
    },
    {
      title: 'variant',
      items: [
        { label: 'line', render: t({ items: TICKET, modelValue: 'conversation' }) },
        { label: 'contained', render: t({ items: ICONED, variant: 'contained', modelValue: 'list' }, 320) },
      ],
    },
    {
      title: 'size',
      items: [
        { label: 'md · 48px', render: t({ items: TICKET.slice(0, 3) }, 360) },
        { label: 'sm · 34px', render: t({ items: TICKET.slice(0, 3), size: 'sm' }, 360) },
        { label: 'contained · sm', render: t({ items: ICONED, variant: 'contained', size: 'sm' }, 320) },
      ],
    },
    {
      title: 'states',
      hint: 'active · hover · focus · disabled',
      items: [
        { label: 'hover on “Tasks”', render: t({ items: TICKET, forceState: { key: 'tasks', state: 'hover' } }) },
        { label: 'focus on “Tasks”', render: t({ items: TICKET, forceState: { key: 'tasks', state: 'focus' } }) },
      ],
    },
    {
      title: 'vertical · overflow',
      items: [
        { label: 'vertical (settings)', render: () => h(DsTabs, { items: SETTINGS, orientation: 'vertical', modelValue: 'sla' }) },
        { label: 'overflow scrolls (11 modules in 520px)', render: t({ items: MANY, size: 'sm' }) },
      ],
    },
  ],
  guidance: {
    do: [
      'Keep labels to one or two words.',
      'Show counts for lists inside tabs (Conversation 12).',
      'Keep the active tab in the URL so reload and back work.',
    ],
    dont: [
      'Don’t use tabs for steps in a flow; use a stepper.',
      'Don’t nest line tabs inside line tabs; use contained for the inner level.',
      'Don’t hide errors in an inactive tab without a marker.',
    ],
  },
  migration: [
    { from: 'MTab default', to: '<Tabs> (line, md)', count: used('MTab', 'size', ['(not set)']) },
    { from: 'size="small"', to: 'size="sm"', count: used('MTab', 'size', ['small']) },
    { from: 'position="left" · tabPosition="left"', to: 'orientation="vertical"', count: used('MTab', 'position', ['left']) + used('MTab', 'tabPosition', ['left']) },
    { from: 'type="card" · tabBarGutter', to: 'variant="contained" · removed', count: used('MTab', 'type', ['card']) + used('MTab', 'tabBarGutter', ['4']) },
    { from: '<MTabPane :tab>', to: 'items[] / <Tab>', count: usesOf('MTabPane') },
    { from: '<FlotoModuleTabs>', to: '<Tabs :items="modules">', count: usesOf('FlotoModuleTabs') },
  ],
}
