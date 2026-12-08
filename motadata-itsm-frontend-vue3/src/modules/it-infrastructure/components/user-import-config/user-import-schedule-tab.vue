<template>
  <div class="pb-8">
    <MRow>
      <MCol :size="12">
        <FlotoFormItem id="schedule-enable" :label="__t('enabled')">
          <MSwitch
            :checked="formData.enabledSchedule"
            size="small"
            @change="formData.enabledSchedule = $event"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem :label="t('schedule_type')" v-model="formData.frequency" rules="required">
          <FlotoDropdownPicker
            :model-value="formData.frequency"
            as-input
            :options="scheduleFrequencyOptions"
            :allow-clear="false"
            @update:model-value="onFrequencyChange"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <OnceInput v-if="formData.frequency === 'once'" :model-value="formData" />
    <DailyInput v-if="formData.frequency === 'daily'" :model-value="formData" />
    <WeeklyInput v-if="formData.frequency === 'weekly'" :model-value="formData" />
    <MonthlyInput v-if="formData.frequency === 'monthly'" :model-value="formData" />
    <IntervalInput
      v-if="formData.frequency === 'interval'"
      :model-value="formData"
      :allowed-units="['hours']"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DailyInput from '@/components/schedule/daily-input.vue'
import WeeklyInput from '@/components/schedule/weekly-input.vue'
import MonthlyInput from '@/components/schedule/monthly-input.vue'
import OnceInput from '@/components/schedule/once-input.vue'
import IntervalInput from '@/components/schedule/interval-input.vue'

defineOptions({ name: 'UserImportScheduleTab' })

const props = defineProps({
  formData: { type: Object, required: true },
})

const { t, tc, __t } = useI18n()

const scheduleFrequencyOptions = computed(() => [
  { text: tc('once'), key: 'once' },
  { text: tc('hourly'), key: 'interval' },
  { text: t('daily'), key: 'daily' },
  { text: t('weekly'), key: 'weekly' },
  { text: t('monthly'), key: 'monthly' },
])

function onFrequencyChange(value) {
  props.formData.frequency = value
  // BE rejects an interval schedule without a unit; existing rows have none seeded
  if (value === 'interval' && !props.formData.timeIntervalUnit) {
    props.formData.timeIntervalUnit = 'hours'
  }
}
</script>
