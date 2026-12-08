<!--
  Proposed Toast ("Suggested" mode). Not used by the product yet.

  tone      neutral | success | warning | danger      (default: neutral)
  message   one sentence, past tense: "Request INC-1042 saved"
  action    optional label for one action (Undo, View); emits action
  duration  ms before it closes; 0 = stays (danger toasts stay until closed)

  Toasts confirm what the user just did. They stack bottom-left, max 3.
  Field errors and page problems use the form or an Alert, not a toast.
-->
<template>
  <div class="ds-toast" :class="`ds-toast--${tone}`" :role="tone === 'danger' ? 'alert' : 'status'" aria-live="polite">
    <MIcon class="ds-toast__icon" :name="ICONS[tone]" aria-hidden="true" />
    <div class="ds-toast__message">{{ message }}</div>
    <button v-if="action" type="button" class="ds-toast__action" @click="$emit('action')">{{ action }}</button>
    <button type="button" class="ds-toast__close" aria-label="Close" @click="$emit('close')"><MIcon name="x" aria-hidden="true" /></button>
  </div>
</template>

<script setup>
defineOptions({ name: 'DsToast' })
defineProps({
  tone: { type: String, default: 'neutral', validator: (v) => ['neutral', 'success', 'warning', 'danger'].includes(v) },
  message: { type: String, required: true },
  action: { type: String, default: '' },
  duration: { type: Number, default: 5000 },
})
defineEmits(['action', 'close'])
const ICONS = { neutral: 'info', success: 'circle-check', warning: 'circle-alert', danger: 'circle-x' }
</script>

<style>
.ds-toast {
  --ds-toast-fg: var(--neutral-regular);
  display: flex;
  align-items: center;
  gap: 10px;
  width: 360px;
  max-width: 100%;
  padding: 10px 8px 10px 14px;
  font-size: 13px;
  line-height: 20px;
  color: var(--page-text-color);
  background: var(--page-background-color);
  border: 1px solid var(--border-color);
  border-left: 3px solid var(--ds-toast-fg);
  border-radius: 8px;
  box-shadow: var(--shadow-card);
}
.ds-toast--success { --ds-toast-fg: var(--secondary-green); }
.ds-toast--warning { --ds-toast-fg: var(--secondary-orange); }
.ds-toast--danger { --ds-toast-fg: var(--secondary-red); }
.ds-toast__icon { color: var(--ds-toast-fg); font-size: 16px; flex: none; }
.ds-toast__icon svg { width: 16px; height: 16px; }
.ds-toast__message { flex: 1; min-width: 0; }
.ds-toast__action {
  flex: none;
  border: 0;
  background: transparent;
  color: var(--primary);
  font: inherit;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
  cursor: pointer;
}
.ds-toast__action:hover { background: var(--primary-faded); }
.ds-toast__close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--neutral-regular);
  cursor: pointer;
}
.ds-toast__close:hover { background: var(--neutral-lightest); }
.ds-toast__action:focus-visible, .ds-toast__close:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
</style>
