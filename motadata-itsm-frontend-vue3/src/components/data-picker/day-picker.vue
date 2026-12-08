<template>
  <FlotoDropdownPicker
    v-model="currentValue"
    :as-input="true"
    :options="options"
    :allowClear="false"
    :searchable="true"
  />
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import Range from 'lodash/range'
import moment from 'moment'

const props = defineProps({
  value: { type: Number, default: undefined },
  month: { type: Number, default: undefined },
})

const emit = defineEmits(['change'])

const options = ref([])

const currentValue = computed({
  get: () => props.value,
  set: (val) => emit('change', val),
})

function generateOptions(month) {
  let dayRange = 32
  if (month) {
    const m = month - 1
    const lastDay = moment().month(m).endOf('month').format('D')
    dayRange = parseInt(lastDay) + 1

    if (month === 2) {
      dayRange = 30
    }
  }
  options.value = Range(1, dayRange).map((item) => ({
    text: `${item}`,
    value: item,
  }))
}

watch(
  () => props.month,
  (newMonth) => {
    generateOptions(newMonth)
  },
  { immediate: true }
)
</script>
