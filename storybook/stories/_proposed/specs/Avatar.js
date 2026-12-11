/**
 * Suggested: Avatar. Replaces FlotoUserAvatar, MAvatar and FlotoAvatarName.
 */
import { h } from 'vue'
import DsAvatar from '../DsAvatar.vue'
import DsAvatarGroup from '../DsAvatarGroup.vue'
import { PEOPLE as FACES } from '../samples'
import { used, usesOf, row, col, today, variants } from '../helpers'
import { avatarSvg } from '@sb/fixtures/base-components.js'

// Use cases: the real product avatar today vs the suggested Avatar.
const AARAV = avatarSvg('AS', '#3279be')
const fua = (props) => today('FlotoUserAvatar', { avatar: AARAV, ...props })
const ds = (props) => () => h(DsAvatar, { name: FACES[0].name, src: FACES[0].src, ...props })

// Local placeholder photo (no external request).
const PHOTO = FACES[3].src
const a = (props) => () => h(DsAvatar, props)
const SIZES = { xs: 20, sm: 24, md: 32, lg: 40, xl: 64 }
const NAMES = FACES.map((p) => p.name)
const label = (t) => h('div', { style: 'font-size:12px;color:var(--neutral-regular);margin:0 0 6px' }, t)
const stack = (...kids) => h('div', { style: 'display:flex;flex-direction:column;gap:14px' }, kids)

export default {
  id: 'Avatar',
  group: 'Data display',
  component: 'DsAvatar',
  replaces: ['FlotoUserAvatar', 'MAvatar', 'FlotoAvatarName'],
  title: 'Avatar',
  summary:
    'A person or a thing as a photo, two letters (initials) or an icon, in a square with rounded corners. The colour comes from the name, so one person is always one colour on every screen. Photo falls back to the letter. Optional online/offline dot, an edit button for your own photo, and AvatarGroup for several people.',
  before: `3 components · ${usesOf('FlotoUserAvatar') + usesOf('MAvatar') + usesOf('FlotoAvatarName')} uses · 11 size values (20, 24, 25, 30, 32, 35, 70, small, medium, large …)`,
  after: 'Square · 5 sizes (20 · 24 · 32 · 40 · 64) · photo → two letters → icon · colour from the name (or role: requester orange, technician blue) · online/offline dot · edit button · AvatarGroup (4 + "+N")',
  api: [
    { prop: 'name', values: 'string', default: '—', note: 'The person or thing. Gives the two letters (first + last name), the accessible name and the colour.' },
    { prop: 'src', values: 'URL', default: '—', note: 'Photo. Falls back to the letters if missing or broken — never an empty box.' },
    { prop: 'initials', values: 'string', default: 'first + last letter of name', note: 'Overrides the letters (two at most); "+N" for a count.' },
    { prop: 'role', values: 'requester · technician', default: '—', note: 'The colour says the role (approved prototype): requester orange, technician blue. Others keep the colour from the name.' },
    { prop: 'empty', values: 'boolean', default: 'false', note: 'Nobody assigned: a dashed empty square ("Unassigned").' },
    { prop: 'icon', values: 'icon name', default: '—', note: 'A thing rather than a person (team, group, service account). Icon on slate, sized to the box: 12 · 14 · 16 · 20 · 28.' },
    { prop: 'size', values: 'xs 20 · sm 24 · md 32 · lg 40 · xl 64', default: 'sm', note: 'xs dense table cells · sm lists, fields, pickers · md chat, cards, user menu · lg hover card, contact card · xl profile page and drawer. Old pixel sizes snap to the nearest step.' },
    { prop: 'tone', values: 'slate · blue · green · amber · rose · purple', default: 'from the name', note: 'Leave it unset: the name picks the colour, so the same person is the same colour everywhere. slate is kept for "+N", things and no name.' },
    { prop: 'status', values: 'online · offline', default: '—', note: 'Dot on the bottom-right corner, ringed in the page colour. Chat only.' },
    { prop: 'editable', values: 'boolean', default: 'false', note: 'Pencil button on the corner (your own profile). Opens the file picker; emits select(file).' },
    { prop: '<AvatarGroup :people :max :size>', values: '[{ name, src, role }] · 4', default: 'max 4', note: 'Overlapping squares with a 2px ring; 4 shown, the rest in a "+N" chip that opens a list; name tooltips.' },
  ],
  useCases: [
    {
      title: 'Person in a table row',
      where: 'Requester and assignee columns, lists',
      today: variants([['20', fua({ size: 20 })], ['small', fua({ size: 'small' })], ['24', fua({ size: 24 })], ['25', fua({ size: 25 })]]),
      todayNote: 'Square avatars in four different sizes (20, small, 24, 25) in the same kind of place.',
      suggested: () => row([ds({ size: 'xs' })(), ds({ size: 'sm' })()], 12),
      change: 'Two steps instead of four sizes: xs (20) in dense table cells, sm (24) in lists and fields.',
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
      suggested: () => row(FACES.slice(7).map((p) => h(DsAvatar, { name: p.name, size: 'md' })), 8),
      change: 'The initials (first + last name) on a colour that comes from the name, instead of the same grey icon for everyone; the icon stays only for unknown users.',
      count: used('FlotoUserAvatar', 'avatar', ['(not set)']),
    },
    {
      title: 'Online status',
      where: 'Technicians in chat and assignment',
      today: fua({ size: 32, showOnlineStatus: true, isOnline: true }),
      todayNote: 'A dot for online or offline.',
      suggested: () => row(['online', 'offline'].map((s) => h(DsAvatar, { name: 'Aarav Shah', src: FACES[0].src, size: 'md', status: s })), 8),
      change: 'Same dot in the same corner, online (green) or offline (grey), only in chat.',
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
      suggested: () => h(DsAvatar, { name: 'Network Team', size: 'md', icon: 'lucide-users' }),
      change: 'A team is a thing: the group icon on slate, so it never looks like a person.',
      count: usesOf('MAvatar'),
    },
  ],
  sections: [
    {
      title: 'role and nobody (approved prototype)',
      hint: 'two letters; colour says the role; dashed square for "Unassigned"',
      items: [
        { label: 'requester · orange', render: () => row([h(DsAvatar, { name: 'Jainam Shah', role: 'requester', size: 'xs' }), h('span', { style: 'font-size:13px;font-weight:500' }, 'Jainam Shah')], 8) },
        { label: 'technician · blue', render: () => row([h(DsAvatar, { name: 'Amou Desai', role: 'technician', size: 'xs' }), h('span', { style: 'font-size:13px;font-weight:500' }, 'Amou Desai')], 8) },
        { label: '20 · 32 · 40', render: () => row(['xs', 'md', 'lg'].map((sz) => h(DsAvatar, { name: 'Arnav Desai', role: 'requester', size: sz })), 10) },
        { label: 'empty (Unassigned)', render: () => row([h(DsAvatar, { empty: true, size: 'xs' }), h('span', { style: 'font-size:13px;font-weight:500' }, 'Unassigned')], 8) },
      ],
    },
    {
      title: 'size',
      hint: 'two letters at every size; corners 4 · 4 · 4 · 6 · 8',
      items: Object.entries(SIZES).map(([k, px]) => ({ label: `${k} · ${px}px`, render: () => row([h(DsAvatar, { name: NAMES[1], size: k }), h(DsAvatar, { name: NAMES[1], src: FACES[1].src, size: k })], 8) })),
    },
    {
      title: 'tone',
      hint: 'unset = from the name (same person, same colour); set one only for things like teams',
      items: [
        { label: 'explicit', render: () => row(['slate', 'blue', 'green', 'amber', 'rose', 'purple'].map((t) => h(DsAvatar, { name: t, tone: t, size: 'md' })), 6) },
        { label: 'from the name', render: () => row(NAMES.slice(0, 6).map((n) => h(DsAvatar, { name: n, size: 'md' })), 6) },
        { label: `${NAMES[2]}, three times — same colour`, render: () => row([1, 2, 3].map(() => h(DsAvatar, { name: NAMES[2], size: 'md' })), 6) },
      ],
    },
    {
      title: 'content',
      hint: 'photo → two letters → icon',
      items: [
        { label: 'photo', render: () => row(FACES.slice(0, 4).map((p) => h(DsAvatar, { name: p.name, src: p.src, size: 'md' })), 6) },
        { label: 'no photo → letters', render: () => row(FACES.slice(7).map((p) => h(DsAvatar, { name: p.name, size: 'md' })), 6) },
        { label: 'broken photo → letters', render: a({ name: NAMES[3], size: 'md', src: '/not-found.png' }) },
        { label: 'thing (team · group · service account)', render: () => row(['lucide-users', 'shield', 'bot', 'building-2'].map((i, n) => h(DsAvatar, { name: ['Network Team', 'Change Advisory Board', 'Automation', 'Motadata'][n], icon: i, size: 'md' })), 6) },
        { label: 'unknown / system → person icon', render: a({ size: 'md' }) },
      ],
    },
    {
      title: 'status',
      hint: 'chat only: a dot on the corner, ringed in the page colour',
      items: [
        { label: 'online', render: a({ name: NAMES[0], src: FACES[0].src, size: 'md', status: 'online' }) },
        { label: 'offline', render: a({ name: NAMES[4], src: FACES[4].src, size: 'md', status: 'offline' }) },
        { label: 'letters · online', render: a({ name: NAMES[7], size: 'md', status: 'online' }) },
        { label: 'every size', render: () => row(Object.keys(SIZES).map((k) => h(DsAvatar, { name: NAMES[5], src: FACES[5].src, size: k, status: 'online' })), 12) },
      ],
    },
    {
      title: 'edit',
      hint: 'own profile only: the pencil button opens the file picker',
      items: [
        { label: 'xl · photo', render: a({ name: NAMES[1], src: FACES[1].src, size: 'xl', editable: true }) },
        { label: 'xl · letters', render: a({ name: NAMES[8], size: 'xl', editable: true }) },
        { label: 'lg', render: a({ name: NAMES[0], src: FACES[0].src, size: 'lg', editable: true }) },
      ],
    },
    {
      title: 'group',
      hint: 'AvatarGroup: overlapping squares, 2px ring; 4 shown, the rest in a slate "+N" chip that opens a list; hover = name',
      items: [
        { label: 'default — 4, then "+N"', render: () => h(DsAvatarGroup, { people: FACES.slice(0, 6) }) },
        { label: 'max 3', render: () => h(DsAvatarGroup, { people: FACES.slice(0, 6), max: 3 }) },
        { label: 'letters', render: () => h(DsAvatarGroup, { people: FACES.map((p) => ({ name: p.name })), size: 'md' }) },
        { label: 'nothing hidden — no chip', render: () => h(DsAvatarGroup, { people: FACES.slice(0, 3), size: 'md' }) },
        { label: 'every size', render: () => stack(...Object.keys(SIZES).map((k) => h(DsAvatarGroup, { people: FACES.slice(0, 6), size: k }))) },
        { label: '"+N" open', render: () => h('div', { style: 'height:190px' }, [h(DsAvatarGroup, { people: FACES, staticMenu: true })]) },
      ],
    },
    {
      title: 'in context',
      items: [
        {
          label: 'assignee field',
          render: () => row([h(DsAvatar, { name: NAMES[2], src: FACES[2].src, size: 'sm' }), col([h('span', { style: 'font-size:13px' }, NAMES[2]), h('span', { style: 'font-size:12px;color:var(--neutral-regular)' }, 'Network Team')], 0)], 8),
        },
        {
          label: 'chat list',
          render: () => col(FACES.slice(0, 3).map((p, i) => row([h(DsAvatar, { name: p.name, src: p.src, size: 'md', status: i === 2 ? 'offline' : 'online' }), h('span', { style: 'font-size:13px' }, p.name)], 10)), 10),
        },
        { label: 'viewing this request', render: () => row([h(DsAvatarGroup, { people: FACES.slice(0, 7), size: 'sm' }), h('span', { style: 'font-size:12px;color:var(--neutral-regular)' }, '7 viewing')], 8) },
      ],
    },
  ],
  guidance: {
    do: [
      'Always pass the name, even with a photo: it gives the letters, the colour, the alt text and the tooltip.',
      'Leave tone unset for people, so the same person is the same colour on every screen.',
      'Use icon for things (team, group, service account) so they never look like a person.',
      'Show several people with AvatarGroup: 4, then a "+N" chip that opens the rest.',
    ],
    dont: [
      'Don’t use pixel sizes outside the scale (25, 30, 35, 50, 70).',
      'Don’t use round avatars: our system is square with rounded corners.',
      'Don’t pick a colour per row or per screen; don’t use slate for a person.',
      'Don’t use the presence dot for ticket status; use a Badge.',
    ],
  },
  migration: [
    { from: 'size: 20', to: 'size="xs" (20)', count: used('FlotoUserAvatar', 'size', ['20']) },
    { from: 'size: small · 24 · 25', to: 'size="sm" (24)', count: used('FlotoUserAvatar', 'size', ['small', '24', '25']) },
    { from: 'size: 30 · 32 · 35 · medium', to: 'size="md" (32)', count: used('FlotoUserAvatar', 'size', ['30', '32', '35', 'medium']) },
    { from: '<UsersAvatarList> · current-watching-users (round, overlapping)', to: '<AvatarGroup :people>' },
    { from: 'size: 70 · large', to: 'size="xl" (64)', count: used('FlotoUserAvatar', 'size', ['70', 'large']) },
    { from: 'size bound to a variable / not set', to: 'review: pick from the scale', count: used('FlotoUserAvatar', 'size', ['(dynamic)', '(not set)']) },
    { from: '<MAvatar> · <FlotoAvatarName>', to: '<Avatar> (+ name text beside it)', count: usesOf('MAvatar') + usesOf('FlotoAvatarName') },
  ],
}
