/**
 * Suggested: Alert. Replaces MAlert.
 */
import { h } from 'vue'
import DsAlert from '../DsAlert.vue'
import DsButton from '../DsButton.vue'
import { used, usesOf, col, today } from '../helpers'

const TONES = ['info', 'success', 'warning', 'danger']
const MSG = {
  // Real product messages (the product's English strings), not invented examples.
  info: 'This apply status is no longer available.',
  success: 'SSL certificate applied successfully.',
  warning: 'SSL certificate applied to some services.',
  danger: 'SSL certificate apply failed.',
}
const alert = (props, text, slots = {}) => () => h(DsAlert, props, { default: () => text, ...slots })
const link = (label) => () => h('a', { href: 'javascript:;' }, label)
const wide = (render) => () => h('div', { style: 'width:520px' }, [render()])
const narrow = (render) => () => h('div', { style: 'width:100%;max-width:440px' }, [render()])
/** Today: the product alert as it is written in the product (banner, default slot). */
const ma = (props, text) => narrow(today('MAlert', { banner: true, closable: false, ...props }, text))
const da = (props, text, slots) => narrow(alert(props, text, slots))

export default {
  id: 'Alert',
  group: 'Feedback',
  component: 'DsAlert',
  replaces: ['MAlert'],
  title: 'Alert',
  summary:
    'A message about the page or a section of it that stays until the problem is gone. Four tones, two placements: inline in the content, or a banner across the top of a page or panel. The icon is always shown, so the meaning never depends on colour alone.',
  before: `${usesOf('MAlert')} uses · ${used('MAlert', 'banner', ['true'])} are banner · icon hidden in ${used('MAlert', 'showIcon', ['false'])} · ${used('MAlert', 'type', ['error'])} are errors`,
  after: '4 tones × 2 variants · icon on by default (off only above a list) · optional title, action, dismiss',
  useCases: [
    {
      title: 'Something failed',
      where: 'Import errors, bulk-update errors, connection failed',
      today: ma({ type: 'error', showIcon: true }, MSG.danger),
      todayNote: 'Solid red strip ("error") with dark text; its icon is hard to see on the red.',
      suggested: da({ tone: 'danger' }, MSG.danger),
      change: 'The same soft tint as the other alerts in red (today a solid red block with white text), with a circled × icon on the title line.',
      count: used('MAlert', 'type', ['error']),
    },
    {
      title: 'Message without its icon',
      where: 'Bulk-update errors in lists, AI tool results',
      today: ma({ type: 'error', showIcon: false }, MSG.danger),
      todayNote: 'Almost half of the alerts hide the icon, so only the colour says it is an error.',
      suggested: da({ tone: 'danger' }, MSG.danger),
      change: 'The icon is on by default, so the meaning never depends on colour alone; it is turned off only for bulk-error banners above a list.',
      count: used('MAlert', 'showIcon', ['false']),
    },
    {
      title: 'Warning before a problem',
      where: 'Licence expiring, unanswered questions',
      today: ma({ type: 'warning', showIcon: true }, MSG.warning),
      todayNote: 'Light orange strip with an outline warning icon.',
      suggested: da({ tone: 'warning' }, MSG.warning),
      change: 'Same shape and spacing as every other alert, only the tone changes.',
      count: used('MAlert', 'type', ['warning']),
    },
    {
      title: 'Information',
      where: 'How a setting works, what happens next',
      today: ma({ type: 'info', showIcon: true }, MSG.info),
      todayNote: 'Blue strip with an outline info icon.',
      suggested: da({ tone: 'info' }, MSG.info),
      change: 'Same soft blue tint as today; the icon now sits on the title line instead of floating in the middle.',
      count: used('MAlert', 'type', ['info']),
    },
    {
      title: 'Success',
      where: 'Connection verified, import finished',
      today: ma({ type: 'success', showIcon: true }, MSG.success),
      todayNote: 'Green strip with a plain check mark.',
      suggested: da({ tone: 'success' }, MSG.success),
      change: 'Same soft green tint as today, with a circled tick on the title line. Confirmations of a click use a Toast instead.',
      count: used('MAlert', 'type', ['success']),
    },
    {
      title: 'Message the user can close',
      where: 'Tips and "what is new" notes',
      today: ma({ type: 'info', showIcon: true, closable: true }, 'Configure Security Questions?'),
      todayNote: 'Any alert can have a ×, errors included.',
      suggested: da({ tone: 'info', dismissible: true }, 'Configure Security Questions?'),
      change: 'Only information can be closed; errors stay until the problem is fixed.',
      count: used('MAlert', 'closable', ['true']),
    },
  ],
  api: [
    { prop: 'tone', values: 'info · success · warning · danger', default: 'info', note: 'danger for something that failed or blocks the user; warning for something that will fail soon.' },
    { prop: 'variant', values: 'inline · banner', default: 'inline', note: 'banner only at the top of a page, drawer or dialog; inline next to the content it is about.' },
    { prop: 'title', values: 'string', default: '—', note: 'Not used: no live screen has an alert with a title. Keep the message to one line.' },
    { prop: 'dismissible', values: 'boolean', default: 'false', note: 'Only for information. Errors stay until they are fixed.' },
    { prop: '#action', values: 'slot', default: '—', note: 'At most one action ("View error details", "Retry"): plain words with a small arrow at the end of the row, before the close control (no box). A link that is part of the sentence goes in the text instead.' },
  ],
  sections: [
    {
      title: 'tone · inline',
      hint: 'icon + tinted surface, 8px radius',
      items: TONES.map((t) => ({ label: t, render: wide(alert({ tone: t }, MSG[t])) })),
    },
    {
      title: 'tone · banner',
      hint: 'full width, no radius, top of a page or panel',
      items: TONES.map((t) => ({ label: `${t} · banner`, render: wide(alert({ tone: t, variant: 'banner' }, MSG[t])) })),
    },
    {
      title: 'options',
      items: [
        { label: '#action: plain words with an arrow, at the end of the row', render: wide(alert({ tone: 'danger' }, 'Requests bulk operation failed because of error.', { action: link('View error details') })) },
        { label: 'dismissible (info only)', render: wide(alert({ tone: 'info', dismissible: true }, 'Configure Security Questions?')) },
        { label: 'link in the sentence: Button variant="link", semi-bold, dotted → solid on hover', render: wide(alert({ tone: 'warning' }, ['Change schedule conflict detected. ', h(DsButton, { variant: 'link', href: 'javascript:;' }, () => 'Click here to view.')])) },
      ],
    },
    {
      title: 'in context',
      hint: 'banner at the top of a list, inline inside a dialog: the two places the live product uses alerts',
      items: [
        {
          label: 'list page: bulk update errors above the list',
          render: () =>
            h('div', { style: 'width:560px;border:1px solid var(--border-color);border-radius:8px;overflow:hidden' }, [
              h(DsAlert, { tone: 'danger', variant: 'banner' }, { default: () => 'Requests bulk operation failed because of error.', action: link('View error details') }),
              h('div', { style: 'padding:16px 20px;font-size:13px;color:var(--neutral-regular)' }, 'Requests list …'),
            ]),
        },
        {
          label: 'inline, inside the SSL certificate dialog',
          render: () =>
            col([
              h('div', { style: 'font-weight:600;font-size:14px' }, 'Apply SSL certificate'),
              h(DsAlert, { tone: 'warning' }, () => 'SSL certificate applied to some services.'),
            ], 8, 420),
        },
      ],
    },
  ],
  guidance: {
    do: [
      'Say what happened and what to do next, in one or two sentences.',
      'Put the alert next to what it is about; a banner only for the whole page.',
      'Keep error alerts until the problem is fixed.',
      'Use a Toast for "saved" and other confirmations of what the user just did.',
    ],
    dont: [
      'Don’t hide the icon: 35 product alerts do this today.',
      'Don’t stack more than one banner; show the most serious one.',
      'Don’t use an alert for field validation; show the error under the field.',
      'Don’t use danger for things that are only unusual.',
    ],
  },
  migration: [
    { from: 'type="error"', to: 'tone="danger"', count: used('MAlert', 'type', ['error']) },
    { from: 'type="warning" · "info" · "success"', to: 'tone="warning" · "info" · "success"', count: used('MAlert', 'type', ['warning', 'info', 'success']) },
    { from: 'banner', to: 'variant="banner" (or inline when it sits inside content)', count: used('MAlert', 'banner', ['true']) },
    { from: ':show-icon="false"', to: ':icon="false" only above a list; otherwise removed', count: used('MAlert', 'showIcon', ['false']) },
    { from: 'closable', to: 'dismissible (info only)', count: used('MAlert', 'closable', ['true']) },
  ],
}
