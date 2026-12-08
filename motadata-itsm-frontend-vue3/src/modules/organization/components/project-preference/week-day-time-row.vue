<template>
  <tr>
    <td style="vertical-align: top">
      <MCheckbox
        id="enabled-checkbox"
        :checked="modelValue.enabled"
        :disabled="modelValue.enabled && selectedWorkingDays.length === 1"
        @change="handleToggleRow"
      >
        <b>{{ day }}</b>
      </MCheckbox>
    </td>
    <td style="vertical-align: top" class="border-right">
      <FromToTime :model-value="modelValue" @update:model-value="handleChange($event)" />
    </td>
  </tr>
</template>

<script setup>
import Moment from 'moment'
import FromToTime from './from-to-time.vue'

defineOptions({ name: 'WeekDayTimeRow' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  day: { type: String, required: true },
  selectedWorkingDays: { type: Array, required: true },
})

const emit = defineEmits(['update:modelValue'])

function handleToggleRow(isEnabled) {
  const data = {
    enabled: isEnabled,
  }
  if (isEnabled && !props.modelValue.fromTime) {
    data.fromTime = Moment('10:00 AM', 'HH:mm A', 'en').format('HH:mm A')
    data.toTime = Moment('06:00 PM', 'HH:mm A', 'en').format('HH:mm A')
  }
  emit('update:modelValue', data)
}

function handleChange(change) {
  emit('update:modelValue', { ...props.modelValue, ...change })
}
</script>

<style lang="less" scoped>
.border-right {
  border-right-width: 1px;
  border-left-width: 1px;
  border-color: var(--border-color);
}
</style>
