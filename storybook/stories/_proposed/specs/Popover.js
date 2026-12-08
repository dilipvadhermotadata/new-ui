/**
 * Suggested: Popover. Replaces MPopover.
 */
import { h, resolveComponent } from 'vue'
import DsPopover from '../DsPopover.vue'
import DsButton from '../DsButton.vue'
import usage from '../../_shared/usage.json'
import { used, usesOf, icon, col, usesOfAll, today } from '../helpers'
import { autoOpen } from '../../_shared/variant-helpers'
import DsTooltip from '../DsTooltip.vue'

const overlayClasses = Object.keys(usage.components.MPopover?.props?.overlayClassName || {}).filter((k) => !k.startsWith('(')).length
const field = (label, value) =>
  h('label', { style: 'display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--neutral-regular)' }, [
    label,
    h('span', { style: 'height:32px;display:flex;align-items:center;padding:0 10px;border:1px solid var(--border-color);border-radius:4px;color:var(--page-text-color);font-size:13px' }, value),
  ])
const footer = (primary = 'Apply') => () => [h(DsButton, { variant: 'secondary', size: 'sm' }, () => 'Cancel'), h(DsButton, { variant: 'primary', size: 'sm' }, () => primary)]
const trigger = (label = 'Filters', ic = 'filter') => () => h(DsButton, { variant: 'secondary', 'aria-expanded': 'true' }, { default: () => label, leading: icon(ic) })
const SLA_TEXT = 'Response due in 2h 14m. Resolution due in 1d 6h. Timers pause while the request is Pending.'

// Use-case rows: the product popover is opened after mount (it floats over the row's free space).
const open = (mode, render) => () => h('div', { style: 'min-height:190px' }, [autoOpen(mode, '0 0 0 0')(render())])
const mb = (label, props = {}) => h(resolveComponent('MButton'), props, () => label)
const mpop = (props, trig, title, content) =>
  today('MPopover', { placement: 'bottomLeft', ...props }, undefined, { trigger: trig, ...(title ? { title: () => title } : {}), content })

export default {
  id: 'Popover',
  group: 'Overlays',
  component: 'DsPopover',
  replaces: ['MPopover', 'FlotoExportPopover'],
  title: 'Popover',
  summary:
    'A small panel anchored to a button, for content that is richer than a tooltip but smaller than a dialog: details on demand, a quick filter, a short form. Opens on click, closes on Esc or outside click, and keeps focus inside while open.',
  before: `${usesOf('MPopover')} uses · ${overlayClasses} different overlayClassName styles · trigger click ${used('MPopover', 'trigger', ['click'])} / hover ${used('MPopover', 'trigger', ['hover'])} · custom overlayStyle in ${used('MPopover', 'overlayStyle', ['(dynamic)'])}`,
  after: '1 surface · 3 widths · optional title and footer · click only',
  useCases: [
    {
      title: 'Details on demand',
      where: 'SLA details, requester card, linked change',
      today: open('click', mpop({ trigger: 'click' }, () => mb('SLA', { variant: 'default' }), 'SLA', () => h('div', { style: 'max-width:260px' }, SLA_TEXT))),
      todayNote: 'Opens on click; width and style are set per screen.',
      suggested: () => h(DsPopover, { size: 'md', title: 'SLA', placement: 'bottom-start' }, { trigger: trigger('SLA', 'clock'), default: () => SLA_TEXT }),
      change: 'One panel style in three widths (240 / 320 / 400px) with an optional title.',
      count: used('MPopover', 'trigger', ['click', '(not set)', '']) - used('MPopover', 'overlayClassName', ['form-overlay', 'picker-overlay']),
    },
    {
      title: 'Small form or filter',
      where: 'Quick filters, column pickers, export options',
      today: open('click', mpop({ trigger: 'click', overlayClassName: 'form-overlay' }, () => mb('Filters', { variant: 'default' }), null, () =>
        h('div', { style: 'width:240px;display:flex;flex-direction:column;gap:8px' }, [
          h(resolveComponent('MInput'), { placeholder: 'Status' }),
          h('div', { style: 'display:flex;justify-content:flex-end;gap:8px' }, [mb('Cancel', { variant: 'default', size: 'small' }), mb('Apply', { size: 'small' })]),
        ]))),
      todayNote: `Each kind of popover has its own CSS class (form-overlay, picker-overlay … ${overlayClasses} in total).`,
      suggested: () => h(DsPopover, { title: 'Filters', placement: 'bottom-start' }, { trigger: trigger(), default: () => col([field('Status', 'Open, In progress')], 12), footer: footer() }),
      change: 'Title, body and a footer with Cancel / Apply; no per-screen CSS classes.',
      count: used('MPopover', 'overlayClassName', ['form-overlay', 'picker-overlay']),
    },
    {
      title: 'Opens on hover',
      where: 'Workflow info, help text',
      today: open('hover', mpop({ trigger: 'hover' }, () => h('span', { style: 'font-size:13px;border-bottom:1px dashed var(--neutral-regular)' }, 'Response time'), null, () => h('div', { style: 'max-width:240px' }, 'Measured from when the request was created until the first reply.'))),
      todayNote: 'Some popovers open on hover, so they disappear when the mouse moves to them.',
      suggested: () => h('div', { style: 'padding-top:56px' }, [h(DsTooltip, { open: true, content: 'Measured from when the request was created until the first reply.' }, { default: () => h('span', { style: 'font-size:13px;border-bottom:1px dashed var(--neutral-regular)' }, 'Response time') })]),
      change: 'Plain hover text becomes a Tooltip; anything you can click inside opens on click.',
      count: used('MPopover', 'trigger', ['hover']),
    },
    {
      from: ['FlotoExportPopover'],
      title: 'Export options',
      where: 'Export button on lists and reports',
      today: today('FlotoExportPopover', { exportFn: () => {}, downloadFn: () => {} }),
      todayNote: 'Its own popover with its own layout.',
      suggested: () => h(DsPopover, { title: 'Export', size: 'sm', placement: 'bottom-start' }, { trigger: trigger('Export', 'download'), default: () => col([field('Format', 'Excel (.xlsx)')], 12), footer: footer('Export') }),
      change: 'The shared popover with a title, a format field and Export / Cancel.',
      count: usesOf('FlotoExportPopover'),
    },
  ],
  api: [
    { prop: 'title', values: 'string', default: '—', note: 'Optional header. Needed when the popover has a form.' },
    { prop: 'size', values: 'sm 240 · md 320 · lg 400', default: 'md', note: 'Replaces per-page widths in overlayStyle.' },
    { prop: 'placement', values: 'bottom-start · bottom-end · top-start · top-end · left · right', default: 'bottom-start', note: 'Flips when there is no room.' },
    { prop: 'v-model:open', values: 'boolean', default: 'false', note: 'Opens on click only. Hover content is a Tooltip.' },
    { prop: '#trigger · #footer', values: 'slot', default: '—', note: 'Footer actions right-aligned, size sm: Cancel, then primary.' },
  ],
  sections: [
    {
      title: 'size',
      items: [
        { label: 'sm · 240', render: () => h(DsPopover, { size: 'sm' }, () => h('div', { style: 'color:var(--neutral-regular)' }, 'Created by Priya Shah on 12 Nov, 10:42')) },
        { label: 'md · 320', render: () => h(DsPopover, { size: 'md', title: 'SLA' }, () => SLA_TEXT) },
        { label: 'lg · 400', render: () => h(DsPopover, { size: 'lg', title: 'Linked change' }, () => 'CHG-208 · Upgrade core router firmware. Scheduled Sat 23 Nov, 22:00–23:30. Approved by CAB.') },
      ],
    },
    {
      title: 'parts',
      items: [
        { label: 'body only', render: () => h(DsPopover, { size: 'sm' }, () => 'Last synced 5 minutes ago.') },
        { label: 'title + body', render: () => h(DsPopover, { title: 'Requester' }, () => 'Rahul Mehta · Finance · Pune office · +91 98200 11223') },
        {
          label: 'title + form + footer',
          render: () => h(DsPopover, { title: 'Quick filter', size: 'md' }, { default: () => col([field('Status', 'Open, In progress'), field('Priority', 'High')], 12), footer: footer() }),
        },
      ],
    },
    {
      title: 'in context',
      hint: 'anchored under its trigger, bottom-start',
      items: [
        {
          label: 'filter button + popover',
          render: () => h(DsPopover, { title: 'Filters', placement: 'bottom-start' }, { trigger: trigger(), default: () => col([field('Assigned to', 'Me'), field('Status', 'Open')], 12), footer: footer() }),
        },
        {
          label: 'details on demand',
          render: () => h(DsPopover, { size: 'md', placement: 'bottom-start' }, { trigger: trigger('SLA', 'clock'), default: () => SLA_TEXT }),
        },
      ],
    },
  ],
  guidance: {
    do: [
      'Open popovers on click; use a Tooltip for hover text.',
      'Give a popover with a form a title and a footer with Cancel and one primary action.',
      'Return focus to the trigger when it closes.',
    ],
    dont: [
      'Don’t create a new overlayClassName for each popover: use size and slots.',
      'Don’t put long forms or tables in a popover: use a Drawer.',
      'Don’t open a popover from inside another popover.',
    ],
  },
  migration: [
    { from: 'trigger="click" or not set', to: 'v-model:open (click)', count: used('MPopover', 'trigger', ['click', '(not set)', '']) },
    { from: 'trigger="hover"', to: 'DsTooltip (text) or click popover (rich)', count: used('MPopover', 'trigger', ['hover']) },
    { from: `overlayClassName (${overlayClasses} different classes)`, to: 'removed: size + title + #footer', count: usesOf('MPopover') - used('MPopover', 'overlayClassName', ['(not set)']) },
    { from: 'overlayStyle (custom widths)', to: 'size="sm" · "md" · "lg"', count: used('MPopover', 'overlayStyle', ['(dynamic)']) },
    { from: 'placement bottomRight · bottomLeft · left · …', to: 'bottom-end · bottom-start · left · …', count: usesOf('MPopover') - used('MPopover', 'placement', ['(not set)', '(dynamic)']) },
    { from: '<FlotoExportPopover>', to: '<Popover> with a form + footer actions', count: usesOf('FlotoExportPopover') },
  ],
}
