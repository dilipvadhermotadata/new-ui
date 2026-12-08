<!--
  Proposed Alert ("Suggested" mode). Not used by the product yet.

  tone         info | success | warning | danger      (default: info)
  variant      inline (in the page, rounded) | banner (full width, top of a page or panel)
  title        optional bold first line
  dismissible  shows a close button (emits dismiss)
  slots        default (message), #action (one link or tertiary button)

  The icon always shows: colour alone never carries the meaning.
-->
<template>
  <div class="ds-alert" :class="[`ds-alert--${tone}`, `ds-alert--${variant}`]" :role="tone === 'danger' || tone === 'warning' ? 'alert' : 'status'">
    <MIcon class="ds-alert__icon" :name="ICONS[tone]" aria-hidden="true" />
    <div class="ds-alert__body">
      <div v-if="title || $slots.title" class="ds-alert__title"><slot name="title">{{ title }}</slot></div>
      <div class="ds-alert__message"><slot /></div>
    </div>
    <div v-if="$slots.action" class="ds-alert__action"><slot name="action" /></div>
    <button v-if="dismissible" type="button" class="ds-alert__close" aria-label="Dismiss" @click="$emit('dismiss')">
      <MIcon name="x" aria-hidden="true" />
    </button>
  </div>
</template>

<script setup>
defineOptions({ name: 'DsAlert' })
defineProps({
  tone: { type: String, default: 'info', validator: (v) => ['info', 'success', 'warning', 'danger'].includes(v) },
  variant: { type: String, default: 'inline', validator: (v) => ['inline', 'banner'].includes(v) },
  title: { type: String, default: '' },
  dismissible: { type: Boolean, default: false },
})
defineEmits(['dismiss'])
// Lucide icons, the same shapes as the product's MAlert (tick, info, exclamation); error is a
// circled × because a plain × looks like the close button.
const ICONS = { info: 'info', success: 'circle-check', warning: 'circle-alert', danger: 'circle-x' }
</script>

<style>
/* Re-based on the product's own alert (design/general.less): the same soft tint
   (12% fill, 25% border) of the same tone colours, 8px radius, text-sm. Only
   changes: error uses the same tint as the other three (today it is a solid red
   block with white text), and the icon sits on the title line. */
.ds-alert {
  --ds-alert-fg: var(--blue-600);
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  font-size: var(--text-sm, 13px);
  line-height: 20px;
  color: var(--page-text-color);
  background: color-mix(in srgb, var(--ds-alert-fg) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--ds-alert-fg) 25%, transparent);
  border-radius: 8px;
}
.ds-alert--banner {
  border-radius: 0;
  border-width: 0 0 1px;
  padding: 8px 16px;
  align-items: center;
}
.ds-alert--success { --ds-alert-fg: var(--green-600); }
.ds-alert--warning { --ds-alert-fg: var(--secondary-orange); }
.ds-alert--danger { --ds-alert-fg: var(--secondary-red); }
.ds-alert__icon { display: inline-flex; align-items: center; height: 20px; color: var(--ds-alert-fg); font-size: 14px; flex: none; }
.ds-alert__icon svg { width: 14px; height: 14px; }
.ds-alert__body { flex: 1; min-width: 0; }
.ds-alert__title { font-weight: 600; }
.ds-alert__action { flex: none; display: flex; align-items: center; }
.ds-alert__close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--neutral-regular);
  cursor: pointer;
}
.ds-alert__close:hover { background: var(--neutral-lightest); color: var(--page-text-color); }
.ds-alert__close:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
</style>
