/**
 * Suggested: Card. Replaces MCard.
 */
import { h, resolveComponent } from 'vue'
import DsCard from '../DsCard.vue'
import DsButton from '../DsButton.vue'
import DsBadge from '../DsBadge.vue'
import DsIcon from '../DsIcon.vue'
import DsDivider from '../DsDivider.vue'
import { used, usesOf, today, variants } from '../helpers'

const box = (w, child) => () => h('div', { style: `width:${w}px` }, [child()])
const body = 'Laptop does not boot after the latest BIOS update. Requester: Priya Sharma.'

// Use cases: the real product card today vs the suggested Card.
const short = 'Laptop does not boot after the BIOS update.'
const mcard = (props, title, content = short, slots = {}, w = 220) => () =>
  h('div', { style: `width:${w}px` }, [today('MCard', props, content, { header: () => title, ...slots })()])
const dcard = (props, title, content = short, slots = {}, w = 220) => () =>
  h('div', { style: `width:${w}px` }, [h(DsCard, { title, ...props }, { default: () => content, ...slots })])

export default {
  id: 'Card',
  group: 'Data display',
  component: 'DsCard',
  replaces: ['MCard'],
  title: 'Card',
  summary:
    'One surface: white, 1px border, 8px radius, no shadow. A card lifts only when the whole card is clickable. Header, body and footer slots; two paddings.',
  before: `${usesOf('MCard')} uses · bordered on/off · shadow on/off · type="inner" · hoverable · free bodyStyle`,
  after: '1 look · 2 paddings · interactive · selected',
  api: [
    { prop: 'title / #header', values: 'string · slot', default: '—', note: '14px semibold. #actions slot sits on the right (tertiary icon buttons).' },
    { prop: 'padding', values: 'sm 12px · md 16px', default: 'md', note: 'sm for dense dashboards and card lists.' },
    { prop: 'interactive', values: 'boolean', default: 'false', note: 'Whole card is a button: hover border + shadow, focus ring. No buttons inside it.' },
    { prop: 'selected', values: 'boolean', default: 'false', note: 'For choosing one card (templates, plans).' },
    { prop: '#footer', values: 'slot', default: '—', note: 'Meta line or actions, with a divider above.' },
  ],
  useCases: [
    {
      title: 'Dashboard widget',
      where: 'Widgets and summary boxes on overview pages',
      today: mcard({}, 'Open requests', '128'),
      todayNote: 'White card with a border and a header.',
      suggested: dcard({}, 'Open requests', '128'),
      change: 'Lighter header: smaller title and no line under it; 8px corners and two paddings.',
      count: used('MCard', 'shadow', ['(not set)']),
    },
    {
      title: 'Card without border or with shadow',
      where: 'Cards on grey backgrounds, highlighted boxes',
      today: variants([['bordered=false', mcard({ bordered: false }, 'Hardware issue', short, {}, 180)], ['shadow', mcard({ shadow: true }, 'Hardware issue', short, {}, 180)]]),
      todayNote: 'Some cards ask for no border, some add a shadow.',
      suggested: dcard({}, 'Hardware issue'),
      change: 'One look: border, no shadow. Only clickable cards lift on hover.',
      count: used('MCard', 'shadow', ['true', 'false', '(dynamic)']) + used('MCard', 'bordered', ['false', '(dynamic)']),
    },
    {
      title: 'Card inside a card',
      where: 'Sub-sections of a detail page',
      today: () => h('div', { style: 'width:260px' }, [today('MCard', {}, () => h(resolveComponent('MCard'), { type: 'inner' }, { header: () => 'Linked asset', default: () => 'LT-2231 · Dell Latitude' }), { header: () => 'Request' })()]),
      todayNote: 'A second card nested inside the outer card.',
      suggested: dcard({}, 'Request', [h('div', { style: 'font-weight:600;font-size:13px' }, 'Linked asset'), h(DsDivider, { spacing: 'sm' }), 'LT-2231 · Dell Latitude'], {}, 260),
      change: 'No cards inside cards; the inner part becomes a heading and a line.',
      count: used('MCard', 'type', ['inner']),
    },
    {
      title: 'Card with actions',
      where: 'Widget menu, edit and refresh in the header',
      today: mcard({}, 'REQ-1042', short, { extra: () => h('a', { href: 'javascript:;' }, 'Edit') }),
      todayNote: 'Actions are links or icons placed differently per screen.',
      suggested: dcard({}, 'REQ-1042', short, { actions: () => h(DsButton, { variant: 'tertiary', size: 'sm', iconOnly: true, 'aria-label': 'Edit' }, () => h(DsIcon, { name: 'pencil' })) }),
      change: 'Actions are icon buttons on the right of the header, the same on every card.',
    },
    {
      title: 'Custom padding',
      where: 'Dense dashboards',
      today: mcard({ bodyStyle: { padding: '4px' } }, 'Open requests', '128'),
      todayNote: 'Padding set by hand with bodyStyle.',
      suggested: dcard({ padding: 'sm' }, 'Open requests', '128'),
      change: 'Pick one of two paddings: sm (12px) or md (16px).',
      count: used('MCard', 'bodyStyle', ['(dynamic)']),
    },
  ],
  sections: [
    {
      title: 'anatomy',
      items: [
        { label: 'body only', render: box(280, () => h(DsCard, null, () => body)) },
        { label: 'title + body', render: box(280, () => h(DsCard, { title: 'Hardware issue' }, () => body)) },
        {
          label: 'title + actions + footer',
          render: box(300, () =>
            h(DsCard, { title: 'REQ-1042' }, {
              default: () => body,
              actions: () => h(DsButton, { variant: 'tertiary', size: 'sm', iconOnly: true, 'aria-label': 'More' }, () => h(DsIcon, { name: 'ellipsis-vertical' })),
              footer: () => [h(DsBadge, { tone: 'info', size: 'sm', label: 'In progress' }), h('span', null, 'Updated 2h ago')],
            })
          ),
        },
      ],
    },
    { title: 'padding', items: ['sm', 'md'].map((p) => ({ label: `${p} · ${p === 'sm' ? 12 : 16}px`, render: box(240, () => h(DsCard, { padding: p, title: 'Open requests' }, () => '128')) })) },
    {
      title: 'interactive states',
      hint: 'only cards that are a single click target',
      items: [
        { label: 'default', render: box(220, () => h(DsCard, { interactive: true, title: 'Incident' }, () => 'Something is broken')) },
        { label: 'hover', render: box(220, () => h(DsCard, { interactive: true, forceState: 'hover', title: 'Incident' }, () => 'Something is broken')) },
        { label: 'focus', render: box(220, () => h(DsCard, { interactive: true, forceState: 'focus', title: 'Incident' }, () => 'Something is broken')) },
        { label: 'selected', render: box(220, () => h(DsCard, { interactive: true, selected: true, title: 'Service request' }, () => 'I need something')) },
      ],
    },
  ],
  guidance: {
    do: [
      'Use cards to group related content on dashboards and overview pages.',
      'Put card actions in the header on the right, as tertiary icon buttons.',
      'Use the interactive card for “pick one” choices.',
    ],
    dont: [
      'Don’t nest cards in cards; use a Divider or a section heading.',
      'Don’t add shadows to static cards.',
      'Don’t put buttons inside an interactive card.',
      'Don’t pass bodyStyle for padding; pick sm or md.',
    ],
  },
  migration: [
    { from: 'default MCard', to: '<Card>', count: used('MCard', 'shadow', ['(not set)']) },
    { from: 'shadow true/false · bordered false', to: 'removed (one look)', count: used('MCard', 'shadow', ['true', 'false', '(dynamic)']) + used('MCard', 'bordered', ['false', '(dynamic)']) },
    { from: 'hoverable', to: 'interactive', count: used('MCard', 'hoverable', ['true', 'false']) },
    { from: 'type="inner" (card in a card)', to: 'section heading + Divider', count: used('MCard', 'type', ['inner']) },
    { from: 'bodyStyle', to: 'padding="sm" | "md"', count: used('MCard', 'bodyStyle', ['(dynamic)']) },
  ],
}
