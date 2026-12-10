<!--
  Proposed Spinner ("Suggested" mode). For short, unknown waits on a small area
  (a button, a panel refresh). Loading whole pages or lists uses DsSkeleton.

  size   sm 16px | md 24px | lg 32px   (default: md)
  label  read by screen readers, and shown next to the spinner when inline
-->
<template>
  <span class="ds-spinner" :class="`ds-spinner--${size}`" role="status">
    <span class="ds-spinner__ring" aria-hidden="true" />
    <span v-if="showLabel" class="ds-spinner__label">{{ label }}</span>
    <span v-else class="ds-sr-only">{{ label }}</span>
  </span>
</template>

<script setup>
defineOptions({ name: 'DsSpinner' })
defineProps({
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md', 'lg'].includes(v) },
  label: { type: String, default: 'Loading' },
  showLabel: { type: Boolean, default: false },
})
</script>

<style>
.ds-spinner { --ds-sp: 24px; display: inline-flex; align-items: center; gap: 8px; color: var(--neutral-regular); font-size: var(--ds-text-body); }
.ds-spinner--sm { --ds-sp: 16px; }
.ds-spinner--lg { --ds-sp: 32px; }
.ds-spinner__ring {
  width: var(--ds-sp);
  height: var(--ds-sp);
  border-radius: 50%;
  border: 2px solid var(--neutral-lighter);
  border-top-color: var(--primary);
  animation: ds-spinner 0.8s linear infinite;
}
.ds-spinner--lg .ds-spinner__ring { border-width: 3px; }
@keyframes ds-spinner { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ds-spinner__ring { animation-duration: 2.4s; } }
.ds-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
</style>
