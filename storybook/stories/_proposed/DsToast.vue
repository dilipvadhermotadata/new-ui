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
    <DsIcon class="ds-toast__icon" :name="ICONS[tone]" />
    <DsText as="div" variant="body" tone="inherit" class="ds-toast__message">{{ message }}</DsText>
    <DsButton v-if="action" variant="link" size="sm" @click="$emit('action')">{{ action }}</DsButton>
    <DsButton variant="tertiary" size="sm" icon-only aria-label="Close" @click="$emit('close')"><DsIcon name="x" /></DsButton>
  </div>
</template>

<script setup>
import DsText from './DsText.vue'
import DsButton from './DsButton.vue'
import DsIcon from './DsIcon.vue'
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
  font-size: var(--ds-text-body);
  line-height: 20px;
  color: var(--page-text-color);
  background: var(--page-background-color);
  border: 1px solid var(--border-color);
  border-left: 3px solid var(--ds-toast-fg);
  border-radius: 8px;
  box-shadow: var(--ds-shadow-sm);
}
.ds-toast--success { --ds-toast-fg: var(--secondary-green); }
.ds-toast--warning { --ds-toast-fg: var(--secondary-orange); }
.ds-toast--danger { --ds-toast-fg: var(--secondary-red); }
.ds-toast__icon { color: var(--ds-toast-fg); flex: none; }
.ds-toast__message { flex: 1; min-width: 0; }
</style>
