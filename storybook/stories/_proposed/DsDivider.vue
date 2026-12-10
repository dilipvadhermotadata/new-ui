<!--
  Proposed Divider ("Suggested" mode). One colour (--border-color), 1px.

  orientation  horizontal | vertical          (default: horizontal)
  spacing      none | sm 8px | md 16px        (default: md, margin on both sides)
  label        optional text in the middle of a horizontal divider (default slot works too)
  inline-dot   a "·" separator between inline items (replaces FlotoDotSeparator)
-->
<template>
  <span v-if="dot" class="ds-divider-dot" aria-hidden="true">·</span>
  <div
    v-else-if="label || $slots.default"
    class="ds-divider ds-divider--label"
    :class="`ds-divider--${spacing}`"
    role="separator"
  >
    <span class="ds-divider__text"><slot>{{ label }}</slot></span>
  </div>
  <hr
    v-else
    class="ds-divider"
    :class="[`ds-divider--${orientation}`, `ds-divider--${spacing}`]"
    :aria-orientation="orientation === 'vertical' ? 'vertical' : undefined"
  />
</template>

<script setup>
defineOptions({ name: 'DsDivider' })
defineProps({
  orientation: { type: String, default: 'horizontal', validator: (v) => ['horizontal', 'vertical'].includes(v) },
  spacing: { type: String, default: 'md', validator: (v) => ['none', 'sm', 'md'].includes(v) },
  label: { type: String, default: undefined },
  dot: { type: Boolean, default: false },
})
</script>

<style>
.ds-divider { --ds-m: 16px; border: 0; margin: 0; flex: none; }
.ds-divider--none { --ds-m: 0; }
.ds-divider--sm { --ds-m: 8px; }
.ds-divider--horizontal { width: 100%; height: 0; border-top: 1px solid var(--border-color); margin: var(--ds-m) 0; }
.ds-divider--vertical { display: inline-block; align-self: stretch; width: 0; min-height: 16px; border-left: 1px solid var(--border-color); margin: 0 var(--ds-m); }
.ds-divider--label { display: flex; align-items: center; gap: 12px; width: 100%; margin: var(--ds-m) 0; font-size: var(--ds-text-small); color: var(--neutral-regular); }
.ds-divider--label::before,
.ds-divider--label::after { content: ''; flex: 1; border-top: 1px solid var(--border-color); }
.ds-divider-dot { margin: 0 6px; color: var(--neutral-regular); }
/* Product options kept (MDivider): label at the start or end, dashed line, stronger line. */
.ds-divider--label.ds-divider--start::before { flex: 0 0 24px; }
.ds-divider--label.ds-divider--end::after { flex: 0 0 24px; }
.ds-divider--label.ds-divider--flush-start::before { display: none; }
.ds-divider--label.ds-divider--flush-end::after { display: none; }
.ds-divider--dashed, .ds-divider--dashed::before, .ds-divider--dashed::after { border-style: dashed !important; }
.ds-divider--strong, .ds-divider--strong::before, .ds-divider--strong::after { border-color: var(--neutral-light) !important; }
</style>
