<!--
  Proposed Dialog ("Suggested" mode). Not used by the product yet.

  title        required, says what the dialog is for: "Delete 3 requests?"
  size         sm 400px | md 560px | lg 800px           (default: md)
  tone         default | danger  (danger: icon in the header, primary action is red)
  open         v-model:open; Esc and the close button close it; focus is trapped
  dismissible  backdrop click closes it (default: false when the body has a form)
  variant      default (header bar + close button) | confirm (a yes/no question: icon, title and
               message on one column, no lines, no close button; Esc / Cancel close it)
  icon, iconTone  confirm only: our Icon beside the title (e.g. circle-alert · warning)
  slots        default (body), #footer (actions, right-aligned: primary last)

  Storybook: `inline` renders it without teleport, inside a backdrop frame.
-->
<template>
  <div class="ds-dialog-backdrop" :class="inline && 'ds-dialog-backdrop--inline'">
    <div v-if="variant === 'confirm'" class="ds-dialog ds-dialog--confirm" :class="`ds-dialog--${size}`" role="alertdialog" aria-modal="true" :aria-labelledby="id" :aria-describedby="`${id}-msg`">
      <div class="ds-dialog__q">
        <DsIcon v-if="icon" :name="icon" :tone="iconTone" size="lg" class="ds-dialog__q-icon" />
        <div class="ds-dialog__q-text">
          <DsText :id="id" as="h2" variant="heading">{{ title }}</DsText>
          <div :id="`${id}-msg`" class="ds-dialog__q-msg"><slot /></div>
        </div>
      </div>
      <div v-if="$slots.footer" class="ds-dialog__foot ds-dialog__foot--plain"><slot name="footer" /></div>
    </div>
    <div v-else class="ds-dialog" :class="[`ds-dialog--${size}`, tone === 'danger' && 'ds-dialog--danger']" role="dialog" aria-modal="true" :aria-labelledby="id">
      <div class="ds-dialog__head">
        <span v-if="tone === 'danger'" class="ds-dialog__icon" aria-hidden="true"><DsIcon name="triangle-alert" /></span>
        <DsText :id="id" as="h2" variant="heading" class="ds-dialog__title">{{ title }}</DsText>
        <DsButton variant="tertiary" icon-only aria-label="Close" @click="$emit('update:open', false)"><DsIcon name="x" /></DsButton>
      </div>
      <div class="ds-dialog__body"><slot /></div>
      <div v-if="$slots.footer" class="ds-dialog__foot"><slot name="footer" /></div>
    </div>
  </div>
</template>

<script setup>
import DsText from './DsText.vue'
import DsButton from './DsButton.vue'
import DsIcon from './DsIcon.vue'
defineOptions({ name: 'DsDialog' })
defineProps({
  title: { type: String, required: true },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md', 'lg'].includes(v) },
  tone: { type: String, default: 'default', validator: (v) => ['default', 'danger'].includes(v) },
  inline: { type: Boolean, default: true },
  variant: { type: String, default: 'default', validator: (v) => ['default', 'confirm'].includes(v) },
  icon: { type: String, default: undefined },
  iconTone: { type: String, default: 'warning' },
})
defineEmits(['update:open'])
const id = `ds-dialog-${Math.random().toString(36).slice(2, 8)}`
</script>

<style>
.ds-dialog-backdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--modal-backdrop-dim); }
.ds-dialog-backdrop--inline { position: relative; inset: auto; z-index: auto; border-radius: 8px; padding: 32px 24px; }
.ds-dialog {
  display: flex;
  flex-direction: column;
  max-width: 100%;
  max-height: calc(100vh - 48px);
  color: var(--page-text-color);
  background: var(--modal-background-color);
  /* The product dialog's shape (design/modal.less): 14px radius, soft large shadow. */
  border-radius: 14px;
  box-shadow: var(--ds-shadow-lg);
  font-size: var(--ds-text-base);
  line-height: 20px;
}
.ds-dialog--sm { width: 400px; }
.ds-dialog--md { width: 560px; }
.ds-dialog--lg { width: 800px; }
.ds-dialog__head { display: flex; align-items: center; gap: 10px; padding: 14px 12px 14px 20px; border-bottom: 1px solid var(--neutral-lighter); }
.ds-dialog__title { flex: 1; } /* type: Text heading */
.ds-dialog__icon { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: var(--severity-critical-lightest); color: var(--secondary-red); font-size: var(--ds-text-base); flex: none; }
.ds-dialog__body { padding: 16px 20px 20px; overflow: auto; color: var(--page-text-color); }
.ds-dialog--confirm { outline: none; }
.ds-dialog__q { display: flex; gap: 12px; padding: 24px 24px 8px; }
.ds-dialog__q-icon { flex: none; margin-top: 0; }
.ds-dialog__q-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.ds-dialog__q-msg { color: var(--page-text-color); }
.ds-dialog__q-msg:empty { display: none; }
.ds-dialog .ds-dialog__foot--plain { border-top: 0; padding: 16px 24px 24px; }
.ds-dialog__foot { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 20px; border-top: 1px solid var(--neutral-lighter); }
</style>
