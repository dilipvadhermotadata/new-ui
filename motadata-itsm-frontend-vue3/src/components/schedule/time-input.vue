<template>
  <MRow :gutter="5" align="middle">
    <MCol :size="5">
      <FlotoDropdownPicker
        v-model="internalHour"
        as-input
        searchable
        :allow-clear="false"
        :options="hourOptions"
        :disabled="disabled"
      />
    </MCol>
    <MCol :size="1" class="text-center md-font-bold">:</MCol>
    <MCol :size="5">
      <FlotoDropdownPicker
        v-model="internalMinute"
        as-input
        searchable
        :allow-clear="false"
        :options="minuteOptions"
        :disabled="disabled"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import Range from 'lodash/range'
import Moment from 'moment'

defineOptions({
  name: 'TimeInput',
})

const props = defineProps({
  hour: { type: Number, default: 0 },
  minute: { type: Number, default: 0 },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:hour', 'update:minute'])

const internalHour = computed({
  get: () => props.hour,
  set: (val) => emit('update:hour', val),
})

const internalMinute = computed({
  get: () => props.minute,
  set: (val) => emit('update:minute', val),
})

const hourOptions = (() => {
  return Range(0, 24).map((r) => ({
    text: r < 10 ? `0${r}` : `${r}`,
    key: r,
  }))
})()

const minuteOptions = (() => {
  return Range(0, 60).map((m) => ({
    text: m < 10 ? `0${m}` : `${m}`,
    key: m,
  }))
})()
</script>
