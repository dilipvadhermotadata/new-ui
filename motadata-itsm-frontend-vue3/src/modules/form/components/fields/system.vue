<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      v-if="['description', 'signature'].indexOf(field.inputType) >= 0"
      v-model="currentValue"
      :label="field.title"
      :rules="validationsRules"
      :model-value="currentValue"
    >
      <FlotoRichEditor
        v-model="currentValue"
        v-bind="{
          ...attrs,
          ...(disabled || mode === 'builder' || isDisable ? { key: guid } : { key: renderCount }),
        }"
        :rows="8"
        :affix-toolbar="false"
        :focus-on-set-content="false"
        :control-preview="disabled || mode === 'builder' || isDisable"
        :read-only="isDisable"
        :disabled="isDisable"
        v-on="listeners"
      />
    </FlotoFormItem>
    <PasswordInput
      v-else-if="field.inputType === 'password'"
      id="password"
      v-model="currentValue"
      :label="t('password')"
      vid="password"
      :rules="{ required: true }"
      :wrapper-col="{ xs: 5 }"
      :placeholder="t('password')"
    />
    <PasswordInput
      v-else-if="field.inputType === 'confirmPassword'"
      id="confirmPassword"
      v-model="currentValue"
      :label="t('confirm_password')"
      :rules="{
        confirmed: '@password',
        required: true,
      }"
      :wrapper-col="{ xs: 5 }"
      :placeholder="t('confirm_password')"
    />
    <FlotoFormItem
      v-else-if="isSwitchField"
      v-model="currentValue"
      :label="field.title"
      :rules="validationsRules"
    >
      <MSwitch
        v-model="currentValue"
        v-bind="attrs"
        :disabled="
          disabled || mode === 'builder' || isDisable || attrs[`${field.inputType}_disabled`]
        "
        size="small"
        v-on="listeners"
      />
      <div v-if="field.inputType === 'mfa_enrolled' && currentFormValue.mfaEnrolled" class="ml-2">
        <FlotoAnchorLink @click="$emit('mfa_enrolled_reset')">
          {{ t('reset') }}
          {{ t('two_factor_authentication') }}
        </FlotoAnchorLink>
      </div>
    </FlotoFormItem>
    <FlotoFormItem
      v-else-if="inputComponent && inputComponent !== 'MInput'"
      v-model="currentValue"
      :label="field.title"
      :validation-label="field.title"
      :rules="validationsRules"
    >
      <div
        :class="{
          block: isDropdownField,
          'w-full': !isDropdownField || field.attributes.widthClass === 'w-1/2',
          'w-1/2': isDropdownField && field.attributes.widthClass === 'w-full',
          'pe-3': isDropdownField && field.attributes.widthClass === 'w-full',
        }"
      >
        <component
          :is="inputComponent"
          v-model="currentValue"
          as-input
          :allow-clear="allowClear"
          :mandatory="!allowClear && mode !== 'builder'"
          :preview="disabled || isDisable || mode === 'builder'"
          v-bind="computedAttrs"
          :disabled="
            disabled || mode === 'builder' || isDisable || attrs[`${field.inputType}_disabled`]
          "
          mandatory-selection
          :hidden-options-keys="hiddenOptionsKeys"
          :visible-options-keys="visibleOptionsKeys"
          :filter-data="filterData"
          :time-unit="
            field.inputType === 'notify_before'
              ? currentFormValue.notifyBeforeHoursTimeUnit || 'hours'
              : field.inputType === 'estimated_time'
                ? currentFormValue.estimatedTimeUnit || 'hours'
                : undefined
          "
          @update:timeUnit="handleTimeUnitSync"
          @group-scopes="groupScopeIds = $event"
          @blur="handleFieldBlur"
          v-on="listeners"
        />
      </div>
      <a v-if="field.inputType === 'template' && currentValue" @click="handleResetTemplate">
        <MIcon name="undo" /> {{ t('reset_to_default') }}
      </a>
    </FlotoFormItem>

    <FlotoFormItem
      v-else
      v-model="currentValue"
      :type="
        field.inputType === 'description'
          ? 'textarea'
          : field.inputType === 'task_duration'
            ? 'number'
            : undefined
      "
      :label="field.title"
      :validation-label="field.title"
      :rules="validationsRules"
      :class="{ 'ltr-field': isContactNumberField }"
      v-bind="attrs"
      :disabled="disabled || mode === 'builder' || isDisable"
      v-on="listeners"
    />
  </FieldContainer>
</template>

<script setup>
import { computed, ref, watch, inject, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'

import Moment from 'moment'
import { generateId } from '@utils/id'
import { useLicenseStore } from '@state/license/licenseStore'
import { useAuthComputed } from '@/state/auth/helpers'
import ReleaseRiskTypePicker from '@components/data-picker/release-risk-type-picker.vue'
import ReleaseTypePicker from '@components/data-picker/release-type-picker.vue'
import ReleaseReasonTypePicker from '@components/data-picker/release-reason-type-picker.vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'
import ProjectRiskTypePicker from '@components/data-picker/project-risk-type-picker.vue'
import CompanyPicker from '@components/data-picker/company-picker.vue'
import VendorPicker from '@components/data-picker/vendor-picker.vue'
import SliderPicker from '@/components/numeric-slider/slider-picker.vue'
import FormatSelector from '@components/date-format/format-selector.vue'
import { getValidationRulesForEstimatedTime } from '@components/task/utils'
import ManagerPicker from '@components/data-picker/manager-picker.vue'
import PasswordInput from '@components/password-input.vue'
import AccessScopePicker from '@components/data-picker/access-scope-picker.vue'
import LicensePicker from '@components/data-picker/license-type-picker.vue'
import Constants from '@/constants'

defineOptions({
  name: 'System',
})

const CONTACT_NUMBER_INPUT_TYPES = ['contact_no', 'alt_contact_no_1', 'alt_contact_no_2']

// Define props and emits
const props = defineProps({
  formValue: { type: Object, default: undefined },
  ...useFormFieldProps,
})

// form-consumer provides this so a keystroke only re-renders fields that read the changed key.
const consumerFormValue = inject('formConsumerFormValue', null)
const currentFormValue = computed(() => props.formValue || consumerFormValue?.value || {})

const emit = defineEmits([
  'update:modelValue',
  'update-value',
  'field-blur',
  'mfa_enrolled_reset',
  'time-unit-update',
  'reset-form',
])

const { t } = useI18n()
const attrs = useAttrs()
const { loggedIn } = useAuthComputed()

// licenseStore is used for hasProjectRequesterLicense in componentMap
const licenseStore = useLicenseStore()

// Use form field composable with props and emit
// isPortalLogin comes from the composable (via useAuthComputed) — no direct authStore needed
const {
  field,
  mode,
  currentValue,
  sectionId,
  isDisable,
  isMandatory,
  isPortalLogin,
  containerAttrs,
  containerListeners,
  listeners,
  hiddenOptionsKeys,
  visibleOptionsKeys,
  filterData,
  FieldContainer,
} = useFormField(props, emit)

// Reactive state
const guid = ref(1)
const renderCount = ref(1)

// Methods
const handleFieldBlur = (event) => {
  emit('field-blur', event)
}

// Computed properties
const hasProjectRequesterLicense = computed(() => {
  return licenseStore.hasProjectRequesterLicense
})

// Read module name strictly from attrs (not from props)
const moduleName = computed(() => {
  return attrs && attrs['module-name']
})

const componentMap = computed(() => {
  return {
    technician_group: 'FlotoTechnicianGroupPicker',
    technician:
      moduleName.value === Constants.PROJECT && hasProjectRequesterLicense.value
        ? 'FlotoRequesterPicker'
        : 'FlotoTechnicianPicker',
    group: 'FlotoUserGroupPicker',
    department: 'FlotoDepartmentPicker',
    template: 'FlotoTemplatePicker',
    priority: 'FlotoPriorityPicker',
    impact: 'FlotoImpactPicker',
    urgency: 'FlotoUrgencyPicker',
    location: 'FlotoLocationPicker',
    tags: 'FlotoTagsPicker',
    ccemail: 'FlotoTagsPicker',
    category: 'FlotoCategoryPicker',
    description: 'FlotoRichEditor',
    display_name: 'MInput',
    subject: 'MInput',
    requester: 'FlotoRequesterEmail',
    requesterid: 'FlotoRequesterPicker',
    name: 'MInput',
    status: 'FlotoStatusPicker',
    attachment: 'FlotoAttachment',
    technicianid: 'FlotoTechnicianPicker',
    due_by: 'FlotoDatePicker',
    rating: 'MRate',
    risk_type:
      moduleName.value === Constants.RELEASE
        ? ReleaseRiskTypePicker
        : moduleName.value === Constants.PROJECT
          ? ProjectRiskTypePicker
          : 'FlotoRiskTypePicker',
    change_type: 'FlotoChangeTypePicker',
    change_implementor: 'FlotoTechnicianPicker',
    change_manager: 'FlotoTechnicianPicker',
    change_reviewer: 'FlotoTechnicianPicker',
    project_type: 'FlotoProjectTypePicker',
    release_type: ReleaseTypePicker,
    reason_type:
      moduleName.value === Constants.RELEASE ? ReleaseReasonTypePicker : 'FlotoReasonTypePicker',
    target_environment: 'FlotoTargetEnvironmentPicker',
    start_date: 'FlotoDatePicker',
    start_time: 'FlotoDatePicker',
    end_date: 'FlotoDatePicker',
    end_time: 'FlotoDatePicker',
    known_error: 'FlotoDropdownPicker',
    nature_of_problem: 'FlotoDropdownPicker',
    affected_services: 'FlotoBusinessServicePicker',
    company: CompanyPicker,
    transition_model: 'FlotoTransitionModelPicker',
    vendor: VendorPicker,
    task_type: 'FlotoTaskTypePicker',
    notify_before: 'FlotoEstimatedTimePicker',
    estimated_time: 'FlotoEstimatedTimePicker',
    task_completion: SliderPicker,
    task_duration: 'MInput',
    user_email: 'MInput',
    log_on_name: 'MInput',
    contact_no: 'MInput',
    alt_contact_no_1: 'MInput',
    alt_contact_no_2: 'MInput',
    timezone: 'FlotoTimeZonePicker',
    vip: 'MRadioGroup',
    restrict_data_access_to_own_company: 'MSwitch',
    manager: ManagerPicker,
    user_group:
      attrs['user-type'] === 'requester'
        ? 'FlotoRequesterGroupPicker'
        : 'FlotoTechnicianGroupPicker',
    support_level: 'FlotoSupportLevelPicker',
    allow_to_login: 'MSwitch',
    verified: 'MSwitch',
    do_not_disturb: 'MSwitch',
    roles: 'FlotoRolePicker',
    allow_delegate_approval: 'MSwitch',
    allow_delegate_work: 'MSwitch',
    allow_delegate_team_approval: 'MSwitch',
    allow_delegate_team_work: 'MSwitch',
    mfa_enrolled: 'MSwitch',
    date_time_format: FormatSelector,
    date_format: FormatSelector,
    time_format: FormatSelector,
    access_scopes: AccessScopePicker,
    user_license_type: LicensePicker,
  }
})

const allowClear = computed(() => {
  return (
    [
      'template',
      'priority',
      'impact',
      'urgency',
      'status',
      'known_error',
      'risk_type',
      'task_type',
      ...(attrs['user-type'] === 'requester' ? [] : ['roles']),
    ].indexOf(field.value.inputType) === -1
  )
})

const isDropdownField = computed(() => {
  const comp = inputComponent.value
  const name = typeof comp === 'string' ? comp : (comp && comp.name) || ''
  return name.indexOf('Picker') >= 0
})

const isSwitchField = computed(() => {
  const comp = inputComponent.value
  const name = typeof comp === 'string' ? comp : (comp && comp.name) || ''
  return name.indexOf('MSwitch') >= 0
})

const isContactNumberField = computed(
  () => CONTACT_NUMBER_INPUT_TYPES.indexOf(field.value.inputType) >= 0
)

const inputComponent = computed(() => {
  return componentMap.value[field.value.inputType] || ''
})

const computedAttrs = computed(() => {
  const { type, ...rest } = attrs
  const computedAttrs = { ...rest }
  // Always provide module-name downstream
  if (computedAttrs['module-name'] === undefined) {
    computedAttrs['module-name'] = moduleName.value
  }
  if (field.value.inputType === 'attachment') {
    computedAttrs.buttonText = field.value.attributes.buttonText
  }
  if (field.value.inputType === 'technician') {
    computedAttrs.changeTechnicianOnGroupChange = true
  }
  if (
    ['technicianid', 'change_implementor', 'change_manager', 'change_reviewer'].indexOf(
      field.value.inputType
    ) >= 0
  ) {
    computedAttrs['group-id'] = 0
  }
  if (
    field.value.inputType === 'requesterid' &&
    [Constants.PROJECT, Constants.TASK].indexOf(field.value.moduleName) === -1
  ) {
    computedAttrs['group-id'] = 0
  }

  if (['template', 'vendor', 'transition_model'].indexOf(field.value.inputType) >= 0) {
    computedAttrs['validate-archived-value'] = false
  }
  if (field.value.inputType === 'rating') {
    computedAttrs.allowHalf = !!field.value.attributes.allowHalf
  }

  computedAttrs['show-load-indicator'] = !!(
    computedAttrs['show-load-indicator'] ??
    (field.value.inputType === 'technician' &&
      [Constants.CHANGE, Constants.RELEASE, Constants.PROBLEM, Constants.REQUEST].indexOf(
        computedAttrs['module-name']
      ) >= 0)
  )

  if (field.value.inputType === 'due_by') {
    computedAttrs.minDate = Moment().valueOf()
  }
  if (
    [Constants.CHANGE, Constants.RELEASE].indexOf(computedAttrs['module-name']) >= 0 &&
    field.value.inputType === 'start_date'
  ) {
    computedAttrs.maxDate = currentFormValue.value.endDate
  }
  if (
    [Constants.CHANGE, Constants.RELEASE].indexOf(computedAttrs['module-name']) >= 0 &&
    field.value.inputType === 'end_date'
  ) {
    computedAttrs.minDate = currentFormValue.value.startDate
  }
  if (moduleName.value === Constants.TASK && field.value.inputType === 'start_time') {
    computedAttrs.maxDate = currentFormValue.value.endTime
  }
  if (moduleName.value === Constants.TASK && field.value.inputType === 'end_time') {
    computedAttrs.minDate = currentFormValue.value.startTime
  }
  if (field.value.inputType === 'ccemail') {
    computedAttrs.type = 'email'
  }
  if (field.value.inputType === 'requester') {
    computedAttrs.showHint =
      field.value.attributes.showHint === undefined ? true : field.value.attributes.showHint
    // Pass the canonical requesterId so the picker resolves the exact requester
    // by id on edit instead of name-matching (which picks the wrong duplicate).
    computedAttrs.requesterId = currentFormValue.value.requesterId
  }
  if (field.value.inputType === 'nature_of_problem') {
    // Use `key` to match dropdown internals (selection/highlight logic expects `key`)
    computedAttrs.options = [
      { text: t('proactive'), key: 'proactive' },
      { text: t('reactive'), key: 'reactive' },
    ]
    computedAttrs.asInput = true
  }
  if (field.value.inputType === 'user_license_type') {
    computedAttrs.asInput = true
  }
  if (field.value.inputType === 'vip') {
    computedAttrs.options = [
      { text: t('yes'), value: true },
      { text: t('no'), value: false },
    ]
    computedAttrs.asButton = true
  }
  if (field.value.inputType === 'known_error') {
    computedAttrs.options = [
      { text: t('yes'), key: 'true' },
      { text: t('no'), key: 'false' },
    ]
    computedAttrs.asInput = true
  }
  if (
    ['roles', 'affected_services', 'user_group', 'support_level'].indexOf(field.value.inputType) >=
    0
  ) {
    computedAttrs.multiple = true
  }
  if (field.value.inputType === 'access_scopes') {
    // Scopes of the (unsaved) group selection are locked, so a group change updates them live.
    computedAttrs.technicianGroupIds = currentFormValue.value.groupId || []
    // Read from the form value: FormConsumer hands its fields only the `<inputType>_disabled`
    // attrs, so a flag passed to it from the user form never arrives here.
    computedAttrs.selectDefaultScope = !currentFormValue.value.id
    // Disabled for a super admin or CXO, the field also shows the Global Access Scope.
    computedAttrs.showGlobalAccessScope = Boolean(attrs.access_scopes_disabled)
  }
  if (field.value.moduleName === Constants.USER && field.value.inputType === 'company') {
    computedAttrs.multiple = currentFormValue.value.userType === 'technician'
  }
  if (['category', 'department', 'location'].indexOf(field.value.inputType) >= 0) {
    computedAttrs.fullPath = true
  }
  if (props.applyFormRules && field.value.inputType === 'requesterid') {
    computedAttrs.fullObject = true
    computedAttrs['validate-archived-value'] = false
  }
  if (field.value.inputType === 'task_completion') {
    computedAttrs.min = 0
    computedAttrs.max = 100
  }
  if (['notify_before', 'estimated_time'].indexOf(field.value.inputType) >= 0) {
    computedAttrs['allowed-units'] = ['hours', 'minutes', 'days']
  }
  if (['date_time_format'].indexOf(field.value.inputType) >= 0) {
    computedAttrs['format'] = 'dateTime'
  }
  if (['date_format'].indexOf(field.value.inputType) >= 0) {
    computedAttrs['format'] = 'date'
  }
  if (['time_format'].indexOf(field.value.inputType) >= 0) {
    computedAttrs['format'] = 'time'
  }
  if (['manager'].indexOf(field.value.inputType) >= 0) {
    computedAttrs['user-id'] = computedAttrs['manager-user-id'] || 0
  }
  if (['timezone'].indexOf(field.value.inputType) >= 0 && mode.value === 'builder') {
    computedAttrs['usePicker'] = true
  }
  if (attrs['user-type'] === 'requester' && field.value.inputType === 'roles') {
    computedAttrs.isRequester = true
  }
  return computedAttrs
})

const isRequired = computed(() => {
  return (
    (!isPortalLogin.value && field.value.required) ||
    (isPortalLogin.value && field.value.requesterRequired) ||
    isMandatory.value
  )
})

// Scopes a technician inherits from their groups satisfy the Access Scope field, even though
// the form value only carries the ones assigned directly.
const groupScopeIds = ref([])

const validationsRules = computed(() => {
  let rules = {
    required: isRequired.value || false,
  }
  // Disabled for a role that holds every scope (super admin, CXO): nothing is sent, so nothing to ask.
  if (
    field.value.inputType === 'access_scopes' &&
    (groupScopeIds.value.length || attrs.access_scopes_disabled)
  ) {
    rules.required = false
  }
  if (field.value.inputType === 'requester') {
    rules.short_text = true
    // Guests type a raw email here (no picker lookup); without this an invalid value
    // reaches the server, which rejects it as "Requester Email is required".
    if (!loggedIn.value) {
      rules.email = true
    }
  }
  // Handle special cases for required field logic
  if (field.value.inputType === 'roles' && attrs['user-type'] === 'requester') {
    rules.required = false
  }
  if (field.value.inputType === 'description') {
    rules.description = true
  }
  if (field.value.inputType === 'subject') {
    if (
      [Constants.CHANGE, Constants.RELEASE, Constants.PROBLEM, Constants.REQUEST].indexOf(
        attrs['module-name']
      ) >= 0
    ) {
      rules.ticket_subject = true
    } else {
      rules.subject = true
    }
  }
  if (field.value.inputType === 'task_duration') {
    rules.duration_days = true
    rules.min_value = 0
    rules.max_value = true
  }
  if (field.value.inputType === 'task_completion') {
    rules.min_value = 0
    rules.max_value = 100
  }
  if (field.value.inputType === 'notify_before') {
    rules = {
      ...rules,
      ...getValidationRulesForEstimatedTime(currentFormValue.value.notifyBeforeHoursTimeUnit),
    }
  }
  if (field.value.inputType === 'estimated_time') {
    rules = {
      ...rules,
      ...getValidationRulesForEstimatedTime(currentFormValue.value.estimatedTimeUnit),
    }
  }
  if (
    field.value.inputType === 'rating' ||
    (field.value.inputType === 'risk_type' && isRequired.value) ||
    (field.value.inputType === 'change_type' && isRequired.value) ||
    (field.value.inputType === 'change_implementor' && isRequired.value) ||
    (field.value.inputType === 'change_manager' && isRequired.value) ||
    (field.value.inputType === 'change_reviewer' && isRequired.value) ||
    (field.value.inputType === 'project_type' && isRequired.value) ||
    (field.value.inputType === 'reason_type' && isRequired.value) ||
    (field.value.inputType === 'release_type' && isRequired.value) ||
    (field.value.inputType === 'category' && isRequired.value) ||
    (field.value.inputType === 'department' && isRequired.value) ||
    (field.value.inputType === 'location' && isRequired.value) ||
    (field.value.inputType === 'technician' && isRequired.value) ||
    (field.value.inputType === 'technician_group' && isRequired.value) ||
    (field.value.inputType === 'target_environment' && isRequired.value) ||
    (field.value.inputType === 'company' && isRequired.value) ||
    (field.value.inputType === 'requesterid' && isRequired.value) ||
    (field.value.inputType === 'vendor' && isRequired.value) ||
    (field.value.inputType === 'notify_before' && isRequired.value) ||
    (field.value.inputType === 'task_completion' && isRequired.value) ||
    (field.value.inputType === 'start_time' && isRequired.value) ||
    (field.value.inputType === 'end_time' && isRequired.value) ||
    (field.value.inputType === 'due_by' && isRequired.value)
  ) {
    rules.nonzero = true
  }
  if (field.value.inputType === 'task_duration' && isRequired.value) {
    rules.nonzero_string = true
  }
  if (field.value.inputType === 'display_name' && field.value.moduleName === Constants.PROJECT) {
    rules.short_text = true
  }
  if (field.value.inputType === 'name' && field.value.moduleName === Constants.USER) {
    rules.short_text = true
  }
  if (field.value.inputType === 'user_email') {
    rules.email = true
  }
  if (isContactNumberField.value) {
    rules.new_contact_number = true
  }
  // Bind the two ends only once both are set: the picker emits 0 for a cleared date,
  // and validating that would block emptying an optional field.
  const hasTaskTimeRange =
    moduleName.value === Constants.TASK &&
    currentFormValue.value.startTime &&
    currentFormValue.value.endTime
  if (hasTaskTimeRange && field.value.inputType === 'end_time') {
    rules.min_date = currentFormValue.value.startTime
  }
  if (hasTaskTimeRange && field.value.inputType === 'start_time') {
    rules.max_date = currentFormValue.value.endTime
  }
  return rules
})

// Watchers
watch(currentValue, () => {
  if (['notify_before', 'estimated_time'].indexOf(field.value.inputType) >= 0) {
    if (
      !currentFormValue.value.notifyBeforeHoursTimeUnit &&
      field.value.inputType === 'notify_before'
    ) {
      handleTimeUnitSync('hours')
    }
    if (!currentFormValue.value.estimatedTimeUnit && field.value.inputType === 'estimated_time') {
      handleTimeUnitSync('hours')
    }
  }
  guid.value = generateId()
})

// Methods
const handleResetTemplate = () => {
  emit('reset-form')
}

const handleTimeUnitSync = ($event) => {
  // Emit a dedicated event instead of mutating the prop directly.
  // form-consumer listens to @time-unit-update on <Field> and merges the
  // data object into formValue via handleUpdate — keeping the parent as
  // the single source of truth.
  if (field.value.inputType === 'notify_before') {
    emit('time-unit-update', { notifyBeforeHoursTimeUnit: $event })
  } else if (field.value.inputType === 'estimated_time') {
    emit('time-unit-update', { estimatedTimeUnit: $event })
  }
}
</script>
