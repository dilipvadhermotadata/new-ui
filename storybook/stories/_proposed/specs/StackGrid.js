/**
 * Suggested: Stack & Grid. Replaces MRow, MCol, FlotoFixedView and FlotoScrollView.
 */
import { h } from 'vue'
import DsStack from '../DsStack.vue'
import DsGrid from '../DsGrid.vue'
import { used, usesOf } from '../helpers'

const GAPS = [4, 8, 12, 16, 24, 32]
const block = (label, extra = '') =>
  h('div', { style: `padding:8px 10px;border-radius:4px;background:var(--primary-faded-bg);font-size:12px;color:var(--page-text-color);${extra}` }, label)
const field = (label, cls) =>
  h('div', { class: cls, style: 'display:flex;flex-direction:column;gap:4px;font-size:12px' }, [
    h('span', { style: 'color:var(--neutral-regular)' }, label),
    h('div', { style: 'height:32px;border:1px solid var(--border-color);border-radius:4px' }),
  ])
const n = (x) => x.toLocaleString('en-US')

// A product template rendered as-is (the real components, globally registered).
const tpl = (template) => { const C = { template }; return () => h(C) }
// Same sample block in both columns, so only the layout differs.
const B = 'padding:8px 10px;border-radius:4px;background:var(--primary-faded-bg);font-size:12px;color:var(--page-text-color)'
const tb = (label) => `<div style="${B}">${label}</div>`
const tfield = (label) => `<div style="display:flex;flex-direction:column;gap:4px;font-size:12px"><span style="color:var(--neutral-regular)">${label}</span><div style="height:32px;border:1px solid var(--border-color);border-radius:4px"></div></div>`
const wrap = (w, render) => () => h('div', { style: `width:${w}px;max-width:100%` }, [render()])
const LINES = ['Work log 1', 'Work log 2', 'Work log 3', 'Work log 4', 'Work log 5', 'Work log 6']
const scrollBox = () => h('div', { style: 'width:260px;height:110px;overflow:auto;border:1px solid var(--border-color);border-radius:4px' }, [h(DsStack, { gap: 0 }, () => LINES.map((l) => h('div', { style: 'padding:6px 10px;font-size:12px;border-bottom:1px solid var(--border-color)' }, l)))])

export default {
  id: 'StackGrid',
  group: 'Layout',
  component: 'DsStack · DsGrid',
  replaces: ['MRow', 'MCol', 'FlotoFixedView', 'FlotoScrollView', 'BaseScrollView'],
  title: 'Stack & Grid',
  summary:
    'Two layout primitives instead of 6,000+ MRow/MCol pairs. Stack lays things out in one direction with a gap from the spacing scale. Grid lays out forms and dashboards on 12 columns. Spacing lives in the layout, not in margins on children.',
  before: `${n(usesOf('MRow') + usesOf('MCol'))} MRow/MCol · ${usesOf('MRow') > 0 ? used('MRow', 'gutter', ['0']) : 0} rows with gutter 0 (used as a flex box) · 16 column sizes · 9 gutter values · plus ${usesOf('FlotoFixedView') + usesOf('FlotoScrollView')} scroll/fixed views`,
  after: 'Stack (6 gaps) · Grid (12 columns, 5 gaps, 3 breakpoints)',
  api: [
    { prop: 'Stack direction', values: 'vertical · horizontal', default: 'vertical', note: 'vertical for fields and sections, horizontal for toolbars and button groups.' },
    { prop: 'Stack gap', values: '0 · 4 · 8 · 12 · 16 · 24 · 32', default: '16', note: '4–8 inside a control group, 12–16 between fields, 24–32 between sections.' },
    { prop: 'Stack align / justify / wrap', values: 'start · center · end · stretch · baseline / … · between', default: '—', note: 'justify="between" for “title left, actions right”.' },
    { prop: 'Grid columns', values: '12 · n', default: '12', note: 'Children span with ds-col-6, ds-col-md-4, ds-col-lg-3.' },
    { prop: 'Grid gap', values: '0 · 8 · 12 · 16 · 24', default: '16', note: 'One gap for both axes.' },
    { prop: 'Grid minItem', values: 'px', default: '—', note: 'Auto-fit card grids (dashboards, catalog) without breakpoints.' },
  ],
  useCases: [
    {
      title: 'Items in a row',
      where: 'Icon + text, tags, a group of buttons',
      from: ['MRow', 'MCol'],
      today: tpl(`<div style="width:300px"><MRow :gutter="0"><MCol auto-size>${tb('Network')}</MCol><MCol auto-size>${tb('VPN')}</MCol><MCol auto-size>${tb('Laptop')}</MCol></MRow></div>`),
      todayNote: 'A grid row with gap 0 is used as a simple row; spacing is added with margin classes.',
      suggested: () => h(DsStack, { direction: 'horizontal', gap: 8 }, () => [block('Network'), block('VPN'), block('Laptop')]),
      change: 'A Stack with a gap from the scale (8px), so items never touch and no margin classes are needed.',
      count: used('MRow', 'gutter', ['0', '(not set)']),
    },
    {
      title: 'Two-column form',
      where: 'Requester and Department side by side',
      from: ['MRow', 'MCol'],
      today: tpl(`<div style="width:340px"><MRow :gutter="16"><MCol :size="6">${tfield('Requester')}</MCol><MCol :size="6">${tfield('Department')}</MCol></MRow></div>`),
      todayNote: 'Grid row with a gutter; nine different gutter values are used across the product.',
      suggested: wrap(340, () => h(DsGrid, { gap: 16 }, () => [field('Requester', 'ds-col-6'), field('Department', 'ds-col-6')])),
      same: true,
      change: 'Looks the same; the gap comes from a short scale (8, 12, 16, 24) instead of nine values.',
      count: used('MRow', 'gutter', ['5', '6', '8', '12', '16', '32', '(dynamic)']),
    },
    {
      title: 'Title left, actions right',
      where: 'Section headers, card headers, toolbars',
      from: ['MRow', 'MCol'],
      today: tpl(`<div style="width:340px"><MRow :gutter="0" class="items-center"><MCol><b style="font-size:14px">Approvals</b></MCol><MCol auto-size><div style="display:flex;gap:8px">${tb('Action')}${tb('Primary')}</div></MCol></MRow></div>`),
      todayNote: 'With a plain grid row the actions stop short of the right edge; pages add extra classes to push them over.',
      suggested: wrap(340, () => h(DsStack, { direction: 'horizontal', justify: 'between', align: 'center' }, () => [h('b', { style: 'font-size:14px' }, 'Approvals'), h(DsStack, { direction: 'horizontal', gap: 8 }, () => [block('Action'), block('Primary')])])),
      change: 'One Stack with justify="between" puts the actions at the right edge every time.',
      count: used('MCol', 'autoSize', ['true']),
    },
    {
      title: 'Odd column widths',
      where: 'Forms and detail panels split 5 / 7, 2 / 10, 21 / 3',
      from: ['MCol'],
      today: tpl(`<div style="width:340px"><MRow :gutter="16"><MCol :size="5">${tb('size 5')}</MCol><MCol :size="7">${tb('size 7')}</MCol></MRow></div>`),
      todayNote: '16 different column sizes are used, including 5, 7, 11 and 21.',
      suggested: wrap(340, () => h(DsGrid, { gap: 16 }, () => [h('div', { class: 'ds-col-4', style: B }, 'ds-col-4'), h('div', { class: 'ds-col-8', style: B }, 'ds-col-8')])),
      change: 'Snaps to the common splits (3, 4, 6, 8, 12 of 12), so columns line up between pages.',
      count: used('MCol', 'size', ['1', '2', '5', '7', '9', '10', '11', '21', '24']),
    },
    {
      title: 'Even columns',
      where: 'Dashboards and forms in halves, thirds, quarters',
      from: ['MCol'],
      today: tpl(`<div style="width:340px"><MRow :gutter="8"><MCol :size="4">${tb('4')}</MCol><MCol :size="4">${tb('4')}</MCol><MCol :size="4">${tb('4')}</MCol></MRow></div>`),
      todayNote: 'Thirds with an 8px gutter.',
      suggested: wrap(340, () => h(DsGrid, { gap: 8 }, () => [1, 2, 3].map(() => h('div', { class: 'ds-col-4', style: B }, '4')))),
      same: true,
      change: 'Looks the same: the same 12-column sizes (ds-col-4 = size 4).',
      count: used('MCol', 'size', ['12', '6', '4', '3', '8']),
    },
    {
      title: 'Scrolling area',
      where: 'Work logs, comments, side panels',
      from: ['FlotoScrollView', 'BaseScrollView'],
      today: tpl(`<div style="width:260px;height:110px;border:1px solid var(--border-color);border-radius:4px;display:flex;flex-direction:column"><FlotoScrollView><div v-for="n in 6" :key="n" style="padding:6px 10px;font-size:12px;border-bottom:1px solid var(--border-color)">Work log {{ n }}</div></FlotoScrollView></div>`),
      todayNote: 'A special scroll component wraps every scrolling area.',
      suggested: scrollBox,
      same: true,
      change: 'Looks the same; a plain scrolling area (overflow: auto) in the layout, no extra component.',
      count: usesOf('FlotoScrollView'),
    },
    {
      title: 'Fixed area that fills the page',
      where: 'Page bodies that must not scroll as a whole',
      from: ['FlotoFixedView'],
      today: tpl(`<div style="width:300px;height:110px;display:flex;flex-direction:column;border:1px solid var(--border-color);border-radius:4px"><FlotoFixedView>${tb('Header')}<div style="flex:1"></div>${tb('Footer')}</FlotoFixedView></div>`),
      todayNote: 'A special component to make an area fill the height.',
      suggested: () => h('div', { style: 'width:300px;height:110px;border:1px solid var(--border-color);border-radius:4px' }, [h(DsStack, { justify: 'between', style: 'height:100%' }, () => [block('Header'), block('Footer')])]),
      same: true,
      change: 'Looks the same; a Stack that fills its parent.',
      count: usesOf('FlotoFixedView'),
    },
  ],
  sections: [
    {
      title: 'Stack · gap scale',
      hint: 'a 4px scale; nothing in between',
      items: GAPS.map((g) => ({ label: `gap ${g}`, render: () => h(DsStack, { direction: 'horizontal', gap: g }, () => [block('A'), block('B'), block('C')]) })),
    },
    {
      title: 'Stack · common layouts',
      items: [
        { label: 'vertical form · gap 16', render: () => h('div', { style: 'width:240px' }, h(DsStack, { gap: 16 }, () => [field('Subject'), field('Requester'), field('Category')])) },
        { label: 'header row · justify between', render: () => h('div', { style: 'width:320px' }, h(DsStack, { direction: 'horizontal', justify: 'between' }, () => [block('Title', 'background:none;padding:0;font-weight:600;font-size:14px'), h(DsStack, { direction: 'horizontal', gap: 8 }, () => [block('Action'), block('Primary')])])) },
        { label: 'wrap · chips', render: () => h('div', { style: 'width:220px' }, h(DsStack, { direction: 'horizontal', gap: 8, wrap: true }, () => ['Network', 'VPN', 'Laptop', 'Email', 'Access', 'Printer'].map((t) => block(t)))) },
      ],
    },
    {
      title: 'Grid · 12 columns',
      items: [
        {
          label: 'form: 6 + 6, 4 + 4 + 4, 12',
          render: () =>
            h('div', { style: 'width:560px' }, h(DsGrid, { gap: 16 }, () => [field('Requester', 'ds-col-6'), field('Department', 'ds-col-6'), field('Category', 'ds-col-4'), field('Priority', 'ds-col-4'), field('Urgency', 'ds-col-4'), field('Subject', 'ds-col-12')])),
        },
        { label: 'auto-fit cards · minItem 140', render: () => h('div', { style: 'width:560px' }, h(DsGrid, { minItem: 140, gap: 12 }, () => ['Open 128', 'Overdue 14', 'Due today 22', 'Unassigned 9', 'Resolved 310'].map((t) => block(t, 'height:56px')))) },
      ],
    },
  ],
  guidance: {
    do: [
      'Use Stack for anything one-dimensional; it replaces most MRow/MCol pairs.',
      'Take gaps from the scale: 4, 8, 12, 16, 24, 32.',
      'Use Grid with 6/6 or 4/4/4 for forms; one field per row on narrow screens.',
    ],
    dont: [
      'Don’t use MRow gutter=0 + MCol as a flex box.',
      'Don’t space children with margin utilities (mr-2, mt-3) inside a Stack.',
      'Don’t use odd spans (5, 7, 11, 21) or 24-column spans.',
    ],
  },
  migration: [
    { from: 'MRow gutter="0" / no gutter (flex row)', to: '<Stack direction="horizontal">', count: used('MRow', 'gutter', ['0', '(not set)']) },
    { from: 'MRow gutter 8 · 12 · 16 · 32', to: '<Grid :gap> (8 · 12 · 16 · 24)', count: used('MRow', 'gutter', ['5', '6', '8', '12', '16', '32', '(dynamic)']) },
    { from: 'MCol size 12 · 6 · 4 · 3 · 8', to: 'ds-col-12 · 6 · 4 · 3 · 8', count: used('MCol', 'size', ['12', '6', '4', '3', '8']) },
    { from: 'MCol size 1 · 2 · 5 · 7 · 9 · 10 · 11 · 21 · 24', to: 'nearest of 3 · 4 · 6 · 8 · 12, or Stack', count: used('MCol', 'size', ['1', '2', '5', '7', '9', '10', '11', '21', '24']) },
    { from: 'MCol no size / auto-size', to: 'Stack child (auto width)', count: used('MCol', 'size', ['(not set)']) },
    { from: '<FlotoFixedView> · <FlotoScrollView>', to: 'Stack with a scroll region (overflow: auto)', count: usesOf('FlotoFixedView') + usesOf('FlotoScrollView') },
  ],
}
