<template>
  <FieldRow v-if="variant === 'compact'" :label="label" :required="required" class="pfr-row">
    <template #label-extra>
      <MTooltip v-if="labelTooltip" placement="top">
        <template #trigger>
          <MIcon name="info-circle" size="xs" class="shrink-0 text-primary" />
        </template>
        {{ labelTooltip }}
      </MTooltip>
      <FieldPinButton :pinned="pinned" @toggle="emit('toggle-pin')" />
    </template>
    <component :is="component" v-bind="componentProps" />
  </FieldRow>

  <div v-else class="sidebar-v2-field-row pfr-row">
    <div class="sidebar-v2-field-row-label flex items-center gap-1">
      <span>{{ label }}</span>
      <span v-if="required" class="field-lable-required" aria-hidden="true" />
      <MTooltip v-if="labelTooltip" placement="top">
        <template #trigger>
          <MIcon name="info-circle" size="xs" class="shrink-0 text-primary" />
        </template>
        {{ labelTooltip }}
      </MTooltip>
      <FieldPinButton :pinned="pinned" @toggle="emit('toggle-pin')" />
    </div>
    <div class="sidebar-v2-field-row-value">
      <component :is="component" v-bind="componentProps" />
    </div>
  </div>
</template>

<script setup>
import { provide } from 'vue'
import FieldRow from './field-row.vue'
import FieldPinButton from './field-pin-button.vue'

defineOptions({
  name: 'PinnableFieldRow',
})

// Every text field in a sidebar row edits inline with no check/cross; the row
// is the only thing that knows it is a sidebar row (inline-edit.vue).
provide('inlineEditAutoCommit', true)

defineProps({
  label: { type: String, required: true },
  // Info-icon hover text beside the label (e.g. CVE "Patch Availability").
  labelTooltip: { type: String, default: '' },
  // Global component name (e.g. 'FlotoTagsPicker') for anything
  // auto-registered app-wide, or the actual imported component object for
  // ones that aren't (e.g. VendorPicker, SlaName, ReadonlyFieldValue) —
  // <component :is> accepts either.
  component: { type: [String, Object], required: true },
  componentProps: { type: Object, default: () => ({}) },
  pinned: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  // 'compact' = ticket's denser, pin-aware row (FieldRow, fixed label column
  // via --sv2-field-label-width). 'boxed' = patch's boxed value column
  // (.sidebar-v2-field-row-* in detail-layout.less). Intentionally different
  // looks (see detail-layout.less line ~22) — not unified further than this.
  variant: { type: String, default: 'boxed', validator: (v) => ['boxed', 'compact'].includes(v) },
})

const emit = defineEmits(['toggle-pin'])
</script>
