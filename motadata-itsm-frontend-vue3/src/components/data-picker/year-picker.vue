<template>
  <FlotoDropdownPicker
    v-model="currentValue"
    as-input
    :options="options"
    :allow-clear="false"
    searchable
  />
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import Range from 'lodash/range'
import Moment from 'moment'

defineOptions({
  name: 'YearPicker',
})

const props = defineProps({
  modelValue: {
    type: Number,
    default: undefined,
  },
})

const emit = defineEmits(['update:modelValue'])

const options = ref([])

const generateOptions = () => {
  const currentYear = Moment().year()
  const startYear = currentYear
  const endYear = currentYear + 10
  options.value = Range(startYear, endYear + 1).map((year) => ({
    text: `${year}`,
    value: year,
  }))
}

const currentValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

onMounted(() => {
  generateOptions()
})
</script>
