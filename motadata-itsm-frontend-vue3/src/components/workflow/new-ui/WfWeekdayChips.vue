<template>
  <!-- Figma periodic "Day" selector: a full-width row of Sun→Sat toggle chips
       (multi-select). Workflow-only — bound to the schedule's `recurringDay`
       array, whose keys match the shared DayInput mapping (1=Mon … 6=Sat, 7=Sun)
       so the persisted schedule shape stays backend-correct. -->
  <div class="wf-weekday-chips flex flex-wrap gap-2" role="group" :aria-label="tc('days')">
    <MButton
      v-for="d in days"
      :key="d.key"
      variant="transparent"
      class="wf-weekday-chip text-(length:--wf-text-13)"
      :class="{ 'wf-weekday-chip--active': isSelected(d.key) }"
      :disabled="disabled"
      :aria-pressed="isSelected(d.key)"
      @click="toggle(d.key)"
    >
      {{ d.label }}
    </MButton>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'WfWeekdayChips' })

const { tc } = useI18n()

const props = defineProps({
  // recurringDay: array of day keys (1=Mon … 6=Sat, 7=Sun). Accepts a bare
  // number for legacy single-day schedules.
  modelValue: { type: [Array, Number], default: () => [] },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

// Sun-first order (Figma). `key` is the DayInput key; `momentDay` (0=Sun…6=Sat)
// only drives the localized short label.
const days = [
  { key: 7, momentDay: 0 },
  { key: 1, momentDay: 1 },
  { key: 2, momentDay: 2 },
  { key: 3, momentDay: 3 },
  { key: 4, momentDay: 4 },
  { key: 5, momentDay: 5 },
  { key: 6, momentDay: 6 },
].map((d) => ({ ...d, label: Moment().day(d.momentDay).format('ddd') }))

const selected = computed(() => {
  if (Array.isArray(props.modelValue)) return props.modelValue
  return props.modelValue != null ? [props.modelValue] : []
})

function isSelected(key) {
  return selected.value.includes(key)
}

function toggle(key) {
  if (props.disabled) return
  const next = selected.value.includes(key)
    ? selected.value.filter((k) => k !== key)
    : [...selected.value, key]
  emit('update:modelValue', next)
}
</script>

<style lang="less" scoped src="./WfWeekdayChips.less"></style>
