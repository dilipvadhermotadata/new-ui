/**
 * Suggested: Avatar. Replaces FlotoUserAvatar, MAvatar and FlotoAvatarName.
 */
import { h } from 'vue'
import DsAvatar from '../DsAvatar.vue'
import { used, usesOf, row, col, today, variants } from '../helpers'
import { avatarSvg } from '@sb/fixtures/base-components.js'

// Use cases: the real product avatar today vs the suggested Avatar.
const AARAV = avatarSvg('AS', '#3279be')
const fua = (props) => today('FlotoUserAvatar', { avatar: AARAV, ...props })
const ds = (props) => () => h(DsAvatar, { name: 'Aarav Shah', src: AARAV, ...props })

// Local placeholder photo (no external request).
const PHOTO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#c7d2fe"/><circle cx="40" cy="32" r="14" fill="#6366f1"/><path d="M14 80c3-16 14-24 26-24s23 8 26 24z" fill="#6366f1"/></svg>')
const a = (props) => () => h(DsAvatar, props)
const SIZES = { xs: 20, sm: 24, md: 32, lg: 40, xl: 64 }
const PEOPLE = ['Priya Sharma', 'Arjun Mehta', 'Neha Kapoor', 'Rahul Verma', 'Sara Khan', 'Vikram Rao']

export default {
  id: 'Avatar',
  group: 'Data display',
  component: 'DsAvatar',
  replaces: ['FlotoUserAvatar', 'MAvatar', 'FlotoAvatarName'],
  title: 'Avatar',
  summary:
    'People and teams, kept as the product shows them today: a square tile with 4px corners on the grey fill. Only the sizes are tidied into one scale, and initials show when there is no photo. Optional presence dot and a “+N” group.',
  before: `3 components · ${usesOf('FlotoUserAvatar') + usesOf('MAvatar') + usesOf('FlotoAvatarName')} uses · 11 size values (20, 24, 25, 30, 32, 35, 70, small, medium, large …)`,
  after: 'Same square look · 5 sizes (20 · 24 · 32 · 40 · 64) · initials fallback · presence dot',
  api: [
    { prop: 'name', values: 'string', default: '—', note: 'Gives initials, tooltip and accessible name.' },
    { prop: 'src', values: 'URL', default: '—', note: 'Falls back to initials, then to a person icon, if it fails.' },
    { prop: 'size', values: 'xs 20 · sm 24 · md 32 · lg 40 · xl 64', default: 'sm', note: 'xs in tables, sm in lists and fields, md in conversation, xl in profile headers. Product pixel sizes snap to the nearest step.' },
    { prop: 'shape', values: 'square · circle', default: 'square', note: 'square for people and teams, as in the product today. circle only for non-person marks.' },
    { prop: 'status', values: 'online · away · busy · offline', default: '—', note: 'Presence of technicians in chat and assignment.' },
  ],
  useCases: [
    {
      title: 'Person in a table row',
      where: 'Requester and assignee columns, lists',
      today: variants([['20', fua({ size: 20 })], ['small', fua({ size: 'small' })], ['24', fua({ size: 24 })], ['25', fua({ size: 25 })]]),
      todayNote: 'Square avatars in four different sizes (20, small, 24, 25) in the same kind of place.',
      suggested: () => row([ds({ size: 'xs' })(), ds({ size: 'sm' })()], 12),
      change: 'Same square avatar; one size for tables (xs, 20px) and one for lists and fields (sm, 24px) instead of four.',
      count: used('FlotoUserAvatar', 'size', ['20', 'small', '24', '25', 'medium']),
    },
    {
      title: 'Person in a conversation',
      where: 'Replies, chat, approvals',
      today: variants([['30', fua({ size: 30 })], ['32', fua({ size: 32 })], ['35', fua({ size: 35 })]]),
      todayNote: 'Three sizes a few pixels apart.',
      suggested: ds({ size: 'md' }),
      change: 'Same square avatar at one size, 32px.',
      count: used('FlotoUserAvatar', 'size', ['30', '32', '35']),
    },
    {
      title: 'Profile header',
      where: 'User profile and contact cards',
      today: variants([['70', fua({ size: 70 })], ['large', fua({ size: 'large' })]]),
      todayNote: 'Large avatars at 70px or the "large" size.',
      suggested: ds({ size: 'xl' }),
      change: 'Same large square avatar at 64px (one step of the scale) instead of 70px or "large".',
      count: used('FlotoUserAvatar', 'size', ['70', 'large']),
    },
    {
      title: 'Person without a photo',
      where: 'Users who never uploaded a picture',
      today: fua({ avatar: undefined, icon: 'user', size: 32 }),
      todayNote: 'The same grey person icon for everyone.',
      suggested: () => row([h(DsAvatar, { name: 'Priya Sharma', size: 'md' }), h(DsAvatar, { name: 'Rahul Verma', size: 'md' })], 8),
      change: 'Same grey tile, but shows the person’s initials when there is no photo; the person icon stays as the last fallback.',
      count: used('FlotoUserAvatar', 'avatar', ['(not set)']),
    },
    {
      title: 'Online status',
      where: 'Technicians in chat and assignment',
      today: fua({ size: 32, showOnlineStatus: true, isOnline: true }),
      todayNote: 'A dot for online or offline.',
      suggested: () => row(['online', 'away', 'busy'].map((s) => h(DsAvatar, { name: 'Aarav Shah', src: AARAV, size: 'md', status: s })), 8),
      change: 'Same dot in the same corner, plus away and busy.',
      count: used('FlotoUserAvatar', 'showOnlineStatus', ['true']),
    },
    {
      title: 'Avatar with name',
      where: 'Assignee field, approver list',
      from: ['FlotoAvatarName'],
      today: () => h('div', { style: 'width:220px' }, [today('FlotoAvatarName', { avatar: AARAV, name: 'Aarav Shah' })()]),
      todayNote: 'A separate component for avatar + name.',
      suggested: () => row([ds({ size: 'sm' })(), h('span', { style: 'font-size:13px' }, 'Aarav Shah')], 8),
      same: true,
      change: 'Looks the same; built from Avatar and the name text.',
      count: usesOf('FlotoAvatarName'),
    },
    {
      title: 'Team or group picture',
      where: 'Support groups, integrations',
      from: ['MAvatar'],
      today: today('MAvatar', { shape: 'square', size: 32, src: avatarSvg('NT', '#14a37f') }),
      todayNote: 'Square picture for a team.',
      suggested: () => h(DsAvatar, { name: 'Network Team', size: 'md', src: avatarSvg('NT', '#14a37f') }),
      same: true,
      change: 'Looks the same; the size comes from the 4-step scale.',
      count: usesOf('MAvatar'),
    },
  ],
  sections: [
    { title: 'size', items: Object.entries(SIZES).map(([s, px]) => ({ label: `${s} · ${px}px`, render: a({ name: 'Priya Sharma', size: s }) })) },
    {
      title: 'content',
      hint: 'image → initials → icon',
      items: [
        { label: 'initials', render: a({ name: 'Priya Sharma', size: 'md' }) },
        { label: 'image', render: a({ name: 'Arjun Mehta', size: 'md', src: PHOTO }) },
        { label: 'broken image → initials', render: a({ name: 'Arjun Mehta', size: 'md', src: '/not-found.png' }) },
        { label: 'no name → icon', render: a({ size: 'md' }) },
        { label: 'team', render: a({ name: 'Network Team', size: 'md' }) },
      ],
    },
    { title: 'people', hint: 'same grey tile as today; initials tell people apart', items: PEOPLE.slice(0, 4).map((n) => ({ label: n, render: a({ name: n, size: 'md' }) })) },
    { title: 'status', items: ['online', 'away', 'busy', 'offline'].map((s) => ({ label: s, render: a({ name: 'Neha Kapoor', size: 'md', status: s }) })) },
    {
      title: 'in context',
      items: [
        { label: 'group with +N', render: () => h('span', { class: 'ds-avatar-group' }, [...PEOPLE.slice(0, 4).map((n) => h(DsAvatar, { name: n, size: 'sm' })), h(DsAvatar, { name: '+3', size: 'sm' })]) },
        {
          label: 'assignee field',
          render: () =>
            row([h(DsAvatar, { name: 'Rahul Verma', size: 'sm', status: 'online' }), col([h('span', { style: 'font-size:13px' }, 'Rahul Verma'), h('span', { style: 'font-size:12px;color:var(--neutral-regular)' }, 'Network Team')], 0)], 8),
        },
      ],
    },
  ],
  guidance: {
    do: [
      'Always pass the name, even with an image: it is the alt text and tooltip.',
      'Keep avatars square, as the product shows them today.',
      'Show at most 4 avatars in a group, then +N.',
    ],
    dont: [
      'Don’t use pixel sizes outside the scale (25, 30, 35, 70).',
      'Don’t switch people to round avatars: every avatar in the product is square today.',
      'Don’t use the presence dot for ticket status; use a Badge.',
    ],
  },
  migration: [
    { from: 'size: 20 · small', to: 'size="xs" (20)', count: used('FlotoUserAvatar', 'size', ['20', 'small']) },
    { from: 'size: 24 · 25 · medium', to: 'size="sm" (24)', count: used('FlotoUserAvatar', 'size', ['24', '25', 'medium']) },
    { from: 'size: 30 · 32 · 35', to: 'size="md" (32)', count: used('FlotoUserAvatar', 'size', ['30', '32', '35']) },
    { from: 'size: 70 · large', to: 'size="xl" (64)', count: used('FlotoUserAvatar', 'size', ['70', 'large']) },
    { from: 'size bound to a variable / not set', to: 'review: pick from the scale', count: used('FlotoUserAvatar', 'size', ['(dynamic)', '(not set)']) },
    { from: '<MAvatar> · <FlotoAvatarName>', to: '<Avatar> (+ name text beside it)', count: usesOf('MAvatar') + usesOf('FlotoAvatarName') },
  ],
}
