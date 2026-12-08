/**
 * Suggested: Tooltip. Replaces MTooltip.
 */
import { h, resolveComponent } from 'vue'
import DsTooltip from '../DsTooltip.vue'
import DsButton from '../DsButton.vue'
import usage from '../../_shared/usage.json'
import { used, usesOf, icon, row, today } from '../helpers'
import { autoOpen } from '../../_shared/variant-helpers'

const iconBtn = (name, label) => h(DsButton, { variant: 'secondary', iconOnly: true, 'aria-label': label }, { default: icon(name) })
const tip = (props, trigger) => () => h('div', { style: 'padding:48px 120px 72px' }, [h(DsTooltip, { open: true, ...props }, { default: () => trigger })])

// Use-case rows: the product tooltip is opened on hover after mount; the suggested one is shown open.
const mtip = (props, trig, text, pad = '44px 24px 8px') => () => autoOpen('hover', pad)(today('MTooltip', props, text, { trigger: trig })())
const dtip = (props, trig, pad = '44px 24px 8px') => () => h('div', { style: `padding:${pad}` }, [h(DsTooltip, { open: true, ...props }, { default: trig })])
const mIconBtn = (name, label) => h(resolveComponent('MButton'), { variant: 'transparent', shape: 'circle', 'aria-label': label }, () => h(resolveComponent('MIcon'), { name }))
const dIconBtn = (name, label) => h(DsButton, { variant: 'tertiary', iconOnly: true, 'aria-label': label }, { default: icon(name) })
const LONG = 'Unable to access VPN from the Pune office after the router upgrade'
const cut = () => h('span', { tabindex: 0, style: 'display:inline-block;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px' }, LONG)

export default {
  id: 'Tooltip',
  group: 'Overlays',
  component: 'DsTooltip',
  replaces: ['MTooltip'],
  title: 'Tooltip',
  summary:
    'A short text label that explains an icon or a truncated value. One dark style, plain text only. Shows after 400ms on hover and at once on keyboard focus. Anything with links, buttons or more than one sentence is a Popover.',
  before: `${usesOf('MTooltip')} uses · ${Object.keys(usage.components.MTooltip?.props?.placement || {}).filter((k) => !k.startsWith('(')).length} placements used · custom overlayStyle in ${used('MTooltip', 'overlayStyle', ['(dynamic)'])} · delay set in ${used('MTooltip', 'mouseEnterDelay', ['0.4', '(dynamic)'])}`,
  after: '1 style · 4 placements (auto-flip) · fixed delay · max 240px',
  useCases: [
    {
      title: 'Label for an icon button',
      where: 'Edit, Delete, Refresh icons in toolbars and rows',
      today: mtip({}, () => mIconBtn('pencil', 'Edit'), 'Edit'),
      todayNote: 'Dark bubble above the icon after a short delay.',
      suggested: dtip({ content: 'Edit' }, () => dIconBtn('pencil', 'Edit')),
      change: 'Smaller 12px text and a fixed 0.4s delay; every icon-only button gets one, with the same text as its screen-reader label.',
      count: used('MTooltip', 'placement', ['(not set)', 'top']),
    },
    {
      title: 'Full text of a cut-off value',
      where: 'Long request subjects, names in narrow columns',
      today: mtip({ overlayStyle: { maxWidth: '320px' } }, () => cut(), LONG, '72px 24px 8px'),
      todayNote: 'Width is set per screen (some 320px, some unlimited).',
      suggested: dtip({ content: LONG }, () => cut(), '72px 24px 8px'),
      change: 'Always wraps at 240px.',
      count: used('MTooltip', 'overlayStyle', ['(dynamic)']),
    },
    {
      title: 'Corner placements',
      where: 'Tooltips near the edge of a panel',
      today: mtip({ placement: 'topLeft' }, () => mIconBtn('info-circle', 'Info'), 'Pinned to the left edge'),
      todayNote: 'topLeft, topRight, bottomLeft, bottomRight are chosen by hand on each screen.',
      suggested: dtip({ content: 'Pinned to the left edge' }, () => dIconBtn('info-circle', 'Info')),
      change: 'Four placements only (top, bottom, left, right); the alignment and flipping are automatic.',
      count: used('MTooltip', 'placement', ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']),
    },
    {
      title: 'Below or beside',
      where: 'Header icons, side navigation',
      today: mtip({ placement: 'bottom' }, () => mIconBtn('bell', 'Notifications'), 'Notifications', '8px 24px 44px'),
      todayNote: 'Dark bubble below the icon.',
      suggested: dtip({ placement: 'bottom', content: 'Notifications' }, () => dIconBtn('bell', 'Notifications'), '8px 24px 44px'),
      change: 'Same place; the same smaller bubble and delay as every other tooltip.',
      count: used('MTooltip', 'placement', ['bottom', 'left', 'right']),
    },
  ],
  api: [
    { prop: 'content', values: 'string', default: '—', note: 'Plain text, ~80 characters max. No HTML.' },
    { prop: 'placement', values: 'top · bottom · left · right', default: 'top', note: 'Start/end alignment is automatic; the tooltip flips when there is no room.' },
    { prop: 'disabled', values: 'boolean', default: 'false', note: 'Hide it when the label is fully visible (e.g. not truncated).' },
    { prop: '(delay, style, width)', values: '—', default: 'fixed', note: '400ms show delay, 12px text, 240px max width: not configurable.' },
  ],
  sections: [
    {
      title: 'placement',
      items: ['top', 'bottom', 'left', 'right'].map((p) => ({ label: p, render: tip({ placement: p, content: 'Edit request' }, iconBtn('pencil', 'Edit')) })),
    },
    {
      title: 'content length',
      hint: 'wraps at 240px',
      items: [
        { label: 'short label', render: tip({ content: 'Delete' }, iconBtn('trash-alt', 'Delete')) },
        { label: 'truncated value', render: tip({ content: 'Unable to access VPN from the Pune office after the router upgrade' }, h('span', { style: 'display:inline-block;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px' }, 'Unable to access VPN from the Pune office after the router upgrade')) },
        { label: 'max width', render: tip({ placement: 'bottom', content: 'Response time is measured from the time the request was created until the first reply.' }, h('span', { style: 'font-size:13px;border-bottom:1px dashed var(--neutral-regular)' }, 'Response time')) },
      ],
    },
    {
      title: 'in context',
      hint: 'every icon-only button gets its aria-label as a tooltip',
      items: [
        {
          label: 'toolbar',
          render: () =>
            h('div', { style: 'padding:44px 24px 8px' }, [
              row([
                h(DsTooltip, { content: 'Refresh', open: true }, { default: () => h(DsButton, { variant: 'tertiary', iconOnly: true, 'aria-label': 'Refresh' }, { default: icon('sync') }) }),
                h(DsTooltip, { content: 'Export' }, { default: () => h(DsButton, { variant: 'tertiary', iconOnly: true, 'aria-label': 'Export' }, { default: icon('download') }) }),
                h(DsTooltip, { content: 'Delete' }, { default: () => h(DsButton, { variant: 'tertiary', tone: 'danger', iconOnly: true, 'aria-label': 'Delete' }, { default: icon('trash-alt') }) }),
              ], 2),
            ]),
        },
      ],
    },
  ],
  guidance: {
    do: [
      'Add a tooltip to every icon-only button (same text as its aria-label).',
      'Use it to show the full text of a truncated value.',
      'Keep it to a few words; start with a verb for actions.',
    ],
    dont: [
      'Don’t put links, buttons or images in a tooltip: use a Popover.',
      'Don’t repeat a visible label in a tooltip.',
      'Don’t hide information the user needs to finish a task in a tooltip.',
      'Don’t restyle tooltips per page (overlayStyle, overlayClassName).',
    ],
  },
  migration: [
    { from: 'placement not set', to: 'placement="top" (default)', count: used('MTooltip', 'placement', ['(not set)']) },
    { from: 'placement="top" · "topLeft" · "topRight"', to: 'placement="top"', count: used('MTooltip', 'placement', ['top', 'topLeft', 'topRight']) },
    { from: 'placement="bottom" · "bottomLeft" · "bottomRight"', to: 'placement="bottom"', count: used('MTooltip', 'placement', ['bottom', 'bottomLeft', 'bottomRight']) },
    { from: 'placement="left" · "right"', to: 'unchanged', count: used('MTooltip', 'placement', ['left', 'right']) },
    { from: 'overlayStyle · overlayClassName · mouseEnterDelay', to: 'removed (one style, fixed delay)', count: used('MTooltip', 'overlayStyle', ['(dynamic)']) + used('MTooltip', 'overlayClassName', ['(dynamic)']) + used('MTooltip', 'mouseEnterDelay', ['0.4', '(dynamic)']) },
  ],
}
