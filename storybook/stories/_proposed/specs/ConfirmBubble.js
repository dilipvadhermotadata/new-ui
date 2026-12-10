/**
 * Suggested: ConfirmBubble (molecule). Replaces MConfirmBtn and the delete button
 * FlotoDeleteBtn that wraps it. Built only from our atoms: Icon + Text + Button,
 * placed by useFloating. Only what the product uses: deletes (221 delete buttons,
 * 165 icon-only, 56 bordered, 14 disabled, 9 with a wider bubble), danger confirm.
 */
import { h } from 'vue'
import DsConfirm from '../DsConfirm.vue'
import DsButton from '../DsButton.vue'
import DsIcon from '../DsIcon.vue'
import { used, usesOf, usesOfAll, today, variants } from '../helpers'

const trash = (label, props = {}) =>
  h(DsButton, { variant: 'tertiary', tone: 'danger', size: 'sm', iconOnly: true, 'aria-label': label, ...props }, () => h(DsIcon, { name: 'trash-alt' }))
const bubble = (props, trigger) => () => h(DsConfirm, { confirmText: 'Delete', placement: 'bottom-end', ...props }, trigger ? { default: trigger } : {})
const open = (props) => () => h(DsConfirm, { confirmText: 'Delete', staticOpen: true, ...props })

export default {
  id: 'ConfirmBubble',
  group: 'Overlays',
  component: 'DsConfirm',
  replaces: ['MConfirmBtn', 'FlotoDeleteBtn'],
  title: 'ConfirmBubble',
  summary:
    'A small "Are you sure?" next to the button that asked, before a delete. A molecule made only from our Icon (warning), Text (question and one line of detail) and Button (Cancel, then the red action). It opens on the side it is asked to, flips when there is no room, and is never cut off. Deleting a whole record from its own page uses ConfirmDialog instead.',
  before: 'Ant popconfirm: 12 placements, ok-type, per-screen max-width, "Yes" as the action, 2 trash-button looks',
  after: 'Icon + Text + Button · named action ("Delete") · one width (200–280px) · one trash button',
  api: [
    { prop: 'title', values: 'string · #title', default: '"Are you sure?"', note: 'The question, naming what is deleted: "Delete INC-1024?".' },
    { prop: 'description', values: 'string', default: '—', note: 'One line on what else happens: "Its 2 attachments are deleted too."' },
    { prop: 'confirmText / cancelText', values: 'string', default: '"Yes" / "Cancel"', note: 'Name the action ("Delete"), not "Yes".' },
    { prop: 'tone', values: 'danger · primary · default', default: 'danger', note: 'The product only confirms deletes: keep danger.' },
    { prop: 'placement', values: 'top · bottom · left · right (-start · -end); Ant names accepted', default: 'right-end', note: 'Flips to the other side when there is no room.' },
    { prop: 'open', values: 'v-model:open', default: 'closed', note: 'Opens on a click on the trigger; Esc, Cancel or a click outside closes. Focus goes to Cancel, then back to the trigger.' },
    { prop: 'disabled', values: 'boolean', default: 'false', note: 'The trigger does not open the bubble; say why in the trigger title.' },
    { prop: '@confirm / @cancel', values: 'events', default: '—', note: 'Run the delete only in @confirm.' },
  ],
  useCases: [
    {
      title: 'Delete a row, card or list item',
      where: 'Trash icon on table rows, list items, chips, attachments',
      today: variants([
        ['only-icon ×165', today('FlotoDeleteBtn', { onlyIcon: true, message: 'Delete INC-1024?' })],
        ['bordered ×56', today('FlotoDeleteBtn', { message: 'Delete INC-1024?' })],
      ]),
      todayNote: 'Two trash looks; the bubble asks "Yes / Cancel" with the question only.',
      suggested: bubble({ title: 'Delete INC-1024?', description: 'Its notes and 2 attachments are deleted too.' }, () => trash('Delete INC-1024')),
      change: 'One trash button (tertiary, red icon). Click it: the question, one line of detail, Cancel and a red "Delete".',
      count: usesOf('FlotoDeleteBtn'),
    },
    {
      title: 'Delete that is not allowed now',
      where: 'Item in use, no permission',
      today: today('FlotoDeleteBtn', { onlyIcon: true, disabled: true, message: 'Delete?' }),
      suggested: bubble({ title: 'Delete?', disabled: true }, () => trash('Delete', { disabled: true, title: 'In use by 3 requests' })),
      change: 'Same button, disabled, with the reason in its tooltip.',
      count: used('FlotoDeleteBtn', 'disabled', ['(dynamic)']),
    },
    {
      title: 'A longer question',
      where: 'Screens that widened the bubble with max-width 400px',
      today: today('FlotoDeleteBtn', { onlyIcon: true, maxWidth: '400px', message: 'Delete the workflow "Auto-assign VPN requests to Network team"?' }),
      suggested: bubble({ title: 'Delete workflow?', description: '"Auto-assign VPN requests to Network team" stops running.' }, () => trash('Delete workflow')),
      change: 'One width (up to 280px): a short question, the name in the detail line.',
      count: used('FlotoDeleteBtn', 'maxWidth', ['400px']),
    },
  ],
  sections: [
    {
      title: 'anatomy',
      hint: 'Icon (warning) · Text base medium (question) · Text small secondary (detail) · Button secondary + primary danger, size sm',
      items: [
        { label: 'question only', render: open({ title: 'Delete INC-1024?' }) },
        { label: 'question + detail', render: open({ title: 'Delete INC-1024?', description: 'Its notes and 2 attachments are deleted too.' }) },
      ],
    },
    {
      title: 'trigger',
      items: [
        { label: 'trash button (every delete)', render: bubble({ title: 'Delete INC-1024?' }, () => trash('Delete INC-1024')) },
        { label: 'disabled, with the reason', render: bubble({ title: 'Delete?', disabled: true }, () => trash('Delete', { disabled: true, title: 'In use by 3 requests' })) },
      ],
    },
  ],
  guidance: {
    do: [
      'Ask a question that names the item: "Delete INC-1024?".',
      'Name the action on the red button ("Delete"), Cancel first.',
      'Run the delete only in @confirm.',
      'Give the icon-only trash button an aria-label that names the item.',
    ],
    dont: [
      'Don’t use the bubble to delete a whole record from its own page: use ConfirmDialog.',
      'Don’t put a form or more than one line of detail in the bubble: use a Dialog.',
      'Don’t set a width per screen; shorten the question instead.',
    ],
  },
  migration: [
    { from: '<FlotoDeleteBtn only-icon :message>', to: '<ConfirmBubble :title confirm-text="Delete"> + trash Button', count: used('FlotoDeleteBtn', 'onlyIcon', ['true']) },
    { from: '<FlotoDeleteBtn> bordered trash button', to: 'the same tertiary trash Button', count: 56 },
    { from: 'max-width="400px" · overlay-style', to: 'removed: one width, shorter question', count: used('FlotoDeleteBtn', 'maxWidth', ['400px']) },
    { from: 'ok-text="Yes"', to: 'confirm-text names the action ("Delete")', count: usesOfAll(['FlotoDeleteBtn', 'MConfirmBtn']) },
  ],
}
