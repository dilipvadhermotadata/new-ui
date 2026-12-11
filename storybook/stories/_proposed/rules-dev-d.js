/**
 * DEV SUGGESTED for the D components (DatePicker, Divider, Drawer, Dropdown) and
 * Empty States (the next component on the developers' site; it has only four D
 * components): the developers' library as documented on their site
 * (motadata-ui-storybook), made consistent. Same M* components and the product
 * wrappers built on them, no new code; only which props and slots to use.
 * Same shape as RULES[id].dev in rules.js (merged there).
 *
 * Sources: the developers' docs pages (description, behaviour, rules, props) and the
 * product's own use, from usage.json and the product source
 * (motadata-itsm-frontend-vue3/src, 2026-12-10). Nothing the product does not use is defined.
 */
import { h, resolveComponent } from 'vue'
import { used, usesOf, usesOfAll, today, variants, col } from './helpers'
import { stage } from './specs/Dialog'

const C = (name) => resolveComponent(name)
const box = (w, children) => () => h('div', { style: `width:${w}px;max-width:100%` }, [children()])
const text = (t, style = '') => h('div', { style: `font-size:13px;${style}` }, t)
const mb = (label, props = {}) => h(C('MButton'), props, () => label)

// ---- DatePicker ----------------------------------------------------------------
const DAY = new Date(2026, 11, 12, 10, 30).getTime()
const dp = (props, w = 240) => box(w, today('FlotoDatePicker', { modelValue: DAY, ...props }))

// ---- Divider -------------------------------------------------------------------
const between = (divider, w = 280) => () =>
  h('div', { style: `width:${w}px;font-size:13px` }, [h('div', null, 'Request details'), divider(), h('div', null, 'Activity')])
const dv = (props = {}, label) => today('MDivider', props, label)
const inline = (sep) => () =>
  h('div', { style: 'display:flex;align-items:center;font-size:13px;height:28px' }, [h('a', null, 'Assign'), sep(), h('a', null, 'Close'), sep(), h('a', null, 'Merge')])

// ---- Drawer --------------------------------------------------------------------
const ST = { w: 1000, ht: 420, scale: 0.34 } // fits the use-case columns
const details = () =>
  h('dl', { style: 'display:grid;grid-template-columns:140px 1fr;row-gap:8px;margin:0;font-size:13px' }, [
    ['Requester', 'Rahul Mehta'], ['Status', 'In progress'], ['Priority', 'High'], ['Group', 'Network team'], ['Due by', '14 Dec, 18:00'],
  ].flatMap(([k, v]) => [h('dt', { style: 'color:var(--neutral-regular)' }, k), h('dd', { style: 'margin:0' }, v)]))
const field = (label, value) =>
  h('label', { style: 'display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:500' }, [
    label,
    h('span', { style: 'height:32px;display:flex;align-items:center;padding:0 10px;border:1px solid var(--border-color);border-radius:4px;font-weight:400' }, value),
  ])
const form = () => col([field('Subject', 'Unable to access VPN from Pune office'), field('Requester', 'Rahul Mehta'), field('Priority', 'High')], 16)
const drawer = (props, title, body = details, buttons = ['Close', 'Resolve']) =>
  stage(today('FlotoDrawer', { open: true, ...props }, body, {
    title: () => title,
    actions: () => h('div', { class: 'flex justify-end gap-2 w-full' }, [mb(buttons[0], { variant: 'default' }), mb(buttons[1])]),
  }), ST)

// ---- Dropdown ------------------------------------------------------------------
const dots = () => h(C('MButton'), { variant: 'neutral-lightest', shape: 'circle', 'aria-label': 'More actions' }, () => h(C('MIcon'), { name: 'ellipsis-v' }))
const menu = (items, props = {}) =>
  h(C('MMenu'), { selectable: false, style: 'width:180px;box-shadow:0 4px 12px var(--ds-shadow-color);border-radius:4px', ...props }, () =>
    items.map((it) =>
      it === '-'
        ? h(C('MMenuDivider'), { key: 'd' })
        : h(C('MMenuItem'), { key: it.key, danger: it.danger }, () => [it.icon ? h(C('MIcon'), { name: it.icon, class: 'mr-2' }) : null, it.text])
    )
  )
const ROW = [{ key: 'edit', text: 'Edit', icon: 'pencil' }, { key: 'copy', text: 'Copy request', icon: 'copy' }, '-', { key: 'delete', text: 'Delete', icon: 'trash-alt', danger: true }]
const opened = (trigger, items, align = 'flex-end') => () => col([h('div', { style: `display:flex;justify-content:${align}` }, [trigger()]), menu(items)], 4, 180)
const ddTrigger = (label, variant = 'default') => () =>
  h(C('MButton'), { variant }, () => [label, h(C('MIcon'), { name: 'chevron-down', size: 'sm', transform: 'shrink-2 right-4' })])

// ---- Empty states --------------------------------------------------------------
const panel = (w, child) => () => h('div', { style: `width:${w}px;max-width:100%;min-height:120px;display:flex` }, [child()])
const noData = (props, message, action) =>
  today('FlotoNoData', props, undefined, {
    ...(message ? { message: () => message } : {}),
    ...(action ? { action: () => h('div', { style: 'display:flex;justify-content:center;margin-top:8px' }, [action()]) } : {}),
  })
const loadError = (props, action) => today('FlotoLoadError', props, action)

// Drawer widths used today (FlotoDrawer, FlotoDrawerForm, MDrawer)
const DRAWERS = ['FlotoDrawer', 'FlotoDrawerForm', 'MDrawer']
const drawerUses = usesOfAll(DRAWERS)
const drawerDefault = DRAWERS.reduce((n, c) => n + used(c, 'width', ['(not set)']), 0)
const drawerWide = DRAWERS.reduce((n, c) => n + used(c, 'width', ['65%']), 0)

export const DEV_D = {
  // ==========================================================================
  DatePicker: {
    component: '<FlotoDatePicker>',
    summary:
      'The developers document MDatePicker: a read-only field with a calendar, a time panel that is on by default, OK to commit, and a timestamp value. The product uses MDatePicker directly once and its wrapper FlotoDatePicker 133 times; the wrapper adds the user’s date format and time zone. The time panel is left on in 70 places, switched on again in 21 and off in 31. DEV SUGGESTED keeps FlotoDatePicker with one way to ask for a date only, one for date and time, and the same limits everywhere.',
    today: 'FlotoDatePicker · MDatePicker directly · show-time not set (on), true, false or bound · allow-clear false in 39 places · end-of-day · min-date / max-date · append-to-body false · get-popup-container',
    suggested: 'FlotoDatePicker always · :show-time="false" for a date only · show-time left at its default for date and time · end-of-day for due dates without time · min-date / max-date for every limit · clear only on optional fields',
    useCases: [
      {
        title: 'A date only',
        where: 'Review date, expiry date, date filters',
        today: variants([
          ['show-time not set (time panel on)', dp({})],
          [':show-time="false"', dp({ showTime: false })],
        ]),
        use: dp({ showTime: false }),
        code: '<FlotoDatePicker v-model="form.reviewDate" :show-time="false" />',
        avoid: 'leaving the time panel on for a field that only needs a day',
        count: used('FlotoDatePicker', 'showTime', ['false']),
      },
      {
        title: 'A date and a time',
        where: 'Scheduled start, planned end, change window',
        today: variants([
          ['show-time not set', dp({})],
          ['show-time="true"', dp({ showTime: true })],
        ]),
        use: dp({}),
        code: '<FlotoDatePicker v-model="form.plannedStart" />',
        avoid: 'writing show-time="true" (it is already on)',
        count: used('FlotoDatePicker', 'showTime', ['(not set)', 'true']),
      },
      {
        title: 'A due date without time',
        where: 'Due by, resolve by: the whole day counts',
        today: dp({ showTime: false, endOfDay: true }),
        use: dp({ showTime: false, endOfDay: true }),
        code: '<FlotoDatePicker v-model="form.dueBy" :show-time="false" end-of-day />',
        avoid: 'a date-only due date stored at 00:00 (it is overdue the moment the day starts)',
        count: used('FlotoDatePicker', 'endOfDay', ['true']),
      },
      {
        title: 'Only some dates allowed',
        where: 'End after start, no dates in the past',
        today: dp({ showTime: false, minDate: DAY }),
        use: dp({ showTime: false, minDate: DAY }),
        code: '<FlotoDatePicker v-model="form.end" :show-time="false" :min-date="form.start" />',
        avoid: 'checking the range only after Save',
        count: used('FlotoDatePicker', 'minDate', ['(dynamic)']),
      },
      {
        title: 'A required date',
        where: 'Fields the form cannot save without',
        today: variants([
          ['allow-clear false', dp({ showTime: false, allowClear: false })],
          ['clear icon (default)', dp({ showTime: false })],
        ]),
        use: dp({ showTime: false, allowClear: false }),
        code: '<FlotoDatePicker v-model="form.start" :show-time="false" :allow-clear="false" />',
        avoid: 'allow-clear false on an optional date (the user cannot empty it again)',
        count: used('FlotoDatePicker', 'allowClear', ['false']),
      },
      {
        title: 'Not editable',
        where: 'Dates set by the system or locked after approval',
        today: dp({ showTime: false, disabled: true }),
        use: dp({ showTime: false, disabled: true, title: 'Set by the SLA' }),
        code: '<FlotoDatePicker :model-value="sla.dueBy" disabled title="Set by the SLA" />',
        avoid: 'a disabled picker without a reason',
        count: used('FlotoDatePicker', 'disabled', ['(dynamic)', 'true']),
      },
    ],
    retire: [
      { from: '<MDatePicker> used directly', to: 'FlotoDatePicker (user date format and time zone)', count: usesOf('MDatePicker') },
      { from: 'show-time="true"', to: 'leave it out: the time panel is on by default', count: used('FlotoDatePicker', 'showTime', ['true']) },
      { from: 'append-to-body false · get-popup-container', to: 'the default; only inside a scrolling drawer or modal where the calendar is cut off', count: used('FlotoDatePicker', 'appendToBody', ['false']) + used('FlotoDatePicker', 'getPopupContainer', ['(dynamic)']) },
      { from: 'format to change the shown text', to: 'date-format (format does not change the text)' },
    ],
    rules: [
      'Always use FlotoDatePicker, never MDatePicker directly: it shows the user’s date format and time zone.',
      'A field that needs a day only says :show-time="false". Leave show-time out when date and time are wanted; do not write show-time="true".',
      'A date-only due date adds end-of-day, so the whole day counts.',
      'Every limit is set with min-date and max-date (and disabled-time for hours), so the calendar shows it. Do not check the range only on Save.',
      'Use :allow-clear="false" only on required dates. Optional dates keep the clear icon.',
      'The value is a timestamp in milliseconds; the choice is committed with OK, not on the day click.',
      'A disabled date picker says why (title or a hint next to it).',
    ],
    issues: [
      'With show-time the clock icon is a solid black disc: the library CSS sets .mx-datepicker svg { fill: currentColor }, which fills Lucide’s outline icons. The product fixes it in design/input.less (svg[fill="none"] { fill: none }); fix to ask for: the same rule in the library. DEV SUGGESTED shows the outline clock.',
    ],
  },

  // ==========================================================================
  Divider: {
    component: '<MDivider>',
    summary:
      'The developers document MDivider as a horizontal or vertical line, solid or dashed, with an optional label and a dark variant. The product uses it 329 times; 148 of them change the space around the line with 39 different margin classes, and a few use dashed, dark-variant or light-variant (which is not a prop and does nothing). DEV SUGGESTED keeps one solid line with its own spacing, the vertical line between inline items, and a label only where it names what follows.',
    today: 'plain · 39 margin classes (mt-0, mt-0 mb-2, my-1, !my-2 …) · dashed · dark-variant · light-variant (no effect) · !lightest class · type vertical · label with orientation end',
    suggested: 'plain <MDivider /> between sections · type="vertical" between inline items · a short label in the slot · dark-variant only on a dark surface · no classes',
    useCases: [
      {
        title: 'A line between sections',
        where: 'Forms, drawers, detail panels, menus in a page',
        today: variants([
          ['plain', between(dv())],
          ['class mt-0', between(dv({ class: 'mt-0' }))],
          ['class !my-1', between(dv({ class: '!my-1' }))],
          ['dashed', between(dv({ dashed: true }))],
        ]),
        use: between(dv()),
        code: '<MDivider />',
        avoid: 'margin classes (mt-0, my-1, !my-2 …); dashed; light-variant',
        count: usesOf('MDivider'),
      },
      {
        title: 'A line that names what follows',
        where: '"Yesterday" in activity, "Or" between two ways to sign in',
        today: variants([
          ['label in the middle', between(dv({}, 'Yesterday'))],
          ['orientation="end"', between(dv({ orientation: 'end' }, 'Yesterday'))],
        ]),
        use: between(dv({}, 'Yesterday')),
        code: '<MDivider>{{ t(\'yesterday\') }}</MDivider>',
        avoid: 'a label at the end of the line; long sentences on the line',
        count: 6,
      },
      {
        title: 'Between inline items',
        where: 'Links or actions in one row of a toolbar',
        today: inline(dv({ type: 'vertical' })),
        use: inline(dv({ type: 'vertical' })),
        code: '<a>Assign</a>\n<MDivider type="vertical" />\n<a>Close</a>',
        avoid: 'a "|" typed as text; a horizontal divider squeezed into a row',
        count: used('MDivider', 'type', ['vertical']),
      },
      {
        title: 'On a dark surface',
        where: 'Dark side panels and headers',
        today: () => h('div', { style: 'background:#1f2937;color:#fff;padding:12px;border-radius:4px' }, [between(dv({ darkVariant: true }), 240)()]),
        use: () => h('div', { style: 'background:#1f2937;color:#fff;padding:12px;border-radius:4px' }, [between(dv({ darkVariant: true }), 240)()]),
        code: '<MDivider dark-variant />',
        avoid: 'dark-variant on a white page',
        count: used('MDivider', 'darkVariant', ['true']),
      },
    ],
    retire: [
      { from: 'margin classes on MDivider (39 different: mt-0, mt-0 mb-2, my-1, !my-2 …)', to: 'the divider’s own spacing; change the space of the content around it if needed', count: 148 },
      { from: 'light-variant (not a prop of MDivider, no effect) · !lightest class', to: 'remove it', count: used('MDivider', 'lightVariant', ['true']) + 3 },
      { from: 'dashed', to: 'the solid line', count: used('MDivider', 'dashed', ['true']) },
      { from: 'orientation="end"', to: 'the default centred label', count: used('MDivider', 'orientation', ['end']) },
    ],
    rules: [
      'Use a divider only where two groups would otherwise run together. Space and headings come first.',
      'Write <MDivider /> with no class: the line brings its own space. Do not add margin classes.',
      'One look: a solid line. No dashed, no light-variant, no colour classes.',
      'dark-variant only when the divider sits on a dark background.',
      'Between links or actions in one row use type="vertical", never a typed "|".',
      'A label is one or two words that name what follows ("Yesterday", "Or"), centred, from a translation.',
    ],
  },

  // ==========================================================================
  Drawer: {
    component: '<FlotoDrawer>',
    summary: `The developers document MDrawer: a panel that slides in from an edge, controlled by open and close, 45% wide by default, with a close icon and a footer. The product uses it through FlotoDrawer (${usesOf('FlotoDrawer')}) and FlotoDrawerForm (${usesOf('FlotoDrawerForm')}), plus MDrawer directly ${usesOf('MDrawer')} times, with about 20 different widths. DEV SUGGESTED keeps the right-hand drawer at its default width for forms and quick views, one wide width for records with tabs, and the close icon on every drawer.`,
    today: 'FlotoDrawer · FlotoDrawerForm · MDrawer directly · widths 30%–100% and 400–1000px (about 20 values) · closable false · mask-closable false · placement right written out',
    suggested: 'FlotoDrawerForm for create and edit · FlotoDrawer for viewing · default width (45%) · width="65%" only for records with tabs or tables · always closable · Cancel then the main action in the footer',
    useCases: [
      {
        title: 'Create or edit a record',
        where: 'New request, Add asset, Edit rule',
        today: variants([
          ['width 40%', drawer({ width: '40%' }, 'New request', form, ['Cancel', 'Create'])],
          ['width 60%', drawer({ width: '60%' }, 'New request', form, ['Cancel', 'Create'])],
        ]),
        use: drawer({}, 'New request', form, ['Cancel', 'Create']),
        code: '<FlotoDrawerForm :open="isOpen" @submit="create" @cancel="isOpen = false">\n  <template #header>New request</template>\n  …fields…\n</FlotoDrawerForm>',
        avoid: 'a width per screen; the main action left of Cancel',
        count: usesOf('FlotoDrawerForm'),
      },
      {
        title: 'View a record without leaving the list',
        where: 'Quick view, version history, linked items',
        today: variants([
          ['width 50%', drawer({ width: '50%' }, 'INC-1042 · Unable to access VPN')],
          ['width 55%', drawer({ width: '55%' }, 'INC-1042 · Unable to access VPN')],
        ]),
        use: drawer({}, 'INC-1042 · Unable to access VPN'),
        code: '<FlotoDrawer :open="isOpen" @hide="isOpen = false">\n  <template #title>INC-1042 · Unable to access VPN</template>\n  …\n</FlotoDrawer>',
        avoid: '50%, 55%, 60% … for the same kind of content',
        count: drawerDefault,
      },
      {
        title: 'A record with tabs or a table',
        where: 'Knowledge reviews, asset details, audit trail',
        today: variants([
          ['width 75%', drawer({ width: '75%' }, 'KB-118 · Reviews')],
          ['width 65%', drawer({ width: '65%' }, 'KB-118 · Reviews')],
        ]),
        use: drawer({ width: '65%' }, 'KB-118 · Reviews'),
        code: '<FlotoDrawer :open="isOpen" width="65%" @hide="isOpen = false">…</FlotoDrawer>',
        avoid: '70%–100% (the page behind disappears); a drawer opened from a drawer',
        count: drawerWide,
      },
      {
        title: 'Closing a drawer',
        where: 'Every drawer',
        today: drawer({ closable: false, maskClosable: false }, 'New request', form, ['Cancel', 'Create']),
        use: drawer({}, 'New request', form, ['Cancel', 'Create']),
        code: '<FlotoDrawerForm :open="isOpen" @cancel="confirmDiscard">…</FlotoDrawerForm>',
        avoid: ':closable="false" and :mask-closable="false" (ask before discarding changes instead)',
        count: DRAWERS.reduce((n, c) => n + used(c, 'closable', ['false']) + used(c, 'maskClosable', ['false']), 0),
      },
    ],
    retire: [
      { from: 'width per screen (30%, 40%, 50%, 55%, 60%, 70%, 75%, 80%, 85%, 90%, 100%, 400–1000px)', to: 'the default width, or width="65%" for records with tabs or tables', count: drawerUses - drawerDefault - drawerWide },
      { from: '<MDrawer> used directly', to: 'FlotoDrawer or FlotoDrawerForm', count: usesOf('MDrawer') },
      { from: ':closable="false" · :mask-closable="false"', to: 'the close icon on; ask before discarding unsaved changes', count: DRAWERS.reduce((n, c) => n + used(c, 'closable', ['false']) + used(c, 'maskClosable', ['false']), 0) },
      { from: 'placement="right" written out · other edges', to: 'leave it out: right is the default', count: DRAWERS.reduce((n, c) => n + used(c, 'placement', ['right']), 0) },
      { from: 'default-open (declared but does not open the drawer)', to: 'open', count: used('FlotoDrawer', 'defaultOpen', ['true']) },
    ],
    rules: [
      'Forms that create or edit a record use FlotoDrawerForm; viewing a record uses FlotoDrawer. Do not use MDrawer directly.',
      'Leave width out (45%). Use width="65%" only for a record with tabs or a table. No other widths.',
      'Drawers open from the right; do not set placement.',
      'Control the drawer with open and close it in @hide / @cancel; default-open does not open it.',
      'Every drawer keeps its close icon and closes on Esc. With unsaved changes, ask before closing instead of turning closing off.',
      'The footer has Cancel then the main action, on the right.',
      'Do not open a drawer from a drawer: change its content, or use a modal for a short question.',
    ],
  },

  // ==========================================================================
  Dropdown: {
    component: '<MDropdown>',
    summary: `The developers document MDropdown as a button that opens a menu of actions or values: options for a plain list, #menu for your own items, opened by click, with change emitted on pick. The product uses it ${usesOf('MDropdown')} times, mostly with its own trigger and an MMenu in #menu, at four placements, and FlotoActionMenuWrapper ${usesOf('FlotoActionMenuWrapper')} times around action lists. DEV SUGGESTED keeps one row-action menu, one header menu, and options for a short list of values.`,
    today: '#trigger + #menu with MMenu · options · trigger="click" written out · placement bottomRight, bottomLeft, topLeft · icons on some items · delete anywhere in the list',
    suggested: '"⋯" icon button + #menu for row actions, placement="bottomRight" · default button + options for a header menu · :value to mark the current choice · delete last, after a divider',
    useCases: [
      {
        title: 'Row actions "⋯"',
        where: 'Edit, copy or delete from a list row or card',
        today: variants([
          ['delete in the middle', opened(dots, [{ key: 'edit', text: 'Edit' }, { key: 'delete', text: 'Delete' }, { key: 'copy', text: 'Copy request' }])],
          ['icons on some items', opened(dots, [{ key: 'edit', text: 'Edit', icon: 'pencil' }, { key: 'copy', text: 'Copy request' }, { key: 'delete', text: 'Delete' }])],
        ]),
        use: opened(dots, ROW),
        code: '<MDropdown placement="bottomRight">\n  <template #trigger>\n    <MButton variant="neutral-lightest" shape="circle" aria-label="More actions"><MIcon name="ellipsis-v" /></MButton>\n  </template>\n  <template #menu>\n    <MMenu :selectable="false" @click="run">\n      <MMenuItem key="edit"><MIcon name="pencil" class="mr-2" />Edit</MMenuItem>\n      <MMenuDivider />\n      <MMenuItem key="delete" danger><MIcon name="trash-alt" class="mr-2" />Delete</MMenuItem>\n    </MMenu>\n  </template>\n</MDropdown>',
        avoid: 'Delete in the middle of the list; icons on only some items; a trigger without aria-label',
        count: used('MDropdown', 'placement', ['bottomRight']),
      },
      {
        title: 'An actions menu in a header',
        where: 'Bulk actions above a list, page header actions',
        today: variants([
          ['primary (default)', opened(ddTrigger('Actions', 'primary'), [{ key: 'a', text: 'Assign to me' }, { key: 'm', text: 'Merge requests' }], 'flex-start')],
        ]),
        use: opened(ddTrigger('Actions'), [{ key: 'a', text: 'Assign to me' }, { key: 'm', text: 'Merge requests' }, '-', { key: 'c', text: 'Close requests' }], 'flex-start'),
        code: "<MDropdown variant=\"default\" trigger-text=\"Actions\"\n  :options=\"[{ key: 'assign', text: 'Assign to me' }, { key: 'merge', text: 'Merge requests' }]\"\n  @change=\"run\" />",
        avoid: 'a primary-coloured menu button next to the page’s main action',
        count: usesOf('FlotoActionMenuWrapper'),
      },
      {
        title: 'Switch a view or a sort order',
        where: 'List / board view, sort by, time period on a widget',
        today: opened(ddTrigger('Sort: Created'), [{ key: 'c', text: 'Created' }, { key: 'u', text: 'Updated' }, { key: 'p', text: 'Priority' }], 'flex-start'),
        use: opened(ddTrigger('Sort: Created'), [{ key: 'c', text: 'Created' }, { key: 'u', text: 'Updated' }, { key: 'p', text: 'Priority' }], 'flex-start'),
        code: "<MDropdown variant=\"default\" :trigger-text=\"`Sort: ${sort.text}`\" :value=\"sort.key\"\n  :options=\"sortOptions\" @change=\"sort = $event\" />",
        avoid: 'a dropdown to fill in a form field (use FlotoDropdownPicker)',
        count: used('MDropdown', 'options', ['(dynamic)']),
      },
    ],
    retire: [
      { from: 'trigger="click" written out', to: 'leave it out: click is the default', count: used('MDropdown', 'trigger', ['click']) },
      { from: 'placement topLeft · bottomLeft written out', to: 'the default (bottomLeft) for menus under a button, bottomRight for "⋯" at the right edge', count: used('MDropdown', 'placement', ['topLeft', 'bottomLeft']) },
      { from: 'MDropdown to choose the value of a form field', to: 'FlotoDropdownPicker (a select)' },
      { from: 'free text, forms or explanations in the menu', to: 'MPopover, or MTooltip for help text' },
    ],
    rules: [
      'Use MDropdown for a short list of actions or values. A form field value is chosen with FlotoDropdownPicker, not a dropdown.',
      'Row and card actions: a round "⋯" icon button with an aria-label, placement="bottomRight", and an MMenu with :selectable="false" in #menu.',
      'Header menus: variant="default" with trigger-text and options; the primary colour stays for the page’s main action.',
      'Order items by use. Delete and other destructive items come last, after MMenuDivider, with danger.',
      'Icons on every item of a menu or on none.',
      'Do the work in @change (or the menu’s @click); mark the current choice with :value.',
      'Click opens it (the default): do not write trigger="click" and do not open menus on hover.',
    ],
  },

  // ==========================================================================
  EmptyState: {
    component: '<FlotoNoData> · <FlotoLoadError>',
    summary: `The developers document MNoData (nothing to show) and MDataError (could not load), each in three sizes with the message in the slot. The product shows them through FlotoNoData (${usesOf('FlotoNoData')}) and FlotoLoadError (${usesOf('FlotoLoadError')}), which draw their own line of text with an icon. Most empty states say only the default "No data", and the error is a large red heading unless size="small" is set. DEV SUGGESTED keeps the two wrappers with a message that says what is missing and what to do, and the small size inside widgets and panels.`,
    today: 'FlotoNoData with the default "No data" · its #message slot in 17 files · size small, sm (no effect) or bound · FlotoLoadError as a large red heading · size small · authorization-error · MNoData / MDataError directly',
    suggested: 'FlotoNoData with a #message that names what is missing · #action for the next step · size="small" in widgets and panels · FlotoLoadError with Retry in the slot · authorization-error when the user may not see it',
    useCases: [
      {
        title: 'Nothing here yet',
        where: 'Empty list, tab or page',
        today: variants([
          ['default text', panel(260, noData({}))],
          ['MNoData', panel(260, today('MNoData', {}, 'No records found'))],
        ]),
        use: panel(300, noData({}, 'No requests yet', () => mb('Create request'))),
        code: "<FlotoNoData>\n  <template #message>{{ t('no_requests_yet') }}</template>\n  <template #action><MButton @click=\"create\">Create request</MButton></template>\n</FlotoNoData>",
        avoid: 'the default "No data"; MNoData directly',
        count: usesOf('FlotoNoData'),
      },
      {
        title: 'Empty widget or small panel',
        where: 'Dashboard widgets, side panels, small tables',
        today: variants([
          ['size="small"', panel(220, noData({ size: 'small' }))],
          ['size="sm" (no effect)', panel(220, noData({ size: 'sm' }))],
        ]),
        use: panel(240, noData({ size: 'small' }, 'No tasks on this request')),
        code: "<FlotoNoData size=\"small\">\n  <template #message>{{ t('no_tasks') }}</template>\n</FlotoNoData>",
        avoid: 'size="sm"; the large size inside a widget',
        count: used('FlotoNoData', 'size', ['small']),
      },
      {
        title: 'No search results',
        where: 'Search or filters hide every row',
        today: panel(260, noData({})),
        use: panel(300, noData({}, 'No requests match your filters', () => mb('Clear filters', { variant: 'default' }))),
        code: "<FlotoNoData>\n  <template #message>{{ t('no_match_filters') }}</template>\n  <template #action><MButton variant=\"default\" @click=\"clearFilters\">Clear filters</MButton></template>\n</FlotoNoData>",
        avoid: 'the same "No data" as an empty list (the user thinks nothing exists)',
      },
      {
        title: 'Could not load',
        where: 'Page, tab or widget whose data failed to load',
        today: variants([
          ['default size', panel(300, loadError({}))],
          ['MDataError', panel(260, today('MDataError', {}, 'Failed to load data'))],
        ]),
        use: panel(260, loadError({ size: 'small' }, () => mb('Retry', { variant: 'default', class: 'mt-2' }))),
        code: '<FlotoLoadError size="small">\n  <MButton variant="default" @click="reload">Retry</MButton>\n</FlotoLoadError>',
        avoid: 'the large red heading inside a page section; technical error text',
        count: usesOf('FlotoLoadError'),
      },
      {
        title: 'No permission',
        where: 'A page or tab the user’s role cannot open',
        today: panel(300, loadError({ authorizationError: true, size: 'small' })),
        use: panel(300, loadError({ authorizationError: true, size: 'small' })),
        code: '<FlotoLoadError authorization-error size="small" />',
        avoid: 'a Retry button (retrying will not help)',
        count: used('FlotoLoadError', 'authorizationError', ['true', '(dynamic)']),
      },
    ],
    retire: [
      { from: 'FlotoNoData without #message (shows "No data")', to: 'a #message that names what is missing', count: usesOf('FlotoNoData') - 17 },
      { from: 'size="sm" (no such size)', to: 'size="small"', count: used('FlotoNoData', 'size', ['sm']) },
      { from: 'message · description props on FlotoNoData (not props, no effect)', to: 'the #message slot', count: used('FlotoNoData', 'message', ['(dynamic)']) + used('FlotoNoData', 'description', ['(dynamic)']) },
      { from: 'FlotoLoadError at the default size inside a section', to: 'size="small"; the large size only for a whole page' },
      { from: '<MNoData> · <MDataError> used directly', to: 'FlotoNoData · FlotoLoadError', count: usesOfAll(['MNoData', 'MDataError']) },
    ],
    rules: [
      'Show FlotoNoData whenever a list, table, tab or widget has nothing to show. Never leave an empty table header without a message.',
      'Always write the #message: say what is missing ("No requests yet"), not "No data".',
      'Add the next step in #action when there is one (Create, Clear filters). At most one button.',
      'When search or filters hide every row, say so and offer Clear filters.',
      'Inside widgets, side panels and small tables use size="small". Never size="sm".',
      'A failed load is FlotoLoadError with Retry in its slot; size="small" unless it replaces the whole page. No technical error text.',
      'When the user may not see the data, use authorization-error and no Retry.',
      'Do not use MNoData or MDataError directly.',
    ],
  },
}
