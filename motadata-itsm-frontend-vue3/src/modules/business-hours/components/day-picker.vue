<template>
  <FlotoDropdownPicker
    v-model="currentValue"
    as-input
    :options="options"
    :allow-clear="false"
    show-search
    searchable
  />
</template>

<script setup>
import { computed } from 'vue'
import Range from 'lodash/range'
import Moment from 'moment'

defineOptions({ name: 'DayPicker' })

const props = defineProps({
  modelValue: { type: [Number, String], default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const options = Range(1, 8).map((day) => ({
  text: Moment(day, 'E').format('dddd'),
  key: Moment(day, 'E').locale('en').format('dddd'),
}))

const currentValue = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})
</script>
