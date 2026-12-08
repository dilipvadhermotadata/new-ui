<!--
  Proposed Dialog ("Suggested" mode). Not used by the product yet.

  title        required, says what the dialog is for: "Delete 3 requests?"
  size         sm 400px | md 560px | lg 800px           (default: md)
  tone         default | danger  (danger: icon in the header, primary action is red)
  open         v-model:open; Esc and the close button close it; focus is trapped
  dismissible  backdrop click closes it (default: false when the body has a form)
  slots        default (body), #footer (actions, right-aligned: primary last)

  Storybook: `inline` renders it without teleport, inside a backdrop frame.
-->
<template>
  <div class="ds-dialog-backdrop" :class="inline && 'ds-dialog-backdrop--inline'">
    <div class="ds-dialog" :class="[`ds-dialog--${size}`, tone === 'danger' && 'ds-dialog--danger']" role="dialog" aria-modal="true" :aria-labelledby="id">
      <div class="ds-dialog__head">
        <span v-if="tone === 'danger'" class="ds-dialog__icon" aria-hidden="true"><MIcon name="triangle-alert" /></span>
        <h2 :id="id" class="ds-dialog__title">{{ title }}</h2>
        <button type="button" class="ds-dialog__close" aria-label="Close" @click="$emit('update:open', false)"><MIcon name="x" aria-hidden="true" /></button>
      </div>
      <div class="ds-dialog__body"><slot /></div>
      <div v-if="$slots.footer" class="ds-dialog__foot"><slot name="footer" /></div>
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'DsDialog' })
defineProps({
  title: { type: String, required: true },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md', 'lg'].includes(v) },
  tone: { type: String, default: 'default', validator: (v) => ['default', 'danger'].includes(v) },
  inline: { type: Boolean, default: true },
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
  box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 10px 10px -5px rgb(0 0 0 / 0.04);
  font-size: 14px;
  line-height: 20px;
}
.ds-dialog--sm { width: 400px; }
.ds-dialog--md { width: 560px; }
.ds-dialog--lg { width: 800px; }
.ds-dialog__head { display: flex; align-items: center; gap: 10px; padding: 14px 12px 14px 20px; border-bottom: 1px solid var(--neutral-lighter); }
.ds-dialog__title { flex: 1; margin: 0; font-size: 16px; font-weight: 600; line-height: 24px; color: var(--page-text-color); }
.ds-dialog__icon { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: var(--severity-critical-lightest); color: var(--secondary-red); font-size: 14px; flex: none; }
.ds-dialog__close { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border: 0; border-radius: 4px; background: transparent; color: var(--neutral-regular); cursor: pointer; flex: none; }
.ds-dialog__close:hover { background: var(--neutral-lightest); color: var(--page-text-color); }
.ds-dialog__close:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
.ds-dialog__body { padding: 16px 20px 20px; overflow: auto; color: var(--page-text-color); }
.ds-dialog__foot { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 20px; border-top: 1px solid var(--neutral-lighter); }
</style>
