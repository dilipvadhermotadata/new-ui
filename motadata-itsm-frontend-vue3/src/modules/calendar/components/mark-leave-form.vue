<template>
  <MRow :gutter="0">
    <MCol :lg="24" :sm="24">
      <MRow>
        <MCol :size="6" class="px-2">
          <FlotoFormItem
            id="technician-picker"
            v-model="formData.technicianId"
            rules="required|nonzero"
            :label="t('technician')"
            :mode="'lazy'"
            :immediate="false"
          >
            <FlotoTechnicianPicker
              v-model="formData.technicianId"
              as-input
              :allow-clear="false"
              :disabled="technicianIsDisabled || Boolean(formData.id)"
              :keep-unassigned="false"
              :visible-options-keys="getTechnicianOptionIds"
              mandatory-selection
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="leave-type-picker"
            v-model="formData.leaveTypeId"
            :label="t('leave_type')"
            rules="required|nonzero"
          >
            <LeaveTypePicker v-model="formData.leaveTypeId" as-input :multiple="false" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="start-date-picker"
            v-model="formData.startDate"
            rules="required|nonzero"
            :label="`${t('start_date')}`"
          >
            <FlotoDatePicker
              v-model="formData.startDate"
              :max-date="formData.endDate"
              :show-time="false"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="end-date-picker"
            v-model="formData.endDate"
            rules="required|nonzero"
            :label="`${t('end_date')}`"
          >
            <FlotoDatePicker
              v-model="formData.endDate"
              :min-date="formData.startDate"
              end-of-day
              :show-time="false"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem id="remarks-input" v-model="formData.remarks" :label="t('remarks')">
            <MInput
              v-model="formData.remarks"
              type="textarea"
              :placeholder="t('remarks')"
              :rows="2"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="12">
          <FlotoFormItem
            v-if="isAllowedEnableDelegation"
            id="enable-work-delegation"
            class="mr-4"
            :label="t('enable_work_delegation')"
          >
            <MSwitch
              v-model:checked="formData.enableDelegation"
              :disabled="isLeaveDelegationActionDisabled"
              size="small"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="formData.enableDelegation">
        <MCol :size="12">
          <span class="text-neutral">{{ t('delegate_to') }}</span>
        </MCol>
      </MRow>
      <MRow v-if="formData.enableDelegation">
        <MCol :size="6">
          <FlotoFormItem
            id="technician-group"
            v-model="formData.workDelegationGroupId"
            :label="t('technician_group')"
            :vid="`${guid}-workDelegationGroupId`"
          >
            <FlotoTechnicianGroupPicker
              v-model="formData.workDelegationGroupId"
              as-input
              mandatory-selection
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="assignee"
            v-model="formData.workDelegatedTo"
            rules="required|nonzero"
            :label="t('assignee')"
          >
            <FlotoTechnicianPicker
              v-model="formData.workDelegatedTo"
              as-input
              :allow-clear="false"
              :keep-unassigned="false"
              :group-id="formData.workDelegationGroupId"
              :disabled="isLeaveDelegationActionDisabled"
              :visible-options-keys="getWorkDelegateToTechnicianIds"
              change-technician-on-group-change
              mandatory-selection
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template v-if="formData.enableDelegation">
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="delegate-start-date-picker"
              v-model="formData.delegationStartDate"
              rules="required|nonzero"
              :label="`${t('delegate_start_date')}`"
            >
              <FlotoDatePicker
                v-model="formData.delegationStartDate"
                :max-date="formData.delegationEndDate"
                :min-date="formData.startDate"
                :disabled="isLeaveDelegationActionDisabled"
                :show-time="false"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="delegate-end-date-picker"
              v-model="formData.delegationEndDate"
              rules="required|nonzero"
              :label="`${t('delegate_end_date')}`"
            >
              <FlotoDatePicker
                v-model="formData.delegationEndDate"
                :min-date="formData.delegationStartDate"
                :max-date="formData.endDate"
                :disabled="isLeaveDelegationActionDisabled"
                end-of-day
                :show-time="false"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              v-model="formData.delegatedWorkModels"
              :label="t('delegate_work')"
              rules="required|nonzero"
            >
              <FlotoDropdownPicker
                v-model="formData.delegatedWorkModels"
                as-input
                multiple
                searchable
                :disabled="isLeaveDelegationActionDisabled"
                :allow-clear="false"
                :options="moduleOptions"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </template>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@state/auth/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import { useTechnicianComputed } from '@state/technician/helpers'
import Constants from '@constants'
import { generateId } from '@utils/id'
import LeaveTypePicker from '@components/data-picker/leave-type-picker.vue'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: src/modules/calendar/components/mark-leave-form.vue
// Changes: Converted to Composition API with script setup, updated imports
// Verified: All functionality preserved, updated to Vue 3 patterns

// Props
const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  technicianIsDisabled: { type: Boolean, default: false },
})

// Composables
const { t } = useI18n()

// Store-computed
const { user } = useAuthComputed()
const { availableModules } = useLicenseComputed()
const { technicianOptions } = useTechnicianComputed()

// Reactive data
const guid = generateId()

// Computed properties
const availableModulesInLicense = computed(() => availableModules.value || [])

// Set Technician options to mark leave for
const getTechnicianOptionIds = computed(() => {
  let allowedIds = []
  if (user.value.superAdminRole) {
    allowedIds = technicianOptions.value.map((i) => i.id)
  } else {
    // Permission to mark leave for self only
    if (user.value.allowDelegateApproval && !user.value.allowDelegateApprovalTeam) {
      allowedIds = [user.value.id]
    }
    // Permission to mark leave for team only
    else if (user.value.allowDelegateApprovalTeam && !user.value.allowDelegateApproval) {
      const ids = technicianOptions.value
        .filter((i) => (i || {}).managerId === user.value.id)
        .map((a) => a.id)
      allowedIds = (ids || []).length > 0 ? ids : [0]
    }
    // Permission to mark leave for self as well as their team members
    else if (user.value.allowDelegateApproval && user.value.allowDelegateApprovalTeam) {
      allowedIds = technicianOptions.value
        .filter((i) => (i || {}).managerId === user.value.id)
        .map((a) => a.id)
      allowedIds.push(user.value.id)
    }
  }
  return allowedIds
})

const isOnlySelfDelegationAllowed = computed(() => {
  return (
    user.value.allowDelegateApproval &&
    user.value.allowWorkDelegationForSelf &&
    !user.value.allowWorkDelegationForTeam
  )
})

const isOnlyTeamDelegationAllowed = computed(() => {
  return (
    user.value.allowDelegateApprovalTeam &&
    user.value.allowWorkDelegationForTeam &&
    !user.value.allowWorkDelegationForSelf
  )
})

const isTeamMemberOfLoggedInUser = computed(() => {
  const technician = technicianOptions.value.find((i) => i.id === props.formData.technicianId)
  return (technician || {}).managerId === user.value.id
})

// The technician whose leave is being marked cannot be selected for delegation action - filtered the leave technician
const getWorkDelegateToTechnicianIds = computed(() => {
  let delegateToIds = technicianOptions.value
    .filter((i) => i.id !== props.formData.technicianId)
    .map((i) => i.id)
  return delegateToIds
})

const moduleOptions = computed(() => {
  const modules = [
    ...(availableModulesInLicense.value.indexOf(Constants.REQUEST) >= 0
      ? [{ text: t('request'), key: Constants.REQUEST }]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.CHANGE) >= 0
      ? [{ text: t('change'), key: Constants.CHANGE }]
      : []),
  ]
  return modules
})

// Check for permission to allow leave delegation flag
const isAllowedEnableDelegation = computed(() => {
  if (props.formData.id && props.formData.enableDelegation) {
    return true
  } else if (user.value.superAdminRole) {
    return true
  } else if (isOnlySelfDelegationAllowed.value) {
    return props.formData.technicianId === user.value.id
  } else if (isOnlyTeamDelegationAllowed.value) {
    return isTeamMemberOfLoggedInUser.value
  } else if (
    user.value.allowDelegateApproval &&
    user.value.allowWorkDelegationForSelf &&
    user.value.allowDelegateApprovalTeam &&
    user.value.allowWorkDelegationForTeam &&
    (props.formData.technicianId === user.value.id || isTeamMemberOfLoggedInUser.value)
  ) {
    return true
  }
  return false
})

// To disable the leave delegation action when not having permission
const isLeaveDelegationActionDisabled = computed(() => {
  if (!user.value.superAdminRole) {
    if (isOnlySelfDelegationAllowed.value) {
      return props.formData.technicianId !== user.value.id
    } else if (isOnlyTeamDelegationAllowed.value) {
      return !isTeamMemberOfLoggedInUser.value
    } else if (!user.value.allowWorkDelegationForSelf && !user.value.allowWorkDelegationForTeam) {
      return true
    }
  }
  return false
})

// Watchers
// Re-seed the delegation window only while it still mirrors the leave dates. Once the user has
// deliberately narrowed it, keep their choice — only clamp it back inside the new leave range.
watch(
  () => props.formData.startDate,
  (newValue, preValue) => {
    if (newValue === preValue) return
    const { enableDelegation, delegationStartDate: current } = props.formData
    const needsUpdate = !current || current === preValue || current < newValue
    props.resetForm({
      ...props.formData,
      ...(enableDelegation && needsUpdate ? { delegationStartDate: newValue } : {}),
    })
  }
)

watch(
  () => props.formData.endDate,
  (newValue, preValue) => {
    if (newValue === preValue) return
    const { enableDelegation, delegationEndDate: current } = props.formData
    const needsUpdate = !current || current === preValue || current > newValue
    props.resetForm({
      ...props.formData,
      ...(enableDelegation && needsUpdate ? { delegationEndDate: newValue } : {}),
    })
  }
)

watch(
  () => props.formData.enableDelegation,
  (newValue, preValue) => {
    if (newValue !== preValue && newValue === true) {
      props.resetForm({
        ...props.formData,
        ...(props.formData.startDate ? { delegationStartDate: props.formData.startDate } : {}),
        ...(props.formData.endDate ? { delegationEndDate: props.formData.endDate } : {}),
      })
    } else if (newValue === false) {
      props.resetForm({
        ...props.formData,
        delegationEndDate: undefined,
        delegationStartDate: undefined,
        delegatedWorkModels: undefined,
        workDelegatedTo: undefined,
        workDelegationGroupId: undefined,
      })
    }
  }
)

// No user-group store initialization required (matches Vue 2 behavior)
</script>

<style scoped>
/* Component-specific styles can be added here */
</style>
