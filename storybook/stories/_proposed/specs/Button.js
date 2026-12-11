/**
 * Suggested: Button. Replaces MButton, FlotoDeleteBtn, FlotoBackButton and
 * FlotoLink used as a button.
 */
import { h, resolveComponent } from 'vue'
import DsButton from '../DsButton.vue'
import DsIcon from '../DsIcon.vue'
import { used, usesOf, icon, usesOfAll, today, variants, row } from '../helpers'

const btn = (props, label = 'Button', slots = {}) => () => h(DsButton, props, { default: () => label, ...slots })
const BUTTON_VARIANTS = ['primary', 'secondary', 'tertiary', 'link']
// Link-style button with our Icon before or after the text, at rest or forced to hover.
const lk = (label, { lead, trail, state } = {}) => () =>
  h(DsButton, { variant: 'link', forceState: state }, {
    ...(lead ? { leading: () => h(DsIcon, { name: lead }) } : {}),
    default: () => label,
    ...(trail ? { trailing: () => h(DsIcon, { name: trail }) } : {}),
  })
const mlk = (label, lead) => () => h(resolveComponent('MButton'), { variant: 'link' }, () => [lead ? h(resolveComponent('MIcon'), { name: lead, class: 'mr-1' }) : null, label])
const mb = (props, label = 'Save') => today('MButton', props, label)
const mbIcon = (props, name) => today('MButton', props, undefined, { default: icon(name) })
const dsIcon = (props, name, label) => () => h(DsButton, { iconOnly: true, 'aria-label': label, ...props }, { default: icon(name) })

export default {
  id: 'Button',
  group: 'Actions',
  component: 'DsButton',
  replaces: ['MButton', 'FlotoBackButton', 'FlotoLink', 'MFloatButton', 'MFloatButtonGroup', 'FlotoBorderedActions'],
  title: 'Button',
  summary:
    'Four emphasis levels and one danger tone, three sizes, and a square icon-only button. Same model as Carbon, Polaris and Atlassian: emphasis says how important the action is, tone says whether it is destructive. Built from the product’s own button: the same 30px height, 0.8rem text, 4px corners and primary / default / transparent colours; only the extra variants, sizes and shapes go.',
  before: '19 variants · 6 sizes · 4 shapes · shadow on/off · rounded on/off',
  after: '4 variants × 2 tones · 3 sizes · 1 shape',
  api: [
    { prop: 'variant', values: 'primary · secondary · tertiary · link', default: 'secondary', note: 'One primary per view. Secondary for everything else. Tertiary for toolbars, tables and icon buttons. Link inside text.' },
    { prop: 'tone', values: 'default · danger', default: 'default', note: 'danger for destructive actions (delete, remove, revoke) on any variant.' },
    { prop: 'size', values: 'sm 26px · md 30px · lg 36px', default: 'md', note: 'sm in dense tables and toolbars, lg only for empty states and onboarding.' },
    { prop: 'iconOnly', values: 'boolean', default: 'false', note: 'Square button. aria-label is required and also shown as a tooltip.' },
    { prop: 'loading / disabled / block', values: 'boolean', default: 'false', note: 'loading keeps the width and blocks clicks.' },
    { prop: '#leading / #trailing', values: 'slot', default: '—', note: 'Icon before or after the label. 16px icon, 6px gap.' },
  ],
  useCases: [
    {
      title: 'Main action',
      where: 'Save in a form footer, Create in a dialog',
      today: variants([['primary', mb({ variant: 'primary' })], ['primary-alt', mb({ variant: 'primary-alt' })], ['success', mb({ variant: 'success' })]]),
      todayNote: 'Three different filled styles are used for the main action, most with a drop shadow.',
      suggested: btn({ variant: 'primary' }, 'Save'),
      change: 'One main-action style: same dark fill, no shadow, square 4px corners.',
      count: used('MButton', 'variant', ['primary', '(not set)', 'primary-alt', 'success']),
    },
    {
      title: 'Other actions',
      where: 'Cancel, Back, Export, Add filter',
      today: variants([['default', mb({ variant: 'default' }, 'Cancel')], ['outline', mb({ variant: 'primary', outline: true }, 'Cancel')], ['dashed', mb({ variant: 'dashed' }, 'Cancel')], ['info', mb({ variant: 'info' }, 'Cancel')]]),
      todayNote: 'Four or more outlined / grey styles that look almost the same.',
      suggested: btn({ variant: 'secondary' }, 'Cancel'),
      change: 'One outlined style for every secondary action.',
      count: used('MButton', 'variant', ['default', 'outline', 'dashed', 'warning', 'info', 'secondary']),
    },
    {
      title: 'Quiet actions',
      where: 'Toolbar and table actions next to content',
      today: variants([['transparent', mb({ variant: 'transparent' }, 'Refresh')], ['neutral-lighter', mb({ variant: 'neutral-lighter' }, 'Refresh')], ['neutral', mb({ variant: 'neutral' }, 'Refresh')], ['text', mb({ variant: 'text' }, 'Refresh')]]),
      todayNote: 'Transparent, light-grey and grey-filled versions are mixed on the same screens.',
      suggested: btn({ variant: 'tertiary' }, 'Refresh'),
      change: 'One quiet style: no background until you hover it.',
      count: used('MButton', 'variant', ['transparent', 'text', 'ghost', 'neutral', 'neutral-light', 'neutral-lighter', 'neutral-lightest', 'icon', 'card-action']),
    },
    {
      title: 'Delete or remove',
      where: 'Delete request, Remove user, confirm dialogs',
      today: variants([['error', mb({ variant: 'error' }, 'Delete')], ['danger', mb({ danger: true }, 'Delete')]]),
      todayNote: 'Red styles come from two different settings (error variant, danger flag).',
      suggested: () => row([btn({ variant: 'primary', tone: 'danger' }, 'Delete')(), btn({ variant: 'secondary', tone: 'danger' }, 'Delete')()]),
      change: 'One red "danger" setting that works on the main or the outlined style.',
      count: used('MButton', 'variant', ['error']) + used('MButton', 'danger', ['true']) + usesOf('FlotoDeleteBtn'),
    },
    {
      title: 'Icon-only button',
      where: 'Edit / delete icons in table rows and cards',
      today: variants([['circle', mbIcon({ shape: 'circle', variant: 'transparent' }, 'pencil')], ['circle grey', mbIcon({ shape: 'circle', variant: 'neutral-lighter' }, 'pencil')], ['square', mbIcon({ variant: 'transparent' }, 'trash-alt')]]),
      todayNote: 'Round and square icon buttons of different sizes and backgrounds.',
      suggested: () => row([dsIcon({ variant: 'tertiary' }, 'pencil', 'Edit')(), dsIcon({ variant: 'tertiary', tone: 'danger' }, 'trash-alt', 'Delete')()], 4),
      change: 'Always square, same size as other buttons, with a label for screen readers and a tooltip.',
      count: used('MButton', 'shape', ['circle']),
    },
    {
      title: 'Small buttons',
      where: 'Dense tables, filters, toolbars',
      today: variants([['small', mb({ variant: 'default', size: 'small' }, 'Apply')], ['sm', mb({ variant: 'default', size: 'sm' }, 'Apply')]]),
      todayNote: 'Two names for the small size (small, sm) plus xs.',
      suggested: btn({ variant: 'secondary', size: 'sm' }, 'Apply'),
      change: 'One small size, 26px high (the product’s small toolbar button).',
      count: used('MButton', 'size', ['small', 'sm', 'xs']),
    },
    {
      title: 'Link-style action',
      where: '"Clear all", "Show all / Show less", "+ Add task", "View more ⌄" (12 uses)',
      today: variants([['text', mlk('Clear all')], ['icon before', mlk('Add task', 'plus')]]),
      todayNote: 'Ant’s own blue (#1677ff, not the product link colour), 15px side padding, a lighter blue on hover; screens remove the padding with !px-0.',
      suggested: variants([['text', lk('Clear all')], ['icon before', lk('Add task', { lead: 'plus' })], ['icon after', lk('View more', { trail: 'lucide-chevron-down' })]]),
      change: 'The text colour instead of blue, no padding (lines up with the text), dotted underline that turns solid on hover; the icon takes the same colour.',
      count: used('MButton', 'variant', ['link']),
    },
    {
      title: 'Saving in progress',
      where: 'Button shows a spinner while a request runs',
      today: mb({ variant: 'primary', loading: true }, 'Saving'),
      todayNote: 'Spinner inside the button while saving.',
      suggested: btn({ variant: 'primary', loading: true }, 'Saving'),
      same: true,
      change: 'Works the same; the button keeps its width so the layout does not jump.',
      count: used('MButton', 'loading', ['(dynamic)', 'true']),
    },
  ],
  sections: [
    {
      title: 'variant × tone',
      hint: 'top row: the four variants · bottom row: the same four with tone="danger"',
      grid: 'tone',
      items: [
        ...BUTTON_VARIANTS.map((v) => ({ label: v, render: btn({ variant: v }, v === 'link' ? 'Link' : 'Save') })),
        ...BUTTON_VARIANTS.map((v) => ({ label: `${v} · danger`, render: btn({ variant: v, tone: 'danger' }, 'Delete') })),
      ],
    },
    {
      title: 'size',
      items: ['sm', 'md', 'lg'].map((s) => ({ label: `${s} · ${{ sm: 28, md: 32, lg: 40 }[s]}px`, render: btn({ variant: 'primary', size: s }) })),
    },
    {
      title: 'states',
      hint: 'every variant has a visible hover, one focus ring and one disabled look',
      items: [
        ...['default', 'hover', 'focus', 'active'].map((st) => ({ label: st, render: btn({ variant: 'primary', forceState: st === 'default' ? undefined : st }) })),
        { label: 'loading', render: btn({ variant: 'primary', loading: true }, 'Saving') },
        { label: 'disabled', render: btn({ variant: 'primary', disabled: true }) },
        ...['default', 'hover', 'focus'].map((st) => ({ label: `secondary ${st}`, render: btn({ variant: 'secondary', forceState: st === 'default' ? undefined : st }) })),
        ...['default', 'hover'].map((st) => ({ label: `tertiary ${st}`, render: btn({ variant: 'tertiary', forceState: st === 'default' ? undefined : st }) })),
      ],
    },
    {
      title: 'with icon',
      items: [
        { label: '#leading', render: btn({ variant: 'primary' }, 'Create', { leading: icon('plus') }) },
        { label: '#leading · secondary', render: btn({ variant: 'secondary' }, 'Export', { leading: icon('download') }) },
        { label: '#trailing', render: btn({ variant: 'tertiary' }, 'More', { trailing: icon('chevron-down') }) },
      ],
    },
    {
      title: 'link',
      hint: 'variant="link": text only, an icon before (#leading) or after (#trailing) the text · default and hover',
      items: [
        { label: 'text · default', render: lk('Clear all') },
        { label: 'text · hover', render: lk('Clear all', { state: 'hover' }) },
        { label: 'icon before · default', render: lk('Add task', { lead: 'plus' }) },
        { label: 'icon before · hover', render: lk('Add task', { lead: 'plus', state: 'hover' }) },
        { label: 'icon after · default', render: lk('View more', { trail: 'lucide-chevron-down' }) },
        { label: 'icon after · hover', render: lk('View more', { trail: 'lucide-chevron-down', state: 'hover' }) },
      ],
    },
    {
      title: 'icon only',
      hint: 'replaces the 782 icon-only buttons (circle / neutral-lighter / transparent / icon)',
      items: [
        ...['tertiary', 'secondary', 'primary'].map((v) => ({ label: v, render: () => h(DsButton, { variant: v, iconOnly: true, 'aria-label': 'Edit' }, { default: icon('pencil') }) })),
        { label: 'tertiary · danger', render: () => h(DsButton, { variant: 'tertiary', tone: 'danger', iconOnly: true, 'aria-label': 'Delete' }, { default: icon('trash-alt') }) },
        ...['sm', 'lg'].map((s) => ({ label: `tertiary · ${s}`, render: () => h(DsButton, { variant: 'tertiary', size: s, iconOnly: true, 'aria-label': 'Edit' }, { default: icon('pencil') }) })),
      ],
    },
    {
      title: 'in context',
      hint: 'form footer and table row',
      items: [
        {
          label: 'form footer: one primary, then secondary',
          render: () => h('div', { style: 'display:flex;gap:8px' }, [h(DsButton, { variant: 'primary' }, () => 'Create request'), h(DsButton, { variant: 'secondary' }, () => 'Cancel')]),
        },
        {
          label: 'table row actions: tertiary icon buttons',
          render: () =>
            h('div', { style: 'display:flex;gap:2px' }, [
              h(DsButton, { variant: 'tertiary', size: 'sm', iconOnly: true, 'aria-label': 'Edit' }, { default: icon('pencil') }),
              h(DsButton, { variant: 'tertiary', size: 'sm', iconOnly: true, 'aria-label': 'Download' }, { default: icon('download') }),
              h(DsButton, { variant: 'tertiary', tone: 'danger', size: 'sm', iconOnly: true, 'aria-label': 'Delete' }, { default: icon('trash-alt') }),
            ]),
        },
        {
          label: 'confirm a destructive action',
          render: () => h('div', { style: 'display:flex;gap:8px' }, [h(DsButton, { variant: 'primary', tone: 'danger' }, () => 'Delete 3 requests'), h(DsButton, { variant: 'secondary' }, () => 'Keep them')]),
        },
      ],
    },
  ],
  guidance: {
    do: [
      'One primary button per view, for the main action.',
      'Put the primary action first in the footer (LTR: left), then secondary.',
      'Use tone="danger" for destructive actions, and confirm them.',
      'Give every icon-only button an aria-label; it doubles as the tooltip.',
      'Use verbs for labels: "Create request", not "OK".',
    ],
    dont: [
      'Don’t add colour variants (success, warning, info) to buttons: status colours belong to badges and alerts.',
      'Don’t restyle buttons with !important utility classes; ask for a variant instead.',
      'Don’t use shadows, round shapes or circle buttons for ordinary actions.',
      'Don’t put two primary buttons next to each other.',
    ],
  },
  migration: [
    { from: 'variant: primary · (none) · primary-alt · success', to: 'variant="primary"', count: used('MButton', 'variant', ['primary', '(not set)', 'primary-alt', 'success']) },
    { from: 'variant: default · outline · dashed · warning · info · secondary, and outline flag', to: 'variant="secondary" (dashed keeps a dashed border)', count: used('MButton', 'variant', ['default', 'outline', 'dashed', 'warning', 'info', 'secondary']) },
    { from: 'variant: transparent · text · ghost · neutral · neutral-light · neutral-lighter · neutral-lightest · icon · card-action', to: 'variant="tertiary"', count: used('MButton', 'variant', ['transparent', 'text', 'ghost', 'neutral', 'neutral-light', 'neutral-lighter', 'neutral-lightest', 'icon', 'card-action']) },
    { from: 'variant: error · danger prop', to: 'tone="danger" (+ the variant above)', count: used('MButton', 'variant', ['error']) + used('MButton', 'danger', ['true']) },
    { from: 'variant: link', to: 'variant="link"', count: used('MButton', 'variant', ['link']) },
    { from: 'shape="circle" with only an icon', to: 'iconOnly (square)', count: used('MButton', 'shape', ['circle']) },
    { from: 'size: small · sm · xs', to: 'size="sm"', count: used('MButton', 'size', ['small', 'sm', 'xs']) },
    { from: 'size: lg · large', to: 'size="lg"', count: used('MButton', 'size', ['lg', 'large']) },
    { from: ':shadow="false" · rounded · shape="round" · shape="square"', to: 'removed (one look)', count: used('MButton', 'shadow', ['false']) + used('MButton', 'rounded', ['true', 'false']) + used('MButton', 'shape', ['square', 'round']) },
    { from: 'type="primary" · "transparent" · "danger" (invalid)', to: 'removed (type is only button/submit/reset)', count: used('MButton', 'type', ['primary', 'transparent', 'danger']) },
    { from: '<FlotoDeleteBtn> (icon or text, with a confirm popover)', to: 'tone="danger" iconOnly inside ConfirmBubble (see ConfirmBubble)', count: usesOf('FlotoDeleteBtn') },
    { from: '<FlotoLink as-button> (router link styled as a button)', to: '<Button href> / :to', count: used('FlotoLink', 'asButton', ['true']) },
    { from: '<FlotoBackButton>', to: 'variant="tertiary" iconOnly + arrow-left', count: usesOf('FlotoBackButton') },
    { from: '<MFloatButton> · <MFloatButtonGroup>', to: 'variant="primary" iconOnly (floating position by layout)', count: usesOfAll(['MFloatButton', 'MFloatButtonGroup']) },
    { from: '<MConfirmBtn>', to: 'ConfirmBubble (see ConfirmBubble)', count: usesOf('MConfirmBtn') },
    { from: '<FlotoBorderedActions> (hover-revealed action group)', to: 'group of tertiary iconOnly buttons', count: usesOf('FlotoBorderedActions') },
  ],
}
