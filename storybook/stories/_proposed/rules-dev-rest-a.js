/**
 * DEV SUGGESTED rules, batch A (filled in 2026-12-11): Affix, FloatButton, Grid,
 * Layout and Icon. The developers' library as documented on their site
 * (motadata-ui-storybook: Navigation/Affix, General/FloatButton, Layout/Grid,
 * Layout/Layout, General/Icon), made consistent. Same M* components, no new code;
 * only which props and slots to use. Same shape as rules-dev-d.js.
 *
 * Sources: the developers' docs pages and the product's own use, from usage.json and
 * the product source (motadata-itsm-frontend-vue3/src, 2026-12-11). Counts written as
 * numbers come from a grep of that source. Nothing the product does not use is defined.
 */
import { h, resolveComponent } from 'vue'
import { used, usesOf, variants, col } from './helpers'

const C = (name) => resolveComponent(name)
const ic = (name, props = {}) => h(C('MIcon'), { name, ...props })
const frame = (w, children, extra = '') =>
  h('div', { style: `width:${w}px;max-width:100%;border:1px solid var(--border-color);border-radius:6px;background:var(--page-background-color);color:var(--page-text-color);overflow:hidden;${extra}` }, children)
const line = (t, style = '') => h('div', { style: `font-size:12px;line-height:1.5;${style}` }, t)
const muted = 'color:var(--neutral-regular)'

// ---- Affix ---------------------------------------------------------------------
// The frame does not scroll, so the affix stays in flow: the preview never pins to the page.
const tabs = (keys, active) =>
  h(C('MTab'), { activeKey: active, size: 'small' }, () => keys.map((k) => h(C('MTabPane'), { key: k, tab: k })))
const affixFrame = (head, affixProps, inner, body, w = 260) => () => {
  const box = { el: null }
  return h('div', { ref: (el) => (box.el = el), style: 'position:relative' }, [
    frame(w, [head, h(C('MAffix'), { getAffixContainer: () => box.el, ...affixProps }, () => inner()), h('div', { style: 'padding:6px 10px 10px' }, body)]),
  ])
}
const recordHead = h('div', { style: 'padding:8px 10px 0' }, [
  line('INC-1042', `${muted};font-size:11px`),
  line('Unable to access VPN from Pune office', 'font-weight:600'),
])
const recordBody = [line('Requester: Rahul Mehta'), line('Assignee: Priya Sharma'), line('Priority: High', muted)]
const RECORD_TABS = ['Details', 'Activity', 'Tasks']
const settingsHead = h('div', { style: 'padding:8px 10px 0;font-weight:600;font-size:13px' }, 'Patch settings')
const settingsBody = [line('Bandwidth limit: 512 KB/s'), line('Relay server: relay-01.pune', muted)]
const SETTINGS_TABS = ['Bandwidth', 'Relay servers']
const worklogHead = h('div', { style: 'padding:8px 10px 0;font-size:11px;' + muted }, 'INC-1042 · Activity')
const worklogTitle = () => h('h6', { style: 'margin:0;padding:4px 10px;font-weight:600;color:var(--primary)' }, 'Work log')
const worklogBody = [line('Priya Sharma · 1h 30m · Reset VPN profile'), line('Rahul Mehta · 20m · Called the requester', muted)]

// ---- FloatButton ---------------------------------------------------------------
// transform makes the frame the containing block of Ant's position:fixed group,
// so the button sits in the frame's corner and never on the page.
const fabFrame = (open, w = 260, ht = 200) => () =>
  h('div', { style: `position:relative;transform:translateZ(0);width:${w}px;max-width:100%;height:${ht}px;border:1px solid var(--border-color);border-radius:6px;background:var(--page-background-color);overflow:hidden` }, [
    h('div', { style: 'padding:8px 10px' }, [line('Service desk dashboard', 'font-weight:600'), line('Open incidents: 42', muted), line('Breached SLA: 3', muted)]),
    h(C('MFloatButtonGroup'), { open, trigger: 'click', type: 'primary', style: 'position:absolute;right:12px;bottom:12px' }, {
      icon: () => [ic('plus', { size: 'lg' })],
      closeIcon: () => [ic('times', { size: 'lg' })],
      default: () => [
        h(C('MFloatButton'), { description: 'Create dashboard' }, { icon: () => [ic('table-grid', { size: 'md' })] }),
        h(C('MFloatButton'), { description: 'Create widget' }, { icon: () => [ic('dashboard-bar-chart', { size: 'md' })] }),
      ],
    }),
  ])
const pageHeader = () => () =>
  frame(260, [
    h('div', { style: 'display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-bottom:1px solid var(--border-color)' }, [
      h('span', { style: 'font-weight:600;font-size:13px' }, 'Requests'),
      h(C('MButton'), { variant: 'primary', size: 'small' }, () => 'Create request'),
    ]),
    h('div', { style: 'padding:8px 10px' }, [
      line('REQ-2210 · New laptop for Priya Sharma'),
      line('REQ-2209 · VPN access for Rahul Mehta', muted),
    ]),
  ])

// ---- Grid ----------------------------------------------------------------------
const fieldIn = (label, value) =>
  h('label', { style: 'display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:500;min-width:0' }, [
    label,
    h(C('MInput'), { modelValue: value, readonly: true }),
  ])
const grid = (rowProps, cols, w = 300) => () =>
  h('div', { style: `width:${w}px;max-width:100%;overflow:hidden` }, [
    h(C('MRow'), rowProps, () => cols.map(([colProps, label, value], i) => h(C('MCol'), { key: i, ...colProps }, () => [fieldIn(label, value)]))),
  ])
const panelBox = (title, lines) =>
  h('div', { style: 'border:1px solid var(--border-color);border-radius:6px;padding:8px;font-size:12px;min-width:0' }, [h('div', { style: 'font-weight:600;margin-bottom:4px' }, title), ...lines.map((t) => line(t, muted))])
const mainSide = (w = 300) => () =>
  h('div', { style: `width:${w}px;max-width:100%;overflow:hidden` }, [
    h(C('MRow'), { gutter: 16 }, () => [
      h(C('MCol'), { size: 8 }, () => [col([fieldIn('Asset name', 'LT-PUN-0187'), fieldIn('Asset type', 'Laptop')], 8)]),
      h(C('MCol'), { size: 4 }, () => [panelBox('Summary', ['Pune office', 'In use'])]),
    ]),
  ])
const stage = (label, colProps) => () =>
  h('div', { style: 'width:300px;max-width:100%;overflow:hidden;font-size:12px' }, [
    h(C('MRow'), { gutter: 8, align: 'middle' }, () => [
      h(C('MCol'), colProps, () => [h('span', { style: 'font-weight:600;white-space:nowrap' }, label)]),
      h(C('MCol'), {}, () => [h('span', null, 'Priya Sharma, Rahul Mehta')]),
    ]),
  ])

// ---- Layout --------------------------------------------------------------------
const NAV = ['house', 'th', 'list-ul', 'users'] // names that Font Awesome Light also has, so no lookup error before the Lucide list loads
const navItems = (open) =>
  NAV.map((n, i) =>
    h('div', { key: n, style: `display:flex;align-items:center;gap:8px;height:28px;padding:0 ${open ? 12 : 0}px;justify-content:${open ? 'flex-start' : 'center'};color:var(--page-text-color);font-size:12px` }, [
      ic(n),
      open ? ['Home', 'Dashboard', 'Requests', 'Users'][i] : null,
    ])
  )
const shell = (open, w = 300) => () =>
  h('div', { style: `width:${w}px;max-width:100%;height:170px;border:1px solid var(--border-color);border-radius:6px;overflow:hidden` }, [
    h(C('MLayout'), { style: 'height:100%;background:var(--page-background-color)' }, () => [
      h(C('MLayoutHeader'), { style: 'height:32px;flex:none;line-height:32px;padding:0 10px;background:var(--page-background-color);border-bottom:1px solid var(--border-color);font-size:12px;font-weight:600;color:var(--page-text-color)' }, () => 'ServiceOps'),
      h(C('MLayout'), { style: 'flex-direction:row;background:var(--page-background-color)' }, () => [
        h(C('MLayoutSider'), { theme: 'light', trigger: null, collapsible: true, collapsed: !open, collapsedWidth: 40, width: 120, style: 'background:var(--neutral-lightest);border-right:1px solid var(--border-color);padding-top:6px' }, () => navItems(open)),
        h(C('MLayout'), { style: 'background:var(--page-background-color)' }, () => [
          h(C('MLayoutContent'), { style: 'padding:8px 10px' }, () => [line('My requests', 'font-weight:600'), line('REQ-2210 · New laptop', muted), line('INC-1042 · VPN down', muted)]),
        ]),
      ]),
    ]),
  ])
const loginShell = (w = 300) => () =>
  h('div', { style: `width:${w}px;max-width:100%;height:150px;border:1px solid var(--border-color);border-radius:6px;overflow:hidden` }, [
    h(C('MLayout'), { style: 'height:100%;background:var(--page-background-color)' }, () => [
      h(C('MLayoutContent'), { style: 'display:flex;align-items:center;justify-content:center' }, () => [
        col([line('Sign in to ServiceOps', 'font-weight:600;font-size:13px'), h(C('MInput'), { modelValue: 'priya.sharma', readonly: true }), h(C('MButton'), { variant: 'primary', size: 'small' }, () => 'Sign in')], 8, 180),
      ]),
    ]),
  ])

// ---- Icon ----------------------------------------------------------------------
const iconBtn = (name, label, size) => () =>
  h(C('MButton'), { shape: 'circle', variant: 'neutral-lighter', shadow: false, 'aria-label': label, title: label }, () => [ic(name, size ? { size } : {})])
const toolbar = (size) => () =>
  h('div', { style: 'display:flex;gap:6px;align-items:center' }, [iconBtn('sync', 'Refresh', size)(), iconBtn('filter', 'Filter', size)(), iconBtn('ellipsis-v', 'More actions', size)()])
const withText = (name, text, cls) => () =>
  h('span', { style: 'display:inline-flex;align-items:center;font-size:13px' }, [ic(name, { class: cls }), text])
const status = (name, cls, text) => () => h('span', { style: 'display:inline-flex;align-items:center;gap:6px;font-size:13px' }, [ic(name, { class: cls }), text])
const statusList = () =>
  col([
    status('check-circle', 'text-secondary-green', 'Approved by Priya Sharma')(),
    status('exclamation-triangle', 'text-secondary-orange', 'SLA breaches in 2 hours')(),
    status('times-circle', 'text-secondary-red', 'Rejected by Rahul Mehta')(),
    status('info-circle', 'text-neutral-light', 'Auto-assigned by the rule')(),
  ], 6)
const big = (size) => () =>
  frame(240, [h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 10px' }, [ic('info-circle', { size, class: 'text-neutral-light' }), line('No tasks on this request', muted)])])
const loading = (props) => () => h('span', { style: 'display:inline-flex;align-items:center;gap:8px;font-size:13px' }, [ic('spinner-third', props), 'Loading requests'])

// ---- Counts --------------------------------------------------------------------
const affixInScroll = used('MAffix', 'getAffixContainer', ['(dynamic)'])
const AFFIX_SECTION = 2 // worklog title, mandatory software toolbar (grep)
const affixTabs = usesOf('MAffix') - affixInScroll - AFFIX_SECTION
const spanUses = used('MCol', 'span', ['3', '7', '8', '10', '12', '16', '17', '18', '21', '24', '(dynamic)'])
const iconSizesOff = used('MIcon', 'size', ['1x', 'small', '20px', 'm', '2xl', '4x'])

export const DEV_REST_A = {
  // ==========================================================================
  Affix: {
    component: '<MAffix>',
    summary: `The developers document MAffix: it pins its content to the top (or bottom) of a scroll area once the user scrolls past it, watching get-affix-container or else the first .__panel, .ps-container or .main-detail-scroll on the page. The product uses it ${usesOf('MAffix')} times, and almost always for one thing: a tab bar that stays visible. ${affixInScroll} record pages pass their own scroll column; the rest rely on the page’s first scroll area, including two inside drawers. DEV SUGGESTED keeps one way per case and says when the container must be passed.`,
    today: 'MAffix around MTab · :offset-top="0" written out (the default) · get-affix-container on record pages · nothing passed in settings pages and drawers · @change to toggle an "affixed-tab" class',
    suggested: 'MAffix around the tab bar (or a short section title) · offset-top left out · get-affix-container whenever the content scrolls in its own column, drawer or panel',
    useCases: [
      {
        title: 'Record tabs that stay visible',
        where: 'Request, incident, asset, project and knowledge detail pages',
        today: affixFrame(recordHead, { offsetTop: 0 }, () => tabs(RECORD_TABS, 'Details'), recordBody),
        use: affixFrame(recordHead, {}, () => tabs(RECORD_TABS, 'Details'), recordBody),
        code: '<MAffix :get-affix-container="getTabsAffixContainer">\n  <MTab v-model:activeKey="activeTab" size="small">…</MTab>\n</MAffix>',
        avoid: ':offset-top="0" written out (0 is the default)',
        count: affixInScroll,
      },
      {
        title: 'Settings or builder tabs at the top of a page',
        where: 'Patch settings, service catalog editor, calendar, organisation pages',
        use: affixFrame(settingsHead, {}, () => tabs(SETTINGS_TABS, 'Bandwidth'), settingsBody),
        code: '<MAffix>\n  <MTab v-model:activeKey="currentTab" class="affixed-tab">…</MTab>\n</MAffix>',
        avoid: 'MAffix with no container inside a drawer (it watches the page, not the drawer)',
        count: affixTabs,
      },
      {
        title: 'A short section title',
        where: 'Work log title, a list toolbar inside a tab',
        use: affixFrame(worklogHead, {}, worklogTitle, worklogBody),
        code: '<MAffix :get-affix-container="getScrollContainer">\n  <h6 class="text-primary">{{ t(\'work_log\') }}</h6>\n</MAffix>',
        avoid: 'a form, a table header or anything taller than one line',
        count: AFFIX_SECTION,
      },
    ],
    retire: [
      { from: ':offset-top="0" written out', to: 'leave it out: 0 is the default', count: used('MAffix', 'offsetTop', ['0']) },
      { from: 'MAffix without get-affix-container inside a drawer (agent log, branding)', to: ':get-affix-container returning the drawer’s scroll element', count: 2 },
    ],
    rules: [
      'Use MAffix only to keep a tab bar or a one-line section title in view. It never holds a form, a table or a button bar.',
      'Leave offset-top out (0). Set it only to the height of a sticky header above the content.',
      'Use offset-top or offset-bottom, never both.',
      'When the content scrolls in its own column, drawer or panel, pass :get-affix-container and return that scroll element. Give that element a fixed height and overflow: auto.',
      'Without a container, MAffix watches the first scroll area of the page. Do not rely on that inside drawers or modals.',
      'For a button that floats over the page, use MFloatButton, not MAffix.',
    ],
    issues: [
      'Without get-affix-container, MAffix looks up the first .__panel, .ps-container or .main-detail-scroll in the whole document, not the one it sits in. Inside a drawer or a second scroll area it can watch the wrong element and never pin (or pin at the wrong place). Fix to ask for: find the closest scroll parent of the affix itself.',
    ],
  },

  // ==========================================================================
  FloatButton: {
    component: '<MFloatButtonGroup>',
    summary: `The developers document MFloatButton: a round button fixed in a corner of the page for the one action that must always be in reach, and MFloatButtonGroup that folds two or more into one button. The product uses it in one place only: the dashboard "Create" menu (${usesOf('MFloatButtonGroup')} group with ${usesOf('MFloatButton')} labelled buttons). Every other page puts its main action in the page header as a button. DEV SUGGESTED keeps exactly that.`,
    today: 'one MFloatButtonGroup on the dashboard · trigger="click" · type="primary" · backdrop · two MFloatButton with description and an icon',
    suggested: 'the same dashboard group, unchanged · nowhere else: a primary MButton in the page header',
    useCases: [
      {
        title: 'Create on a dashboard',
        where: 'Dashboard: create a dashboard or a widget',
        // Today: the group as the library draws it (open: the labels are cut, see the known library issue).
        // Suggested: the same group; the open look waits for the library fix, so only the closed trigger is shown.
        today: variants([
          ['closed', fabFrame(false)],
          ['open (labels cut today)', fabFrame(true)],
        ]),
        use: variants([['closed', fabFrame(false)]]),
        code: '<MFloatButtonGroup :open="open" trigger="click" type="primary" backdrop @update:open="toggle">\n  <template #icon><MIcon name="plus" size="lg" /><span class="sr-only">{{ t(\'create\') }}</span></template>\n  <template #closeIcon><MIcon name="times" size="lg" /></template>\n  <MFloatButton :description="__t(\'create_dashboard\')" @click="pick(\'create-dashboard\')">\n    <template #icon><MIcon name="table-grid" /></template>\n  </MFloatButton>\n  <MFloatButton :description="__t(\'create_widget\')" @click="pick(\'create-widget\')">…</MFloatButton>\n</MFloatButtonGroup>',
        avoid: 'more than four buttons in the group; buttons without a description',
        count: usesOf('MFloatButtonGroup'),
      },
      {
        title: 'The main action of any other page',
        where: 'Request, incident and asset lists; settings pages (not used as a float button)',
        use: pageHeader(),
        code: '<FlotoPageHeader :title="tc(\'request\', 2)">\n  <template #after-title>\n    <MButton variant="primary" @click="create">Create request</MButton>\n  </template>\n</FlotoPageHeader>',
        avoid: 'a float button over a list or form (it covers the last row and the Save bar)',
      },
    ],
    rules: [
      'The product has one float button: the dashboard Create menu. Do not add float buttons to other pages.',
      'A page’s main action is a primary MButton in the page header.',
      'With two or more related actions, use MFloatButtonGroup with trigger="click" and v-model:open. Keep it to four buttons.',
      'Every MFloatButton has a description (or a tooltip) and an icon in the #icon slot. The group trigger has a hidden text label for screen readers.',
      'Close the group after a pick, and let Esc close it.',
    ],
    issues: [
      'The pill look of a labelled button (icon and text side by side) is not in the library: it comes from the product’s design/float-button.less. With the library’s own styles, as in the open preview above, a group forces its buttons into 40px circles and the description is cut ("ashboar"). The group trigger is also Ant’s 40px blue button, not the product’s 32px one. Fix to ask for: move those styles into MFloatButton / MFloatButtonGroup.',
    ],
  },

  // ==========================================================================
  Grid: {
    component: '<MRow> · <MCol>',
    summary: `The developers document MRow and MCol as a 12-column grid: size is a share of 12, xs to xxl change it from a window width up, gutter on MRow is the gap between columns. The product uses MRow ${usesOf('MRow')} times and MCol ${usesOf('MCol')} times, mostly for form fields side by side. Half the rows switch the gap off (:gutter="0") and make it again with padding classes on the columns; ${spanUses} columns still use the 24-column span. DEV SUGGESTED keeps size on the 12-column scale and the gap on the row.`,
    today: `:gutter="0" + pl-2 / pr-2 / mx-2 on columns · gutter not set (8, 24 or 12 by window width) · :gutter="16" · span (24-column) · size on MRow · auto-size wrappers with :lg / :sm · v-bind="{ size: 0 }"`,
    suggested: 'MRow :gutter="16" in forms · MCol :size of 12 (6 half, 4 third, 3 quarter, 12 whole) · :lg only where a wide screen needs it · auto-size only for a label or button that fits its content',
    useCases: [
      {
        title: 'Two fields side by side',
        where: 'Create and edit forms: requester and priority, start and end',
        today: variants([
          [':gutter="0" + pr-2 / pl-2', grid({ gutter: 0 }, [[{ size: 6, class: 'pr-2' }, 'Requester', 'Rahul Mehta'], [{ size: 6, class: 'pl-2' }, 'Priority', 'High']])],
          ['gutter not set', grid({}, [[{ size: 6 }, 'Requester', 'Rahul Mehta'], [{ size: 6 }, 'Priority', 'High']])],
        ]),
        use: grid({ gutter: 16 }, [[{ size: 6 }, 'Requester', 'Rahul Mehta'], [{ size: 6 }, 'Priority', 'High']]),
        code: '<MRow :gutter="16">\n  <MCol :size="6"><FlotoFormItem …requester… /></MCol>\n  <MCol :size="6"><FlotoFormItem …priority… /></MCol>\n</MRow>',
        avoid: ':gutter="0" with padding classes on the columns; a different gutter per row of one form',
        count: used('MCol', 'size', ['6']),
      },
      {
        title: 'One field across the row',
        where: 'Subject, description, a long picker',
        today: variants([
          [':size="12"', grid({ gutter: 16 }, [[{ size: 12 }, 'Subject', 'Unable to access VPN from Pune office']])],
          [':span="24"', grid({ gutter: 16 }, [[{ span: 24 }, 'Subject', 'Unable to access VPN from Pune office']])],
        ]),
        use: grid({ gutter: 16 }, [[{ size: 12 }, 'Subject', 'Unable to access VPN from Pune office']]),
        code: '<MCol :size="12"><FlotoFormItem …subject… /></MCol>',
        avoid: ':span="24" (24-column scale)',
        count: used('MCol', 'size', ['12']),
      },
      {
        title: 'Three or four short fields in a row',
        where: 'Asset details, SLA targets, schedule fields',
        use: grid({ gutter: 16 }, [[{ size: 4 }, 'Days', '0'], [{ size: 4 }, 'Hours', '4'], [{ size: 4 }, 'Minutes', '30']]),
        code: '<MRow :gutter="16">\n  <MCol :size="4">…</MCol>\n  <MCol :size="4">…</MCol>\n  <MCol :size="4">…</MCol>\n</MRow>',
        avoid: 'sizes that do not add up to 12',
        count: used('MCol', 'size', ['4', '3']),
      },
      {
        title: 'Main area and a side panel',
        where: 'Add asset, consolidate assets',
        use: mainSide(),
        code: '<MRow :gutter="16">\n  <MCol :size="8">…form…</MCol>\n  <MCol :size="4">…summary…</MCol>\n</MRow>',
        avoid: 'a side panel made with fixed pixel widths',
        count: used('MCol', 'size', ['8']),
      },
      {
        title: 'A form that stops growing on wide screens',
        where: 'Access scope, auto task, sync rule forms',
        today: grid({ gutter: 0 }, [[{ lg: 8, sm: 10, autoSize: true }, 'Name', 'Pune technicians']]),
        use: grid({ gutter: 0 }, [[{ size: 12, lg: 8 }, 'Name', 'Pune technicians']]),
        code: '<MRow :gutter="0">\n  <MCol :size="12" :lg="8">\n    <MRow :gutter="16">…fields…</MRow>\n  </MCol>\n</MRow>',
        avoid: 'auto-size together with lg / sm; a wrapper column with :lg="12" :sm="12" (it is the whole row anyway)',
        count: 38,
      },
      {
        title: 'A label or button as wide as its content',
        where: 'Approval stage label, avatar next to a message',
        today: stage('Level 1:', { autoSize: true }),
        use: stage('Level 1:', { autoSize: true, style: 'flex: none' }),
        code: '<MRow :gutter="8" align="center">\n  <MCol auto-size style="flex: none"><h6>Level 1:</h6></MCol>\n  <MCol>…approvers…</MCol>\n</MRow>',
        avoid: 'auto-size alone (the column still grows, see the library issue); auto-size together with a size',
        count: used('MCol', 'autoSize', ['true']) - 105,
      },
    ],
    retire: [
      { from: ':span="N" on MCol (24-column scale)', to: ':size="N ÷ 2"', count: spanUses },
      { from: 'Spacing classes on MCol for the gap (mx-2, pl-2, pr-2, !px-2 …)', to: ':gutter on MRow', count: 540 },
      { from: 'Wrapper columns with auto-size and :lg / :sm (:lg="12" :sm="12" auto-size, :lg="8" :sm="10" auto-size)', to: 'no wrapper for a whole row; :size="12" :lg="8" to cap a form', count: 105 },
      { from: 'v-bind="{ size: 0 }"', to: 'leave size out (the column shares the free space)', count: 24 },
      { from: 'size on MRow · type="flex" on MRow (not read)', to: 'remove it', count: used('MRow', 'size', ['12']) + used('MRow', 'type', ['flex']) },
      { from: 'gutter · align · xsm on MCol (not MCol props)', to: 'gutter and align on MRow; xs on MCol', count: used('MCol', 'gutter', ['0']) + used('MCol', 'align', ['right', 'center']) + used('MCol', 'xsm', ['12']) },
    ],
    rules: [
      'Put MCol directly inside MRow. Sizes in one row add up to 12: 6 is half, 4 a third, 3 a quarter, 12 the whole row.',
      'Use size, never span (span is on the 24-column scale).',
      'Forms use <MRow :gutter="16">, the same gutter for every row of the form. Do not set :gutter="0" and add padding classes to the columns.',
      'Set the size for the smallest window first. Add sm to xxl only where the layout must change on a wider window.',
      'To keep a form from stretching on wide screens, wrap it in one <MCol :size="12" :lg="8">. No auto-size on that column.',
      'auto-size is only for a label, avatar or button that should be as wide as its content, next to a column that takes the rest. Until the library is fixed, add style="flex: none" (as the approval stage does).',
      'For one row of buttons or chips, use flex classes, not the grid.',
    ],
    issues: [
      'MCol copies its props once when it is created (const { size, … } = props), so a bound :size or :lg that changes later does not resize the column. 42 product columns bind size.',
      'xs to xxl are documented as "a number or an object { span, offset }", but MCol multiplies the value by 2: an object becomes NaN and the breakpoint is lost. Use numbers only.',
      'auto-size passes flex="auto" to Ant, which lets the column grow into free space; the developers’ page says it makes the column only as wide as its content. In the preview the "Level 1:" column takes two thirds of the row. Fix to ask for: flex="none" for auto-size. Until then add style="flex: none".',
      'MRow declares type="flex" but never reads it, and its default gutter changes with the window (8, 24, then 12), so rows without a gutter do not line up with rows that have one.',
    ],
  },

  // ==========================================================================
  Layout: {
    component: '<MLayout>',
    summary: `The developers document MLayout as the page frame: a header, a content area, a footer and an optional side bar (MLayoutSider). The product uses it only to build its app frames: ${usesOf('MLayout')} MLayout, ${usesOf('MLayoutContent')} MLayoutContent, one MLayoutHeader and one MLayoutSider, in the technician portal, the support portal and the login screen. No page uses it for its own content, and MLayoutFooter is not used. DEV SUGGESTED keeps it there and nowhere else.`,
    today: 'app frame: MLayout › header › MLayout › MLayoutSider (navbar) + MLayout › MLayoutContent · login: MLayout › MLayoutContent · sider with :trigger="null", collapsible, :collapsed, :collapsed-width="54", :width="170"',
    suggested: 'the same three frames, unchanged · pages lay out their content with MRow / MCol or flex, never MLayout',
    useCases: [
      {
        title: 'The app frame',
        where: 'Technician portal and support portal (views/layouts)',
        use: shell(true),
        code: '<MLayout class="mainLayout">\n  <Header />\n  <MLayout class="contentContainer">\n    <NavBar />\n    <MLayout class="mainLayoutContent">\n      <MLayoutContent class="content-layout"><slot /></MLayoutContent>\n    </MLayout>\n  </MLayout>\n</MLayout>',
        avoid: 'MLayout inside a page; a second frame inside the content',
        count: 2,
      },
      {
        title: 'Navigation that collapses to icons',
        where: 'The main navbar',
        use: variants([
          ['expanded', shell(true)],
          ['collapsed', shell(false)],
        ]),
        code: '<MLayoutSider :trigger="null" collapsible :collapsed="!pinned"\n  :collapsed-width="54" :width="170">\n  …menu…\n</MLayoutSider>',
        avoid: 'the built-in trigger bar at the bottom; a collapsed width that is not the icon width',
        count: usesOf('MLayoutSider'),
      },
      {
        title: 'A full-page screen without navigation',
        where: 'Login, forgot password',
        use: loginShell(),
        code: '<MLayout class="h-screen">\n  <MLayoutContent>…sign-in form…</MLayoutContent>\n</MLayout>',
        avoid: 'a header or a sider on a screen the user sees before signing in',
        count: 1,
      },
    ],
    rules: [
      'MLayout builds the app frame only (portals and login). Pages never use MLayout, MLayoutHeader or MLayoutContent for their own content: use MRow / MCol or flex.',
      'One frame per screen: header on top, then a nested MLayout with the sider beside a third MLayout that holds MLayoutContent.',
      'The navbar is an MLayoutSider with :trigger="null", collapsible and :collapsed driven by the pin button. collapsed-width is the icon width (54).',
      'Page padding goes on the content inside MLayoutContent, not on MLayout.',
      'Do not add MLayoutFooter: the product has no footer.',
    ],
    issues: [
      'MLayoutHeader, MLayoutContent and MLayoutFooter import Ant’s Layout under the names ALayoutHeader / ALayoutContent / ALayoutFooter, so all three render a plain Ant layout box, not a header, content or footer: the header gets no 64px height and the content does not grow. The product sets the size with its own classes.',
      'MLayoutSider copies its props once (const { theme, collapsedWidth, … } = props), so changing theme, collapsible or collapsed-width after it is created has no effect. collapsed and width still work because they pass through as attributes.',
    ],
  },

  // ==========================================================================
  Icon: {
    component: '<MIcon>',
    summary: `The developers document MIcon: one icon by name, from the product’s Lucide list when the name is there, otherwise from Font Awesome Light; size by name (xs 12px, sm 14px, md 16px default, lg, xl, 2x …), colour from the text around it. The product uses it ${usesOf('MIcon')} times. It already spells most icons the Font Awesome way (pencil, trash-alt, sync) and the Lucide list maps them, but 204 uses write the same glyph with a "lucide-" name, 510 write the default md, and a few use sizes that do not exist. DEV SUGGESTED keeps one name per glyph and one size per use case.`,
    today: `size not set · md written out · lg · sm · xs · 2x · 3x · 1x, small, 2xl, 4x, 20px · "lucide-" names next to the plain ones · type="fal" written out · spin on spinner-third · colour classes`,
    suggested: 'lg in icon-only buttons · default size next to text · sm / xs in compact controls · 2x above an empty message · one name per glyph (the plain name) · colour from a text class · spinner-third with class="fa-spin"',
    useCases: [
      {
        title: 'Icon-only button',
        where: 'Toolbars: refresh, filter, more actions',
        today: variants([
          ['size not set', toolbar()],
          ['size="2x"', toolbar('2x')],
        ]),
        use: toolbar('lg'),
        code: '<MTooltip>\n  <template #trigger>\n    <MButton shape="circle" variant="neutral-lighter" :shadow="false" aria-label="Refresh">\n      <MIcon name="sync" size="lg" />\n    </MButton>\n  </template>\n  Refresh\n</MTooltip>',
        avoid: 'different sizes in one toolbar; a button without aria-label',
        count: used('MIcon', 'size', ['lg']),
      },
      {
        title: 'Icon before a label',
        where: 'Menu items, links, buttons with text',
        today: variants([
          ['size="md" + mr-1', withText('plus', 'Add task', 'mr-1')],
          ['mr-2', withText('plus', 'Add task', 'mr-2')],
        ]),
        use: withText('plus', 'Add task', 'mr-2'),
        code: '<MIcon name="plus" class="mr-2" />{{ t(\'add_task\') }}',
        avoid: 'size="md" written out; "lucide-plus" when "plus" draws the same glyph',
        count: used('MIcon', 'size', ['(not set)', 'md']),
      },
      {
        title: 'A status that needs a colour',
        where: 'Approval result, SLA warning, info hints',
        use: statusList,
        code: '<MIcon name="check-circle" class="text-secondary-green" /> Approved\n<MIcon name="exclamation-triangle" class="text-secondary-orange" />\n<MIcon name="times-circle" class="text-secondary-red" />\n<MIcon name="info-circle" class="text-neutral-light" />',
        avoid: 'style="color: …"; a colour with no text next to it',
        count: 537,
      },
      {
        title: 'Small icon inside a compact control',
        where: 'Chevron in a dropdown button, icon in a tag or a table cell',
        today: variants([
          ['size="sm"', withText('chevron-down', 'Status', 'mr-1')],
          ['size="small"', () => h('span', { style: 'display:inline-flex;align-items:center;gap:4px;font-size:13px' }, ['Status', ic('chevron-down', { size: 'small' })])],
        ]),
        use: () => h('span', { style: 'display:inline-flex;align-items:center;gap:4px;font-size:13px' }, ['Status', ic('chevron-down', { size: 'sm' })]),
        code: '<MIcon name="chevron-down" size="sm" />',
        avoid: 'size="small"; width or height classes on the icon',
        count: used('MIcon', 'size', ['sm', 'xs']),
      },
      {
        title: 'A large icon above a message',
        where: 'Empty panels, setup steps, info screens',
        today: variants([
          ['size="2x"', big('2x')],
          ['size="3x"', big('3x')],
        ]),
        use: big('2x'),
        code: '<MIcon name="info-circle" size="2x" class="text-neutral-light" />',
        avoid: '3x, 4x, 5x for the same kind of panel',
        count: used('MIcon', 'size', ['2x', '3x']),
      },
      {
        title: 'Loading',
        where: 'Page and button loading, file upload',
        today: variants([
          ['spin (no effect on spinner-third)', loading({ spin: true })],
          ['class="fa-spin"', loading({ class: 'fa-spin' })],
        ]),
        use: loading({ class: 'fa-spin text-primary' }),
        code: '<MIcon name="spinner-third" class="fa-spin text-primary" />',
        avoid: 'spin on spinner-third (it is a Lucide icon and does not turn); "spinner" and "spinner-third" mixed',
        count: 12,
      },
    ],
    retire: [
      { from: '"lucide-" names whose plain name draws the same glyph (lucide-square-pen, lucide-plus, lucide-search, lucide-x …)', to: 'the plain name (square-pen or pencil, plus, search, times)', count: 204 },
      { from: 'size="md" written out', to: 'leave it out: md is the default', count: used('MIcon', 'size', ['md']) },
      { from: 'size 1x · small · 2xl · 4x · 20px · m (not MIcon sizes)', to: 'the nearest named size (md, sm, xl, 3x)', count: iconSizesOff },
      { from: 'type="fal" written out', to: 'leave it out: fal is the default', count: used('MIcon', 'type', ['fal']) },
      { from: 'variant="default" on MIcon (not a prop)', to: 'remove it', count: used('MIcon', 'variant', ['default']) },
      { from: 'name="lucide-list-filter" (not in the icon list: renders blank)', to: 'name="list-filter"', count: 1 },
    ],
    rules: [
      'Write the plain icon name (pencil, plus, search). Do not use a "lucide-" name when the plain name draws the same glyph.',
      'Use only names in the product’s icon list (assets/icons/lucide.js and the Font Awesome sets). Any other name renders nothing, with no error.',
      'Size by use case: lg in icon-only buttons, the default (leave size out) next to text, sm or xs inside compact controls, 2x above an empty or info message. No other sizes.',
      'Never set the size with width, height or font-size classes.',
      'Colour comes from a text class on the icon or its parent (text-secondary-green, text-secondary-orange, text-secondary-red, text-neutral-light, text-primary). No inline colour styles.',
      'An icon-only control has an aria-label and a tooltip. The icon itself carries no text.',
      'A loading icon is spinner-third with class="fa-spin". The spin prop does not turn Lucide icons.',
      'Leave type out (fal). Use fas only for a filled star or a read/unread dot that Lucide has no glyph for.',
    ],
    issues: [
      'spin and pulse only work on Font Awesome glyphs. spinner-third (and every other name in the Lucide list) ignores them, so <MIcon name="spinner-third" spin /> does not turn. The product works around it with class="fa-spin". Fix to ask for: apply spin to Lucide icons as a CSS rotation.',
      'md maps to Font Awesome lg (1.25em) but to Lucide 1rem, so a Font Awesome icon and a Lucide icon at the same size are not the same size.',
      'A name that is not registered renders an empty <i> with no warning (lucide-list-filter in custom tabs today).',
    ],
  },
}
