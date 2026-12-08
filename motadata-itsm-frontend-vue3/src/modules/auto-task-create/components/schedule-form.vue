<template>
  <MRow>
    <MCol>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="schedule-type"
            v-model="modelValue.frequency"
            :label="t('schedule_type')"
            rules="required"
          >
            <FlotoDropdownPicker
              :model-value="modelValue.frequency"
              as-input
              :options="scheduleFrequencyOptions"
              @update:model-value="handleFrequencyChange"
            />
          </FlotoFormItem>
        </MCol>
        <slot name="additional-form-item"></slot>
      </MRow>
      <OnceInput v-if="modelValue.frequency === 'once'" v-model="schedule" />
      <DailyInput v-if="modelValue.frequency === 'daily'" v-model="schedule" />
      <WeeklyInput v-if="modelValue.frequency === 'weekly'" v-model="schedule" />
      <MonthlyInput v-if="modelValue.frequency === 'monthly'" v-model="schedule" />
      <CronInput v-if="modelValue.frequency === 'cron'" v-model="schedule" />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DailyInput from '@/components/schedule/daily-input.vue'
import WeeklyInput from '@/components/schedule/weekly-input.vue'
import MonthlyInput from '@/components/schedule/monthly-input.vue'
import OnceInput from '@/components/schedule/once-input.vue'
import CronInput from '@components/schedule/cron-input.vue'

defineOptions({ name: 'ScheduleForm' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: true },
  isScheduleSurvey: { type: Boolean, default: false },
  isUpdatePatch: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const scheduleFrequencyOptions = computed(() => {
  if (props.isScheduleSurvey) {
    return [
      { text: t('once'), key: 'once' },
      { text: t('weekly'), key: 'weekly' },
      { text: t('monthly'), key: 'monthly' },
    ]
  }
  if (props.isUpdatePatch) {
    return [{ text: t('daily'), key: 'daily' }]
  }
  return [
    { text: tc('once'), key: 'once' },
    { text: t('daily'), key: 'daily' },
    { text: t('weekly'), key: 'weekly' },
    { text: t('monthly'), key: 'monthly' },
    { text: t('cron'), key: 'cron' },
  ]
})

const schedule = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

function handleFrequencyChange(frequency) {
  emit('update:modelValue', {
    ...props.modelValue,
    frequency,
    recurringHour: undefined,
    recurringStartMinute: undefined,
    recurringDate: undefined,
    recurringDay: undefined,
    monthlyScheduleType: undefined,
    weekOfMonth: undefined,
    dayOfWeek: undefined,
    cron: undefined,
  })
}
</script>
