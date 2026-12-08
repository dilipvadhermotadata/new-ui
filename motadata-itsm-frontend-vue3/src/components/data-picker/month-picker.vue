<template>
  <FlotoDropdownPicker
    v-model="currentValue"
    as-input
    :options="options"
    :allowClear="false"
    searchable
  />
</template>

<script setup>
import { computed, defineProps, defineEmits } from 'vue'
import range from 'lodash/range'
import moment from 'moment'

const props = defineProps({
  value: { type: Number, default: undefined },
})

const emit = defineEmits(['change'])

const options = range(1, 13).map((item) => ({
  text: moment(item, 'M').format('MMMM'),
  value: item,
}))

const currentValue = computed({
  get: () => props.value,
  set: (val) => emit('change', val),
})
</script>
