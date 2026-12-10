/**
 * Suggested: Loading (Spinner + Skeleton). Replaces FlotoContentLoader,
 * MLoader, MSpin and FlotoSkeleton.
 */
import { h } from 'vue'
import DsSpinner from '../DsSpinner.vue'
import DsSkeleton from '../DsSkeleton.vue'
import DsButton from '../DsButton.vue'
import usage from '../../_shared/usage.json'
import { used, usesOf, usesOfAll, namesMatching, today, variants } from '../helpers'

const skeletonNames = Object.keys(usage.components.FlotoContentLoader?.props?.skeleton || {}).filter((k) => !k.startsWith('('))
/** Today / suggested side by side: same box, clipped to the same height. */
const clip = (render, w = 340, ht = 170) => () => h('div', { style: `width:${w}px;height:${ht}px;overflow:hidden;padding:12px;border:1px solid var(--border-color);border-radius:8px;display:flex;flex-direction:column;background:var(--page-background-color)` }, [render()])
const loader = (skeleton) => today('FlotoContentLoader', { loading: true, ...(skeleton ? { skeleton } : {}) }, () => 'loaded')
const sk = (props) => () => h(DsSkeleton, props)
const otherSkeletons = [...namesMatching(/^Floto\w+Skeleton$/).filter((n) => n !== 'FlotoTableSkeleton'), 'FlotoSkeleton']
const box = (child, w = 360) => () => h('div', { style: `width:${w}px;padding:16px;border:1px solid var(--border-color);border-radius:8px` }, [child])

export default {
  id: 'Loading',
  group: 'Feedback',
  component: 'DsSpinner · DsSkeleton',
  replaces: ['FlotoContentLoader', 'MLoader', 'MSpin', 'FlotoSkeleton', 'MPlaceholder', 'FlotoChartWireframe', ...namesMatching(/^Floto\w+Skeleton$/)],
  title: 'Loading',
  summary:
    'Two ways to show waiting. A skeleton in the shape of the content for pages, lists, forms and tables (the page does not jump when data arrives). A spinner for short waits on a small area, such as a button or a widget refresh.',
  before: `FlotoContentLoader ${usesOf('FlotoContentLoader')} uses with ${skeletonNames.length} skeleton shapes · MLoader ${usesOf('MLoader')} · MSpin ${usesOf('MSpin')} · FlotoSkeleton ${usesOf('FlotoSkeleton')}`,
  after: 'Spinner: 3 sizes · Skeleton: 7 presets · one shimmer, one colour',
  useCases: [
    // <FlotoContentLoader> (main component): untagged rows.
    {
      title: 'Loading a form',
      where: 'Create / edit forms, profile forms',
      today: clip(loader('form')),
      todayNote: 'A grey form outline; "form" and "profile-form" are two shapes for the same thing.',
      suggested: clip(sk({ preset: 'form', rows: 3 })),
      change: 'One form shape with the shared shimmer and colour.',
      count: used('FlotoContentLoader', 'skeleton', ['form', 'profile-form']),
    },
    {
      title: 'Loading a list',
      where: 'Request lists, card lists',
      today: clip(loader('list')),
      todayNote: 'List and card-list outlines.',
      suggested: clip(sk({ preset: 'list', rows: 3 })),
      change: 'One list shape for both.',
      count: used('FlotoContentLoader', 'skeleton', ['list', 'card-list']),
    },
    {
      title: 'Loading a record page',
      where: 'Request details, overview, audit, AI panels',
      today: clip(loader('detail-v2')),
      todayNote: 'A different outline for each kind of page (detail-v2, overview, audit, admin-shell, ai).',
      suggested: clip(() => h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, [h(DsSkeleton, { preset: 'avatar' }), h(DsSkeleton, { preset: 'text', rows: 3 })])),
      change: 'Built from the shared avatar and text shapes instead of one outline per page.',
      count: used('FlotoContentLoader', 'skeleton', ['detail-v2', 'overview', 'audit', 'admin-shell', 'ai']),
    },
    {
      title: 'Loading charts and tiles',
      where: 'Dashboards, KPI tiles, workflow canvas',
      today: clip(loader('chart')),
      todayNote: 'Chart, KPI, graph, card and workflow each have their own outline.',
      suggested: clip(sk({ preset: 'chart', label: 'Loading chart' })),
      change: 'Charts get the chart shape (title + bars); tiles, KPIs and the workflow canvas the card shape.',
      count: used('FlotoContentLoader', 'skeleton', ['card', 'kpi', 'chart', 'graph', 'workflow']),
    },
    {
      title: 'Loading with no shape set',
      where: 'Most loaders (no skeleton chosen)',
      today: clip(loader()),
      todayNote: 'Falls back to a generic default outline.',
      suggested: clip(sk({ preset: 'text', rows: 4 })),
      change: 'Each loader picks the closest shared shape, or a spinner for small areas.',
      count: used('FlotoContentLoader', 'skeleton', ['(not set)']),
    },
    // Skeletons and spinners used directly
    {
      from: ['FlotoTableSkeleton'],
      title: 'Loading a table',
      where: 'Report and admin tables',
      today: clip(today('FlotoTableSkeleton'), 420),
      todayNote: 'Its own table outline.',
      suggested: clip(sk({ preset: 'table', rows: 4 }), 420),
      change: 'The shared table shape with the same shimmer as everything else.',
      count: usesOf('FlotoTableSkeleton'),
    },
    {
      from: otherSkeletons,
      title: 'Skeleton made for one page',
      where: 'Card, overview, KPI, detail, graph … skeletons',
      today: variants([['card', clip(today('FlotoCardSkeleton'), 200, 140)], ['overview', clip(today('FlotoOverviewSkeleton'), 200, 140)]]),
      todayNote: `${otherSkeletons.length} page-specific skeleton components.`,
      suggested: () => h('div', { style: 'display:flex;gap:8px' }, [clip(sk({ preset: 'card' }), 200, 140)(), clip(sk({ preset: 'text', rows: 3 }), 200, 140)()]),
      change: 'Replaced by six shared shapes (text, avatar, form, list, table, card).',
      count: usesOfAll(otherSkeletons),
    },
    {
      from: ['MLoader', 'MSpin'],
      title: 'Spinner',
      where: 'Waiting on a small area',
      today: variants([['MLoader', today('MLoader')], ['MSpin', today('MSpin', { size: 'large' })]]),
      todayNote: 'Two spinner components with different looks.',
      suggested: () => h('div', { style: 'display:flex;gap:16px;align-items:center' }, [h(DsSpinner, { size: 'md' }), h(DsSpinner, { size: 'lg' })]),
      change: 'One spinner in three sizes (16 / 24 / 32px).',
      count: usesOfAll(['MLoader', 'MSpin']),
    },
    // MPlaceholder: the product name says "placeholder" but it is a loading skeleton
    // (animated bars from vue-content-loader). Its 6 uses, in two situations:
    {
      from: ['MPlaceholder', 'FlotoChartWireframe'],
      title: 'Chart still loading',
      where: 'Dashboard widgets, report detail, chart / survey renderers (5 of 6 uses)',
      today: clip(() => h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px;width:100%' }, [today('MPlaceholder', { lines: 5 })(), h('h5', { style: 'margin:0' }, 'Building Chart...')])),
      todayNote: '20 text-like bars and a "Building Chart..." heading under them.',
      suggested: clip(sk({ preset: 'chart', label: 'Building chart' })),
      change: 'The chart shape (title bar + columns), no visible text: screen readers hear "Building chart".',
      count: 5,
    },
    {
      from: ['MPlaceholder'],
      title: 'Loading more rows at the end of a list',
      where: 'Lists with "Load more" (crud container, 1 use)',
      today: clip(today('MPlaceholder', { width: '100%', height: 200 })),
      todayNote: 'A 200px block of bars, whatever the rows look like.',
      suggested: clip(sk({ preset: 'list', rows: 2, label: 'Loading more requests' })),
      change: 'Two rows in the shape of the list rows, added under the last row.',
      count: 1,
    },
  ],
  api: [
    { prop: '<DsSkeleton preset>', values: 'text · avatar · form · list · table · card · chart', default: 'text', note: 'Pick the shape closest to the content. rows sets lines / fields / rows.' },
    { prop: '<DsSpinner size>', values: 'sm 16 · md 24 · lg 32', default: 'md', note: 'sm in buttons and inputs, md in widgets, lg alone in an empty panel.' },
    { prop: 'label · showLabel', values: 'string · boolean', default: 'Loading', note: 'Always read by screen readers; shown only when the wait is long.' },
    { prop: 'Button loading', values: 'boolean', default: 'false', note: 'For an action in progress use the button’s own loading state, not a spinner next to it.' },
  ],
  sections: [
    {
      title: 'spinner · size',
      items: [
        { label: 'sm · 16px', render: () => h(DsSpinner, { size: 'sm' }) },
        { label: 'md · 24px', render: () => h(DsSpinner, { size: 'md' }) },
        { label: 'lg · 32px', render: () => h(DsSpinner, { size: 'lg' }) },
        { label: 'md · showLabel', render: () => h(DsSpinner, { showLabel: true, label: 'Loading widgets' }) },
        { label: 'in a button', render: () => h(DsButton, { variant: 'primary', loading: true }, () => 'Saving') },
      ],
    },
    {
      title: 'skeleton · preset',
      hint: `replaces the ${skeletonNames.length} shapes used today (${skeletonNames.slice(0, 6).join(', ')} …)`,
      items: [
        { label: 'text', render: box(h(DsSkeleton, { preset: 'text', rows: 3 })) },
        { label: 'avatar', render: box(h(DsSkeleton, { preset: 'avatar' })) },
        { label: 'form', render: box(h(DsSkeleton, { preset: 'form', rows: 3 })) },
        { label: 'list', render: box(h(DsSkeleton, { preset: 'list', rows: 3 })) },
        { label: 'table', render: box(h(DsSkeleton, { preset: 'table', rows: 4 }), 520) },
        { label: 'card', render: box(h(DsSkeleton, { preset: 'card' }), 260) },
      ],
    },
  ],
  guidance: {
    do: [
      'Use a skeleton when the layout of what is loading is known.',
      'Use a spinner for waits under ~2 seconds on a small area.',
      'Use the button’s loading state for the action the user just clicked.',
      'After ~10 seconds show text: "Still loading…", and offer cancel when possible.',
    ],
    dont: [
      'Don’t cover a whole page with a spinner.',
      'Don’t make a new skeleton shape per page: pick the closest preset.',
      'Don’t show a spinner and a skeleton at the same time.',
    ],
  },
  migration: [
    { from: '<FlotoContentLoader skeleton="form" · "profile-form">', to: '<DsSkeleton preset="form">', count: used('FlotoContentLoader', 'skeleton', ['form', 'profile-form']) },
    { from: 'skeleton="list" · "card-list"', to: 'preset="list"', count: used('FlotoContentLoader', 'skeleton', ['list', 'card-list']) },
    { from: 'skeleton="detail-v2" · "overview" · "audit" · "admin-shell" · "ai"', to: 'preset="text" + "avatar" (composed)', count: used('FlotoContentLoader', 'skeleton', ['detail-v2', 'overview', 'audit', 'admin-shell', 'ai']) },
    { from: 'skeleton="card" · "kpi" · "chart" · "graph" · "workflow"', to: 'preset="card"', count: used('FlotoContentLoader', 'skeleton', ['card', 'kpi', 'chart', 'graph', 'workflow']) },
    { from: '<FlotoContentLoader> with no skeleton (default spinner)', to: '<DsSkeleton> matching the content, or <DsSpinner>', count: used('FlotoContentLoader', 'skeleton', ['(not set)']) },
    { from: '<MLoader> · <MSpin>', to: '<DsSpinner size="lg">', count: usesOf('MLoader') + usesOf('MSpin') },
    { from: '<FlotoSkeleton>', to: '<DsSkeleton preset="text">', count: usesOf('FlotoSkeleton') },
    { from: 'Floto*Skeleton (15 page-specific skeletons: Table, Card, Overview, Detail, KPI, Graph, Form …)', to: 'one <Skeleton preset> (text · list · table · form · card)', count: usesOfAll(namesMatching(/^Floto\w+Skeleton$/)) },
    { from: '<MPlaceholder> under a chart + "Building Chart..." heading', to: '<Skeleton preset="chart" label="Building chart">', count: 5 },
    { from: '<MPlaceholder :height="200"> for "Load more"', to: '<Skeleton preset="list" :rows="2">', count: 1 },
  ],
}
