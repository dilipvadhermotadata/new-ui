/**
 * Suggested: Dialog (with the ConfirmDialog preset). Replaces MModal and
 * FlotoConfirmModal.
 */
import { h, ref, onMounted, defineComponent, resolveComponent } from 'vue'
import { ConfigProvider } from 'ant-design-vue'
import DsDialog from '../DsDialog.vue'
import DsButton from '../DsButton.vue'
import usage from '../../_shared/usage.json'
import { used, usesOf, col, today } from '../helpers'
import { formField, text as bodyText } from '../samples'

/**
 * A scaled "page" that holds a real overlay inside a use-case row, so product
 * modals / drawers (Ant, portalled) and the suggested ones can be compared side
 * by side without covering the sheet. Ant overlays render into it through
 * ConfigProvider.getPopupContainer; the transform keeps their fixed mask inside.
 * Also used by Drawer.js and Toast.js.
 */
export const Stage = defineComponent({
  name: 'UcStage',
  props: { w: { type: Number, default: 760 }, ht: { type: Number, default: 380 }, scale: { type: Number, default: 0.58 } },
  setup(props, { slots }) {
    const outer = ref(null)
    const host = ref(null)
    const ready = ref(false)
    const fit = ref(props.scale)
    onMounted(() => {
      // Shrink to the cell it sits in, so the whole "page" is visible.
      const parent = outer.value?.parentElement
      if (parent) {
        const cs = getComputedStyle(parent)
        const avail = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
        if (avail > 0) fit.value = Math.min(props.scale, avail / props.w)
      }
      ready.value = true
      // Ant moves focus into an opened modal / drawer; drop it so no focus ring shows.
      setTimeout(() => { if (host.value?.contains(document.activeElement)) document.activeElement.blur() }, 1200)
    })
    return () =>
      h('div', { ref: outer, class: 'uc-stage', style: `flex-shrink:0;width:${Math.floor(props.w * fit.value)}px;height:${Math.floor(props.ht * fit.value)}px;overflow:hidden;border:1px solid var(--border-color);border-radius:6px;background:var(--page-background-color)` }, [
        h('div', { ref: host, style: `position:relative;width:${props.w}px;height:${props.ht}px;transform:scale(${fit.value});transform-origin:0 0;overflow:hidden` },
          ready.value ? [h(ConfigProvider, { getPopupContainer: () => host.value }, { default: () => slots.default?.() })] : []),
      ])
  },
})
/** stage(render, { w, ht, scale }) → render fn for a use-case cell. */
export const stage = (render, opts = {}) => () => h(Stage, opts, { default: () => h('div', { style: 'display:grid;height:100%' }, [render()]) })

const widths = Object.keys(usage.components.MModal?.props?.width || {}).filter((k) => !k.startsWith('(')).length
const text = (t) => bodyText(t, { variant: 'base', tone: 'secondary' })
const field = (label, value, tall) => formField(label, value, { tall })
const actions = (primary, tone) => () => [h(DsButton, { variant: 'secondary' }, () => 'Cancel'), h(DsButton, { variant: 'primary', tone }, () => primary)]
const dialog = (props, body, primary = 'Save', tone) => () => h(DsDialog, props, { default: () => body, footer: actions(primary, tone) })
// ConfirmDialog: Dialog variant="confirm" = our Icon + Text (title, message) + Button (Cancel, action).
// A destructive action is the light red Button (secondary + danger); a safe one the primary Button.
const ask = (title, msg, ok, { icon = 'circle-alert', iconTone = 'warning', danger = false, loading = false } = {}) => () =>
  h(DsDialog, { variant: 'confirm', size: 'sm', title, icon, iconTone }, {
    default: () => text(msg),
    footer: () => [
      h(DsButton, { variant: 'secondary', disabled: loading }, () => 'Cancel'),
      h(DsButton, danger ? { variant: 'secondary', tone: 'danger', loading } : { variant: 'primary', loading }, () => ok),
    ],
  })

export default {
  id: 'Dialog',
  group: 'Overlays',
  component: 'DsDialog',
  replaces: ['MModal', 'FlotoConfirmModal'],
  title: 'Dialog',
  summary:
    'A modal window for a short task or a decision that must be made before going on. Three sizes, a fixed header / body / footer layout, and a ConfirmDialog preset for destructive actions. Longer forms and record details open in a Drawer.',
  before: `MModal ${usesOf('MModal')} uses with ${widths} different widths and ${Object.keys(usage.components.MModal?.props?.overlayClassName || {}).filter((k) => !k.startsWith('(')).length} custom classes · FlotoConfirmModal ${usesOf('FlotoConfirmModal')} uses`,
  after: '1 dialog · 3 sizes · 2 tones · ConfirmDialog preset',
  useCases: [
    // <MModal> (the spec's main component): untagged rows.
    {
      title: 'Short form in a dialog',
      where: 'Add note, Edit a field, Merge requests',
      today: stage(today('MModal', { open: true, width: 520, closable: true }, () => h(resolveComponent('MInput'), { type: 'textarea', rows: 3, placeholder: 'Visible to technicians only' }), {
        title: () => h('h4', { class: 'm-0' }, 'Add note'),
        footer: () => [h(resolveComponent('MButton'), { variant: 'default' }, () => 'Cancel'), h(resolveComponent('MButton'), null, () => 'Ok')],
      })),
      todayNote: 'Each screen sets its own width (16 different widths) and its own button labels.',
      suggested: stage(dialog({ size: 'md', title: 'Add note' }, col([field('Note', 'Called the user, VPN works after reinstalling the client.', true)], 12), 'Add note')),
      change: 'Three fixed sizes (400 / 560 / 800px); Cancel then a named primary action, right-aligned.',
      count: usesOf('MModal'),
    },
    {
      title: 'Wide content',
      where: 'Email template preview, field pickers, audit changes',
      today: stage(today('MModal', { open: true, width: 700, closable: true }, () => h('div', { style: 'height:110px;border:1px solid var(--border-color);border-radius:4px;background:var(--neutral-lightest)' }), {
        title: () => h('h4', { class: 'm-0' }, 'Preview email template'),
        footer: () => [h(resolveComponent('MButton'), { variant: 'default' }, () => 'Cancel'), h(resolveComponent('MButton'), null, () => 'Use template')],
      }), { w: 900, ht: 420, scale: 0.5 }),
      todayNote: 'Widths from 600 to 1200px, set per screen; some add their own CSS class for the layout.',
      suggested: stage(dialog({ size: 'lg', title: 'Preview email template' }, h('div', { style: 'height:110px;border:1px solid var(--border-color);border-radius:4px;background:var(--neutral-lightest)' }), 'Use template'), { w: 900, ht: 420, scale: 0.5 }),
      change: 'One large size (800px); anything bigger or scrolling opens in a Drawer instead.',
      count: used('MModal', 'width', ['600', '600px', '640', '700', '720', '820', '900', '900px', '920', '1200']),
    },
    {
      title: 'Closing a dialog',
      where: 'Any dialog: the × in the corner',
      today: stage(today('MModal', { open: true, width: 480 }, () => h('p', { style: 'margin:0' }, 'CHG-208 will be sent to the CAB for approval.'), {
        title: () => h('h4', { class: 'm-0' }, 'Send for approval'),
        footer: () => [h(resolveComponent('MButton'), { variant: 'default' }, () => 'Cancel'), h(resolveComponent('MButton'), null, () => 'Ok')],
      })),
      todayNote: 'The × is off by default, so some dialogs can only be closed with Cancel.',
      suggested: stage(dialog({ size: 'sm', title: 'Send for approval?' }, text('CHG-208 will be sent to the CAB for approval.'), 'Send')),
      change: 'Every dialog has a × and closes with Esc.',
      count: used('MModal', 'closable', ['(not set)']),
    },
    // <FlotoConfirmModal>
    {
      from: ['FlotoConfirmModal'],
      title: 'Confirm a delete',
      where: 'Delete requests, Remove user, Archive',
      today: stage(today('FlotoConfirmModal', { modelValue: true }, undefined, {
        icon: () => h(resolveComponent('MIcon'), { name: 'trash-alt', class: 'w-full text-secondary-red', size: '2x' }),
        message: () => 'Are you sure you want to delete 3 requests? This cannot be undone.',
      })),
      todayNote: 'A centred box with an icon, the question and Yes / No buttons; the Yes button is not red.',
      suggested: stage(ask('Delete 3 requests?', 'This cannot be undone. Attachments and notes will also be deleted.', 'Delete requests', { icon: 'trash-alt', iconTone: 'danger', danger: true })),
      change: 'The title asks the question, the light red button says what happens ("Delete requests") instead of Yes / No; Cancel comes first.',
      count: usesOf('FlotoConfirmModal'),
    },
    {
      from: ['FlotoConfirmModal'],
      title: 'Confirm a safe action',
      where: 'Restore a workflow version, Send for approval',
      today: stage(today('FlotoConfirmModal', { modelValue: true }, undefined, {
        icon: () => h(resolveComponent('MIcon'), { name: 'undo-alt', class: 'w-full text-primary', size: '2x' }),
        message: () => 'Restore workflow “Auto-assign P1 incidents” to version 4? The current draft will be replaced.',
      })),
      todayNote: 'Same Yes / No box as for deletes, only the icon changes.',
      suggested: stage(ask('Restore version 4?', 'The current draft of “Auto-assign P1 incidents” will be replaced.', 'Restore', { icon: 'undo-alt', iconTone: 'primary' })),
      change: 'Same dialog, a quiet icon; the dark button names the action ("Restore").',
      count: usesOf('FlotoConfirmModal') - used('FlotoConfirmModal', 'danger', ['true']),
    },
    {
      from: ['FlotoConfirmModal'],
      title: 'While it is working',
      where: 'After clicking Yes, until the server answers',
      today: stage(today('FlotoConfirmModal', { modelValue: true, processing: true }, undefined, {
        icon: () => h(resolveComponent('MIcon'), { name: 'trash-alt', class: 'w-full text-secondary-red', size: '2x' }),
        message: () => 'Are you sure you want to delete 3 requests? This cannot be undone.',
      })),
      todayNote: 'Yes shows a spinner and No disappears, so the buttons jump.',
      suggested: stage(ask('Delete 3 requests?', 'This cannot be undone. Attachments and notes will also be deleted.', 'Deleting', { icon: 'trash-alt', iconTone: 'danger', danger: true, loading: true })),
      change: 'Cancel stays in place (disabled) and the red button shows the spinner, so nothing jumps.',
      count: used('FlotoConfirmModal', 'processing', ['(dynamic)']),
    },
  ],
  api: [
    { prop: 'title', values: 'string', default: '—', note: 'Required. A question for confirms: "Delete 3 requests?"' },
    { prop: 'size', values: 'sm 400 · md 560 · lg 800', default: 'md', note: 'sm for confirms, md for short forms, lg for previews and pickers.' },
    { prop: 'tone', values: 'default · danger', default: 'default', note: 'danger adds the warning icon and makes the primary action red.' },
    { prop: 'variant', values: 'default · confirm', default: 'default', note: 'confirm: a yes/no question. Icon, title and message in one column, no lines, no ×; Esc or Cancel close it (role=alertdialog).' },
    { prop: 'icon · iconTone', values: 'Icon name · warning · danger · success · primary', default: '— · warning', note: 'confirm only: our Icon beside the title (trash-alt danger for deletes, circle-alert warning by default).' },
    { prop: 'v-model:open', values: 'boolean', default: 'false', note: 'Esc and × close it. Focus is trapped and returned to the trigger.' },
    { prop: 'dismissible', values: 'boolean', default: 'true', note: 'Backdrop click closes it; false when the body has unsaved input.' },
    { prop: '#footer', values: 'slot', default: '—', note: 'Right-aligned: Cancel (secondary) then the primary action, named with a verb.' },
    { prop: '<ConfirmDialog>', values: 'preset', default: '—', note: 'Dialog variant="confirm" + Text + Buttons (Cancel, then the action: light red for destructive, primary for safe). Replaces FlotoConfirmModal and confirm().' },
  ],
  sections: [
    {
      title: 'size',
      items: [
        { label: 'sm · 400 · confirm', render: dialog({ size: 'sm', title: 'Close request?' }, text('INC-1042 will be closed and the requester notified.'), 'Close request') },
        { label: 'md · 560 · short form', render: dialog({ size: 'md', title: 'Add note' }, col([field('Note', 'Called the user, VPN works after reinstalling the client.', true)], 12), 'Add note') },
        { label: 'lg · 800 · preview', render: dialog({ size: 'lg', title: 'Preview email template' }, col([text('Subject: Your request INC-1042 has been resolved'), h('div', { style: 'height:120px;border:1px solid var(--border-color);border-radius:4px;background:var(--neutral-lightest)' })], 12), 'Use template') },
      ],
    },
    {
      title: 'tone',
      items: [
        { label: 'default', render: dialog({ size: 'sm', title: 'Send for approval?' }, text('CHG-208 will be sent to the CAB for approval.'), 'Send') },
        { label: 'danger · ConfirmDialog', render: dialog({ size: 'sm', tone: 'danger', title: 'Delete 3 requests?' }, text('This cannot be undone. Attachments and notes will also be deleted.'), 'Delete requests', 'danger') },
      ],
    },
  ],
  guidance: {
    do: [
      'Name the primary action with a verb that matches the title: "Delete requests".',
      'Use ConfirmDialog only for actions that cannot be undone; otherwise act and offer Undo in a Toast.',
      'Use a Drawer for forms with more than ~5 fields or anything that scrolls.',
      'Return focus to the button that opened the dialog.',
    ],
    dont: [
      'Don’t set custom widths: pick sm, md or lg.',
      'Don’t open a dialog from a dialog.',
      'Don’t use "OK" / "Yes" / "No" as button labels.',
      'Don’t hide the close button or Esc (only while saving).',
    ],
  },
  migration: [
    { from: 'MModal width 400 · 480 · 500px · 520', to: 'size="sm"', count: used('MModal', 'width', ['400', '480', '500px', '520']) },
    { from: 'MModal width 600 · 600px · 640 · 700 · 720', to: 'size="md"', count: used('MModal', 'width', ['600', '600px', '640', '700', '720']) },
    { from: 'MModal width 820 · 900 · 900px · 920 · 1200', to: 'size="lg" (or a Drawer)', count: used('MModal', 'width', ['820', '900', '900px', '920', '1200']) },
    { from: 'MModal overlayClassName (custom layouts)', to: 'removed: header / body / footer slots', count: usesOf('MModal') - used('MModal', 'overlayClassName', ['(not set)']) },
    { from: '<FlotoConfirmModal>', to: '<ConfirmDialog> (DsDialog size="sm")', count: usesOf('FlotoConfirmModal') - used('FlotoConfirmModal', 'danger', ['true']) },
    { from: '<FlotoConfirmModal danger>', to: '<ConfirmDialog tone="danger">', count: used('FlotoConfirmModal', 'danger', ['true']) },
  ],
}
