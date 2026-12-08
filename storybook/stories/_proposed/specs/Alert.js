/**
 * Suggested: Alert. Replaces MAlert.
 */
import { h } from 'vue'
import DsAlert from '../DsAlert.vue'
import DsButton from '../DsButton.vue'
import { used, usesOf, col, today } from '../helpers'

const TONES = ['info', 'success', 'warning', 'danger']
const MSG = {
  info: 'SLA timers pause while the request is in Pending status.',
  success: 'Mail server connected. Incoming emails will create requests.',
  warning: 'Your licence expires in 12 days. Renew it to keep creating requests.',
  danger: 'Could not connect to the mail server. Check the host and port.',
}
const alert = (props, text, slots = {}) => () => h(DsAlert, props, { default: () => text, ...slots })
const link = (label) => () => h(DsButton, { variant: 'link' }, () => label)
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
  after: '4 tones × 2 variants · icon always on · optional title, action, dismiss',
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
      change: 'The icon is always shown, so the meaning never depends on colour alone.',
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
      today: ma({ type: 'info', showIcon: true, closable: true }, 'New: you can now merge duplicate requests.'),
      todayNote: 'Any alert can have a ×, errors included.',
      suggested: da({ tone: 'info', dismissible: true }, 'New: you can now merge duplicate requests.'),
      change: 'Only information can be closed; errors stay until the problem is fixed.',
      count: used('MAlert', 'closable', ['true']),
    },
  ],
  api: [
    { prop: 'tone', values: 'info · success · warning · danger', default: 'info', note: 'danger for something that failed or blocks the user; warning for something that will fail soon.' },
    { prop: 'variant', values: 'inline · banner', default: 'inline', note: 'banner only at the top of a page, drawer or dialog; inline next to the content it is about.' },
    { prop: 'title', values: 'string', default: '—', note: 'Optional. Use it when the message is two sentences or more.' },
    { prop: 'dismissible', values: 'boolean', default: 'false', note: 'Only for information. Errors stay until they are fixed.' },
    { prop: '#action', values: 'slot', default: '—', note: 'One link or tertiary button: "Renew licence", "Retry".' },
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
        { label: 'title', render: wide(alert({ tone: 'warning', title: 'Licence expiring' }, 'Your licence expires in 12 days. Renew it to keep creating requests.')) },
        { label: '#action', render: wide(alert({ tone: 'danger' }, 'Could not sync with Active Directory.', { action: link('Retry') })) },
        { label: 'dismissible', render: wide(alert({ tone: 'info', dismissible: true }, 'New: you can now merge duplicate requests.')) },
        { label: 'title + action + dismissible', render: wide(alert({ tone: 'success', title: 'Import finished', dismissible: true }, '248 assets imported, 3 skipped.', { action: link('View report') })) },
      ],
    },
    {
      title: 'in context',
      hint: 'banner at the top of a settings page, inline above a form section',
      items: [
        {
          label: 'settings page with a banner',
          render: () =>
            h('div', { style: 'width:560px;border:1px solid var(--border-color);border-radius:8px;overflow:hidden' }, [
              h(DsAlert, { tone: 'danger', variant: 'banner' }, { default: () => 'Could not connect to the mail server.', action: link('Check settings') }),
              h('div', { style: 'padding:16px 20px;font-size:13px;color:var(--neutral-regular)' }, 'Email server · Incoming · support@acme.com'),
            ]),
        },
        {
          label: 'inline, next to the section it is about',
          render: () =>
            col([
              h('div', { style: 'font-weight:600;font-size:14px' }, 'SLA policy'),
              h(DsAlert, { tone: 'info' }, () => 'Changes apply to new requests only.'),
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
    { from: ':show-icon="false"', to: 'removed (icon always shown)', count: used('MAlert', 'showIcon', ['false']) },
    { from: 'closable', to: 'dismissible (info only)', count: used('MAlert', 'closable', ['true']) },
  ],
}
