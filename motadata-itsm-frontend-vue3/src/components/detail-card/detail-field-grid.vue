<template>
  <!-- `single` picks the display via a ternary rather than adding a second
       class: `block` and `grid` are both plain display utilities, so applying
       both would leave the winner to Tailwind's own output order. -->
  <div class="detail-field-grid items-start gap-6" :class="single ? 'block' : 'grid grid-cols-2'">
    <slot />
  </div>
</template>

<script setup>
defineOptions({ name: 'DetailFieldGrid' })

defineProps({
  /** One column instead of two — same Ant normalisation, no grid. */
  single: { type: Boolean, default: false },
})
</script>

<style scoped lang="less">
/* Everything below is the Ant form-item normalisation this component exists to
   own: Ant ships a 24px item margin, an 8px item padding and a 32px label line.
   None of it is reachable from a utility class — the markup belongs to
   FlotoFormItem, so the only handle is a :deep() from the element wrapping it.
   The grid itself is Tailwind, up in the template.

   Reference geometry: an 18px label, 6px above the control, and the row's outer
   spacing owned by whatever follows it. */

/* Belt and braces for the single-column case: `grid-cols-2` already resolves to
   minmax(0, 1fr), which stops a long value blowing the track out on its own. */
.detail-field-grid > :deep(*) {
  min-width: 0;
}

.detail-field-grid :deep(.@{ant-prefix}-form-item) {
  margin-bottom: 0;
  padding-bottom: 0;
}

.detail-field-grid :deep(.@{ant-prefix}-form-item-label) {
  padding-bottom: 6px;
}

.detail-field-grid :deep(.@{ant-prefix}-form-item-label > label) {
  height: auto;
  font-size: var(--text-sm);
  line-height: 18px;
  color: var(--neutral-regular);
}

/* Pickers default to content width; each must fill its cell for the two
   columns to read as equal. */
.detail-field-grid :deep(.@{ant-prefix}-picker),
.detail-field-grid :deep(.@{ant-prefix}-form-item-control-input),
.detail-field-grid :deep(.@{ant-prefix}-form-item-control-input-content) {
  width: 100%;
}
</style>
