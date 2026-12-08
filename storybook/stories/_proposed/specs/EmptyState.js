/**
 * Suggested: EmptyState. Replaces FlotoNoData and FlotoLoadError.
 */
import { h, resolveComponent } from 'vue'
import DsEmptyState from '../DsEmptyState.vue'
import DsButton from '../DsButton.vue'
import { used, usesOf, icon, usesOfAll, today, variants } from '../helpers'

const frame = (child, w = 420) => h('div', { style: `width:${w}px;border:1px solid var(--border-color);border-radius:8px` }, [child])
const empty = (props, actions, w) => () => frame(h(DsEmptyState, props, actions ? { actions } : {}), w)
const primary = (label, ic) => () => h(DsButton, { variant: 'primary' }, { default: () => label, ...(ic ? { leading: icon(ic) } : {}) })
const secondary = (label) => () => h(DsButton, { variant: 'secondary' }, () => label)
/** Today: a product empty / error component in the same frame. */
const tframe = (render, w = 360) => () => h('div', { style: `width:${w}px;min-height:150px;display:flex;flex-direction:column;border:1px solid var(--border-color);border-radius:8px;background:var(--page-background-color)` }, [render()])
const mb = (label, props = {}) => h(resolveComponent('MButton'), props, () => label)

export default {
  id: 'EmptyState',
  group: 'Feedback',
  component: 'DsEmptyState',
  replaces: ['FlotoNoData', 'FlotoLoadError', 'MNoData', 'MDataError', 'FlotoLicenseChecker'],
  title: 'Empty state',
  summary:
    'What a page, table or widget shows when there is nothing to show: no data yet, no search results, an error, or no permission. Always says why, and what to do next.',
  before: `FlotoNoData ${usesOf('FlotoNoData')} uses · FlotoLoadError ${usesOf('FlotoLoadError')} uses · 2 components, different layouts, message text rarely set (${used('FlotoNoData', 'message', ['(not set)'])} use the default "No data")`,
  after: '1 component · 4 variants · 2 sizes · title + description + action',
  useCases: [
    // <FlotoNoData> (main component): untagged rows.
    {
      title: 'Nothing here yet',
      where: 'Empty list, tab or page',
      today: tframe(today('FlotoNoData')),
      todayNote: 'The same grey "No data available" line everywhere; it does not say why or what to do.',
      suggested: empty({ title: 'No requests yet', description: 'Requests created by email, portal or agents will show here.' }, primary('Create request', 'plus'), 360),
      change: 'A title that says what is missing, one sentence on what to do, and an action.',
      count: usesOf('FlotoNoData') - used('FlotoNoData', 'size', ['small', 'sm']),
    },
    {
      title: 'Empty widget or table',
      where: 'Dashboard widgets, small tables, side panels',
      today: tframe(today('FlotoNoData', { size: 'small' }), 300),
      todayNote: 'The same "No data available" line, a little smaller.',
      suggested: empty({ size: 'sm', title: 'No tasks', description: 'Tasks added to this request show here.' }, null, 300),
      change: 'Small size with a specific title, so a widget says what is empty.',
      count: used('FlotoNoData', 'size', ['small', 'sm']),
    },
    {
      title: 'No search results',
      where: 'Search or filters hide every row',
      today: tframe(today('FlotoNoData', {}, undefined, { message: () => 'No incidents match “VPN” in Finance' })),
      todayNote: 'Same as an empty list; only a few screens change the text.',
      suggested: empty({ variant: 'no-results', title: 'No matching requests', description: 'Try other keywords or remove a filter.' }, secondary('Clear filters'), 360),
      change: 'Its own "no results" look with a Clear filters action, so it is not mistaken for an empty list.',
    },
    // <FlotoLoadError>
    {
      from: ['FlotoLoadError'],
      title: 'Could not load',
      where: 'Page, tab or widget whose data failed to load',
      today: tframe(today('FlotoLoadError', {}, () => mb('Retry', { variant: 'neutral-lightest', class: 'mt-3', shadow: false }))),
      todayNote: 'Large red text and a Retry button: a different layout from the empty state.',
      suggested: empty({ variant: 'error', title: 'Could not load requests', description: 'Something went wrong on our side. Try again in a moment.' }, secondary('Retry'), 360),
      change: 'Same layout as the empty states, with a plain explanation and a Retry button.',
      count: usesOf('FlotoLoadError') - used('FlotoLoadError', 'authorizationError', ['true']),
    },
    {
      from: ['FlotoLoadError'],
      title: 'No permission',
      where: 'A page the user’s role cannot open',
      today: tframe(today('FlotoLoadError', { authorizationError: true })),
      todayNote: 'The same large red text, saying "You are not authorised".',
      suggested: empty({ variant: 'no-access', title: 'You don’t have access', description: 'Ask your administrator for the Change Manager role.' }, null, 360),
      change: 'Its own "no access" look that says which role is needed.',
      count: used('FlotoLoadError', 'authorizationError', ['true']),
    },
    // <MNoData> · <MDataError> (library versions used directly)
    {
      from: ['MNoData', 'MDataError'],
      title: 'Library empty / error box',
      where: 'Used directly in 2 places',
      today: variants([['MNoData', today('MNoData', {}, 'No requests match your filters')], ['MDataError', today('MDataError', {}, 'Could not load requests')]]),
      todayNote: 'A grey box and a red box, different from FlotoNoData / FlotoLoadError.',
      suggested: () => h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, [empty({ size: 'sm', title: 'No matching requests' }, null, 200)(), empty({ size: 'sm', variant: 'error', title: 'Could not load requests' }, null, 200)()]),
      change: 'The same empty state as everywhere else.',
      count: usesOfAll(['MNoData', 'MDataError']),
    },
  ],
  api: [
    { prop: 'variant', values: 'empty · no-results · error · no-access', default: 'empty', note: 'Sets the icon and colour. error replaces FlotoLoadError; no-access its authorizationError.' },
    { prop: 'size', values: 'sm · md', default: 'md', note: 'sm inside a widget, table or side panel; md for a full page or tab.' },
    { prop: 'title', values: 'string', default: '—', note: 'Required. Says what is going on: "No requests yet".' },
    { prop: 'description', values: 'string', default: '—', note: 'One sentence on what to do next.' },
    { prop: '#actions', values: 'slot', default: '—', note: 'One primary action, optionally one secondary.' },
  ],
  sections: [
    {
      title: 'variant',
      items: [
        { label: 'empty', render: empty({ title: 'No requests yet', description: 'Requests created by email, portal or agents will show here.' }, primary('Create request', 'plus')) },
        { label: 'no-results', render: empty({ variant: 'no-results', title: 'No matching requests', description: 'Try other keywords or remove a filter.' }, secondary('Clear filters')) },
        { label: 'error', render: empty({ variant: 'error', title: 'Could not load requests', description: 'Something went wrong on our side. Try again in a moment.' }, secondary('Retry')) },
        { label: 'no-access', render: empty({ variant: 'no-access', title: 'You don’t have access', description: 'Ask your administrator for the Change Manager role.' }) },
      ],
    },
    {
      title: 'size',
      items: [
        { label: 'md · page or tab', render: empty({ title: 'No assets yet', description: 'Run a discovery scan or import a CSV to add assets.' }, primary('Import assets')) },
        { label: 'sm · widget, table, panel', render: empty({ size: 'sm', title: 'No tasks', description: 'Tasks added to this request show here.' }, null, 300) },
        { label: 'sm · error', render: empty({ size: 'sm', variant: 'error', title: 'Widget failed to load' }, secondary('Retry'), 300) },
      ],
    },
  ],
  guidance: {
    do: [
      'Write a specific title: "No requests yet", not "No data".',
      'Give the next step: an action button or one sentence.',
      'Use no-results (not empty) when filters or search hide the data.',
      'Use sm inside widgets so the empty state does not dominate.',
    ],
    dont: [
      'Don’t show an empty table header with no message.',
      'Don’t show technical errors (status codes, stack traces) to users.',
      'Don’t add more than two actions.',
    ],
  },
  migration: [
    { from: '<FlotoNoData> (any size)', to: 'variant="empty" (or "no-results" under a search)', count: usesOf('FlotoNoData') },
    { from: '<FlotoNoData size="small" · "sm">', to: 'size="sm"', count: used('FlotoNoData', 'size', ['small', 'sm']) },
    { from: '<FlotoLoadError>', to: 'variant="error" + Retry action', count: usesOf('FlotoLoadError') - used('FlotoLoadError', 'authorizationError', ['true']) },
    { from: '<FlotoLoadError authorization-error>', to: 'variant="no-access"', count: used('FlotoLoadError', 'authorizationError', ['true']) },
    { from: '<MNoData> · <MDataError> (library duplicates of NoData / LoadError)', to: '<EmptyState variant="empty|error">', count: usesOfAll(['MNoData', 'MDataError']) },
    { from: '<FlotoLicenseChecker> (trial / licence expired page)', to: '<EmptyState variant="no-permission"> with a renew action', count: usesOf('FlotoLicenseChecker') },
  ],
}
