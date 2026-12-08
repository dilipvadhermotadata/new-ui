/**
 * Suggested: Menu. Replaces MDropdown, MMenu, MMenuItem, MSubMenu,
 * MMenuDivider and FlotoActionMenuWrapper.
 */
import { h, ref } from 'vue'
import DsMenu from '../DsMenu.vue'
import DsButton from '../DsButton.vue'
import DsIcon from '../DsIcon.vue'
import { used, usesOf, col, usesOfAll } from '../helpers'

// A product template rendered as-is (the real components, globally registered).
const tpl = (template) => {
  // `pop` mounts an open dropdown inside the element with ref="box" instead of <body>.
  const C = { template, setup() { const box = ref(null); return { box, pop: () => box.value || window.document.body } } }
  return () => h(C)
}
// Today's dropdown drawn open inside the cell (popup mounted next to the trigger, not in <body>).
const OPEN = ':open="true" :get-popup-container="pop"'
const ROW_MENU = `<MMenu class="action-menu" :selectable="false">
  <MMenuItem key="edit"><MIcon name="pencil" class="mr-2" />Edit</MMenuItem>
  <MMenuItem key="copy"><MIcon name="copy" class="mr-2" />Copy request</MMenuItem>
  <MMenuDivider />
  <MMenuItem key="delete" danger><MIcon name="trash-alt" class="mr-2" />Delete</MMenuItem>
</MMenu>`
const openDropdown = (inner, ht = 160) => tpl(`<div ref="box" style="position:relative;width:240px;height:${ht}px"><MDropdown ${OPEN} placement="bottomLeft">${inner}</MDropdown></div>`)
const ROW_TRIGGER = '<template #trigger><MButton variant="neutral-lightest" shape="circle" aria-label="More actions"><MIcon name="ellipsis-v" /></MButton></template>'
const dotsTrigger = () => h(DsButton, { variant: 'tertiary', size: 'sm', iconOnly: true, 'aria-label': 'More actions', forceState: 'active' }, () => h(DsIcon, { name: 'ellipsis-vertical' }))
const actionsTrigger = () => h('div', null, [h(DsButton, { variant: 'secondary' }, { default: () => 'Actions', trailing: () => h(DsIcon, { name: 'chevron-down' }) })])
const ROW_ITEMS = [
  { key: 'edit', label: 'Edit', icon: 'pencil' },
  { key: 'copy', label: 'Copy request', icon: 'copy' },
  { divider: true },
  { key: 'delete', label: 'Delete', icon: 'trash-2', tone: 'danger' },
]

const ACTIONS = [
  { key: 'edit', label: 'Edit', icon: 'pencil', shortcut: 'E' },
  { key: 'assign', label: 'Assign to me', icon: 'user-check' },
  { key: 'copy', label: 'Copy link', icon: 'link', shortcut: '⌘C' },
  { key: 'merge', label: 'Merge', icon: 'merge', disabled: true },
  { divider: true },
  { key: 'archive', label: 'Archive', icon: 'archive' },
  { key: 'delete', label: 'Delete', icon: 'trash-2', tone: 'danger' },
]
const GROUPED = [
  { group: 'Export as' },
  { key: 'csv', label: 'CSV', icon: 'file-text' },
  { key: 'pdf', label: 'PDF', icon: 'file-output' },
  { divider: true },
  { group: 'Share' },
  { key: 'mail', label: 'Email report', icon: 'mail', description: 'Send to a list of recipients' },
  { key: 'schedule', label: 'Schedule…', icon: 'calendar', description: 'Daily, weekly or monthly' },
]
const SIMPLE = [
  { key: 'a', label: 'Assign' },
  { key: 'b', label: 'Change status', active: true },
  { key: 'c', label: 'Change priority' },
]
const m = (items, width) => () => h(DsMenu, { items, width })
const withTrigger = (trigger, items) => () => col([trigger(), h(DsMenu, { items })], 4)

export default {
  id: 'Menu',
  group: 'Navigation',
  component: 'DsMenu',
  replaces: ['MDropdown', 'MMenu', 'MMenuItem', 'MSubMenu', 'MMenuDivider', 'FlotoActionMenuWrapper', 'FlotoScrollDropdown'],
  title: 'Menu',
  summary:
    'The action menu behind “⋯” and “Actions ▾”. One panel style (the product’s 4px radius and dropdown colours, shadow-card), 32px items with an optional icon, description and shortcut, groups, dividers, and a danger item that always sits last.',
  before: `6 components · ${usesOf('MDropdown') + usesOf('MMenu') + usesOf('MMenuItem') + usesOf('MSubMenu') + usesOf('MMenuDivider') + usesOf('FlotoActionMenuWrapper')} uses · 4 placements · click or hover trigger · selectable menus used as action lists · sub-menus`,
  after: '1 menu · item: icon · description · shortcut · danger · disabled · group · divider',
  api: [
    { prop: 'items', values: '[{ key, label, icon?, description?, shortcut?, tone?, disabled? } | { divider } | { group }]', default: '—', note: 'Data-driven, so every menu looks and behaves the same.' },
    { prop: '@select', values: '(key)', default: '—', note: 'Menu closes on select.' },
    { prop: 'trigger slot', values: 'Button', default: '—', note: 'tertiary iconOnly “⋯” in rows, secondary “Actions ▾” in headers. Opens on click only.' },
    { prop: 'placement', values: 'bottom-start · bottom-end', default: 'bottom-end', note: 'Flips automatically near the viewport edge.' },
    { prop: 'width', values: 'px', default: '200', note: 'Min width; grows with content up to 320.' },
  ],
  useCases: [
    {
      title: 'Row actions "⋯"',
      where: 'Edit, copy or delete a request from a list row',
      today: openDropdown(`${ROW_TRIGGER}<template #menu>${ROW_MENU}</template>`),
      todayNote: 'Dark "⋯" button; icons touch the labels and Delete is not marked red. Each screen builds the menu by hand.',
      suggested: () => col([dotsTrigger(), h(DsMenu, { items: ROW_ITEMS })], 4),
      change: 'Light "⋯" button, icons spaced from the labels, and Delete in red, always last after a divider.',
      count: usesOf('MDropdown'),
    },
    {
      title: '"Actions" menu in a header',
      where: 'Bulk actions on a list, page header actions',
      today: tpl(`<div ref="box" style="position:relative;width:240px;height:160px"><MDropdown ${OPEN} placement="bottomLeft" trigger-text="Actions" :options="[{ key: 'a', text: 'Assign to me' }, { key: 'm', text: 'Merge requests' }, { key: 'c', text: 'Close request' }]" /></div>`),
      todayNote: 'Filled dark "Actions" button with a plain text list.',
      suggested: () => col([actionsTrigger(), h(DsMenu, { items: [{ key: 'a', label: 'Assign to me' }, { key: 'm', label: 'Merge requests' }, { key: 'c', label: 'Close request' }] })], 4),
      change: 'Outlined "Actions ▾" button (it is not the main action) and the same menu panel as everywhere else.',
      count: usesOf('MDropdown') - used('MDropdown', 'options', ['(not set)']),
    },
    {
      title: 'How a menu opens',
      where: 'Every dropdown in the product',
      today: tpl('<MDropdown trigger-text="Actions" :options="[\'Assign\']" />'),
      todayNote: 'Most menus open when the mouse passes over them; a few need a click.',
      suggested: () => actionsTrigger(),
      change: 'Every menu opens on click only, so menus do not pop open by accident.',
      count: used('MDropdown', 'trigger', ['(not set)']),
    },
    {
      title: 'Where the menu appears',
      where: 'Menus near the right or bottom edge',
      today: tpl('<MDropdown trigger-text="Export" placement="bottomRight" :options="[\'CSV\']" />'),
      todayNote: 'Each screen sets its own position (bottomRight, bottomLeft, topLeft).',
      suggested: () => h(DsButton, { variant: 'secondary' }, { default: () => 'Export', trailing: () => h(DsIcon, { name: 'chevron-down' }) }),
      change: 'Menus line up under their button and flip on their own near the screen edge.',
      count: used('MDropdown', 'placement', ['bottomRight', 'bottomLeft', 'topLeft', '(dynamic)']),
    },
    {
      title: 'Action list with icons',
      where: 'Menu items with icons inside dropdowns',
      from: ['MMenu', 'MMenuItem', 'MMenuDivider'],
      today: tpl(`<div style="width:220px">${ROW_MENU}</div>`),
      todayNote: 'Tall items with no panel border; inside a dropdown the same menu looks different (Delete loses its red).',
      suggested: () => h(DsMenu, { items: ROW_ITEMS }),
      change: 'One panel everywhere: 32px items, border and shadow, Delete in red at the end.',
      count: usesOf('MMenu') + usesOf('MMenuItem'),
    },
    {
      title: 'Menu inside a menu',
      where: '"Export ›", "Move to group ›", chart type',
      from: ['MSubMenu', 'MMenu'],
      today: tpl('<div style="width:220px"><MMenu mode="inline" :selectable="false" :open-keys="[\'export\']"><MMenuItem key="edit">Edit</MMenuItem><MSubMenu key="export"><template #title>Export</template><MMenuItem key="csv">CSV</MMenuItem><MMenuItem key="pdf">PDF</MMenuItem></MSubMenu></MMenu></div>'),
      todayNote: 'A nested "Export" level the user has to open first.',
      suggested: () => h(DsMenu, { items: [{ key: 'edit', label: 'Edit', icon: 'pencil' }, { divider: true }, { group: 'Export as' }, { key: 'csv', label: 'CSV', icon: 'file-text' }, { key: 'pdf', label: 'PDF', icon: 'file-output' }] }),
      change: 'Nested menus become titled groups in one panel, so nothing hides behind a second level.',
      count: usesOf('MSubMenu'),
    },
    {
      title: 'Keyboard-friendly action menu',
      where: 'Asset and discovery "more actions" menus',
      from: ['FlotoActionMenuWrapper'],
      today: tpl(`<FlotoActionMenuWrapper><div ref="box" style="position:relative;width:240px;height:190px"><MDropdown ${OPEN} placement="bottomLeft">${ROW_TRIGGER}<template #menu>${ROW_MENU}</template></MDropdown></div></FlotoActionMenuWrapper>`),
      todayNote: 'The same dark "⋯" menu; a wrapper adds arrow-key support to these few menus only.',
      suggested: () => col([dotsTrigger(), h(DsMenu, { items: ROW_ITEMS })], 4),
      change: 'Arrow keys, Enter and Esc work in every menu, so the wrapper is no longer needed.',
      count: usesOf('FlotoActionMenuWrapper'),
    },
    {
      title: 'Long list that scrolls',
      where: 'Saved views, pickers with many options',
      from: ['FlotoScrollDropdown'],
      today: tpl('<FlotoScrollDropdown :options="[{ key: 1, text: \'My open incidents\' }]"><template #trigger><MButton variant="neutral-lightest" :shadow="false">My open incidents <MIcon name="chevron-down" class="ml-1" /></MButton></template></FlotoScrollDropdown>'),
      todayNote: 'A separate scrolling dropdown with a dark filled trigger and its own list style.',
      suggested: () => h(DsButton, { variant: 'secondary' }, { default: () => 'My open incidents', trailing: () => h(DsIcon, { name: 'chevron-down' }) }),
      change: 'An outlined trigger; the list opens in the same Menu as everywhere else, which scrolls when it is long.',
      count: usesOf('FlotoScrollDropdown'),
    },
  ],
  sections: [
    {
      title: 'item types',
      items: [
        { label: 'icons · shortcut · disabled · danger', render: m(ACTIONS) },
        { label: 'groups · descriptions', render: m(GROUPED, 240) },
        { label: 'text only · active (keyboard)', render: m(SIMPLE, 180) },
      ],
    },
    {
      title: 'with trigger',
      hint: 'the trigger is always a Button',
      items: [
        { label: 'row action: tertiary icon “⋯”', render: withTrigger(() => h(DsButton, { variant: 'tertiary', size: 'sm', iconOnly: true, 'aria-label': 'More actions', forceState: 'active' }, () => h(DsIcon, { name: 'ellipsis-vertical' })), ACTIONS.slice(0, 3)) },
        { label: 'header: secondary “Actions ▾”', render: withTrigger(() => h(DsButton, { variant: 'secondary' }, { default: () => 'Actions', trailing: () => h(DsIcon, { name: 'chevron-down' }) }), SIMPLE) },
      ],
    },
  ],
  guidance: {
    do: [
      'Order items by frequency; put destructive items last, after a divider.',
      'Use the same icon per action everywhere (see Icon).',
      'Open on click, close on select, Esc or outside click; return focus to the trigger.',
    ],
    dont: [
      'Don’t open action menus on hover.',
      'Don’t use sub-menus more than one level deep; prefer a dialog for complex choices.',
      'Don’t use a menu for choosing a value in a form; use Select.',
    ],
  },
  migration: [
    { from: '<MDropdown> + <MMenu> + <MMenuItem> markup', to: '<Menu :items> with a Button trigger', count: usesOf('MDropdown') + usesOf('MMenu') + usesOf('MMenuItem') },
    { from: 'trigger="click" / hover (default)', to: 'click only', count: used('MDropdown', 'trigger', ['click', '(not set)']) },
    { from: 'placement bottomRight · bottomLeft · topLeft', to: 'bottom-end / bottom-start (auto flip)', count: used('MDropdown', 'placement', ['bottomRight', 'bottomLeft', 'topLeft']) },
    { from: '<MSubMenu> · <MMenuDivider>', to: '{ group } / { divider } items', count: usesOf('MSubMenu') + usesOf('MMenuDivider') },
    { from: '<FlotoActionMenuWrapper>', to: '<Menu> (same panel)', count: usesOf('FlotoActionMenuWrapper') },
    { from: '<FlotoScrollDropdown> (long scrolling option menu)', to: '<Menu> (max height + scroll built in)', count: usesOf('FlotoScrollDropdown') },
  ],
}
