<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow class="mb-3">
        <MCol :size="6">
          <div class="flex items-center">
            <MSwitch id="enabled-switch" v-model="formData.status" :size="switchSize" />
            <div class="ml-2">
              {{ t('enabled') }}
            </div>
          </div>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="schedule-type-picker"
            :model-value="formData.frequency"
            :label="t('schedule_type')"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="formData.frequency"
              as-input
              :options="scheduleFrequencyOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <OnceInput v-if="formData.frequency === 'once'" :model-value="formData" />
      <DailyInput v-if="formData.frequency === 'daily'" :model-value="formData" />
      <WeeklyInput v-if="formData.frequency === 'weekly'" :model-value="formData" />
      <MonthlyInput v-if="formData.frequency === 'monthly'" :model-value="formData" />
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            :model-value="formData.durationBefore"
            :label="archivedSinceLabel"
            :rules="archiveSinceValidations"
            :validation-label="`${archivedSinceLabel} ${tc(formData.durationBeforeUnit, 2)}`"
          >
            <FlotoEstimatedTimePicker
              v-model="formData.durationBefore"
              :allowed-units="['years', 'months', 'days']"
              :additional-units="additionalTimeUnits"
              v-model:time-unit="formData.durationBeforeUnit"
              as-input
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import DailyInput from '@components/schedule/daily-input.vue'
import WeeklyInput from '@components/schedule/weekly-input.vue'
import MonthlyInput from '@components/schedule/monthly-input.vue'
import OnceInput from '@components/schedule/once-input.vue'
import {
  getValidationRulesForDurationBefore,
  convertDurationBetweenUnits,
  DATA_ARCHIVING_MAX,
} from '../helpers/utils'

defineOptions({ name: 'AutoPurgeForm' })

const props = defineProps({
  formData: { type: Object, required: true },
})

const { t, tc, __t } = useI18n()
const switchSize = 'small'

const scheduleFrequencyOptions = computed(() => [
  { text: tc('once'), key: 'once' },
  { text: t('daily'), key: 'daily' },
  { text: t('weekly'), key: 'weekly' },
  { text: t('monthly'), key: 'monthly' },
])

const additionalTimeUnits = computed(() => [{ text: tc('years', 3), value: 'years', key: 'years' }])

const archiveSinceValidations = computed(() => {
  const validations = {
    nonzero: true,
    ...getValidationRulesForDurationBefore(props.formData.durationBeforeUnit, DATA_ARCHIVING_MAX),
  }
  return validations
})

watch(
  () => props.formData.durationBeforeUnit,
  (newUnit, oldUnit) => {
    if (!oldUnit || newUnit === oldUnit) {
      return
    }
    props.formData.durationBefore = convertDurationBetweenUnits(
      props.formData.durationBefore,
      oldUnit,
      newUnit
    )
  }
)

const archivedSinceLabel = computed(() => {
  return [Constants.EMAIL_INCOMING_ADMIN_AUDIT, Constants.EMAIL_OUTGOING_ADMIN_AUDIT].indexOf(
    props.formData.model
  ) >= 0
    ? __t('duration_before')
    : __t('archived_since')
})
</script>
