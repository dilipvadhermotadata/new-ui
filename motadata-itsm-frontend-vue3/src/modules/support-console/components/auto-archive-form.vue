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
            id="status-picker"
            :model-value="formData.statusId"
            :placeholder="t('value_status', { value: tc(moduleName) })"
            :label="t('value_status', { value: tc(moduleName) })"
            rules="required"
          >
            <FlotoDropdownPicker v-model="formData.statusId" as-input :options="statusOptions" />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="eligibility-date-picker"
            :model-value="formData.dateField"
            :placeholder="__t('eligibility_date')"
            :label="__t('eligibility_date')"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="formData.dateField"
              :disabled="
                formData.statusId === -1 ||
                (moduleName === Constants.PROJECT && formData.statusId === 'any')
              "
              as-input
              :options="datefieldOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            :label="__tc('duration_before')"
            :model-value="formData.durationBefore"
            :rules="durationBeforeValidations"
            :validation-label="
              t('duration_before_value', { value: tc(formData.durationBeforeUnit, 2) })
            "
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
      <MRow v-if="moduleName === Constants.PROJECT" class="mb-3">
        <MCol :size="12">
          <div class="flex items-center">
            <MSwitch
              id="archive-task"
              v-model="formData.attributes.archiveTask"
              :size="switchSize"
            />
            <div class="ml-2">{{ tc('remove_project_task') }}</div>
          </div>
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

defineOptions({ name: 'AutoArchiveForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  statusOptions: { type: Array, default: () => [] },
  moduleName: { type: String, required: true },
})

const { t, tc, __t, __tc } = useI18n()

const switchSize = 'small'

const datefieldOptions = [
  { text: __t('created_date'), key: 'created_date' },
  { text: __t('closed_date'), key: 'closed_date' },
]

const scheduleFrequencyOptions = computed(() => [
  { text: tc('once'), key: 'once' },
  { text: t('daily'), key: 'daily' },
  { text: t('weekly'), key: 'weekly' },
  { text: t('monthly'), key: 'monthly' },
])

const additionalTimeUnits = computed(() => [{ text: tc('years', 3), value: 'years', key: 'years' }])

const durationBeforeValidations = computed(() => {
  return {
    nonzero: true,
    ...getValidationRulesForDurationBefore(props.formData.durationBeforeUnit, DATA_ARCHIVING_MAX),
  }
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

// Watch statusId - reset dateField when status is -1 or 'any' for project
watch(
  () => props.formData.statusId,
  (newVal) => {
    if (newVal === -1 || (props.moduleName === Constants.PROJECT && newVal === 'any')) {
      props.resetForm({
        ...props.formData,
        dateField: 'created_date',
      })
    }
  },
  { immediate: true }
)
</script>
