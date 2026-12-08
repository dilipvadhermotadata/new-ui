/**
 * Suggested: Icon. Replaces MIcon (same glyph names, fixed pixel scale).
 */
import { h, resolveComponent } from 'vue'
import DsIcon from '../DsIcon.vue'
import DsButton from '../DsButton.vue'
import { used, usesOf, row, today, variants } from '../helpers'

const ic = (props) => () => h(DsIcon, props)

// Use cases: the real product icon today vs the suggested Icon.
const mi = (props) => today('MIcon', props)
const withText = (render, label) => () => row([render(), h('span', { style: 'font-size:13px' }, label)], 6)
const SIZES = { xs: 12, sm: 16, md: 20, lg: 24 }

export default {
  id: 'Icon',
  group: 'Data display',
  component: 'DsIcon',
  replaces: ['MIcon'],
  title: 'Icon',
  summary:
    'One icon set (Lucide outline, 1.5px stroke) on a 4-step pixel scale. Icons take the text colour, so they match their label in every state and theme. An icon with meaning gets a label; an icon next to text is decorative.',
  before: `${usesOf('MIcon').toLocaleString('en-US')} uses · 17 size values (xs … 10x, px, "small", "m") · 2 icon sets (Lucide + Font Awesome light/solid)`,
  after: '4 sizes (12 · 16 · 20 · 24px) · 1 icon set · colour = currentColor',
  api: [
    { prop: 'name', values: 'icon name', default: '—', note: 'Same names as today (pencil, trash-alt, search …). Lucide glyphs; Font Awesome only as a fallback during migration.' },
    { prop: 'size', values: 'xs 12 · sm 16 · md 20 · lg 24', default: 'sm', note: 'sm next to 13–14px text and in buttons, xs in badges and dense tables, md in headers and empty states, lg for page-level illustrations only.' },
    { prop: 'tone', values: 'inherit · muted · primary · success · warning · danger', default: 'inherit', note: 'inherit for nearly everything. Status tones only when the icon itself carries the status.' },
    { prop: 'label', values: 'string', default: '—', note: 'Set it when the icon has meaning on its own (status, standalone). Without it the icon is aria-hidden.' },
    { prop: 'spin', values: 'boolean', default: 'false', note: 'Only for loading glyphs. Respects reduced motion.' },
  ],
  useCases: [
    {
      title: 'Icon next to text',
      where: 'Due time, labels, menu items',
      today: withText(mi({ name: 'clock' }), 'Due in 2h 15m'),
      todayNote: 'Icon at the default size next to the text.',
      suggested: withText(ic({ name: 'clock', tone: 'muted' }), 'Due in 2h 15m'),
      change: 'Same size (16px); the icon takes the text colour and comes from one icon set.',
      count: used('MIcon', 'size', ['(not set)']),
    },
    {
      title: 'Icon sizes',
      where: 'Headers, toolbars, tables',
      today: variants([['xs', mi({ name: 'pencil', size: 'xs' })], ['sm', mi({ name: 'pencil', size: 'sm' })], ['lg', mi({ name: 'pencil', size: 'lg' })], ['xl', mi({ name: 'pencil', size: 'xl' })], ['2x', mi({ name: 'pencil', size: '2x' })]]),
      todayNote: '17 size names (xs … 10x, px, "small", "m").',
      suggested: () => row(['xs', 'sm', 'md', 'lg'].map((s) => h(DsIcon, { name: 'pencil', size: s })), 16),
      change: 'Four fixed sizes: 12, 16, 20 and 24px.',
      count: usesOf('MIcon') - used('MIcon', 'size', ['(not set)']),
    },
    {
      title: 'Big icons in empty pages',
      where: 'No data, errors, onboarding',
      today: variants([['3x', mi({ name: 'inbox', size: '3x' })], ['5x', mi({ name: 'inbox', size: '5x' })]]),
      todayNote: 'Icons blown up to 3–10 times their size.',
      suggested: ic({ name: 'inbox', size: 'lg', tone: 'muted' }),
      change: 'Icons stop at 24px; empty pages use the EmptyState illustration instead.',
      count: used('MIcon', 'size', ['2x', '2xl', '3x', '4x', '5x', '10x']),
    },
    {
      title: 'Two icon styles mixed',
      where: 'The same screen uses different icon families',
      today: variants([['Font Awesome light', mi({ name: 'trash-alt', type: 'fal' })], ['Lucide', mi({ name: 'lucide-trash-2' })]]),
      todayNote: 'Font Awesome and Lucide icons appear side by side, with different line weights.',
      suggested: ic({ name: 'trash-2' }),
      change: 'One icon set with one line weight.',
      count: used('MIcon', 'type', ['fas', 'fal']),
    },
    {
      title: 'Close / remove icon',
      where: 'Close a dialog, clear a field, remove a tag',
      today: variants([['times', mi({ name: 'times' })], ['times-circle', mi({ name: 'times-circle' })]]),
      todayNote: 'Different glyphs for the same meaning.',
      suggested: ic({ name: 'x' }),
      change: 'One glyph per meaning: x means close.',
      count: used('MIcon', 'name', ['times', 'times-circle']),
    },
    {
      title: 'Icon in a button',
      where: 'Create, Export, row actions',
      today: () => today('MButton', { variant: 'primary' }, () => [h(resolveComponent('MIcon'), { name: 'plus', class: 'mr-1' }), 'Create'])(),
      todayNote: 'Icon placed inside the button label by hand.',
      suggested: () => h(DsButton, { variant: 'primary' }, { default: () => 'Create', leading: () => h(DsIcon, { name: 'plus' }) }),
      same: true,
      change: 'Looks the same; the icon follows the button colour automatically.',
    },
  ],
  sections: [
    {
      title: 'size',
      hint: 'a fixed pixel scale on a 4px grid',
      items: Object.entries(SIZES).map(([s, px]) => ({ label: `${s} · ${px}px`, render: ic({ name: 'pencil', size: s }) })),
    },
    {
      title: 'tone',
      hint: 'inherit by default; status tones only when the icon is the status',
      items: ['inherit', 'muted', 'primary', 'success', 'warning', 'danger'].map((t) => ({
        label: t,
        render: ic({ name: { inherit: 'pencil', muted: 'clock', primary: 'star', success: 'circle-check', warning: 'triangle-alert', danger: 'circle-x' }[t], tone: t, size: 'md' }),
      })),
    },
    {
      title: 'common glyphs',
      hint: 'one name per meaning: no "times" and "x" and "close" for the same thing',
      items: [
        ['plus', 'create'], ['pencil', 'edit'], ['trash-2', 'delete'], ['search', 'search'], ['funnel', 'filter'], ['download', 'download'],
        ['refresh-cw', 'refresh'], ['x', 'close'], ['ellipsis-vertical', 'more'], ['chevron-down', 'expand'], ['external-link', 'external'], ['paperclip', 'attach'],
      ].map(([n, m]) => ({ label: `${m} · ${n}`, render: ic({ name: n, size: 'md' }) })),
    },
    {
      title: 'in context',
      items: [
        { label: 'decorative: icon + text, no label', render: () => row([h(DsIcon, { name: 'clock', tone: 'muted' }), h('span', { style: 'font-size:13px' }, 'Due in 2h 15m')], 6) },
        { label: 'meaningful: label is read out', render: () => row([h(DsIcon, { name: 'triangle-alert', tone: 'warning', label: 'SLA at risk' }), h('span', { style: 'font-size:13px' }, 'REQ-1042')], 6) },
        { label: 'in a button: colour follows the button', render: () => row([h(DsButton, { variant: 'primary' }, { default: () => 'Create', leading: () => h(DsIcon, { name: 'plus' }) }), h(DsButton, { variant: 'tertiary', tone: 'danger', iconOnly: true, 'aria-label': 'Delete' }, { default: () => h(DsIcon, { name: 'trash-2' }) })]) },
      ],
    },
  ],
  guidance: {
    do: [
      'Use sm (16px) by default; it lines up with 13–14px text.',
      'Let icons inherit the text colour.',
      'Give a label to icons that stand alone or carry a status.',
      'Keep one glyph per meaning (see the list above).',
    ],
    dont: [
      'Don’t use 2x / 3x / 10x multipliers; pick a pixel size, or use an illustration.',
      'Don’t mix Font Awesome light and solid with Lucide in one view.',
      'Don’t colour icons for decoration; colour means status.',
      'Don’t rely on an icon alone for a button without an aria-label.',
    ],
  },
  migration: [
    { from: 'size: (not set) · md · sm · small · 1x', to: 'size="sm" (16px)', count: used('MIcon', 'size', ['(not set)', 'md', 'sm', 'small', '1x', 'm']) },
    { from: 'size: lg · xl', to: 'size="md" (20px)', count: used('MIcon', 'size', ['lg', 'xl', '20px']) },
    { from: 'size: xs', to: 'size="xs" (12px)', count: used('MIcon', 'size', ['xs']) },
    { from: 'size: 2x · 2xl · 3x · 4x · 5x · 10x', to: 'size="lg" (24px), or an empty-state illustration', count: used('MIcon', 'size', ['2x', '2xl', '3x', '4x', '5x', '10x']) },
    { from: 'type: fas · fal (Font Awesome)', to: 'Lucide glyph with the same meaning', count: used('MIcon', 'type', ['fas', 'fal']) },
    { from: 'size / type bound to a variable', to: 'review: map to the 4-step scale', count: used('MIcon', 'size', ['(dynamic)']) + used('MIcon', 'type', ['(dynamic)']) },
  ],
}
