/**
 * CODE SUGGESTED rules for the D components (DatePicker, Divider, Drawer, Dropdown)
 * and Empty States: the proposed design system (Ds* components, specs/<id>.js) with
 * one variant per use case. Same shape as RULES[id].code in rules.js.
 *
 * Only use cases the product uses today (usage counts from the product code).
 * Dropdown becomes the suggested Menu (specs/Menu.js) opened from a Button.
 */
import { h } from 'vue'
import { used, usesOf, col } from './helpers'
import { stage } from './specs/Dialog'
import DsButton from './DsButton.vue'
import DsDatePicker from './DsDatePicker.vue'
import DsDivider from './DsDivider.vue'
import DsDrawer from './DsDrawer.vue'
import DsEmptyState from './DsEmptyState.vue'
import DsFormField from './DsFormField.vue'
import DsIcon from './DsIcon.vue'
import DsMenu from './DsMenu.vue'

const w = (render, width = 280) => () => h('div', { style: `width:${width}px;max-width:100%` }, [render()])
const dp = (props, width = 240) => w(() => h(DsDatePicker, props), width)
const field = (label, props, extra = {}) => w(() => h(DsFormField, { label, ...extra }, () => h(DsDatePicker, props)), 260)

const between = (divider, width = 280) => () =>
  h('div', { style: `width:${width}px;font-size:13px` }, [h('div', null, 'Request details'), divider(), h('div', null, 'Activity')])

const ST = { w: 1000, ht: 420, scale: 0.4 } // fits the 'Looks like' column
const kv = (label, value) =>
  h('label', { style: 'display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:500' }, [
    label,
    h('span', { style: 'height:32px;display:flex;align-items:center;padding:0 10px;border:1px solid var(--border-color);border-radius:4px;font-weight:400' }, value),
  ])
const form = () => col([kv('Subject', 'Unable to access VPN from Pune office'), kv('Requester', 'Rahul Mehta'), kv('Priority', 'High')], 16)
const details = () =>
  h('dl', { style: 'display:grid;grid-template-columns:140px 1fr;row-gap:8px;margin:0;font-size:13px' }, [
    ['Requester', 'Rahul Mehta'], ['Status', 'In progress'], ['Priority', 'High'], ['Group', 'Network team'],
  ].flatMap(([k, v]) => [h('dt', { style: 'color:var(--neutral-regular)' }, k), h('dd', { style: 'margin:0' }, v)]))
const drawer = (size, title, body = details, buttons = ['Close', 'Resolve'], subtitle = 'Open · High') =>
  stage(() => h(DsDrawer, { size, title, subtitle, frame: ST.w }, {
    default: body,
    footer: () => [h(DsButton, { variant: 'secondary' }, () => buttons[0]), h(DsButton, { variant: 'primary' }, () => buttons[1])],
  }), ST)

const dots = () => h(DsButton, { variant: 'tertiary', size: 'sm', iconOnly: true, 'aria-label': 'More actions', forceState: 'active' }, () => h(DsIcon, { name: 'ellipsis-vertical' }))
const actions = (label) => () => h(DsButton, { variant: 'secondary' }, { default: () => label, trailing: () => h(DsIcon, { name: 'chevron-down' }) })
const menu = (trigger, items, align = 'flex-end') => () => col([h('div', { style: `display:flex;justify-content:${align}` }, [trigger()]), h(DsMenu, { items })], 4, 200)
const ROW = [
  { key: 'edit', label: 'Edit', icon: 'pencil' },
  { key: 'copy', label: 'Copy request', icon: 'copy' },
  { divider: true },
  { key: 'delete', label: 'Delete', icon: 'trash-2', tone: 'danger' },
]

const empty = (props, action, width = 320) => w(() => h(DsEmptyState, props, action ? { actions: () => action() } : {}), width)
const btn = (label, variant = 'secondary') => () => h(DsButton, { variant }, () => label)

export const CODE_D = {
  DatePicker: {
    component: '<DatePicker>',
    useCases: [
      {
        title: 'A date only',
        where: 'Review date, expiry date, date filters',
        use: dp({ mode: 'date', modelValue: '12 Dec 2026' }),
        code: '<DatePicker v-model="form.reviewDate" />',
        avoid: 'a time panel on a field that needs only a day',
        count: used('FlotoDatePicker', 'showTime', ['false']),
      },
      {
        title: 'A date and a time',
        where: 'Scheduled start, planned end, change window',
        use: dp({ mode: 'datetime', modelValue: '12 Dec 2026, 10:30' }, 260),
        code: '<DatePicker v-model="form.plannedStart" mode="datetime" />',
        avoid: 'show-time on, off or bound per screen',
        count: used('FlotoDatePicker', 'showTime', ['(not set)', 'true', '(dynamic)']),
      },
      {
        title: 'Only some dates allowed',
        where: 'End after start, no dates in the past',
        use: field('End date', { mode: 'date', modelValue: '01 Dec 2026', invalid: true }, { required: true, error: 'End date must be after 05 Dec 2026.' }),
        code: '<FormField label="End date" required :error="endError">\n  <DatePicker v-model="form.end" :invalid="!!endError" />\n</FormField>',
        avoid: 'an error that does not say the allowed range',
        count: used('FlotoDatePicker', 'minDate', ['(dynamic)']),
      },
      {
        title: 'An optional date',
        where: 'Dates the user may leave empty or empty again',
        use: dp({ mode: 'date', modelValue: '12 Dec 2026', clearable: true }),
        code: '<DatePicker v-model="form.followUp" clearable />',
        avoid: 'a clear icon on a required date',
      },
      {
        title: 'A date range',
        where: 'Report and dashboard filters',
        use: dp({ mode: 'range', modelValue: ['01 Dec 2026', '12 Dec 2026'] }, 300),
        code: '<DatePicker v-model="filters.period" mode="range" />',
        avoid: 'two separate pickers for From and To',
        count: usesOf('FlotoTimeRangePicker'),
      },
      {
        title: 'Not editable',
        where: 'Dates set by the system or locked after approval',
        use: dp({ mode: 'datetime', modelValue: '14 Dec 2026, 18:00', disabled: true }, 260),
        code: '<DatePicker :model-value="sla.dueBy" mode="datetime" disabled title="Set by the SLA" />',
        avoid: 'a disabled picker without a reason',
        count: used('FlotoDatePicker', 'disabled', ['(dynamic)', 'true']),
      },
    ],
    rules: [
      'One DatePicker for every date, date and time, range and time field: choose with mode. Do not add new pickers.',
      'mode="date" (the default) when a day is enough; mode="datetime" only when the time matters.',
      'Dates are shown in the user’s date format and time zone everywhere.',
      'Limits are set on the picker and said in the error: "End date must be after …".',
      'clearable only on optional dates.',
      'Report and dashboard filters use mode="range", never two pickers.',
      'A disabled date says why (title or help text). An SLA countdown sits next to the date as text or a Badge, not inside the picker.',
    ],
  },

  Divider: {
    component: '<Divider>',
    useCases: [
      {
        title: 'A line between sections',
        where: 'Forms, drawers, detail panels',
        use: between(() => h(DsDivider)),
        code: '<Divider />',
        avoid: 'margin classes, dashed, dark or light variants',
        count: usesOf('MDivider'),
      },
      {
        title: 'Tighter sections',
        where: 'Inside cards, menus and dense side panels',
        use: between(() => h(DsDivider, { spacing: 'sm' })),
        code: '<Divider spacing="sm" />',
        avoid: 'mt-0, my-1, !my-2 classes',
        count: 148,
      },
      {
        title: 'A line that names what follows',
        where: '"Yesterday" in activity, "Or" between options',
        use: between(() => h(DsDivider, { label: 'Yesterday' })),
        code: '<Divider :label="t(\'yesterday\')" />',
        avoid: 'long text on the line',
        count: 6,
      },
      {
        title: 'Between toolbar items',
        where: 'Groups of actions in one row',
        use: () => h('div', { style: 'display:flex;align-items:center;height:32px' }, [h(DsButton, { variant: 'tertiary', size: 'sm' }, () => 'Assign'), h(DsDivider, { orientation: 'vertical' }), h(DsButton, { variant: 'tertiary', size: 'sm' }, () => 'Close')]),
        code: '<Button variant="tertiary" size="sm">Assign</Button>\n<Divider orientation="vertical" />\n<Button variant="tertiary" size="sm">Close</Button>',
        avoid: 'a typed "|"',
        count: used('MDivider', 'type', ['vertical']),
      },
      {
        title: 'Dot between details',
        where: 'Ticket ID · requester · time',
        use: () => h('div', { style: 'font-size:12px;color:var(--neutral-regular)' }, ['REQ-1042', h(DsDivider, { dot: true }), 'Priya Sharma', h(DsDivider, { dot: true }), '2h ago']),
        code: 'REQ-1042 <Divider dot /> Priya Sharma <Divider dot /> 2h ago',
        avoid: 'FlotoDotSeparator; a typed "·" with spaces',
        count: usesOf('FlotoDotSeparator'),
      },
    ],
    rules: [
      'One line: 1px, one colour, solid. No dashed, dark or light variants.',
      'Space comes from spacing: md by default, sm in dense places, none when the parent already spaces it. Never margin classes.',
      'Use a divider only where groups would run together; prefer space and headings.',
      'Between toolbar items use orientation="vertical".',
      'Between inline details (ID · name · time) use dot.',
      'A label is one or two translated words that name what follows.',
    ],
  },

  Drawer: {
    component: '<Drawer>',
    useCases: [
      {
        title: 'Create or edit a record',
        where: 'New request, Add asset, Edit rule',
        use: drawer('sm', 'New request', form, ['Cancel', 'Create request'], ''),
        code: '<DrawerForm v-model:open="isOpen" title="New request" size="sm" @submit="create">\n  …fields…\n</DrawerForm>',
        avoid: 'a % width; the main action left of Cancel',
        count: usesOf('FlotoDrawerForm'),
      },
      {
        title: 'Most drawers',
        where: 'View or edit a record, tasks, approvals',
        use: drawer('md', 'INC-1042 · Unable to access VPN'),
        code: '<Drawer v-model:open="isOpen" title="INC-1042 · Unable to access VPN" subtitle="Open · High">\n  …\n  <template #footer><Button variant="secondary">Close</Button><Button>Resolve</Button></template>\n</Drawer>',
        avoid: '50%, 55%, 60%, 65% … for the same kind of content',
        count: usesOf('FlotoDrawer'),
      },
      {
        title: 'A record with tabs or a table',
        where: 'Knowledge reviews, asset details, audit trail',
        use: drawer('lg', 'KB-118 · Reviews', details, ['Close', 'Publish'], 'Draft'),
        code: '<Drawer v-model:open="isOpen" title="KB-118 · Reviews" size="lg">…</Drawer>',
        avoid: '70%–100% widths that hide the page',
      },
      {
        title: 'User details from a name',
        where: 'Requester, technician or approver name opened in a panel',
        use: drawer('sm', 'Rahul Mehta', details, ['Close', 'Open profile'], 'Network team'),
        code: '<Drawer v-model:open="isOpen" :title="user.name" :subtitle="user.group" size="sm">…</Drawer>',
        avoid: 'a separate user-drawer component with its own layout',
        count: usesOf('FlotoUserDrawer'),
      },
    ],
    rules: [
      'One Drawer from the right. Three sizes: sm (480px) for forms and people, md (720px) for most, lg (960px) for records with tabs or tables. No % widths.',
      'Create and edit forms use the DrawerForm preset: it validates, saves and asks before closing with unsaved changes.',
      'Every drawer has a title; put the record id and status in subtitle.',
      'Actions sit in the sticky footer: Cancel (secondary) then the main action (primary), on the right.',
      'The close button and Esc always close it; never turn closing off.',
      'Do not open a drawer from a drawer: change its content, or use a Dialog for a short question.',
    ],
  },

  Dropdown: {
    component: '<Menu>',
    useCases: [
      {
        title: 'Row actions "⋯"',
        where: 'Edit, copy or delete from a list row or card',
        use: menu(dots, ROW),
        code: "<Menu :items=\"rowActions\" @select=\"run\">\n  <template #trigger><Button variant=\"tertiary\" size=\"sm\" icon-only aria-label=\"More actions\"><Icon name=\"ellipsis-vertical\" /></Button></template>\n</Menu>",
        avoid: 'delete in the middle; a round grey trigger without aria-label',
        count: used('MDropdown', 'placement', ['bottomRight']) + usesOf('FlotoActionMenuWrapper'),
      },
      {
        title: 'An actions menu in a header',
        where: 'Bulk actions above a list, page header actions',
        use: menu(actions('Actions'), [{ key: 'a', label: 'Assign to me' }, { key: 'm', label: 'Merge requests' }, { divider: true }, { key: 'c', label: 'Close requests', tone: 'danger' }], 'flex-start'),
        code: '<Menu :items="bulkActions" @select="run">\n  <template #trigger><Button variant="secondary">Actions <template #trailing><Icon name="chevron-down" /></template></Button></template>\n</Menu>',
        avoid: 'a primary-coloured menu button',
        count: usesOf('MDropdown') - used('MDropdown', 'placement', ['bottomRight']),
      },
      {
        title: 'Grouped actions',
        where: '"Export as", "Move to group"',
        use: menu(actions('Export'), [{ group: 'Export as' }, { key: 'csv', label: 'CSV', icon: 'file-text' }, { key: 'pdf', label: 'PDF', icon: 'file-text' }], 'flex-start'),
        code: "<Menu :items=\"[{ group: 'Export as' }, { key: 'csv', label: 'CSV' }, { key: 'pdf', label: 'PDF' }]\" />",
        avoid: 'a menu inside a menu',
        count: usesOf('MSubMenu') + usesOf('MMenuDivider'),
      },
    ],
    rules: [
      'Every action menu is Menu opened from a Button: tertiary icon-only "⋯" for rows and cards, secondary "Actions ▾" in headers.',
      'It opens on click, below the trigger, and flips by itself near the edge. Never on hover.',
      'Order items by use. Destructive items come last, after a divider, with tone="danger".',
      'Icons on every item or on none, the same icon per action everywhere.',
      'Group with { group } and { divider } items; no menu inside a menu.',
      'A menu is for actions. A form value is chosen with Select.',
    ],
  },

  EmptyState: {
    component: '<EmptyState>',
    useCases: [
      {
        title: 'Nothing here yet',
        where: 'Empty list, tab or page',
        use: empty({ title: 'No requests yet', description: 'Requests raised by your team show here.' }, btn('Create request', 'primary')),
        code: '<EmptyState title="No requests yet" description="Requests raised by your team show here.">\n  <template #actions><Button>Create request</Button></template>\n</EmptyState>',
        avoid: '"No data" as the title',
        count: usesOf('FlotoNoData') - used('FlotoNoData', 'size', ['small', 'sm']),
      },
      {
        title: 'Empty widget or small panel',
        where: 'Dashboard widgets, side panels, small tables',
        use: empty({ size: 'sm', title: 'No tasks', description: 'Tasks added to this request show here.' }, null, 260),
        code: '<EmptyState size="sm" title="No tasks" description="Tasks added to this request show here." />',
        avoid: 'the md size inside a widget',
        count: used('FlotoNoData', 'size', ['small', 'sm']),
      },
      {
        title: 'No search results',
        where: 'Search or filters hide every row',
        use: empty({ variant: 'no-results', title: 'No requests match your filters', description: 'Try other words or clear the filters.' }, btn('Clear filters')),
        code: '<EmptyState variant="no-results" title="No requests match your filters">\n  <template #actions><Button variant="secondary" @click="clearFilters">Clear filters</Button></template>\n</EmptyState>',
        avoid: 'the empty variant under a search',
      },
      {
        title: 'Could not load',
        where: 'Page, tab or widget whose data failed to load',
        use: empty({ variant: 'error', title: 'Could not load requests', description: 'Check your connection and try again.' }, btn('Retry')),
        code: '<EmptyState variant="error" title="Could not load requests">\n  <template #actions><Button variant="secondary" @click="reload">Retry</Button></template>\n</EmptyState>',
        avoid: 'status codes or technical text; a large red heading',
        count: usesOf('FlotoLoadError') - used('FlotoLoadError', 'authorizationError', ['true']),
      },
      {
        title: 'No permission',
        where: 'A page or tab the user’s role cannot open',
        use: empty({ variant: 'no-access', title: 'You do not have access', description: 'Ask your administrator for the Change Manager role.' }),
        code: '<EmptyState variant="no-access" title="You do not have access" description="Ask your administrator for …" />',
        avoid: 'a Retry button',
        count: used('FlotoLoadError', 'authorizationError', ['true']),
      },
    ],
    rules: [
      'One EmptyState for empty, no results, error and no access: choose with variant. It replaces FlotoNoData, FlotoLoadError, MNoData and MDataError.',
      'The title says what is missing ("No requests yet"), never "No data".',
      'Add one sentence or one action for the next step; at most two actions.',
      'Use no-results (not empty) when search or filters hide the data, with Clear filters.',
      'error says the data could not load and offers Retry; no technical text.',
      'size="sm" inside widgets, side panels and small tables; md for a page or a tab.',
      'Never show an empty table header without an EmptyState.',
    ],
  },
}
