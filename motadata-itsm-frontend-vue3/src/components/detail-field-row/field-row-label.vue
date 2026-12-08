<template>
  <span class="field-row-label-group">
    <!-- MTooltip's `disabled` is read once, so the wrapper is swapped in only
         while the text is clipped; the sidebar drag re-measures via ResizeObserver. -->
    <MTooltip v-if="truncated" placement="top">
      <template #trigger>
        <span ref="labelRef" class="field-row-label">{{ label }}</span>
      </template>
      {{ label }}
    </MTooltip>
    <span v-else ref="labelRef" class="field-row-label">{{ label }}</span>
    <!-- Empty span, not ::after on the label: the label's ellipsis would clip it. -->
    <span v-if="required" class="field-row-required field-lable-required" aria-hidden="true" />
    <slot name="label-extra" />
  </span>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'

defineOptions({
  name: 'FieldRowLabel',
})

const props = defineProps({
  label: { type: String, required: true },
  required: { type: Boolean, default: false },
})

const labelRef = ref(null)
const truncated = ref(false)
let resizeObserver

function measure() {
  const el = labelRef.value
  truncated.value = !!el && el.scrollWidth > el.clientWidth
}

onMounted(() => {
  measure()
  resizeObserver = new ResizeObserver(measure)
  if (labelRef.value) resizeObserver.observe(labelRef.value)
})

// The v-if swap replaces the element; keep observing the one on screen.
watch(labelRef, (el, old) => {
  if (old) resizeObserver?.unobserve(old)
  if (el) resizeObserver?.observe(el)
})

watch(() => props.label, measure, { flush: 'post' })

onBeforeUnmount(() => resizeObserver?.disconnect())
</script>

<style scoped>
/* Shared by FieldRow and by form-builder custom fields in a detail sidebar
   (field.vue), so both draw label → * → pin identically. Block-level flex: an
   ellipsis <label> around it would otherwise truncate the whole run. */
.field-row-label-group {
  display: flex;
  flex: 0 1 auto;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
}

/* Hugs its text so the pin sits right after it; still truncates when too long. */
.field-row-label {
  min-width: 0;
  flex: 0 1 auto;
  font-size: var(--text-sm);
  color: var(--neutral-regular);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* The `*` and its colour come from the shared .field-lable-required (general.less). */
.field-row-required {
  flex: none;
  margin-left: -4px;
  font-size: var(--text-sm);
}
</style>
