<template>
  <MRow>
    <MCol :size="12">
      <table class="w-full item-list-table">
        <thead>
          <tr>
            <td style="width: 170px">{{ tc('days') }}</td>
            <td align="center">{{ __t('working_hours') }}</td>
            <td></td>
          </tr>
        </thead>
        <tbody>
          <WeekDayRow
            v-for="day in days"
            :key="day.key"
            :day="day.text"
            :selected-working-days="selectedWorkingDays"
            :model-value="getValueForDay(day.key)"
            @update:model-value="updateValueForDay(day.key, $event)"
          />
        </tbody>
      </table>
    </MCol>
  </MRow>
</template>

<script setup>
import FindIndex from 'lodash/findIndex'
import Range from 'lodash/range'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import WeekDayRow from './week-day-time-row.vue'

defineOptions({ name: 'WeekDaysTime' })

const props = defineProps({
  modelValue: { type: Array, required: true },
  selectedWorkingDays: { type: Array, required: true },
})

const emit = defineEmits(['update:modelValue'])

const { tc, __t } = useI18n()

const days = Range(1, 8).map((day) => ({
  text: Moment(day, 'E').format('dddd'),
  key: Moment(day, 'E').locale('en').format('dddd'),
}))

function getValueForDay(day) {
  return props.modelValue.find((d) => d.day === day) || {}
}

function updateValueForDay(day, change) {
  const index = FindIndex(props.modelValue, { day })
  if (index === -1) {
    emit('update:modelValue', [...props.modelValue, { day, ...change }])
  } else {
    emit('update:modelValue', [
      ...props.modelValue.slice(0, index),
      { ...props.modelValue[index], day, ...change },
      ...props.modelValue.slice(index + 1),
    ])
  }
}
</script>
