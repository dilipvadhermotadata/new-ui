<template>
  <MTimePicker :value="innerValue" v-bind="$attrs" @change="handleChange" />
</template>

<script setup>
import { computed } from 'vue'
import Moment from 'moment'

defineOptions({
  name: 'TimePickerCalender',
})

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: undefined,
  },
  hourKey: { type: String, default: 'hour' },
  minKey: { type: String, default: 'min' },
})

const emit = defineEmits(['change', 'selected', 'update:modelValue'])

const innerValue = computed(() => {
  if (!props.modelValue) {
    return undefined
  }
  const hour = Math.floor(props.modelValue / 60)
  const min = props.modelValue % 60
  const value = Moment(`${hour}:${min}`, 'k:m').format('hh:mm A')
  return value
})

const handleChange = (value) => {
  if (!value) {
    emit('change', undefined)
    emit('update:modelValue', undefined)
    emit('selected', {
      text: '',
    })
    return
  }
  const time = Moment(value, 'hh:mm A')
  const hour = parseInt(time.format('HH'), 10)
  const min = parseInt(time.format('mm'), 10)
  const change = hour * 60 + min
  emit('change', change)
  emit('update:modelValue', change)
  emit('selected', {
    text: Moment(`${hour}:${min}`, 'k:m').format('hh:mm A'),
  })
}
</script>
