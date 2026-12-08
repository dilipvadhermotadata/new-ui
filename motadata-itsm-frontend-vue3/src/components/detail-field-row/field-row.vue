<template>
  <div class="field-row" :class="{ 'field-row--stacked': stacked, 'field-row--dense': dense }">
    <div class="field-row-label-col">
      <FieldRowLabel :label="label" :required="required">
        <template #label-extra><slot name="label-extra" /></template>
      </FieldRowLabel>
    </div>
    <div class="field-row-value-col">
      <slot />
    </div>
  </div>
</template>

<script setup>
import FieldRowLabel from './field-row-label.vue'

defineOptions({
  name: 'FieldRow',
})

defineProps({
  label: { type: String, required: true },
  // Stacks label above value, full width each — for content that doesn't
  // fit a single line (rich text, attachment lists) rather than the usual
  // label-left/value-right split.
  stacked: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  // Compact caption-size row with the value hugging the right edge — for
  // popover/hover cards, where the 40/60 sidebar split wastes the width.
  dense: { type: Boolean, default: false },
})
</script>

<style scoped>
/* Canonical label:value row — was independently re-implemented with
   slightly different values in pinnable-field-row.vue (MRow/MCol, 5/7 split)
   and notification-item.vue (plain flexbox, 40%/60% split). This is the one
   place it should be defined; both now build on it.
   40%/60% label:value split rather than a fixed label width, so the columns
   re-proportion with the sidebar as it is dragged (280–600px, see
   useDetailLayout.js) — no JS, the percentages resolve against the
   row's own width on every frame. */
.field-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 !important;
  padding: 7px 0;
  min-height: 34px;
}
.field-row--stacked {
  flex-direction: column;
  align-items: stretch;
  min-height: 0;
  gap: 4px;
}

.field-row-label-col {
  flex: 0 0 40%;
  width: 40%;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.field-row--stacked .field-row-label-col {
  flex: none;
  width: auto;
}

.field-row--stacked :deep(.field-row-label-group),
.field-row--stacked :deep(.field-row-label) {
  flex: none;
}

/* Dense: label hugs its text, value takes the rest and right-aligns. */
.field-row--dense {
  gap: 8px;
  padding: 3px 0;
  min-height: 24px;
}
.field-row--dense .field-row-label-col {
  flex: 0 0 auto;
  width: auto;
}
.field-row--dense :deep(.field-row-label) {
  font-size: var(--text-caption);
}
.field-row--dense .field-row-value-col {
  display: flex;
  justify-content: flex-end;
  flex: 1 1 auto;
  text-align: right;
  font-size: var(--text-caption);
}
/* ReadonlyFieldValue pins its own text-sm; dense rows need it to follow the row. */
.field-row--dense .field-row-value-col :deep(.rfv) {
  font-size: inherit;
}

/* basis 60% but still shrinkable — 40 + 60 + the 6px gap overflows the row,
   so the value column absorbs the gap instead of forcing a horizontal overflow. */
/* font-size here, not per value component: values that ship their own class
   (ReadonlyFieldValue) matched the label while plain ones (ReadonlyDotValue,
   ReadonlyLinkValue) inherited the larger body size and looked oversized. */
.field-row-value-col {
  flex: 1 1 60%;
  min-width: 0;
  font-size: var(--text-sm);
}
</style>
