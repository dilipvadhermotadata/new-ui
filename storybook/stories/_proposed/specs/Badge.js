/**
 * Suggested: Badge. Replaces MTag, MBadge, MCheckableTag, FlotoDot and FlotoPill.
 */
import { h, resolveComponent } from 'vue'
import DsBadge from '../DsBadge.vue'
import DsIcon from '../DsIcon.vue'

import { used, usesOf, row, today, variants } from '../helpers'

// Use cases: the real product tag / dot / count today vs the suggested Badge.
const mt = (props, label) => today('MTag', { closable: false, ...props }, label)
const dot = (size, bg, label) => () => row([h(resolveComponent('FlotoDot'), { size, bg }), h('span', { style: 'font-size:13px' }, label)], 6)
const bell = () => h('span', { style: 'display:inline-flex;width:32px;height:32px;border-radius:6px;background:var(--neutral-lightest);align-items:center;justify-content:center' }, [h(resolveComponent('MIcon'), { name: 'bell' })])

const TONES = ['neutral', 'brand', 'info', 'success', 'warning', 'danger']
const SAMPLE = { neutral: 'Closed', brand: 'New', info: 'In progress', success: 'Resolved', warning: 'Pending', danger: 'Overdue' }
const b = (props, label) => () => h(DsBadge, { label, ...props })

export default {
  id: 'Badge',
  group: 'Data display',
  component: 'DsBadge',
  replaces: ['MTag', 'MBadge', 'MCheckableTag', 'FlotoDot', 'FlotoPill'],
  title: 'Badge',
  summary:
    'One component for statuses, tags, counts and status dots. Six tones with a fixed meaning, three appearances, two sizes. Colour always comes with text, so status is never colour-only.',
  before: `5 components (MTag, MBadge, MCheckableTag, FlotoDot, FlotoPill) · ${usesOf('MTag') + usesOf('FlotoDot') + usesOf('MBadge') + usesOf('FlotoPill') + usesOf('MCheckableTag')} uses · 8+ tag colours · rounded on/off · dots in 6 sizes · free hex colours`,
  after: '6 tones × 4 appearances (subtle · solid · outline · plain) · 2 sizes · kinds: timer, key, money · dot · square count · removable',
  api: [
    { prop: 'tone', values: 'neutral · brand · info · success · warning · danger', default: 'neutral', note: 'Meaning, not decoration: success = done/healthy, warning = needs attention, danger = failed/overdue, info = in progress.' },
    { prop: 'appearance', values: 'subtle · solid · outline', default: 'subtle', note: 'subtle in tables and lists. solid for one high-signal status per view. outline for user-created tags.' },
    { prop: 'size', values: 'sm 20px · md 24px', default: 'md', note: 'sm in dense tables and next to titles.' },
    { prop: 'dot', values: 'boolean', default: 'false', note: 'Leading status dot (SLA, online, health).' },
    { prop: 'dotOnly + label', values: 'boolean', default: 'false', note: 'Just the 8px dot; label becomes its accessible name and tooltip.' },
    { prop: 'count', values: 'number', default: '—', note: 'Numeric pill. 100+ shows 99+.' },
    { prop: 'removable', values: 'boolean', default: 'false', note: 'Shows ×, emits remove. For filter chips and user tags.' },
    { prop: '#leading', values: 'slot', default: '—', note: '12px icon before the label.' },
    { prop: 'kind', values: 'label · timer · key · money', default: 'label', note: 'timer = SLA time left with an hourglass (tone: success on track, warning due soon, danger breached, neutral Met). key = record ID. money = amount. 22px, semibold.' },
    { prop: 'appearance="plain"', values: '—', default: '—', note: 'Status text: 6px dot + label in the text colour, no box. Status and priority in tables, headers and pickers.' },
  ],
  useCases: [
    {
      title: 'Ticket status',
      where: 'Status column in request and asset lists',
      today: variants([['success', mt({ variant: 'success' }, 'Resolved')], ['warning', mt({ variant: 'warning' }, 'Pending')], ['orange', mt({ variant: 'orange' }, 'On hold')], ['error', mt({ variant: 'error' }, 'Overdue')]]),
      todayNote: 'Colours are picked per screen; "warning" and "orange" both mean needs attention.',
      suggested: () => row([b({ tone: 'success' }, 'Resolved')(), b({ tone: 'warning' }, 'Pending')(), b({ tone: 'warning' }, 'On hold')(), b({ tone: 'danger' }, 'Overdue')()], 6),
      change: 'Six fixed tones; a status always gets the same colour on every screen.',
      count: used('MTag', 'variant', ['success', 'warning', 'orange', 'error', '(dynamic)']),
    },
    {
      title: 'Plain label',
      where: 'Group, category, "3 technicians"',
      today: variants([['(none)', mt({}, 'Network')], ['default', mt({ variant: 'default' }, 'Network')], ['neutral-lighter', mt({ variant: 'neutral-lighter' }, 'Network')]]),
      todayNote: 'Three grey styles for the same plain label.',
      suggested: b({ tone: 'neutral' }, 'Network'),
      change: 'One neutral style.',
      count: used('MTag', 'variant', ['(not set)', 'default', 'neutral-lighter']),
    },
    {
      title: 'Rounded or square',
      where: 'The same tag on different screens',
      today: variants([['square', mt({ variant: 'success' }, 'Active')], ['rounded', mt({ variant: 'success', rounded: true }, 'Active')]]),
      todayNote: 'Some screens round the corners, others don’t.',
      suggested: b({ tone: 'success' }, 'Active'),
      change: 'One shape everywhere.',
      count: used('MTag', 'rounded', ['true', '(dynamic)']),
    },
    {
      title: 'Removable tag',
      where: 'Tags on a ticket, selected values',
      today: mt({ closable: true, variant: 'neutral-lighter' }, 'VPN'),
      todayNote: 'Grey tag with an ×.',
      suggested: b({ tone: 'neutral', appearance: 'outline', removable: true }, 'VPN'),
      change: 'Outline style marks tags the user can remove; × has a label for screen readers.',
      count: used('MTag', 'closable', ['(dynamic)']),
    },
    {
      title: 'Status dot',
      where: 'Priority colour next to a label, legends, online state',
      from: ['FlotoDot'],
      today: variants([['8px', dot(8, 'var(--secondary-green)', 'Online')], ['12px', dot(12, '#f58518', 'High')], ['no text', () => h(resolveComponent('FlotoDot'), { size: 10, bg: '#e8833a' })]]),
      todayNote: 'Dots in 6 sizes and any colour, sometimes with no text.',
      suggested: () => row([b({ tone: 'success', dot: true }, 'Online')(), b({ tone: 'warning', dot: true }, 'High')()], 6),
      change: 'One 8px dot in one of six tones, always with a label.',
      count: usesOf('FlotoDot'),
    },
    {
      title: 'Unread count',
      where: 'Notifications, pending approvals',
      from: ['MBadge'],
      today: today('MBadge', { count: 12 }, bell),
      todayNote: 'Red bubble on the corner of an icon.',
      suggested: () => row([bell(), b({ tone: 'danger', appearance: 'solid', count: 12 })()], 6),
      change: 'Count is a small pill next to the icon; 100 and more shows 99+.',
      count: usesOf('MBadge'),
    },
    {
      title: 'Coloured pill',
      where: 'Status and priority in some list pages',
      from: ['FlotoPill'],
      today: variants([['background', today('FlotoPill', { background: true, color: '#f58518', label: 'In progress' })], ['dot', today('FlotoPill', { dot: true, color: '#e8833a', label: 'High' })]]),
      todayNote: 'Any colour passed in from data.',
      suggested: () => row([b({ tone: 'info' }, 'In progress')(), b({ tone: 'warning', dot: true }, 'High')()], 6),
      change: 'Same Badge with a fixed tone instead of a free colour.',
      count: usesOf('FlotoPill'),
    },
    {
      title: 'Filter chip',
      where: 'Quick filters (priority, status)',
      from: ['MCheckableTag'],
      today: variants([['on', today('MCheckableTag', { checked: true }, 'High')], ['off', today('MCheckableTag', { checked: false }, 'Low')]]),
      todayNote: 'Blue when on, plain text when off.',
      suggested: () => row([b({ tone: 'neutral', appearance: 'outline', removable: true }, 'Priority: High')()], 6),
      change: 'Chosen filters show as outline chips with × to remove.',
      count: usesOf('MCheckableTag'),
    },
  ],
  sections: [
    {
      title: 'kind (approved prototype)',
      hint: 'SLA timer, record key, money: 22px, semibold, figures line up',
      items: [
        { label: 'timer · on track', render: b({ kind: 'timer', tone: 'success' }, '2h') },
        { label: 'timer · due soon', render: b({ kind: 'timer', tone: 'warning' }, '5h') },
        { label: 'timer · breached', render: b({ kind: 'timer', tone: 'danger' }, '4d 6h') },
        { label: 'timer · met', render: b({ kind: 'timer', tone: 'neutral' }, 'Met') },
        { label: 'key', render: b({ kind: 'key' }, 'INC-30') },
        { label: 'money', render: b({ kind: 'money', tone: 'danger' }, '$250.00') },
        { label: 'count (square, neutral)', render: b({ count: 16 }) },
      ],
    },
    {
      title: 'appearance="plain" (status text)',
      hint: 'dot + text, no box',
      items: [
        ['info', 'Open'], ['info', 'In Progress'], ['warning', 'Pending'], ['warning', 'On Hold'], ['success', 'Resolved'], ['neutral', 'Closed'], ['danger', 'Cancelled'],
        ['success', 'Low'], ['warning', 'Medium'], ['danger', 'High'],
      ].map(([t, l]) => ({ label: `${t} · ${l}`, render: b({ tone: t, appearance: 'plain' }, l) })),
    },
    {
      title: 'tone × appearance',
      hint: 'six meanings, three weights',
      items: TONES.flatMap((t) => ['subtle', 'solid', 'outline'].map((a) => ({ label: `${t} · ${a}`, render: b({ tone: t, appearance: a }, SAMPLE[t]) }))),
    },
    {
      title: 'size',
      items: ['sm', 'md'].map((s) => ({ label: `${s} · ${s === 'sm' ? 20 : 24}px`, render: b({ tone: 'info', size: s }, 'In progress') })),
    },
    {
      title: 'options',
      items: [
        { label: 'dot', render: b({ tone: 'success', dot: true }, 'Within SLA') },
        { label: 'dot · danger', render: b({ tone: 'danger', dot: true }, 'SLA breached') },
        { label: 'dotOnly', render: () => row([h(DsBadge, { dotOnly: true, tone: 'success', label: 'Online' }), h('span', { style: 'font-size:13px' }, 'Online')], 6) },
        { label: '#leading icon', render: () => h(DsBadge, { tone: 'warning', label: 'High' }, { leading: () => h(DsIcon, { name: 'flag', size: 'xs' }) }) },
        { label: 'count', render: b({ tone: 'neutral', count: 12 }) },
        { label: 'count · 99+', render: b({ tone: 'danger', appearance: 'solid', count: 240 }) },
        { label: 'removable', render: b({ tone: 'neutral', appearance: 'outline', removable: true }, 'VPN') },
        { label: 'long text truncates', render: () => h('div', { style: 'width:140px' }, h(DsBadge, { label: 'Waiting for third-party vendor response' })) },
      ],
    },
    {
      title: 'in context',
      items: [
        {
          label: 'ticket row: status + priority + count',
          render: () =>
            row([
              h('span', { style: 'font-size:13px;font-weight:500' }, 'REQ-1042 · Laptop not booting'),
              h(DsBadge, { tone: 'info', size: 'sm', label: 'In progress' }),
              h(DsBadge, { tone: 'warning', size: 'sm', appearance: 'outline', label: 'High' }),
              h(DsBadge, { tone: 'neutral', size: 'sm', count: 3 }),
            ], 8),
        },
        {
          label: 'filter chips',
          render: () => row(['Status: Open', 'Group: Network', 'Assigned to me'].map((t) => h(DsBadge, { tone: 'neutral', appearance: 'outline', removable: true, label: t })), 6),
        },
      ],
    },
  ],
  guidance: {
    do: [
      'Map every product status to one of the six tones, once, in a shared table.',
      'Always show the text; the colour supports it.',
      'Use subtle in lists and tables so the content stays readable.',
      'Use outline + removable for tags users create or filters they set.',
    ],
    dont: [
      'Don’t pass hex colours or theme colour names (orange, neutral-lighter) to a badge.',
      'Don’t make a badge clickable; use a Button, Link or filter chip in a Select.',
      'Don’t use more than one solid badge per row.',
      'Don’t use a bare dot without a label or tooltip.',
    ],
  },
  migration: [
    { from: 'MTag variant: (none) · default · neutral-lighter', to: 'tone="neutral"', count: used('MTag', 'variant', ['(not set)', 'default', 'neutral-lighter']) },
    { from: 'MTag variant: success · warning · orange · error', to: 'tone="success" · "warning" · "danger"', count: used('MTag', 'variant', ['success', 'warning', 'orange', 'error']) },
    { from: 'MTag variant bound to a status colour', to: 'tone from the shared status → tone table', count: used('MTag', 'variant', ['(dynamic)']) },
    { from: 'MTag rounded · size large/sm', to: 'removed (one shape) · size sm/md', count: used('MTag', 'rounded', ['true', '(dynamic)']) + used('MTag', 'size', ['large', 'sm']) },
    { from: '<MBadge :count>', to: '<Badge :count>', count: usesOf('MBadge') },
    { from: '<FlotoDot :bg> (6 sizes, any colour)', to: '<Badge dot-only :tone label>', count: usesOf('FlotoDot') },
    { from: '<FlotoPill> · <MCheckableTag>', to: '<Badge appearance="outline"> / filter chip', count: usesOf('FlotoPill') + usesOf('MCheckableTag') },
  ],
}
