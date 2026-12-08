<template>
  <MRow class="ml-0! mr-0!">
    <MCol>
      <MRow>
        <!-- Half width by default, leaving room for the timer toggle beside it.
             Opt-in to the full row for narrow hosts that show neither the toggle
             nor a second column (the Start Timer popup). -->
        <MCol :sm="fullWidthTechnician ? 12 : 6" :size="12">
          <FlotoFormItem
            id="technician-picker"
            rules="required|nonzero"
            :label="tc(isRequesterPicker ? 'user' : 'technician')"
            v-model="worklog.technicianId"
          >
            <component
              :is="isRequesterPicker ? 'FlotoRequesterPicker' : 'FlotoTechnicianPicker'"
              v-model="worklog.technicianId"
              mandatory-selection
              required
              as-input
              :group-id="allowedTechnicianGroupIds"
              :disabled="isDisabled"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="!hideTimeToggle">
          <FlotoFormItem :validation-label="t('type')">
            <MTooltip>
              <template v-slot:trigger>
                <MIcon
                  name="stopwatch"
                  size="2x"
                  class="!mt-6 cursor-pointer"
                  :class="{
                    'text-error': !worklog.timeBasedWorkLog,
                    'text-success': worklog.timeBasedWorkLog,
                  }"
                  tabindex="0"
                  role="button"
                  @keydown.space.enter.prevent="handleToggleTimer"
                  @click="handleToggleTimer"
                />
              </template>
              {{ worklog.timeBasedWorkLog ? `${tc('time_is_on')}` : `${tc('time_is_off')}` }}
            </MTooltip>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template v-if="!worklog.timeBasedWorkLog">
        <MRow>
          <MCol>
            <FlotoFormItem
              id="start-date-picker"
              :label="`${t('start_date')}`"
              rules="required|nonzero"
              v-model="worklog.timeRange.startTime"
            >
              <FlotoDatePicker
                v-model="worklog.timeRange.startTime"
                :max-date="worklog.timeRange.endTime"
              />
            </FlotoFormItem>
          </MCol>
          <MCol>
            <FlotoFormItem
              id="end-date-picker"
              :label="`${t('end_date')}`"
              rules="required|nonzero"
              v-model="worklog.timeRange.endTime"
            >
              <FlotoDatePicker
                v-model="worklog.timeRange.endTime"
                :min-date="worklog.timeRange.startTime"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow v-if="worklog.timeRange?.startTime && worklog.timeRange?.endTime">
          <MCol>
            <FlotoFormItem id="time-taken-input" :label="tc('time_taken')">
              {{ worklog.timeTakenDisplay }}
            </FlotoFormItem>
          </MCol>
        </MRow>
      </template>
      <MRow>
        <MCol>
          <FlotoFormItem
            id="description-input"
            v-model="worklog.description"
            :label="t('description')"
            rules="description"
            auto-focus
            :autoSize="{ minRows: 8 }"
            type="textarea"
            :placeholder="t('description')"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useAuthComputed } from '@/state/auth/helpers'
import { useTechnicianComputed } from '@/state/technician'
import { useLicenseComputed } from '@/state/license'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import duration from '@/filters/duration'

defineOptions({ name: 'WorkLogForm' })

const { t, tc } = useI18n()

const props = defineProps({
  worklog: { type: Object, required: true },
  groupId: { type: Number, default: 0 },
  resource: {
    type: Object,
    default: () => ({}),
  },
  customRules: {
    type: Object,
    default: () => ({}),
  },
  resetForm: { type: Function, required: true },
  /** Pins the form to the mode it opened in, so a manual log cannot be flipped
   *  into a running timer mid-form. */
  hideTimeToggle: { type: Boolean, default: false },
  /** Whole row instead of half, for hosts too narrow for two columns. */
  fullWidthTechnician: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

// Computed properties
const isDisabled = computed(() => {
  const technician = getCurrentUser.value
  if (props.customRules?.allowedWorklogAccess === 'technicianId') {
    return true
  }
  if (
    (props.customRules?.allowedWorklogAccess === 'groupId' ||
      props.customRules?.allowedWorklogAccess === 'technician_or_technician_group') &&
    props.resource.groupId > 0 &&
    [
      ...(technician?.groups || []),
      ...(user?.groups || []),
      ...(user?.requesterGroupId || []),
    ].indexOf(props.resource.groupId) === -1
  ) {
    return true
  }
  return false
})

const allowedTechnicianGroupIds = computed(() => {
  if (isRequesterPicker.value) {
    return null
  }
  const technician = getCurrentUser.value
  if (
    props.customRules?.allowedWorklogAccess === 'groupId' ||
    props.customRules?.allowedWorklogAccess === 'technician_or_technician_group'
  ) {
    return props.worklog.id &&
      props.resource.groupId &&
      (technician?.groups || []).indexOf(props.resource.groupId) === -1
      ? props.worklog.technicianId
      : props.resource.groupId
  }
  return 0
})

const isRequesterPicker = computed(() => {
  return (
    hasProjectRequesterLicense.value &&
    [constants.PROJECT, constants.TASK].indexOf(props.resource.moduleName) >= 0 &&
    props.customRules?.allowedWorklogAccess !== 'all_technician'
  )
})

const getCurrentUser = computed(() => {
  return technicianOptions.value.find((f) => f.id === props.worklog.technicianId)
})

// Methods
const handleToggleTimer = () => {
  if (props.worklog.id) return
  const timeBasedWorkLog = props.worklog.timeBasedWorkLog
  const updatedData = {
    ...props.worklog,
    timeBasedWorkLog: !timeBasedWorkLog,
  }
  props.resetForm({
    ...updatedData,
    ...(updatedData.timeBasedWorkLog
      ? {
          workLogState: 'start',
        }
      : {}),
  })
  emit('change', updatedData)
}

const calculateTimeTaken = () => {
  if (props.worklog.timeRange?.startTime && props.worklog.timeRange.endTime) {
    const diff = props.worklog.timeRange.endTime - props.worklog.timeRange.startTime
    props.worklog.timeTakenDisplay = duration(diff, undefined, false)
    props.worklog.timeTaken = Math.ceil(diff)
    emit('change', props.worklog)
  }
  return 0
}

// Watchers
watch(
  () => props.worklog.timeRange?.startTime,
  () => calculateTimeTaken(),
  { immediate: true }
)
watch(
  () => props.worklog.timeRange?.endTime,
  () => calculateTimeTaken(),
  { immediate: true }
)

// Merge computed properties from modules
const { user } = useAuthComputed()
const { technicianOptions } = useTechnicianComputed()
const { hasProjectRequesterLicense } = useLicenseComputed()
</script>
