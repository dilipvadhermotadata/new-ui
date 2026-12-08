/**
 * Suggested: Timeline. Replaces MTimeline, MTimelineItem and MComment with one
 * activity feed for request history, audit trails, approvals and comments.
 */
import { h, resolveComponent } from 'vue'
import DsTimeline from '../DsTimeline.vue'
import DsCard from '../DsCard.vue'

import { used, usesOf, usesOfAll, cell, today } from '../helpers'

// Use cases: the real product timeline / comment today vs the suggested Timeline.
const mtl = (mode, items, w = 300) => () =>
  h('div', { style: `width:${w}px;font-size:13px` }, [
    today('MTimeline', { mode }, () => items.map(([color, t, dot]) => h(resolveComponent('MTimelineItem'), color ? { color } : {}, { default: () => t, ...(dot ? { dot: () => h(resolveComponent('MIcon'), { name: dot }) } : {}) })))(),
  ])
const HISTORY = [['green', 'Request created by Rahul Mehta · 16:10'], [null, 'Assigned to Network team · 16:12'], ['gray', 'Status Open → In progress · 10:42']]
const UC_FEED = [
  { marker: 'avatar', actor: 'Priya Shah', text: 'changed status', from: 'Open', to: 'In progress', fromTone: 'info', toTone: 'warning', time: '10:42' },
  { marker: 'icon', icon: 'user', actor: 'System', text: 'assigned to', to: 'Network team', time: '16:12' },
  { marker: 'dot', tone: 'brand', actor: 'Rahul Mehta', text: 'created the request', time: '16:10' },
]

const REPLACES = ['MTimeline', 'MTimelineItem', 'MComment']
const tl = (props, width = 460) => () => h('div', { style: `width:${width}px` }, [h(DsTimeline, props)])

const FEED = [
  { day: 'Today', marker: 'avatar', actor: 'Priya Shah', text: 'changed status', from: 'Open', to: 'In progress', fromTone: 'info', toTone: 'warning', time: '10:42' },
  { marker: 'avatar', actor: 'Priya Shah', text: 'replied to the requester', time: '10:40', body: 'Hi Rahul, I can see the VPN drops in the logs. Can you try the new client build and tell me if it still happens?' },
  { marker: 'icon', icon: 'clock', tone: 'warning', actor: 'SLA', text: 'response due in 30 minutes', time: '09:55' },
  { day: 'Yesterday', marker: 'icon', icon: 'user', actor: 'System', text: 'assigned to', to: 'Network team', time: '16:12' },
  { marker: 'dot', tone: 'brand', actor: 'Rahul Mehta', text: 'created the request via the portal', time: '16:10' },
]

export default {
  id: 'Timeline',
  group: 'Data display',
  component: 'DsTimeline',
  replaces: REPLACES,
  title: 'Timeline',
  summary:
    'One activity feed for history, audit trails, approvals and conversations. Each entry has the same parts: a marker, who, what, and when, with old → new values shown as Badges and comments as a card. Entries are grouped by day and the newest is on top.',
  before: `3 components (${usesOfAll(REPLACES)} uses): MTimeline ${usesOf('MTimeline')} (mode left ${used('MTimeline', 'mode', ['left'])}, alternate ${used('MTimeline', 'mode', ['alternate'])}), MTimelineItem ${usesOf('MTimelineItem')} with custom colours, MComment ${usesOf('MComment')} · most history and audit screens draw their own list`,
  after: '1 component · 3 markers (dot, icon, avatar) · 2 densities · comment and change entries',
  api: [
    { prop: 'items', values: '[{ day, marker, tone, icon, actor, text, from, to, time, body }]', default: '[]', note: 'day starts a group ("Today"); from/to render as Badges; body renders a comment card.' },
    { prop: 'marker', values: 'dot · icon · avatar', default: 'dot', note: 'avatar for people, icon for system events (SLA, assignment), dot for simple steps.' },
    { prop: 'tone', values: 'neutral · brand · info · success · warning · danger', default: 'neutral', note: 'Colours the marker only, never the text.' },
    { prop: 'density', values: 'comfortable · compact', default: 'comfortable', note: 'compact in side panels and drawers.' },
    { prop: 'more', values: 'boolean', default: 'false', note: '"Load older activity" at the end instead of paging.' },
  ],
  useCases: [
    {
      title: 'Request history',
      where: 'History and audit tabs of a ticket or asset',
      today: mtl('left', HISTORY),
      todayNote: 'Plain lines of text next to coloured circles; each screen writes them differently.',
      suggested: tl({ items: UC_FEED, density: 'compact' }, 320),
      change: 'Every entry shows who, what and when; old → new values appear as Badges.',
      count: used('MTimeline', 'mode', ['left']),
    },
    {
      title: 'Left-and-right layout',
      where: 'Approval history',
      today: mtl('alternate', HISTORY, 320),
      todayNote: 'Entries alternate between the left and right side.',
      suggested: tl({ items: UC_FEED, density: 'compact' }, 320),
      change: 'One column, newest on top, easier to scan.',
      count: used('MTimeline', 'mode', ['alternate']),
    },
    {
      title: 'System event',
      where: 'SLA warnings, automatic assignment',
      today: mtl('left', [[null, 'SLA response due in 30 minutes · 09:55', 'clock']]),
      todayNote: 'An icon instead of the circle, styled by each screen.',
      suggested: tl({ items: [{ marker: 'icon', icon: 'clock', tone: 'warning', actor: 'SLA', text: 'response due in 30 minutes', time: '09:55' }] }, 320),
      change: 'Icon marker with a tone; the text names the source (SLA, System).',
    },
    {
      title: 'Coloured markers',
      where: 'Each entry in a timeline',
      from: ['MTimelineItem'],
      today: mtl('left', [['green', 'Approved'], ['red', 'SLA violated'], ['#8e5ad6', 'Custom colour']]),
      todayNote: 'Any colour, including custom hex values.',
      suggested: tl({ items: [
        { marker: 'dot', tone: 'success', actor: 'Approval', text: 'approved', time: '10:15' },
        { marker: 'dot', tone: 'danger', actor: 'SLA', text: 'violated', time: '11:00' },
      ] }, 320),
      change: 'Six fixed tones, used on the marker only.',
      count: usesOf('MTimelineItem'),
    },
    {
      title: 'Comment / reply',
      where: 'Conversation on a request',
      from: ['MComment'],
      today: () => h('div', { style: 'width:320px' }, [today('MComment', { author: 'Priya Shah · Technician', datetime: 'Today, 10:40' }, undefined, {
        content: () => h('p', { style: 'margin:0' }, 'Can you try the new VPN client build and tell me if it still drops?'),
      })()]),
      todayNote: 'A separate comment layout, different from the history list.',
      suggested: tl({ items: [{ marker: 'avatar', actor: 'Priya Shah', text: 'replied', time: '10:40', body: 'Can you try the new VPN client build and tell me if it still drops?' }] }, 320),
      change: 'Comments are entries in the same feed, shown in a card.',
      count: usesOf('MComment'),
    },
  ],
  sections: [
    {
      title: 'markers',
      items: [
        cell('avatar (people)', tl({ items: [{ ...FEED[0], day: undefined }] }, 420)),
        cell('icon (system events)', tl({ items: [FEED[2]] }, 360)),
        cell('dot (simple steps)', tl({ items: [FEED[4]] }, 360)),
      ],
    },
    {
      title: 'entry types',
      items: [
        cell('change: old → new as Badges', tl({ items: [{ marker: 'avatar', actor: 'Amit Rao', text: 'changed priority', from: 'Low', to: 'High', toTone: 'danger', time: '11:05' }] }, 420)),
        cell('comment', tl({ items: [FEED[1]] }, 420)),
      ],
    },
    {
      title: 'density',
      items: [
        cell('comfortable (default)', tl({ items: FEED.slice(2, 5) }, 400)),
        cell('compact (side panel)', tl({ items: FEED.slice(2, 5), density: 'compact' }, 400)),
      ],
    },
    {
      title: 'in context',
      hint: 'request history, grouped by day, newest first',
      items: [
        cell('history panel', () =>
          h('div', { style: 'width:560px' }, [
            h(DsCard, { title: 'Activity' }, () => h(DsTimeline, { items: FEED, more: true })),
          ])
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Put the newest entry on top and group entries by day.',
      'Write entries as "who · did what · when"; show changed values as old → new Badges.',
      'Use the avatar marker for people and the icon marker for system events.',
      'Show relative time ("10 minutes ago") with the exact time in a tooltip.',
    ],
    dont: [
      'Don’t alternate entries left and right; one column is easier to scan.',
      'Don’t colour the whole entry; tone only colours the marker.',
      'Don’t build a new list for each history or audit screen; use Timeline.',
      'Don’t page activity; use "Load older activity".',
    ],
  },
  migration: [
    { from: '<MTimeline mode="left">', to: '<Timeline>', count: used('MTimeline', 'mode', ['left']) },
    { from: '<MTimeline mode="alternate">', to: '<Timeline> (one column)', count: used('MTimeline', 'mode', ['alternate']) },
    { from: '<MTimelineItem color="…">', to: 'items[] with marker + tone', count: usesOf('MTimelineItem') },
    { from: '<MComment>', to: 'items[] entry with body', count: usesOf('MComment') },
  ],
}
