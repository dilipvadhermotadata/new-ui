<template>
  <MRow>
    <MCol>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            v-model="modelValue.name"
            :label="tc('name')"
            :placeholder="tc('name')"
            rules="required"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem :label="tc('email_plural', 2)">
            <FlotoTagsPicker v-model="modelValue.emails" type="email" />
          </FlotoFormItem>
        </MCol>

        <MCol :size="12">
          <FlotoFormItem
            id="email-subject"
            v-model="modelValue.emailSubject"
            :label="t('email_subject')"
            :placeholder="t('email_subject')"
            rules="max:255"
          />
        </MCol>
        <MCol :size="12">
          <FlotoFormItem id="email-description" :label="t('email_content')">
            <!-- TFS-51027: cap the height so long content scrolls inside instead of growing the form. -->
            <FlotoRichEditor
              v-model="modelValue.emailDescription"
              :affix-toolbar="false"
              :max-height="300"
            />
          </FlotoFormItem>
        </MCol>

        <MCol :size="6">
          <FlotoFormItem v-model="modelValue.exportFormat" :label="tc('format')" rules="required">
            <ExportFormat v-model="modelValue.exportFormat" :options="formatOptions" />
          </FlotoFormItem>
        </MCol>

        <template v-if="['pdf', 'excel', 'word'].indexOf(modelValue.exportFormat) >= 0">
          <MCol :size="6">
            <FlotoFormItem id="enabled-switch" :label="tc('password_protected')">
              <MSwitch v-model="modelValue.passwordProtected" size="small" class="mr-2" />
            </FlotoFormItem>
          </MCol>
          <MCol v-if="modelValue.passwordProtected" :size="6">
            <PasswordInput
              v-model="modelValue.protectedPassword"
              :validation-label="`${t('attachment_password')}`"
              :rules="{ required: !attachmentPassword }"
              :label="`${t('attachment_password')}`"
              :placeholder="`${t('attachment_password')}`"
              :disable-show-password="true"
              :enable-encryption="false"
            >
              <template #prefix><MIcon name="unlock-alt" /></template>
            </PasswordInput>
            <span v-if="attachmentPassword" class="md-text-xs mb-2">{{
              tc('attachment_password_info')
            }}</span>
          </MCol>
        </template>

        <MCol :size="6">
          <FlotoFormItem
            v-model="modelValue.dateFilterType"
            :label="t('time_filter')"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="modelValue.dateFilterType"
              as-input
              searchable
              :options="timeFilterOptions"
              @change="dateFilterTypeChange"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="modelValue.dateFilterType === 'last_x_days'" :size="6">
          <FlotoFormItem
            v-model="modelValue.lastOfDays"
            :label="t('last_n_days')"
            rules="required|nonzero"
          >
            <FlotoEstimatedTimePicker
              v-model="modelValue.lastOfDays"
              as-input
              time-unit="days"
              :min="1"
              :max="365"
              :allowed-units="['days']"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="modelValue.dateFilterType === 'last_x_hours'" :size="6">
          <FlotoFormItem
            v-model="modelValue.lastOfDays"
            :label="t('last_n_hours')"
            rules="required|nonzero"
          >
            <FlotoEstimatedTimePicker
              v-model="modelValue.lastOfDays"
              as-input
              time-unit="hours"
              :min="1"
              :max="720"
              :allowed-units="['hours']"
            />
          </FlotoFormItem>
        </MCol>
        <template v-if="modelValue.dateFilterType === 'custom'">
          <MCol :size="6">
            <FlotoFormItem
              v-model="modelValue.startTime"
              rules="required|nonzero"
              :label="`${t('start_time')}`"
            >
              <FlotoDatePicker
                v-model="modelValue.startTime"
                :allow-clear="false"
                :max-date="modelValue.endTime"
                :placeholder="t('select')"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem :label="`${t('end_time')}`">
              <FlotoDatePicker
                v-model="modelValue.endTime"
                :allow-clear="true"
                :min-date="modelValue.startTime"
                :placeholder="t('select')"
              />
            </FlotoFormItem>
          </MCol>
        </template>

        <MCol :size="6">
          <FlotoFormItem :label="`${tc('technician')}`">
            <FlotoTechnicianPicker
              v-model="modelValue.userIds"
              mandatory-selection
              multiple
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem :label="`${t('technician_group')}`">
            <FlotoTechnicianGroupPicker
              v-model="modelValue.groupIds"
              mandatory-selection
              multiple
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem v-model="modelValue.type" :label="`${t('export_option')}`">
            <MRadioGroup v-model="modelValue.type" :options="attachmentOptions" />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            :label="t('schedule_type')"
            v-model="modelValue.frequency"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="modelValue.frequency"
              as-input
              :options="scheduleFrequencyOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <OnceInput v-if="modelValue.frequency === 'once'" :model-value="modelValue" />
      <DailyInput v-if="modelValue.frequency === 'daily'" :model-value="modelValue" />
      <WeeklyInput v-if="modelValue.frequency === 'weekly'" :model-value="modelValue" />
      <MonthlyInput v-if="modelValue.frequency === 'monthly'" :model-value="modelValue" />
      <CronInput v-if="modelValue.frequency === 'cron'" :model-value="modelValue" />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, watch, nextTick, onMounted } from 'vue'
import ExportFormat from '@/components/export-format.vue'
import DailyInput from '@/components/schedule/daily-input.vue'
import WeeklyInput from '@/components/schedule/weekly-input.vue'
import MonthlyInput from '@/components/schedule/monthly-input.vue'
import OnceInput from '@/components/schedule/once-input.vue'
import CronInput from './cron-input.vue'
import PasswordInput from '@/components/password-input.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getEncryptedPassword } from '@/utils/password'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import {
  getDefaultEmailSubject,
  getDefaultEmailDescription,
  swapDefaultEmailDescription,
} from '@/data/report-email-defaults'

defineOptions({ name: 'ScheduleForm' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  report: { type: Object, required: true },
  moduleName: { type: String, required: true },
  resetForm: { type: Function, required: true },
})

const emit = defineEmits(['change'])
const { t, tc } = useI18n()
const { attachmentPassword } = usePreferenceComputed()

const schedule = computed({
  get: () => props.modelValue,
  set: (val) => emit('change', val),
})

const formatOptions = computed(() => {
  if (props.moduleName === 'report') {
    return [
      { text: t('pdf'), value: 'pdf' },
      { text: t('excel'), value: 'excel' },
      { text: t('csv'), value: 'csv' },
      { text: t('word'), value: 'word' },
    ]
  }
  return [{ text: t('pdf'), value: 'pdf' }]
})

const attachmentOptions = computed(() => [
  { text: tc('attachment'), value: 'attachment' },
  { text: tc('attachment_link'), value: 'link' },
])

const kind = computed(() => (props.moduleName === Constants.DASHBOARD ? 'dashboard' : 'report'))

const scheduleFrequencyOptions = computed(() => [
  { text: tc('once'), key: 'once' },
  { text: t('daily'), key: 'daily' },
  { text: t('weekly'), key: 'weekly' },
  { text: t('monthly'), key: 'monthly' },
  { text: t('cron'), key: 'cron' },
])

const timeFilterOptions = computed(() => [
  { text: t('today'), key: 'today' },
  { text: t('last_n_days'), key: 'last_x_days' },
  { text: t('last_n_hours'), key: 'last_x_hours' },
  { text: t('this_week'), key: 'this_week' },
  { text: t('this_month'), key: 'this_month' },
  { text: t('this_year'), key: 'this_year' },
  { text: t('last_week'), key: 'last_week' },
  { text: t('last_month'), key: 'last_month' },
  { text: t('custom'), key: 'custom' },
])

watch(
  () => props.modelValue.frequency,
  () => {
    schedule.value = {
      ...schedule.value,
      recurringHour: undefined,
      recurringStartMinute: undefined,
      recurringDate: undefined,
      recurringDay: undefined,
      monthlyScheduleType: 'date',
      weekOfMonth: undefined,
      dayOfWeek: undefined,
      cron: undefined,
    }
  }
)

// Swaps the attachment/link wording only while the body is still an untouched default.
watch(
  () => props.modelValue.type,
  (newType, oldType) => {
    props.modelValue.emailDescription = swapDefaultEmailDescription(
      props.modelValue.emailDescription,
      kind.value,
      props.report.name,
      oldType,
      newType
    )
  }
)

onMounted(() => {
  if (props.modelValue.protectedPassword && props.modelValue.passwordProtected) {
    props.modelValue.protectedPassword = getEncryptedPassword(props.modelValue.protectedPassword)
  }
  // Blanks only: a saved schedule keeps its own values, while a legacy one (stored null)
  // shows the text the backend would fall back to, so the user can see and edit it.
  if (props.modelValue.emailSubject === null || props.modelValue.emailSubject === undefined) {
    props.modelValue.emailSubject = getDefaultEmailSubject(kind.value, props.report.name)
  }
  if (
    props.modelValue.emailDescription === null ||
    props.modelValue.emailDescription === undefined
  ) {
    props.modelValue.emailDescription = getDefaultEmailDescription(
      kind.value,
      props.report.name,
      props.modelValue.type
    )
  }
})

function dateFilterTypeChange() {
  nextTick(() => {
    props.resetForm({ ...props.modelValue, lastOfDays: 1 })
  })
}
</script>
