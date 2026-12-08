/**
 * Suggested: Rich text editor. Replaces FlotoRichEditor. The editing engine
 * stays; this spec fixes the frame: one toolbar set, fixed heights, and the
 * same states as TextField.
 */
import { h } from 'vue'
import DsRichTextEditor from '../DsRichTextEditor.vue'
import DsFormField from '../DsFormField.vue'
import DsButton from '../DsButton.vue'
import { used, usesOf, cell, today } from '../helpers'

const N = 'FlotoRichEditor'
const TEXT = 'The VPN client disconnects every <b>10 minutes</b> since the update on Monday.\n\nSteps already tried: reinstalled the client, restarted the laptop.'
const ed = (props = {}, width = 440) => () => h('div', { style: `width:${width}px` }, [h(DsRichTextEditor, { minRows: 3, ...props })])

const HTML = '<p>The VPN client disconnects every <strong>10 minutes</strong> since the update on Monday.</p><p>Steps already tried: reinstalled the client, restarted the laptop.</p>'
const fre = (props = {}, width = 440) => () => h('div', { style: `width:${width}px` }, [today(N, { modelValue: HTML, ...props })()])

export default {
  id: 'RichTextEditor',
  group: 'Forms',
  component: 'DsRichTextEditor',
  replaces: [N],
  title: 'Rich text editor',
  summary:
    'One editor frame for descriptions, notes, replies and templates. Two toolbar sets (basic, full), heights set in text rows, and the same focus, error, disabled and read-only states as TextField. Mentions, attachments and the character count sit in fixed places.',
  before: `FlotoRichEditor ${usesOf(N)} uses · affixToolbar false on ${used(N, 'affixToolbar', ['false'])} · height set 4 ways (rows, minRows, minHeight, maxHeight: 50, 150, 200, 300, 350, 500 px) · custom toolbar on ${used(N, 'toolbar', ['(dynamic)'])}`,
  after: '1 editor · 2 toolbars · height in rows (3 · 5 · 8) + maxHeight · 5 states',
  api: [
    { prop: 'toolbar', values: 'basic · full · none', default: 'basic', note: 'basic: bold, italic, underline, lists, link, attach. full adds quote, code and image (knowledge articles, templates).' },
    { prop: 'minRows', values: '3 · 5 · 8', default: '5', note: '3 for replies and notes, 5 for descriptions, 8 for articles and templates.' },
    { prop: 'maxHeight', values: 'px', default: '320', note: 'Then the content scrolls; the toolbar stays visible (no affix setting).' },
    { prop: 'disabled / readonly / invalid', values: 'boolean', default: 'false', note: 'readonly shows formatted text without a toolbar or border, for detail pages.' },
    { prop: 'mentions', values: 'boolean', default: 'false', note: '@ opens a Select of people; chips use the info tone.' },
    { prop: 'maxLength', values: 'number', default: '—', note: 'Shows "used / max" in the footer; red when over.' },
    { prop: 'v-model:attachments', values: 'files', default: '[]', note: 'Attach button in the toolbar; files listed in the footer (FileUpload rows).' },
  ],
  useCases: [
    {
      title: 'Request description',
      where: 'Create and edit request, problem, change',
      today: fre({}),
      todayNote: 'Editor with a long toolbar; the toolbar set differs on a few screens.',
      suggested: ed({ text: TEXT }),
      change: 'A short basic toolbar by default (full toolbar for articles and templates); same border and focus as other fields.',
      count: usesOf(N) - used(N, 'toolbar', ['(dynamic)']),
    },
    {
      title: 'Short note or reply',
      where: 'Add note, reply, worklog',
      today: fre({ minRows: 3, modelValue: '' }),
      todayNote: 'Height set four different ways (rows, minimum rows, minimum and maximum pixel heights).',
      suggested: ed({ minRows: 3, placeholder: 'Add a note…' }),
      change: 'Height is set in text rows only: 3 for replies, 5 for descriptions, 8 for articles.',
      count: used(N, 'rows', ['8', '(dynamic)']) + used(N, 'minRows', ['1', '5', '8', '25', '(dynamic)']),
    },
    {
      title: 'Long text that scrolls',
      where: 'Descriptions in drawers and dialogs',
      today: fre({ maxHeight: 150, affixToolbar: false }),
      todayNote: 'On most screens the toolbar scrolls away with the text.',
      suggested: ed({ text: TEXT, maxHeight: 150 }),
      change: 'The toolbar stays visible; only the text scrolls under it.',
      count: used(N, 'affixToolbar', ['false']) + used(N, 'affixedToolbar', ['false']),
    },
    {
      title: 'Show formatted text',
      where: 'Detail pages, history',
      today: fre({ readOnly: true }),
      todayNote: 'Formatted text without a toolbar.',
      suggested: ed({ text: TEXT, readonly: true }),
      same: true,
      change: 'Looks and works the same.',
    },
    {
      title: 'Locked editor',
      where: 'Closed requests, no permission',
      today: fre({ disabled: true }),
      todayNote: 'Greyed-out editor.',
      suggested: ed({ text: TEXT, disabled: true }),
      same: true,
      change: 'Looks and works the same.',
      count: used(N, 'disabled', ['true', '(dynamic)']),
    },
    {
      title: 'Mention a person',
      where: 'Notes and replies',
      today: fre({ enableMention: true, minRows: 3, modelValue: '<p>Can you check this, @Priya?</p>' }),
      todayNote: 'Typing @ lists people to mention.',
      suggested: ed({ minRows: 3, mention: true, text: 'Can you check this, @Priya Shah?' }),
      same: true,
      change: 'Works the same.',
      count: used(N, 'enableMention', ['true', '(dynamic)']),
    },
  ],
  sections: [
    {
      title: 'toolbar',
      items: [
        cell('basic (default)', ed({ text: TEXT })),
        cell('full', ed({ toolbar: 'full', text: TEXT })),
        cell('none (plain reply)', ed({ toolbar: 'none', placeholder: 'Write a reply…' }, 320)),
      ],
    },
    {
      title: 'height',
      hint: 'set in text rows, not pixels',
      items: [
        cell('minRows 3 · reply, note', ed({ minRows: 3, placeholder: 'Add a note…' }, 300)),
        cell('minRows 5 · description', ed({ minRows: 5 }, 300)),
        cell('maxHeight 160 · scrolls', ed({ minRows: 3, maxHeight: 160, text: TEXT + '\n\n' + TEXT }, 300)),
      ],
    },
    {
      title: 'states',
      items: [
        cell('default (empty)', ed({}, 300)),
        cell('focus', ed({ forceState: 'focus', text: TEXT }, 300)),
        cell('invalid', ed({ invalid: true }, 300)),
        cell('disabled', ed({ disabled: true, text: TEXT }, 300)),
        cell('readonly (detail page)', ed({ readonly: true, text: TEXT }, 300)),
      ],
    },
    {
      title: 'mention, attachments, count',
      items: [
        cell('mention + attachments + maxLength', ed({ mention: true, text: 'Attaching the client log.', attachments: [{ name: 'vpn-client-log.txt', size: '24 KB' }], maxLength: 4000 }, 480)),
      ],
    },
    {
      title: 'in context',
      items: [
        cell('form field: description', () =>
          h('div', { style: 'width:480px' }, [
            h(DsFormField, { label: 'Description', required: true, help: 'What happened, and what you already tried.' }, () => h(DsRichTextEditor, { minRows: 5, text: TEXT })),
          ])
        ),
        cell('reply box', () =>
          h('div', { style: 'width:420px;display:flex;flex-direction:column;gap:8px' }, [
            h(DsRichTextEditor, { minRows: 3, placeholder: 'Write a reply…', mention: false }),
            h('div', { style: 'display:flex;justify-content:flex-end;gap:8px' }, [h(DsButton, { variant: 'secondary', size: 'sm' }, () => 'Add as note'), h(DsButton, { variant: 'primary', size: 'sm' }, () => 'Send reply')]),
          ])
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Use the basic toolbar by default; full only for knowledge articles and templates.',
      'Set height with minRows (3, 5 or 8); let long content scroll inside maxHeight.',
      'Use readonly to show saved rich text on detail pages, so it looks the same as when it was written.',
      'Give every toolbar button an aria-label and a tooltip with the shortcut (Ctrl+B).',
    ],
    dont: [
      'Don’t build a toolbar per screen; pick basic or full.',
      'Don’t set heights in pixels per screen (50, 150, 200, 350 …).',
      'Don’t use a rich editor for short single-line values; use TextField.',
      'Don’t turn off the sticky toolbar per screen (affixToolbar); the frame decides.',
    ],
  },
  migration: [
    { from: '<FlotoRichEditor> (default)', to: '<RichTextEditor> toolbar="basic"', count: usesOf(N) - used(N, 'toolbar', ['(dynamic)']) },
    { from: ':toolbar="…" (custom button sets)', to: 'toolbar="basic" or "full"', count: used(N, 'toolbar', ['(dynamic)']) },
    { from: 'rows · minRows (1, 5, 8, 25)', to: 'minRows 3 · 5 · 8', count: used(N, 'rows', ['8', '(dynamic)']) + used(N, 'minRows', ['1', '5', '8', '25', '(dynamic)']) },
    { from: 'maxHeight · minHeight in px', to: 'maxHeight (default 320)', count: used(N, 'maxHeight', ['50', '150', '200', '300', '350', '500', '(dynamic)']) + used(N, 'minHeight', ['200']) },
    { from: ':affix-toolbar="false" · :affixed-toolbar="false"', to: 'removed (toolbar always visible)', count: used(N, 'affixToolbar', ['false']) + used(N, 'affixedToolbar', ['false']) },
    { from: 'disabled (24 fixed + dynamic)', to: 'disabled, or readonly on detail pages', count: used(N, 'disabled', ['true', '(dynamic)']) },
    { from: 'enable-mention', to: 'mentions', count: used(N, 'enableMention', ['true', '(dynamic)']) },
  ],
}
