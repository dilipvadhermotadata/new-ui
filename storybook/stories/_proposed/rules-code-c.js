/**
 * CODE SUGGESTED rules for the C components (Card, Checkbox, Collapse, Comment,
 * ConfirmBtn): the proposed design system (Ds* components, specs/<id>.js) with one
 * variant per use case. Same shape as RULES[id].code in rules.js.
 *
 * Only use cases the product uses today (usage counts from the product code).
 * Comment has no new component: it stays a product component built from the
 * suggested Avatar and Button. ConfirmBtn becomes ConfirmBubble (Icon + Text + Button).
 */
import { h } from 'vue'
import { used, usesOf, icon, row, col } from './helpers'
import DsButton from './DsButton.vue'
import DsCard from './DsCard.vue'
import DsCheckbox from './DsCheckbox.vue'
import DsFormField from './DsFormField.vue'
import DsAccordion from './DsAccordion.vue'
import DsAvatar from './DsAvatar.vue'
import DsDivider from './DsDivider.vue'
import DsConfirm from './DsConfirm.vue'
import DsDialog from './DsDialog.vue'
import DsText from './DsText.vue'
import DsIcon from './DsIcon.vue'

const w = (render, width = 300) => () => h('div', { style: `width:${width}px;max-width:100%` }, [render()])
const card = (props, title, body, slots = {}) => () => h(DsCard, { title, ...props }, { default: () => body, ...slots })
const iconBtn = (name, label, props = {}) => h(DsButton, { variant: 'tertiary', size: 'sm', iconOnly: true, 'aria-label': label, ...props }, { default: icon(name) })
const cb = (props) => () => h(DsCheckbox, props)
// ConfirmDialog sample: Dialog variant="confirm" + Text + Buttons (light red for destructive)
const askDlg = (title, msg, ok, { icon, iconTone = 'warning', danger = false, loading = false } = {}) => () =>
  h('div', { style: 'width:420px;max-width:100%' }, [
    h(DsDialog, { variant: 'confirm', size: 'sm', title, icon, iconTone }, {
      default: () => h(DsText, { as: 'p', variant: 'base' }, () => msg),
      footer: () => [
        h(DsButton, { variant: 'secondary', disabled: loading }, () => 'Cancel'),
        h(DsButton, danger ? { variant: 'secondary', tone: 'danger', loading } : { variant: 'primary', loading }, () => ok),
      ],
    }),
  ])
const acc = (items, props = {}) => () => h(DsAccordion, { items, modelValue: [items[0].key], ...props })
const SECTIONS = [
  { key: 'details', title: 'Request details', content: 'Category: Hardware · Impact: Low' },
  { key: 'sla', title: 'SLA', content: 'Resolution due today 17:30.' },
]
const comment = (name, time, text, { reply, indent, replyTo } = {}) =>
  h('div', { style: `display:flex;flex-direction:column;gap:2px;${indent ? 'margin-left:42px;' : ''}` }, [
    replyTo ? h('div', { style: 'display:flex;align-items:center;gap:6px;margin-left:42px;font-size:12px;color:var(--neutral-regular)' }, [h(DsIcon, { name: 'lucide-reply', size: 'sm' }), h('span', { class: 'ds-sr-only' }, 'Reply to '), replyTo]) : null,
    commentBody(name, time, text, { reply }),
  ])
const commentBody = (name, time, text, { reply } = {}) =>
  h('div', { style: 'display:flex;gap:10px;align-items:flex-start' }, [
    h(DsAvatar, { name, size: 'md' }),
    h('div', { style: 'min-width:0' }, [
      h('div', { style: 'font-size:12px;color:var(--neutral-regular)' }, [h('b', { style: 'color:var(--page-text-color);font-weight:600' }, name), ` · ${time}`]),
      h('div', { style: 'font-size:13px;margin-top:2px' }, text),
      reply ? h(DsButton, { variant: 'link', size: 'sm', style: 'padding:0;margin-top:4px' }, () => 'Reply') : null,
    ]),
  ])

export const CODE_C = {
  Card: {
    component: '<Card>',
    useCases: [
      {
        title: 'A block of related content',
        where: 'Widgets, summaries and detail sections: one topic per card',
        use: w(card({}, 'Open requests', '128 open · 12 breaching SLA'), 280),
        code: '<Card title="Open requests">128 open · 12 breaching SLA</Card>',
        avoid: 'shadow, bordered=false, overview-card / pii-card classes',
        count: usesOf('MCard'),
      },
      {
        title: 'Card with an action',
        where: 'Edit, refresh or "View all" in the header',
        use: w(card({}, 'REQ-1042', 'Laptop does not start', { actions: () => iconBtn('pencil', 'Edit REQ-1042') }), 280),
        code: '<Card title="REQ-1042">\n  <template #actions><Button variant="tertiary" size="sm" icon-only aria-label="Edit"><Icon name="pencil" /></Button></template>\n  …\n</Card>',
        avoid: 'links or icons placed differently per screen',
      },
      {
        title: 'Section inside a card',
        where: 'Sub-sections of an asset or a configuration',
        use: w(card({}, 'Asset', [h('div', { style: 'font-weight:600;font-size:13px' }, 'Hardware'), h(DsDivider, { spacing: 'sm' }), 'CPU · Memory · Disk']), 280),
        code: '<Card title="Asset">\n  <h4>Hardware</h4><Divider spacing="sm" />…\n</Card>',
        avoid: 'a card inside a card (type="inner")',
        count: used('MCard', 'type', ['inner']),
      },
      {
        title: 'Dense dashboard',
        where: 'Small widgets in a grid',
        use: w(card({ padding: 'sm' }, 'SLA breaches', '12'), 220),
        code: '<Card title="SLA breaches" padding="sm">12</Card>',
        avoid: 'bodyStyle padding set by hand',
        count: used('MCard', 'bodyStyle', ['(dynamic)']),
      },
      {
        title: 'The whole card is clickable',
        where: 'Choose a template or a service',
        use: w(card({ interactive: true }, 'Service request', 'I need something'), 220),
        code: '<Card title="Service request" interactive @click="choose">…</Card>',
        avoid: 'hoverable on cards with buttons inside',
      },
    ],
    rules: [
      'One card look: white, 1px border, 8px corners, no shadow. Do not set bordered, shadow or card classes.',
      'One topic per card, with a title. Content without a title is not a card.',
      'At most one action in the header (#actions): a tertiary icon-only Button with an aria-label, or "View all".',
      'No card inside a card: use a heading and a Divider.',
      'Two paddings only: md (16px) by default, sm (12px) for dense dashboards.',
      'interactive only when the whole card is one click target; then no buttons inside it.',
    ],
  },

  Checkbox: {
    component: '<Checkbox>',
    useCases: [
      {
        title: 'A yes/no option in a form',
        where: '"Notify requester", "Include asset user"',
        use: cb({ label: 'Notify requester', modelValue: true }),
        code: '<Checkbox v-model="form.notify" label="Notify requester" />',
        avoid: 'v-model together with :checked; variant="info"',
        count: usesOf('MCheckbox') + usesOf('FlotoCheckbox'),
      },
      {
        title: 'Option with an explanation',
        where: 'Settings that need one line of detail',
        use: cb({ label: 'Email on status change', description: 'Sends an email when the status changes.', modelValue: true }),
        code: '<Checkbox v-model="s.email" label="Email on status change"\n  description="Sends an email when the status changes." />',
        avoid: 'hand-made grey text under the checkbox',
      },
      {
        title: 'Select rows',
        where: 'Selection column in tables and pick lists',
        use: () => row([h(DsCheckbox, { modelValue: true, 'aria-label': 'Select INC-1024' }), h('span', { style: 'font-size:13px' }, 'INC-1024 · Mail server down')]),
        code: '<Checkbox :model-value="isSelected(row)" :aria-label="`Select ${row.name}`"\n  @update:model-value="toggle(row)" />',
        avoid: 'a checkbox without a label or aria-label',
      },
      {
        title: 'Select all',
        where: 'Header of a selectable list',
        use: cb({ label: 'Select all', indeterminate: true }),
        code: '<Checkbox :model-value="all" :indeterminate="some && !all" label="Select all" />',
        avoid: 'indeterminate anywhere else',
        count: used('MCheckbox', 'indeterminate', ['(dynamic)', 'true']),
      },
      {
        title: 'Several related choices',
        where: 'Days, channels, modules',
        use: w(() => h(DsFormField, { label: 'Notify on', help: 'Choose at least one.' }, () => col(['Email', 'SMS', 'Portal'].map((l, i) => h(DsCheckbox, { label: l, modelValue: i === 0 })))), 260),
        code: '<FormField label="Notify on" help="Choose at least one.">\n  <Checkbox v-for="c in channels" :key="c" v-model="form[c]" :label="c" />\n</FormField>',
        avoid: 'MCheckboxGroup in one wrapping row; class vertical-checkbox',
        count: usesOf('MCheckboxGroup') + usesOf('FlotoCheckboxGroup'),
      },
      {
        title: 'Not available',
        where: 'Locked in edit mode or by a licence',
        use: cb({ label: 'Auto-assign', disabled: true, modelValue: true }),
        code: '<Checkbox v-model="s.auto" label="Auto-assign" disabled title="Needs the Pro licence" />',
        avoid: 'hiding the option without a reason',
        count: used('MCheckbox', 'disabled', ['(dynamic)', 'true']),
      },
    ],
    rules: [
      'Bind with v-model only. Do not set :checked as well.',
      'One size (16px) and one colour. Remove size="sm" and colour variants.',
      'Every checkbox has a label; in table rows use an aria-label that names the row.',
      'Add detail with description, never with hand-made text under the box.',
      'indeterminate only on a "Select all" whose children are partly selected.',
      'Several related choices: a FormField with a label, checkboxes stacked 8px apart.',
      'Use a Switch, not a checkbox, for a setting that applies at once without Save.',
      'A disabled checkbox says why (title or help text).',
    ],
  },

  Collapse: {
    component: '<Accordion>',
    useCases: [
      {
        title: 'Sections of a form, drawer or settings page',
        where: 'Export drawer, notification settings, report builder',
        use: w(acc(SECTIONS), 300),
        code: '<Accordion v-model="open" :items="sections" />',
        avoid: 'bordered on/off per screen, collapse-menu, grey-header, ghost',
        count: usesOf('MCollapse'),
      },
      {
        title: 'One section open at a time',
        where: 'Steps of a setup form',
        use: w(acc(SECTIONS, { multiple: false }), 300),
        code: '<Accordion v-model="open" :items="steps" :multiple="false" />',
        avoid: 'accordion set differently per screen',
      },
      {
        title: 'Record side panel',
        where: 'Request sidebar: details, SLA, custom fields',
        use: w(acc([{ ...SECTIONS[0], meta: '6 fields' }, { ...SECTIONS[1], meta: 'Due in 2h 15m' }], { appearance: 'flush' }), 300),
        code: '<Accordion appearance="flush" v-model="open" :items="panels" />',
        avoid: 'chevron at the end (sidebar-v2-panel-collapse)',
      },
      {
        title: 'Count or summary in the header',
        where: '"Pinned (3)", "Due in 2h"',
        use: w(acc([{ key: 'pinned', title: 'Pinned', meta: '3 fields', content: '3 pinned fields.' }]), 300),
        code: "<Accordion :items=\"[{ key: 'pinned', title: 'Pinned', meta: '3 fields', content }]\" />",
        avoid: 'counts typed into the title text',
      },
    ],
    rules: [
      'Use Accordion for every show/hide section; it replaces MCollapse, MCollapsePanel and FlotoExpandableView.',
      'Two appearances: bordered (a box) in pages and drawers, flush (rows with dividers) in side panels.',
      'The chevron is always at the start and turns when open.',
      'Several sections may be open; set :multiple="false" only for step-by-step forms.',
      'Open the first section by default (v-model); never open all of them.',
      'Put counts and short status in meta, not in the title.',
      'Disable a section only with a reason in its meta ("No access").',
    ],
  },

  Comment: {
    component: '<MComment> · <EmailThread>',
    useCases: [
      {
        title: 'A message in a conversation',
        where: 'Request conversation, notes, email history',
        use: w(() => comment('Jane Cooper', '2 hours ago', 'Restarted the mail service; the queue is draining now.', { reply: true }), 320),
        code: '<MComment :author="c.user.name" :datetime="relativeTime(c.at)">\n  <template #avatar><Avatar :name="c.user.name" :src="c.user.avatar" size="md" /></template>\n  {{ c.text }}\n</MComment>',
        avoid: 'avatar-src without a name; a round avatar; exact timestamps as the only time',
        count: usesOf('MComment'),
      },
      {
        title: 'The ticket\'s email conversation',
        where: 'Request conversation (new conversation view)',
        use: w(() => col([comment('Sarah Chen', '3 days ago', 'Please also include the Payroll share.'), comment('Arnav Desai', '2 days ago', 'Done: the plan now covers Payroll too.', { replyTo: 'Sarah Chen' })], 12), 340),
        code: '<EmailThread :items="conversation" @send="sendReply" />',
        avoid: 'MComment inside MComment; thread lines or indents; Reply / Forward buttons that are always visible',
      },
    ],
    rules: [
      'MComment stays the product component; its avatar is the suggested Avatar, square, size md (32).',
      'Always pass the person\'s name: the avatar shows initials when there is no picture.',
      'Show relative time ("2 hours ago") with the exact date in a tooltip.',
      'One message per comment: never put a comment inside another. The product has no nested replies (checked in the code); a reply is the next message in the conversation list.',
      'Nested threads and long reply chains are not part of the design system. The Ticket Conversation Thread and Long Thread examples are shown disabled as a record only.',
      'A ticket\'s email conversation is EmailThread, not nested comments: one flat list in time order under date dividers, "Replied to … Cc: …" on one line (full list in a tooltip), older activity behind an "N activities" pill.',
      'In EmailThread, Reply and Forward show on hover or keyboard focus of an email and open the composer under that email. A reply says which email it answers ("In reply to Name · time"); replying to your own email goes to its original recipients; a forward says "Forwarded to …" and its subject starts with "Fwd:".',
      'Notes are marked Note and Internal and sit on a warm solid background; they are never sent to the requester.',
      'Quoted earlier text is folded behind "•••"; attachments are cards under the message.',
      'The reply box is a TextField (textarea) and a Button, not an MComment.',
      'Colours are solid tokens only (no see-through bubbles).',
    ],
  },

  ConfirmBtn: {
    component: '<ConfirmBubble>',
    useCases: [
      {
        title: 'Delete a row, card or list item',
        where: 'Trash icon in tables, lists, chips (221 delete buttons)',
        use: () => h(DsConfirm, { title: 'Delete INC-1024?', description: 'Its notes and 2 attachments are deleted too.', confirmText: 'Delete', placement: 'bottom-end' }, { default: () => iconBtn('trash-alt', 'Delete INC-1024', { tone: 'danger' }) }),
        code: "<ConfirmBubble :title=\"t('delete_confirm', { name: item.name })\" confirm-text=\"Delete\" @confirm=\"remove(item.id)\">\n  <Button variant=\"tertiary\" tone=\"danger\" size=\"sm\" icon-only :aria-label=\"`Delete ${item.name}`\"><Icon name=\"trash-alt\" /></Button>\n</ConfirmBubble>",
        avoid: 'the bordered trash button; MConfirmBtn built per screen',
        count: usesOf('FlotoDeleteBtn'),
      },
      {
        title: 'Delete is not allowed now',
        where: 'Item in use, no permission',
        use: () => h(DsConfirm, { title: 'Delete?', disabled: true }, { default: () => iconBtn('trash-alt', 'Delete', { tone: 'danger', disabled: true, title: 'In use by 3 requests' }) }),
        code: '<ConfirmBubble :disabled="item.inUse" …>\n  <Button … :disabled="item.inUse" title="In use by 3 requests" />\n</ConfirmBubble>',
        avoid: 'hiding the button without a reason',
      },
      {
        title: 'Destructive action on a whole page',
        where: 'Delete a request, close a project',
        use: () => h(DsButton, { variant: 'primary', tone: 'danger' }, () => 'Delete request'),
        code: '<Button variant="primary" tone="danger" @click="confirmDialog.open()">Delete request</Button>',
        avoid: 'a small confirm bubble for an action that removes a whole record',
      },
    ],
    rules: [
      'Deletes in rows, cards and lists use ConfirmBubble around a tertiary icon-only trash Button with tone="danger". The bubble is built from our Icon, Text and Button only.',
      'Run the action only in @confirm, never on the click.',
      'The question is translated, on one line, and names what is deleted; at most one line of detail under it.',
      'The red button names the action ("Delete"), Cancel comes first and gets the focus. One width (200–280px); it opens on the side it is given and flips when there is no room.',
      'Deleting a whole record from its page uses ConfirmDialog, not the bubble.',
      'A disabled delete says why (title).',
    ],
  },

  // Confirm Dialog: Dialog variant="confirm" + Icon + Text + Button (dsConfirm.js for the confirm() service).
  ConfirmDialog: {
    component: '<Dialog variant="confirm">',
    useCases: [
      {
        title: 'Confirm a delete',
        where: 'Delete a request, user, rule or attachment from its page',
        use: askDlg('Delete INC-1042?', 'Its notes and 2 attachments are deleted too.', 'Delete', { icon: 'trash-alt', iconTone: 'danger', danger: true }),
        code: "<Dialog v-model:open=\"showDelete\" variant=\"confirm\" size=\"sm\" icon=\"trash-alt\" icon-tone=\"danger\"\n  :title=\"t('delete_confirm', { name: request.name })\">\n  <Text as=\"p\" variant=\"base\">Its notes and 2 attachments are deleted too.</Text>\n  <template #footer>\n    <Button variant=\"secondary\" @click=\"showDelete = false\">Cancel</Button>\n    <Button variant=\"secondary\" tone=\"danger\" :loading=\"deleting\" @click=\"remove\">Delete</Button>\n  </template>\n</Dialog>",
        avoid: 'Yes / No buttons; a solid red button that shouts; a message that does not name the item',
        count: 44,
      },
      {
        title: 'Confirm another action',
        where: 'Archive, restore, enable or disable, send',
        use: askDlg('Archive INC-1042?', 'It moves out of the open list.', 'Archive', { icon: 'file-archive', iconTone: 'primary' }),
        code: "<Dialog v-model:open=\"showArchive\" variant=\"confirm\" size=\"sm\" icon=\"file-archive\" icon-tone=\"primary\" title=\"Archive INC-1042?\">\n  <Text as=\"p\" variant=\"base\">It moves out of the open list.</Text>\n  <template #footer>\n    <Button variant=\"secondary\" @click=\"showArchive = false\">Cancel</Button>\n    <Button variant=\"primary\" @click=\"archive\">Archive</Button>\n  </template>\n</Dialog>",
        avoid: 'a warning colour for an action that is not risky',
        count: 76,
      },
      {
        title: 'While it is working',
        where: 'After the action button, until the server answers',
        use: askDlg('Delete INC-1042?', 'Its notes and 2 attachments are deleted too.', 'Deleting', { icon: 'trash-alt', iconTone: 'danger', danger: true, loading: true }),
        code: '<Button variant="secondary" :disabled="deleting">Cancel</Button>\n<Button variant="secondary" tone="danger" :loading="deleting" @click="remove">Delete</Button>',
        avoid: 'hiding Cancel so the buttons jump; closing before the server answers',
        count: used('FlotoConfirmModal', 'processing', ['(dynamic)']),
      },
    ],
    rules: [
      'A whole-record confirm is Dialog variant="confirm", built only from our Icon, Text and Button: icon beside the title, the message under it, Cancel then the action. No lines, no ×; Esc and Cancel close it.',
      'The title is the question and names the item ("Delete INC-1042?"); the message says what else happens, in one sentence.',
      'The action button names the action ("Delete", "Archive"), never Yes / No. Destructive: the light red Button (secondary, tone="danger"). Anything else: the primary Button.',
      'Icon by meaning: trash-alt danger for deletes, circle-alert warning for risky changes, the action’s icon in primary for the rest.',
      'On open the dialog takes the focus, so neither button looks pressed; Tab reaches Cancel, then the action.',
      'While the server works, the action button spins and Cancel stays in place, disabled.',
      'A delete in a row or list uses ConfirmBubble, not this dialog.',
    ],
  },
}
