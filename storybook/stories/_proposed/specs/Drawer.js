/**
 * Suggested: Drawer (with the form preset). Replaces FlotoDrawer and
 * FlotoDrawerForm.
 */
import { h, resolveComponent } from 'vue'
import DsDrawer from '../DsDrawer.vue'
import DsButton from '../DsButton.vue'
import usage from '../../_shared/usage.json'
import { used, usesOf, icon, col, usesOfAll, today } from '../helpers'
import { stage } from './Dialog'
import { formField, details as detailList } from '../samples'

const literal = (name) => Object.keys(usage.components[name]?.props?.width || {}).filter((k) => !k.startsWith('('))
const allWidths = [...new Set([...literal('FlotoDrawer'), ...literal('FlotoDrawerForm')])]
const pct = (name, lo, hi) => literal(name).filter((w) => w.endsWith('%') && parseFloat(w) >= lo && parseFloat(w) < hi)
const px = (name, lo, hi) => literal(name).filter((w) => !w.endsWith('%') && parseFloat(w) >= lo && parseFloat(w) < hi)
const both = (fn, lo, hi) => used('FlotoDrawer', 'width', fn('FlotoDrawer', lo, hi)) + used('FlotoDrawerForm', 'width', fn('FlotoDrawerForm', lo, hi))

const field = (label, value) => formField(label, value)
const form = () =>
  col([field('Subject', 'Unable to access VPN from Pune office'), field('Requester', 'Rahul Mehta'), field('Priority', 'High'), field('Assigned group', 'Network team')], 16)
const footer = (label = 'Create request') => () => [h(DsButton, { variant: 'secondary' }, () => 'Cancel'), h(DsButton, { variant: 'primary' }, () => label)]
const scaled = (size, w) => () =>
  h('div', { style: `width:${Math.round(w * 0.5)}px;height:210px;overflow:hidden` }, [
    h('div', { style: `width:${w}px;transform:scale(.5);transform-origin:0 0` }, [h(DsDrawer, { size, title: `New request · ${size}`, frame: w }, { default: form, footer: footer() })]),
  ])

// Use-case rows: the product drawer and the suggested one, open in the same framed 1100px page.
const ST = { w: 1000, ht: 420, scale: 0.45 }
const mb = (label, props = {}) => h(resolveComponent('MButton'), props, () => label)
const details = () => detailList([['Requester', 'Rahul Mehta'], ['Status', 'In progress'], ['Priority', 'High'], ['Group', 'Network team'], ['Due by', '14 Nov, 18:00']])
// The product drawer (today column) keeps a plain list: today's look, not our FormField.
const plainDetails = () =>
  h('dl', { style: 'display:grid;grid-template-columns:140px 1fr;row-gap:8px;margin:0' }, [
    ['Requester', 'Rahul Mehta'], ['Status', 'In progress'], ['Priority', 'High'], ['Group', 'Network team'], ['Due by', '14 Nov, 18:00'],
  ].flatMap(([k, v]) => [h('dt', { style: 'color:var(--neutral-regular)' }, k), h('dd', { style: 'margin:0' }, v)]))
const productDrawer = (width, title = 'INC-1042 · Unable to access VPN', actions = ['Close', 'Resolve']) =>
  stage(today('FlotoDrawer', { open: true, width }, plainDetails, {
    title: () => title,
    subtitle: () => 'Open · High',
    actions: () => h('div', { class: 'flex justify-end gap-2 w-full' }, [mb(actions[0], { variant: 'default' }), mb(actions[1])]),
  }), ST)
const dsDrawer = (size, title = 'INC-1042 · Unable to access VPN', primary = 'Resolve', secondary = 'Close', body = details) =>
  stage(() => h(DsDrawer, { size, title, subtitle: 'Open · High', frame: ST.w }, { default: body, footer: () => [h(DsButton, { variant: 'secondary' }, () => secondary), h(DsButton, { variant: 'primary' }, () => primary)] }), ST)

export default {
  id: 'Drawer',
  group: 'Overlays',
  component: 'DsDrawer',
  replaces: ['FlotoDrawer', 'FlotoDrawerForm', 'FlotoUserDrawer', 'FlotoTaskDrawer', 'MDrawer'],
  title: 'Drawer',
  summary:
    'A panel that slides in from the right for forms and record details, while the page stays visible behind it. Three fixed widths instead of percentages, a sticky footer for actions, and a form preset that handles validation and saving.',
  before: `FlotoDrawer ${usesOf('FlotoDrawer')} uses · FlotoDrawerForm ${usesOf('FlotoDrawerForm')} uses · ${allWidths.length} different widths (${allWidths.slice(0, 8).join(', ')} …)`,
  after: '1 drawer · 3 sizes · form preset · sticky footer',
  useCases: [
    // <FlotoDrawer> (main component): untagged rows. Counts include FlotoDrawerForm widths.
    {
      title: 'Quick view of a record',
      where: 'Version history, linked items, user details',
      today: productDrawer('40%'),
      todayNote: 'Width is a percentage of the screen (40 %, 45 %, 50 % …), so it changes with the window.',
      suggested: dsDrawer('sm'),
      change: 'Fixed small width (480px), the same on every screen; actions in a sticky footer.',
      count: both(pct, 0, 50) + both(px, 0, 601),
    },
    {
      title: 'Most drawers',
      where: 'Edit a record, tasks, approvals',
      today: productDrawer('60%'),
      todayNote: '55 %, 60 %, 65 % and other widths are used for the same kind of content.',
      suggested: dsDrawer('md'),
      change: 'One medium width (720px).',
      count: both(pct, 50, 66) + both(px, 601, 800) + used('FlotoDrawer', 'width', ['(not set)']) + used('FlotoDrawerForm', 'width', ['(not set)']),
    },
    {
      title: 'Wide drawer',
      where: 'Details with tabs, knowledge reviews',
      today: productDrawer('75%'),
      todayNote: '70 % to 100 % wide; on large screens it covers most of the page.',
      suggested: dsDrawer('lg'),
      change: 'One large width (960px); the page stays visible behind it.',
      count: both(pct, 66, 101) + both(px, 800, 5000),
    },
    // <FlotoDrawerForm>
    {
      from: ['FlotoDrawerForm'],
      title: 'Create or edit form',
      where: 'New request, Add asset, Edit rule',
      today: stage(today('FlotoDrawerForm', { open: true, width: '40%' }, form, {
        header: () => 'New request',
        actions: () => h('div', { class: 'flex justify-end gap-2 w-full' }, [mb('Cancel', { variant: 'default' }), mb('Create')]),
      }), ST),
      todayNote: 'Same drawer with a form; button order and width are set per screen.',
      suggested: dsDrawer('sm', 'New request', 'Create request', 'Cancel', form),
      change: 'Fixed width; Cancel then the primary action, right-aligned as today and in every dialog; it asks before closing with unsaved changes.',
      count: usesOf('FlotoDrawerForm'),
    },
    // <MDrawer> used directly
    {
      from: ['MDrawer'],
      title: 'Library drawer used directly',
      where: 'A few admin screens',
      today: stage(today('MDrawer', { open: true, width: '500px' }, plainDetails, { trigger: () => h('span'), title: () => h('h4', { class: 'mb-0' }, 'INC-1042 · Unable to access VPN') }), ST),
      todayNote: 'The library drawer without the product header and footer.',
      suggested: dsDrawer('sm'),
      change: 'The same Drawer as everywhere else.',
      count: usesOf('MDrawer'),
    },
  ],
  api: [
    { prop: 'title · subtitle', values: 'string', default: '—', note: 'Title is required; subtitle for the record id or status.' },
    { prop: 'size', values: 'sm 480 · md 720 · lg 960', default: 'md', note: 'sm for short forms and quick views, md for most forms, lg for details with tabs. Full width below 760px.' },
    { prop: 'v-model:open', values: 'boolean', default: 'false', note: 'Esc, × and backdrop close it; asks before closing with unsaved changes.' },
    { prop: '#footer', values: 'slot', default: '—', note: 'Sticky, right-aligned: Cancel, then the primary action (same order as Dialog).' },
    { prop: '#headerActions', values: 'slot', default: '—', note: 'Tertiary icon buttons (open in new tab, more) left of ×.' },
    { prop: '<DrawerForm>', values: 'preset', default: '—', note: 'DsDrawer + form: submit on Enter, disables actions while saving. Replaces FlotoDrawerForm.' },
  ],
  sections: [
    {
      title: 'size',
      hint: 'shown at 50% scale on a 1440px page',
      items: [
        { label: 'sm · 480px', render: scaled('sm', 1440) },
        { label: 'md · 720px', render: scaled('md', 1440) },
        { label: 'lg · 960px', render: scaled('lg', 1440) },
      ],
    },
    {
      title: 'in context',
      items: [
        {
          label: 'form preset: header, scrolling body, sticky footer',
          render: () => h(DsDrawer, { size: 'sm', title: 'New request', frame: 760 }, { default: form, footer: footer() }),
        },
        {
          label: 'record details with header actions',
          render: () =>
            h(
              DsDrawer,
              { size: 'sm', title: 'Unable to access VPN', subtitle: 'INC-1042 · Open · High', frame: 620 },
              {
                headerActions: () => [h(DsButton, { variant: 'tertiary', iconOnly: true, 'aria-label': 'Open in new tab' }, { default: icon('expand-arrows') })],
                default: () => col([field('Requester', 'Rahul Mehta'), field('Assigned to', 'Network team · Anil K.'), field('Due', '14 Nov, 18:00')], 16),
                footer: () => [h(DsButton, { variant: 'primary' }, () => 'Resolve'), h(DsButton, { variant: 'secondary' }, () => 'Close')],
              }
            ),
        },
      ],
    },
  ],
  guidance: {
    do: [
      'Use a drawer for create / edit forms and for viewing a record without leaving the list.',
      'Keep actions in the sticky footer so they are always visible.',
      'Ask before closing when there are unsaved changes.',
    ],
    dont: [
      'Don’t set widths in %: they change with the screen and break layouts. Pick sm, md or lg.',
      'Don’t open a drawer from a drawer; switch the content or use a dialog for a confirm.',
      'Don’t hide the close button (closable=false).',
    ],
  },
  migration: [
    { from: 'width < 50% or 400–600px', to: 'size="sm" (480)', count: both(pct, 0, 50) + both(px, 0, 601) },
    { from: 'width 50%–65% or 680px · default', to: 'size="md" (720)', count: both(pct, 50, 66) + both(px, 601, 800) + used('FlotoDrawer', 'width', ['(not set)']) + used('FlotoDrawerForm', 'width', ['(not set)']) },
    { from: 'width 70%–100% or 1000px', to: 'size="lg" (960)', count: both(pct, 66, 101) + both(px, 800, 5000) },
    { from: '<FlotoDrawerForm>', to: '<DrawerForm> (DsDrawer form preset)', count: usesOf('FlotoDrawerForm') },
    { from: ':closable="false" · :mask-closable="false"', to: 'removed (unsaved-changes prompt instead)', count: used('FlotoDrawer', 'closable', ['false']) + used('FlotoDrawer', 'maskClosable', ['false']) + used('FlotoDrawerForm', 'closable', ['false']) },
    { from: '<FlotoUserDrawer> (user details opened from a name)', to: '<Drawer size="sm"> + Avatar/FormField read-only', count: usesOf('FlotoUserDrawer') },
    { from: '<FlotoTaskDrawer>', to: '<Drawer size="md"> form preset', count: usesOf('FlotoTaskDrawer') },
    { from: '<MDrawer> (library drawer used directly)', to: '<Drawer>', count: usesOf('MDrawer') },
  ],
}
