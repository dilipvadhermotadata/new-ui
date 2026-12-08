/**
 * Suggested: Accordion. Replaces MCollapse, MCollapsePanel and FlotoExpandableView.
 */
import { h, resolveComponent } from 'vue'
import DsAccordion from '../DsAccordion.vue'
import { used, usesOf, usesOfAll, today, variants } from '../helpers'

// Use cases: the real product collapse today vs the suggested Accordion.
const panels = () => [
  h(resolveComponent('MCollapsePanel'), { key: 'details', header: 'Request details' }, () => 'Category: Hardware · Impact: Low'),
  h(resolveComponent('MCollapsePanel'), { key: 'sla', header: 'SLA' }, () => 'Resolution due today 17:30.'),
]
const mc = (props = {}, w = 190) => () => h('div', { style: `width:${w}px` }, [today('MCollapse', { defaultActiveKey: ['details'], ...props }, panels)()])
const accS = (props = {}, items, w = 300) => () => h('div', { style: `width:${w}px` }, [h(DsAccordion, { items: items || ITEMS_UC, modelValue: ['details'], ...props })])
const ITEMS_UC = [
  { key: 'details', title: 'Request details', content: 'Category: Hardware · Impact: Low' },
  { key: 'sla', title: 'SLA', content: 'Resolution due today 17:30.' },
]
const LONG = 'Since this morning, users on the 3rd floor cannot connect to the VPN from the guest Wi-Fi. The client shows "Authentication failed (error 691)" right after the MFA prompt is approved. Restarting the laptop does not help.'

const ITEMS = [
  { key: 'details', title: 'Request details', meta: '6 fields', content: 'Category: Hardware · Impact: Low · Urgency: High · Source: Email.' },
  { key: 'sla', title: 'SLA', meta: 'Due in 2h 15m', content: 'Response SLA met. Resolution due today 17:30.' },
  { key: 'custom', title: 'Additional fields', meta: '3 fields', content: 'Asset tag: LT-2231 · Location: Pune · Floor 4.' },
  { key: 'audit', title: 'Audit trail', disabled: true, content: '' },
]
const acc = (props, w = 420) => () => h('div', { style: `width:${w}px` }, [h(DsAccordion, { items: ITEMS, ...props })])

export default {
  id: 'Accordion',
  group: 'Data display',
  component: 'DsAccordion',
  replaces: ['MCollapse', 'MCollapsePanel', 'FlotoExpandableView', 'FlotoExpand', 'FlotoReadMore'],
  title: 'Accordion',
  summary:
    'Show and hide sections of a long form or detail panel. Two appearances, chevron always at the start, keyboard and screen-reader ready (button + aria-expanded).',
  before: `${usesOf('MCollapse') + usesOf('MCollapsePanel') + usesOf('FlotoExpandableView')} uses · bordered on/off · ghost · chevron start or end · accordion on/off`,
  after: '2 appearances · chevron at start · multiple on/off',
  api: [
    { prop: 'items', values: '[{ key, title, meta?, content, disabled? }]', default: '—', note: 'Or one <AccordionItem> per section.' },
    { prop: 'v-model', values: 'string[]', default: '[]', note: 'Open keys.' },
    { prop: 'multiple', values: 'boolean', default: 'true', note: 'false = only one open (old accordion="true").' },
    { prop: 'appearance', values: 'bordered · flush', default: 'bordered', note: 'flush for side panels and detail views (old bordered="false" / ghost).' },
  ],
  useCases: [
    {
      title: 'Sections in a form or panel',
      where: 'Request details, SLA and custom fields in a ticket',
      today: variants([['bordered', mc({})], ['bordered=false', mc({ bordered: false })], ['ghost', mc({ ghost: true })]]),
      todayNote: 'Three looks for the same thing: with a border, without a border, and "ghost".',
      suggested: () => h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, [accS({})(), accS({ appearance: 'flush' })()]),
      change: 'Two named looks: bordered (forms) and flush (side panels and drawers).',
      count: usesOf('MCollapse'),
    },
    {
      title: 'Expand arrow',
      where: 'The arrow on every section header',
      today: variants([['arrow at end', mc({ expandIconPosition: 'end' })], ['arrow at start', mc({ expandIconPosition: 'start' })]]),
      todayNote: 'The arrow is on the right on some screens and on the left on others.',
      suggested: accS({}),
      change: 'The arrow is always on the left, on every screen.',
      count: used('MCollapse', 'expandIconPosition', ['end', 'start']),
    },
    {
      title: 'Only one section open',
      where: 'FAQ lists, step-by-step settings',
      today: mc({ accordion: true }, 300),
      todayNote: 'Opening one section closes the others.',
      suggested: accS({ multiple: false }),
      same: true,
      change: 'Works the same; the setting is called multiple="false".',
      count: used('MCollapse', 'accordion', ['true']),
    },
    {
      title: 'One section',
      where: 'Each panel inside a collapse',
      from: ['MCollapsePanel'],
      today: mc({ bordered: false }, 300),
      todayNote: 'A separate panel component for every section.',
      suggested: accS({ appearance: 'flush' }),
      change: 'Sections are a list on the Accordion; title and content stay the same, the arrow moves to the left.',
      count: usesOf('MCollapsePanel'),
    },
    {
      title: 'Long text: Read more',
      where: 'Ticket description, remarks, approval notes',
      from: ['FlotoReadMore'],
      today: () => h('div', { style: 'width:300px' }, [today('FlotoReadMore', { height: 40 }, () => h('p', { style: 'margin:0' }, LONG))()]),
      todayNote: 'Text is cut at a fixed height with its own "Read more" link.',
      suggested: () => h('div', { style: 'width:300px;font-size:13px' }, [
        h('p', { style: 'margin:0 0 4px' }, LONG.split('. ')[0] + '.'),
        h(DsAccordion, { appearance: 'flush', items: [{ key: 'more', title: 'Show more', content: LONG.split('. ').slice(1).join('. ') }] }),
      ]),
      change: '"Show more" uses the same expand control as every other section.',
      count: usesOf('FlotoReadMore'),
    },
    {
      title: 'Slide-open animation',
      where: 'SLA details and extra fields that slide open',
      from: ['FlotoExpand'],
      today: () => h('div', { style: 'width:300px;font-size:13px' }, [today('FlotoExpand', {}, () => h('div', null, 'First response: 45 min of 1 h · Resolution: 6 h 10 min of 8 h'))()]),
      todayNote: 'A separate animation wrapper; each screen draws its own header and arrow.',
      suggested: accS({ appearance: 'flush', modelValue: ['sla'] }, [{ key: 'sla', title: 'SLA', content: 'First response: 45 min of 1 h · Resolution: 6 h 10 min of 8 h' }]),
      change: 'Built into the Accordion: one header, one arrow and one open/close motion.',
      count: usesOf('FlotoExpand'),
    },
    {
      title: 'Show / hide details link',
      where: 'Resolution details in a ticket',
      from: ['FlotoExpandableView'],
      today: () => h('div', { style: 'width:300px;font-size:13px' }, [today('FlotoExpandableView', { defaultExpanded: true }, () => h('div', { style: 'padding-top:8px' }, 'Re-imaged the VPN profile and updated the client.'), {
        trigger: ({ toggle, expanded }) => h(resolveComponent('FlotoAnchorLink'), { onClick: toggle }, () => [h(resolveComponent('MIcon'), { name: expanded ? 'chevron-down' : 'chevron-right' }), ' Resolution details']),
      })()]),
      todayNote: 'A link with an arrow that shows and hides the text below.',
      suggested: accS({ appearance: 'flush', modelValue: ['res'] }, [{ key: 'res', title: 'Resolution details', content: 'Re-imaged the VPN profile and updated the client.' }]),
      change: 'Becomes a flush Accordion section, so it looks like every other expandable section.',
      count: usesOf('FlotoExpandableView'),
    },
  ],
  sections: [
    {
      title: 'appearance',
      items: [
        { label: 'bordered', render: acc({ modelValue: ['details'] }) },
        { label: 'flush', render: acc({ appearance: 'flush', modelValue: ['sla'] }) },
      ],
    },
    {
      title: 'states',
      hint: 'closed · open · disabled (last row)',
      items: [
        { label: 'all closed', render: acc({}, 360) },
        { label: 'single open (multiple=false)', render: acc({ multiple: false, modelValue: ['custom'] }, 360) },
      ],
    },
  ],
  guidance: {
    do: [
      'Open the first or most important section by default.',
      'Show a short summary in meta (count, due time) so closed sections still inform.',
      'Use flush inside drawers and side panels.',
    ],
    dont: [
      'Don’t hide required form fields in a closed section.',
      'Don’t put the chevron on the right; one position everywhere.',
      'Don’t nest accordions.',
    ],
  },
  migration: [
    { from: 'bordered="false" · ghost', to: 'appearance="flush"', count: used('MCollapse', 'bordered', ['false']) + used('MCollapse', 'ghost', ['true']) },
    { from: 'default / bordered', to: 'appearance="bordered"', count: used('MCollapse', 'bordered', ['(not set)', 'true']) - used('MCollapse', 'ghost', ['true']) },
    { from: 'expandIconPosition="end" · "start"', to: 'removed (chevron always at start)', count: used('MCollapse', 'expandIconPosition', ['end', 'start']) },
    { from: 'accordion="true"', to: ':multiple="false"', count: used('MCollapse', 'accordion', ['true']) },
    { from: '<MCollapsePanel>', to: 'item in items / <AccordionItem>', count: usesOf('MCollapsePanel') },
    { from: '<FlotoExpandableView>', to: '<Accordion appearance="flush">', count: usesOf('FlotoExpandableView') },
    { from: '<FlotoExpand> (expand / collapse transition)', to: 'built into Accordion (one motion)', count: usesOf('FlotoExpand') },
    { from: '<FlotoReadMore> (show more / less text)', to: '<Accordion> disclosure "Show more"', count: usesOf('FlotoReadMore') },
  ],
}
