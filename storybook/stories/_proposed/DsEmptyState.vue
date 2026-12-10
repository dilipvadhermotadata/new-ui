<!--
  Proposed EmptyState ("Suggested" mode). Not used by the product yet.

  variant      empty | no-results | error | no-access   (default: empty; sets the icon)
  size         sm (inside a panel, table or widget) | md (a whole page or tab)
  title        what is going on: "No requests yet"
  description  what to do next, one sentence
  slots        #actions (one primary, optional secondary), #icon (override)
-->
<template>
  <div class="ds-empty" :class="[`ds-empty--${size}`, `ds-empty--${variant}`]" :role="variant === 'error' ? 'alert' : undefined">
    <div class="ds-empty__icon" aria-hidden="true">
      <slot name="icon"><DsIcon :name="ICONS[variant]" :size="size === 'sm' ? 'sm' : 'lg'" /></slot>
    </div>
    <div class="ds-empty__title">{{ title }}</div>
    <div v-if="description" class="ds-empty__desc">{{ description }}</div>
    <div v-if="$slots.actions" class="ds-empty__actions"><slot name="actions" /></div>
  </div>
</template>

<script setup>
import DsIcon from './DsIcon.vue'
defineOptions({ name: 'DsEmptyState' })
defineProps({
  variant: { type: String, default: 'empty', validator: (v) => ['empty', 'no-results', 'error', 'no-access'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  title: { type: String, required: true },
  description: { type: String, default: '' },
})
const ICONS = { empty: 'inbox', 'no-results': 'search', error: 'triangle-alert', 'no-access': 'lock' }
</script>

<style>
.ds-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  color: var(--page-text-color);
  padding: 40px 24px;
  max-width: 420px;
  margin: 0 auto;
}
.ds-empty__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--neutral-lightest);
  color: var(--neutral-regular);
  margin-bottom: 16px;
}
.ds-empty--error .ds-empty__icon { background: var(--severity-critical-lightest); color: var(--secondary-red); }
.ds-empty--no-access .ds-empty__icon { background: var(--secondary-orange-lighter); color: var(--secondary-orange); }
.ds-empty__title { font-size: var(--ds-text-heading); font-weight: var(--ds-weight-semibold); line-height: var(--ds-text-heading-lh); }
.ds-empty__desc { margin-top: 4px; font-size: var(--ds-text-body); line-height: 20px; color: var(--neutral-regular); }
.ds-empty__actions { display: flex; gap: 8px; margin-top: 16px; }
.ds-empty--sm { padding: 16px; }
.ds-empty--sm .ds-empty__icon { width: 36px; height: 36px; margin-bottom: 8px; }
.ds-empty--sm .ds-empty__title { font-size: var(--ds-text-base); line-height: 20px; }
.ds-empty--sm .ds-empty__desc { font-size: var(--ds-text-small); line-height: 18px; }
.ds-empty--sm .ds-empty__actions { margin-top: 10px; }
</style>
