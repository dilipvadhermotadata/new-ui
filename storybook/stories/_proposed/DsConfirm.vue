<!--
  ConfirmBubble (molecule). "Are you sure?" next to the button that asked, before a
  small destructive action (delete a row, remove a watcher). Built only from our
  atoms: Icon (warning), Text (question + detail) and Button (Cancel + Confirm);
  placed by useFloating, so it opens on the side it says, flips when there is no
  room, is never cut off and closes any other open panel.

  title         the question            (default: "Are you sure?"; #title slot overrides)
  description   one line that names what happens ("2 attachments are deleted too.")
  confirmText   (default: "Yes")        cancelText (default: "Cancel")
  tone          danger | primary | default   the Confirm button (default: danger)
  placement     top | bottom | left | right, each -start | -end | centre  (default: right-end,
                the product's rightBottom); Ant names (topLeft …) are accepted
  open          v-model:open; opens on a click on the trigger; Esc, Cancel or a click outside closes
  staticOpen    Storybook only: draw the bubble open, in the page flow
  panelStyle    extra style on the bubble (the product's overlayStyle, e.g. a width)
  slots         default (trigger), #title, #icon
  emits         confirm, cancel, show, hide, update:open

  Whole-record deletes from their own page use ConfirmDialog instead.
-->
<template>
  <span class="ds-confirm" :class="staticOpen && 'ds-confirm--static'">
    <span v-if="!staticOpen || $slots.default" ref="anchor" class="ds-confirm__trigger" @click="toggle">
      <slot>
        <DsButton variant="primary" tone="danger">Delete</DsButton>
      </slot>
    </span>
    <Teleport to="body" :disabled="staticOpen">
      <div
        v-if="isOpen"
        ref="panel"
        class="ds-confirm__panel"
        :class="!staticOpen && 'ds-confirm__panel--float'"
        :style="staticOpen ? panelStyle : [float.style.value, panelStyle]"
        role="alertdialog"
        :aria-labelledby="titleId"
        @keydown.esc="cancel"
      >
        <div class="ds-confirm__body">
          <span class="ds-confirm__icon">
            <slot name="icon"><DsIcon name="circle-alert" /></slot>
          </span>
          <div class="ds-confirm__text">
            <DsText :id="titleId" as="p" variant="base" weight="medium" class="ds-confirm__title">
              <slot name="title">{{ title }}</slot>
            </DsText>
            <DsText v-if="description" as="p" variant="small" tone="secondary" class="ds-confirm__desc">{{ description }}</DsText>
          </div>
        </div>
        <div class="ds-confirm__actions">
          <DsButton ref="cancelBtn" variant="secondary" size="sm" @click="cancel">{{ cancelText }}</DsButton>
          <DsButton :variant="tone === 'default' ? 'secondary' : 'primary'" :tone="tone === 'danger' ? 'danger' : 'default'" size="sm" @click="confirm">{{ confirmText }}</DsButton>
        </div>
      </div>
    </Teleport>
  </span>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import './tokens.css'
import DsButton from './DsButton.vue'
import DsIcon from './DsIcon.vue'
import DsText from './DsText.vue'
import { useFloating, fromAnt } from './useFloating'

defineOptions({ name: 'DsConfirm' })
const props = defineProps({
  title: { type: String, default: 'Are you sure?' },
  description: { type: String, default: '' },
  confirmText: { type: String, default: 'Yes' },
  cancelText: { type: String, default: 'Cancel' },
  tone: { type: String, default: 'danger', validator: (v) => ['danger', 'primary', 'default'].includes(v) },
  placement: { type: String, default: 'right-end' },
  open: { type: Boolean, default: undefined },
  staticOpen: { type: Boolean, default: false },
  panelStyle: { type: [Object, String], default: undefined },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['confirm', 'cancel', 'show', 'hide', 'update:open'])

const titleId = `ds-confirm-${Math.random().toString(36).slice(2, 9)}`
const local = ref(false)
const shown = computed(() => (props.open === undefined ? local.value : props.open))
const isOpen = computed(() => props.staticOpen || shown.value)
const setOpen = (v) => {
  local.value = v
  emit('update:open', v)
}

const anchor = ref(null)
const panel = ref(null)
const cancelBtn = ref(null)
const side = () => (/^(top|bottom|left|right)(-(start|end))?$/.test(props.placement) ? props.placement : fromAnt(props.placement))
const float = useFloating(anchor, panel, computed(() => shown.value && !props.staticOpen), { placement: side, onClose: () => setOpen(false) })

let back = null
watch(shown, async (v) => {
  if (props.staticOpen) return
  if (v) {
    back = document.activeElement
    emit('show')
    await nextTick()
    // The safe choice gets the focus, as in the product (first button: Cancel). One frame
    // later: the bubble is hidden while it is measured, and a hidden button cannot take focus.
    requestAnimationFrame(() => (cancelBtn.value?.$el ?? cancelBtn.value)?.focus?.())
  } else {
    emit('hide')
    back?.focus?.()
  }
})

const toggle = () => {
  if (!props.disabled && !props.staticOpen) setOpen(!shown.value)
}
const cancel = () => {
  emit('cancel')
  setOpen(false)
}
const confirm = () => {
  emit('confirm')
  setOpen(false)
}
const onDoc = (e) => {
  if (!shown.value) return
  const a = anchor.value
  const p = panel.value
  if (a?.contains(e.target) || p?.contains(e.target)) return
  setOpen(false)
}
const onKey = (e) => { if (e.key === 'Escape' && shown.value) cancel() }
onMounted(() => { document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey) })
onBeforeUnmount(() => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) })
</script>

<style>
.ds-confirm { display: inline-flex; flex-direction: column; align-items: flex-start; gap: 6px; }
.ds-confirm__trigger { display: inline-flex; }
.ds-confirm__panel {
  box-sizing: border-box;
  width: max-content;
  max-width: 280px;
  min-width: 200px;
  padding: 12px;
  color: var(--page-text-color);
  background: var(--page-background-color);
  /* The library's popover surface: 1px border, 4px radius, card shadow. */
  border: 1px solid var(--border-color);
  border-radius: 4px;
  box-shadow: var(--ds-shadow-sm);
}
.ds-confirm__panel--float { position: fixed; z-index: 2000; }
.ds-confirm__body { display: flex; align-items: flex-start; gap: 8px; }
/* The product's warning circle, in the warning colour; centred on the first text line. */
.ds-confirm__icon { display: inline-flex; align-items: center; height: var(--ds-text-base-lh); color: var(--secondary-orange); flex: none; }
.ds-confirm__text { min-width: 0; }
.ds-confirm__title, .ds-confirm__desc { margin: 0; }
.ds-confirm__title p { margin: 0; }
.ds-confirm__desc { margin-top: 2px; }
.ds-confirm__actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
</style>
