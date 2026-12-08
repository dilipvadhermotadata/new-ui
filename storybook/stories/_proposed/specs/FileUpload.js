/**
 * Suggested: File upload. Replaces FlotoAttachment, FlotoFileUploader and
 * MUpload with one component: a dropzone, a button or a link trigger, and
 * one file list.
 */
import { h } from 'vue'
import DsFileUpload from '../DsFileUpload.vue'
import DsFormField from '../DsFormField.vue'
import DsButton from '../DsButton.vue'
import { used, usesOf, usesOfAll, cell, today } from '../helpers'

const REPLACES = ['FlotoAttachment', 'FlotoFileUploader', 'MUpload']
const up = (props = {}, width = 360) => () => h('div', { style: `width:${width}px` }, [h(DsFileUpload, props)])
const HELP = 'PDF, PNG or DOCX · up to 10 MB each'
const FILES = [
  { name: 'vpn-client-log.txt', size: '24 KB', status: 'done' },
  { name: 'screenshot-error.png', status: 'uploading', progress: 62 },
  { name: 'installer-backup.zip', status: 'error', error: 'Larger than 10 MB' },
]

const ATT = [
  { id: 501, realName: 'vpn-client-log.txt', refFileName: 'a1-vpn-client-log.txt', size: 24_576 },
  { id: 502, realName: 'screenshot-error.png', refFileName: 'b2-screenshot-error.png', size: 248_320 },
]
const W = (render, width = 360) => () => h('div', { style: `width:${width}px` }, [render()])
const fa = (props = {}, width) => W(today('FlotoAttachment', { modelValue: [], variant: 'neutral', ...props }), width)

export default {
  id: 'FileUpload',
  group: 'Forms',
  component: 'DsFileUpload',
  replaces: REPLACES,
  title: 'File upload',
  summary:
    'One component for attachments, in the product’s light dashed box and 0.8rem text: a dropzone for forms where files matter, a button for most forms, and a link for compact places (replies, notes). Every variant shows the same file list with progress, error and retry, and states the accepted types and size before the user picks a file.',
  before: `3 components (${usesOfAll(REPLACES)} uses): FlotoAttachment ${usesOf('FlotoAttachment')} with asLink on ${used('FlotoAttachment', 'asLink', ['true'])}, onlyList on ${used('FlotoAttachment', 'onlyList', ['true'])}, showUploadList true/false/unset, maxFiles=1 on ${used('FlotoAttachment', 'maxFiles', ['1'])} · FlotoFileUploader ${usesOf('FlotoFileUploader')} · raw MUpload ${usesOf('MUpload')}`,
  after: '1 component · 3 triggers (dropzone, button, link) · 1 file list · 4 file states',
  api: [
    { prop: 'variant', values: 'dropzone · button · link', default: 'dropzone', note: 'dropzone where attaching is the main task (import, evidence); button in forms; link in compact places (reply box, notes).' },
    { prop: 'v-model:files', values: '[{ name, size, status, progress, error }]', default: '[]', note: 'status: uploading · done · error. The list is the same in every variant.' },
    { prop: 'accept / maxSize / maxFiles', values: 'string · bytes · number', default: '— · 10 MB · —', note: 'Checked before upload. Shown automatically as help text, e.g. "PDF, PNG · up to 10 MB".' },
    { prop: 'multiple', values: 'boolean', default: 'true', note: 'false = one file; picking a new one replaces it (replaces maxFiles=1).' },
    { prop: 'disabled / invalid', values: 'boolean', default: 'false', note: 'invalid when a required attachment is missing; FormField shows the message.' },
    { prop: 'readonly', values: 'boolean', default: 'false', note: 'Only the list, with download links. Replaces onlyList.' },
    { prop: '@remove / @retry', values: 'event (file)', default: '—', note: 'Remove cancels an upload in progress; Retry re-sends a failed file.' },
  ],
  useCases: [
    {
      title: 'Attach files in a form',
      where: 'Create request, add note, change evidence',
      today: fa({}),
      todayNote: 'An "Attach Files" button; allowed types and size are only shown after a file is rejected.',
      suggested: up({ variant: 'button', help: HELP }),
      change: 'Same button, with allowed types and size written under it before the user picks a file.',
      count: usesOf('FlotoAttachment') - used('FlotoAttachment', 'asLink', ['true']) - used('FlotoAttachment', 'onlyList', ['true']),
    },
    {
      title: 'Files already attached',
      where: 'Editing a request that has attachments',
      today: fa({ modelValue: ATT }),
      todayNote: 'File list under the button with name, size and a remove icon.',
      suggested: up({ variant: 'button', help: HELP, files: [{ name: 'vpn-client-log.txt', size: '24 KB', status: 'done' }, { name: 'screenshot-error.png', size: '243 KB', status: 'done' }] }),
      change: 'Same list, with the same row layout under every kind of upload.',
      count: usesOf('FlotoAttachment'),
    },
    {
      title: 'Attach link in a reply',
      where: 'Reply box, notes, compact places',
      today: fa({ asLink: true }, 240),
      todayNote: 'A paperclip link instead of a button.',
      suggested: up({ variant: 'link' }, 240),
      same: true,
      change: 'Looks and works the same; the file list under it matches the other uploads.',
      count: used('FlotoAttachment', 'asLink', ['true']),
    },
    {
      title: 'Show files without changing them',
      where: 'Detail pages and history',
      today: fa({ modelValue: ATT, onlyList: true }),
      todayNote: 'Only the list is shown, using a separate setting.',
      suggested: up({ readonly: true, files: [{ name: 'vpn-client-log.txt', size: '24 KB', status: 'done' }, { name: 'screenshot-error.png', size: '243 KB', status: 'done' }] }),
      change: 'A read-only list with download links, no remove buttons.',
      count: used('FlotoAttachment', 'onlyList', ['true']),
    },
    {
      title: 'One file only',
      where: 'Logo, certificate, import file',
      today: fa({ maxFiles: 1, modelValue: [ATT[0]] }),
      todayNote: 'A limit of one file; a second file is rejected with a message.',
      suggested: up({ variant: 'button', multiple: false, files: [{ name: 'vpn-client-log.txt', size: '24 KB', status: 'done' }] }),
      change: 'Picking a new file replaces the old one; no error needed.',
      count: used('FlotoAttachment', 'maxFiles', ['1']),
    },
    {
      title: 'Uploaded files not listed',
      where: 'Screens that hide the list',
      today: fa({ showUploadList: false, modelValue: ATT }),
      todayNote: 'The list is hidden, so users cannot see what will be sent.',
      suggested: up({ variant: 'button', help: HELP, files: [{ name: 'vpn-client-log.txt', size: '24 KB', status: 'done' }] }),
      change: 'The list is always shown.',
      count: used('FlotoAttachment', 'showUploadList', ['false']),
    },
    {
      title: 'Upload in progress or failed',
      where: 'Large files, slow networks',
      today: fa({}),
      todayNote: 'A spinner on the button while uploading; a failed file shows a toast message and disappears.',
      suggested: up({ variant: 'button', help: HELP, files: FILES }, 420),
      change: 'Each file shows its own progress, error and Retry button in the list.',
    },
    {
      title: 'Upload with the library component',
      where: 'One import screen',
      from: ['MUpload'],
      today: () => h('div', null, [today('MUpload', { showUploadList: false }, () => today('MButton', { variant: 'default' }, 'Upload')())()]),
      todayNote: 'The raw library upload with its own button and rules.',
      suggested: up({ help: HELP }),
      change: 'The one FileUpload, with the same rules and file list as everywhere else.',
      count: usesOf('MUpload'),
    },
  ],
  sections: [
    {
      title: 'variant',
      items: [
        cell('dropzone', up({ help: HELP })),
        cell('button', up({ variant: 'button', help: HELP })),
        cell('link (compact)', up({ variant: 'link' }, 200)),
      ],
    },
    {
      title: 'dropzone states',
      items: [
        cell('default', up({ help: HELP }, 280)),
        cell('drag over', up({ help: HELP, forceState: 'dragover' }, 280)),
        cell('invalid (required)', up({ help: HELP, invalid: true, error: 'Attach at least one file.' }, 280)),
        cell('disabled', up({ help: HELP, disabled: true }, 280)),
      ],
    },
    {
      title: 'file list',
      hint: 'same rows under every trigger',
      items: [
        cell('done · uploading · error', up({ variant: 'button', help: HELP, files: FILES }, 420)),
        cell('single file (multiple=false)', up({ variant: 'button', multiple: false, files: [FILES[0]] }, 360)),
      ],
    },
    {
      title: 'in context',
      items: [
        cell('form field: required attachment', () =>
          h('div', { style: 'width:400px' }, [
            h(DsFormField, { label: 'Evidence', required: true, help: 'Attach the error screenshot or log file.' }, () => h(DsFileUpload, { help: HELP, files: [FILES[0]] })),
          ])
        ),
        cell('reply box footer', () =>
          h('div', { style: 'width:420px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border:1px solid var(--border-color);border-radius:8px' }, [
            h(DsFileUpload, { variant: 'link' }),
            h(DsButton, { variant: 'primary', size: 'sm' }, () => 'Send reply'),
          ])
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Say what is allowed before the user picks a file: types, size, number of files.',
      'Show each file with its own progress and its own error, and let users retry or remove it.',
      'Use the button trigger in forms; keep the dropzone for screens where files are the main task.',
      'Give remove buttons a label that names the file ("Remove screenshot-error.png").',
    ],
    dont: [
      'Don’t hide the file list (showUploadList=false): users need to see what will be sent.',
      'Don’t reject a file silently after upload; check type and size first.',
      'Don’t call upload APIs from the component; pass an upload function so every screen behaves the same.',
      'Don’t build a separate list-only component; use readonly.',
    ],
  },
  migration: [
    { from: '<FlotoAttachment> (default)', to: 'variant="button"', count: usesOf('FlotoAttachment') - used('FlotoAttachment', 'asLink', ['true']) - used('FlotoAttachment', 'onlyList', ['true']) },
    { from: '<FlotoAttachment as-link>', to: 'variant="link"', count: used('FlotoAttachment', 'asLink', ['true']) },
    { from: '<FlotoAttachment only-list>', to: 'readonly', count: used('FlotoAttachment', 'onlyList', ['true']) },
    { from: ':max-files="1"', to: ':multiple="false"', count: used('FlotoAttachment', 'maxFiles', ['1']) },
    { from: ':show-upload-list="false"', to: 'removed (the list is always shown)', count: used('FlotoAttachment', 'showUploadList', ['false']) },
    { from: '<FlotoFileUploader multiple>', to: 'variant="dropzone"', count: usesOf('FlotoFileUploader') },
    { from: '<MUpload> (raw ant upload)', to: '<FileUpload> with an upload function', count: usesOf('MUpload') },
  ],
}
