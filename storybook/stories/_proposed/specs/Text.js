/**
 * Suggested: Text. The type atom every suggested component is built from.
 * Sizes are the product's own scale (variable.less --text-*), named by role.
 */
import { h } from 'vue'
import DsText from '../DsText.vue'

const t = (props, text, width) => () => h('div', width ? { style: `width:${width}px` } : null, [h(DsText, props, () => text)])
const ROLES = [
  ['caption', '11 / 16 · tiny meta, counters', 'Updated 2h ago'],
  ['small', '12 / 16 · help text, meta, secondary table text', 'Requester: Priya Sharma'],
  ['body', '13 / 20 · default UI text', 'Restarted the mail service; the queue is draining now.'],
  ['base', '14 / 20 · reading text, dialog body', 'The request, its notes and 2 attachments will be deleted.'],
  ['title', '15 / 22 · semibold · card, panel and section titles', 'Request details'],
  ['heading', '16 / 24 · semibold · dialog, drawer and empty-state titles', 'Delete request INC-1042?'],
  ['page', '18 / 28 · semibold · page titles', 'INC-1042 · Unable to access VPN'],
  ['display', '22 / 28 · semibold · dashboard numbers', '128'],
]

export default {
  id: 'Text',
  group: 'Data display',
  component: 'DsText',
  replaces: [],
  title: 'Text',
  summary:
    'The type atom. Eight roles on the product’s own type scale, three weights and the status tones. Every title, body line, help text and number in the suggested components is a Text or uses its tokens, so no component sets its own font size.',
  before: '12 different font sizes hard-coded inside the suggested components (9–28px)',
  after: '8 roles · 3 weights · tones · tokens in tokens.css',
  api: [
    { prop: 'variant', values: 'caption · small · body · base · title · heading · page · display', default: 'body', note: 'The role, not a pixel size.' },
    { prop: 'weight', values: 'regular · medium · semibold', default: 'from the role', note: 'title, heading and display are semibold.' },
    { prop: 'tone', values: 'default · secondary · primary · success · warning · danger · inherit', default: 'default', note: 'secondary for meta and help text.' },
    { prop: 'as', values: 'span · p · h2 · h3 · h4 …', default: 'span', note: 'Pass a heading tag for titles, so screen readers get the outline.' },
    { prop: 'truncate', values: 'boolean', default: 'false', note: 'One line with an ellipsis.' },
  ],
  sections: [
    { title: 'roles', items: ROLES.map(([v, note, text]) => ({ label: `${v} · ${note}`, render: t({ variant: v }, text, 420) })) },
    {
      title: 'tones',
      items: ['default', 'secondary', 'primary', 'success', 'warning', 'danger'].map((tone) => ({ label: tone, render: t({ tone }, tone === 'secondary' ? 'Updated 2h ago' : 'Response due in 45 minutes') })),
    },
    {
      title: 'in a composed component',
      items: [
        {
          label: 'confirm: heading + base text',
          render: () => h('div', { style: 'display:flex;flex-direction:column;gap:4px;width:320px' }, [
            h(DsText, { variant: 'title', as: 'h3' }, () => 'Delete INC-1042?'),
            h(DsText, { variant: 'body', tone: 'secondary' }, () => 'Its notes and 2 attachments are deleted too.'),
          ]),
        },
      ],
    },
  ],
  guidance: {
    do: ['Pick the role (title, body, small), not a pixel size.', 'Use secondary tone for meta and help text.', 'Give titles a heading tag with as="h2"…"h4".'],
    dont: ['Don’t set font-size in a component; use Text or the --ds-text-* tokens.', 'Don’t use colour alone to say something is an error; add words or an icon.'],
  },
  migration: [],
}
