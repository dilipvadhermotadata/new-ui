/**
 * Suggested: Divider. Replaces MDivider and FlotoDotSeparator.
 */
import { h } from 'vue'
import DsDivider from '../DsDivider.vue'
import DsButton from '../DsButton.vue'
import { used, usesOf, row, today, variants } from '../helpers'
import { text as bodyText } from '../samples'

const text = (t) => bodyText(t, { as: 'span' })
const hbox = (child) => () => h('div', { style: 'width:280px;font-size:13px' }, [text('Details'), child(), text('Activity')])

// Use cases: the real product divider today vs the suggested Divider.
const sbox = (child, w = 200) => () => h('div', { style: `width:${w}px;font-size:13px` }, [h('div', null, 'Details'), child(), h('div', null, 'Activity')])
const md = (props = {}, w) => sbox(today('MDivider', props), w)
const meta = (sep) => () => h('div', { style: 'font-size:12px;color:var(--neutral-regular);display:flex;align-items:center' }, ['REQ-1042', sep(), 'Priya Sharma', sep(), '2h ago'])
const tbar = (sep) => () => h('div', { style: 'display:flex;align-items:center;height:28px;font-size:13px' }, [h('span', null, 'Assign'), sep(), h('span', null, 'Close')])

export default {
  id: 'Divider',
  group: 'Data display',
  component: 'DsDivider',
  replaces: ['MDivider', 'FlotoDotSeparator'],
  title: 'Divider',
  summary: 'A 1px line in one colour, horizontal or vertical, with three spacings. Optional label. A “·” separator for inline metadata.',
  before: `${usesOf('MDivider') + usesOf('FlotoDotSeparator')} uses · 2 components · dark / light variants · dashed · type vs orientation`,
  after: '1 colour · 2 orientations · 3 spacings · label · dot',
  api: [
    { prop: 'orientation', values: 'horizontal · vertical', default: 'horizontal', note: 'vertical between toolbar groups and inline items.' },
    { prop: 'spacing', values: 'none · sm 8 · md 16', default: 'md', note: 'Margin on both sides, so layouts don’t add their own.' },
    { prop: 'label', values: 'string', default: '—', note: 'Text in the middle (“or”, “Yesterday”).' },
    { prop: 'dot', values: 'boolean', default: 'false', note: 'Inline “·” separator for metadata (replaces FlotoDotSeparator).' },
  ],
  useCases: [
    {
      title: 'Line between sections',
      where: 'Forms, drawers, detail panels',
      today: md({}, 280),
      todayNote: 'Thin grey line with space above and below.',
      suggested: sbox(() => h(DsDivider), 280),
      same: true,
      change: 'Looks the same; the space around it is one of three fixed options.',
      count: used('MDivider', 'dashed', ['(not set)']) - used('MDivider', 'darkVariant', ['true']) - used('MDivider', 'lightVariant', ['true']),
    },
    {
      title: 'Darker, lighter or dashed line',
      where: 'A few screens that restyle the line',
      today: variants([['darkVariant', md({ darkVariant: true }, 110)], ['lightVariant', md({ lightVariant: true }, 110)], ['dashed', md({ dashed: true }, 110)]]),
      todayNote: 'Three extra line styles.',
      suggested: sbox(() => h(DsDivider), 200),
      change: 'One line colour everywhere.',
      count: used('MDivider', 'darkVariant', ['true']) + used('MDivider', 'lightVariant', ['true']) + used('MDivider', 'dashed', ['true']),
    },
    {
      title: 'Between toolbar items',
      where: 'Groups of actions in a toolbar',
      today: tbar(today('MDivider', { type: 'vertical' })),
      todayNote: 'Short vertical line.',
      suggested: tbar(() => h(DsDivider, { orientation: 'vertical', spacing: 'sm' })),
      same: true,
      change: 'Looks the same; set with orientation="vertical".',
      count: used('MDivider', 'type', ['vertical']),
    },
    {
      title: 'Line with text',
      where: '"Yesterday" in activity, "or" between options',
      today: () => h('div', { style: 'width:280px' }, [today('MDivider', { orientation: 'end' }, 'Yesterday')()]),
      todayNote: 'Text placed at the end of the line.',
      suggested: () => h('div', { style: 'width:280px' }, [h(DsDivider, { label: 'Yesterday' })]),
      change: 'Text is always in the middle.',
      count: used('MDivider', 'orientation', ['end']),
    },
    {
      title: 'Dot between details',
      where: 'Ticket ID · requester · time',
      from: ['FlotoDotSeparator'],
      today: meta(today('FlotoDotSeparator')),
      todayNote: 'A separate dot component between metadata.',
      suggested: meta(() => h(DsDivider, { dot: true })),
      same: true,
      change: 'Looks the same; it is now part of Divider (dot).',
      count: usesOf('FlotoDotSeparator'),
    },
  ],
  sections: [
    { title: 'spacing', items: ['none', 'sm', 'md'].map((s) => ({ label: s, render: hbox(() => h(DsDivider, { spacing: s })) })) },
    {
      title: 'other forms',
      items: [
        { label: 'label', render: () => h('div', { style: 'width:280px' }, h(DsDivider, { label: 'Yesterday' })) },
        { label: 'vertical · toolbar', render: () => h('div', { style: 'display:flex;align-items:center;height:32px' }, [h(DsButton, { variant: 'tertiary', size: 'sm' }, () => 'Assign'), h(DsDivider, { orientation: 'vertical', spacing: 'sm' }), h(DsButton, { variant: 'tertiary', size: 'sm' }, () => 'Close')]) },
        { label: 'dot · inline meta', render: () => h('div', { style: 'font-size:12px;color:var(--neutral-regular)' }, ['REQ-1042', h(DsDivider, { dot: true }), 'Priya Sharma', h(DsDivider, { dot: true }), '2h ago']) },
      ],
    },
  ],
  guidance: {
    do: ['Prefer spacing and headings to lines; add a divider only where groups would blur.', 'Use the dot for inline metadata.'],
    dont: ['Don’t use dark/light/dashed variants; one colour.', 'Don’t add extra margins around a divider; pick a spacing.'],
  },
  migration: [
    { from: 'default MDivider', to: '<Divider>', count: used('MDivider', 'dashed', ['(not set)']) - used('MDivider', 'darkVariant', ['true']) - used('MDivider', 'lightVariant', ['true']) },
    { from: 'darkVariant · lightVariant · dashed', to: 'removed (one colour)', count: used('MDivider', 'darkVariant', ['true']) + used('MDivider', 'lightVariant', ['true']) + used('MDivider', 'dashed', ['true']) },
    { from: 'type="vertical"', to: 'orientation="vertical"', count: used('MDivider', 'type', ['vertical']) },
    { from: '<FlotoDotSeparator>', to: '<Divider dot>', count: usesOf('FlotoDotSeparator') },
  ],
}
