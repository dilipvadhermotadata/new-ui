<template>
  <div
    class="flex items-center qualification-input shared-qualification-input relative"
    :class="{ 'has-archived-field !border-[var(--secondary-yellow)]': isArchivedField }"
  >
    <MRow :gutter="16" class="!flex-1 items-center">
      <MCol
        class="flex-no-grow"
        :class="{
          'archived-qualification': isArchivedField,
        }"
        :size="conditionSize"
      >
        <FlotoFormItem
          id="condition-picker"
          v-model="formData.qualification"
          :rules="qualificationRules"
          class="!flex-1"
          :wrapper-col="{ span: 36 }"
          :label="showLabels ? t('condition') : ''"
          :validation-label="t('condition')"
          :vid="`${guid}-condition`"
        >
          <slot
            name="qualification-picker"
            :model-value="formData"
            :options="qualificationOptions"
            :change="handleQualificationChange"
            :placeholder="qualificationPlaceholder"
            @select="clearValue"
          >
            <AssetQualificationDropdown
              v-if="
                (attrs['module-name'] === Constants.ASSET ||
                  attrs['module-name'] === Constants.CMDB) &&
                assetQualificationPickerWithFilter
              "
              v-bind="attrs"
              v-model="formData.qualification"
              class="w-full"
              :disabled="disabled"
              :options="qualificationOptions"
              :placeholder="qualificationPlaceholder"
              @select="clearValue"
            />

            <FlotoDropdownPicker
              v-else
              v-model="formData.qualification"
              use-mselect
              as-input
              searchable
              class="w-full"
              :disabled="disabled"
              :placeholder="qualificationPlaceholder"
              :options="qualificationOptions"
              :get-popup-container="bodyContainer"
              @select="clearValue"
            />
          </slot>
        </FlotoFormItem>
      </MCol>

      <!-- archived_field_info is served by the backend locale API -->
      <MCol v-if="isArchivedField" class="flex-no-grow self-start -ml-2 !pl-0" auto-size>
        <!-- Top-aligned so the validation message can't push the icon down;
             the top margin matches the picker's label height. -->
        <MFormItem :class="{ '!mt-6': showLabels }">
          <MTooltip>
            <template #trigger>
              <span class="archived-field-info inline-flex items-center h-8" tabindex="0">
                <MIcon name="info-circle" class="text-neutral-light" />
              </span>
            </template>
            {{ t('archived_field_info') }}
          </MTooltip>
        </MFormItem>
      </MCol>

      <template v-if="Object.keys(selectedQualification).length">
        <MCol
          v-if="selectedQualification.operators.length"
          class="flex-no-grow"
          :size="operatorSize"
        >
          <FlotoFormItem
            v-model="formData.operator"
            id="operator-picker"
            rules="required"
            :wrapper-col="{ span: 12 }"
            :label="showLabels ? t('operator') : ''"
            :validation-label="t('operator')"
            :vid="`${guid}-operator`"
          >
            <FlotoDropdownPicker
              v-model="formData.operator"
              :disabled="disabled"
              as-input
              :options="selectedQualification.operators"
              :get-popup-container="bodyContainer"
            />
          </FlotoFormItem>
        </MCol>

        <MCol
          v-if="
            selectedQualification.operators.length &&
            unaryOperators.indexOf(formData.operator) === -1
          "
          class="flex-no-grow"
          :size="valueSize"
        >
          <MRow :gutter="16" class="flex-no-wrap">
            <MCol>
              <FlotoFormItem
                v-model="formDataValue"
                :rules="valueRules"
                :wrapper-col="{ span: 12 }"
                :label="
                  showLabels
                    ? betweenOperators.indexOf(formData.operator) >= 0
                      ? t('from')
                      : t('value')
                    : ''
                "
                :validation-label="t('value')"
                :vid="`${guid}-value`"
              >
                <FlotoDropdownPicker
                  v-if="fieldValueOperators.indexOf(formData.operator) >= 0"
                  id="field-value-input"
                  v-model="formDataValue"
                  as-input
                  searchable
                  :options="fieldDetailsOptions"
                  :get-popup-container="bodyContainer"
                  @selected="itemSelected"
                />

                <FlotoValueInput
                  v-else
                  id="from-value-input"
                  ref="flotoValueInputRef"
                  v-model="formDataValue"
                  :disabled="disabled"
                  :input-type="inputType"
                  :value-type="valueType"
                  keep-unassigned
                  :options="
                    selectedQualification.options ||
                    (selectedQualification.variableOptions || {})[formData.operator] ||
                    []
                  "
                  :additional-options="additionalOption"
                  :min="selectedQualification.min"
                  :max="selectedQualification.max"
                  v-bind="fromValueAttrs"
                  :multiple="isMultipleValue"
                  :operator="formData.operator"
                  :allowed-units="getAllowedUnits"
                  @selected="itemSelected"
                  @descriptionValue="handleDescriptionValueChange"
                  @timeUnit="handleDaytimeUnitChange"
                />
              </FlotoFormItem>
            </MCol>

            <MCol v-if="betweenOperators.indexOf(formData.operator) >= 0">
              <FlotoFormItem
                v-model="formData.toValue"
                :rules="toValueRules"
                :wrapper-col="{ span: 12 }"
                :label="showLabels ? t('to') : ''"
                :validation-label="t('to')"
                :vid="`${guid}-to`"
              >
                <FlotoValueInput
                  id="to-input"
                  ref="flotoToValueInputRef"
                  v-model="formData.toValue"
                  :disabled="disabled"
                  :input-type="inputType"
                  :value-type="valueType"
                  keep-unassigned
                  :options="
                    selectedQualification.options ||
                    (selectedQualification.variableOptions || {})[formData.operator] ||
                    []
                  "
                  :additional-options="additionalOption"
                  :min="selectedQualification.min"
                  :max="selectedQualification.max"
                  :operator="formData.operator"
                  v-bind="toValueAttrs"
                  :multiple="isMultipleValue"
                  :allowed-units="getAllowedUnits"
                  @selected="toValueItemSelected"
                  @descriptionValue="handleToDescriptionValueChange"
                  @timeUnit="handleToDaytimeUnitChange"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>

        <MCol v-if="useDescription" :size="12">
          <FlotoFormItem
            id="description-input"
            v-model="description"
            :disabled="disabled"
            :wrapper-col="{ span: 12 }"
            rules="required"
            :label="showLabels ? t('description') : ''"
            :vid="`${guid}-description`"
            :validation-label="t('description')"
            @update:model-value="isDescriptionDirty = true"
          />
        </MCol>
      </template>
    </MRow>

    <MRow
      v-if="!disabled"
      :gutter="16"
      :class="showLabels ? 'absolute top-alignment ' : 'justify-center'"
    >
      <MCol class="flex-no-grow" auto-size>
        <span class="flex items-center">
          <slot name="actions" />

          <MTooltip placement="bottomRight">
            <template v-slot:trigger>
              <MButton
                variant="transparent"
                class="small-icon-button remove-action ml-2"
                @click="emit('remove')"
              >
                <MIcon id="remove-condition-icon" name="times" />
              </MButton>
            </template>

            {{ t('remove_condition') }}
          </MTooltip>
        </span>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, watch, useAttrs } from 'vue'
import { convertValueForDescription } from '@utils/value'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { generateId } from '@utils/id'
import {
  unaryOperators,
  durationOperators,
  betweenOperators,
  onlyDaysdurationOperators,
  fieldValueOperators,
  availableOperators,
} from '@data/operator'
import AssetQualificationDropdown from './asset-qualification-dropdown.vue'
import { isMissingCustomField } from '@utils/archived-selection'
import { useArchivedField } from './use-archived-field'
import IsEqual from 'lodash/isEqual'
import Moment from 'moment'

defineOptions({ name: 'QualificationInput' })

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  qualificationOptions: { type: [Array, Object], required: true },
  useDescription: { type: Boolean, required: true },
  showLabels: { type: Boolean, required: true },
  conditionSize: { type: Number, required: true },
  operatorSize: { type: Number, required: true },
  valueSize: { type: Number, required: true },
  assetQualificationPickerWithFilter: { type: Boolean, default: false },
  allowFilterWithAutomationStatuses: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:model-value', 'change', 'remove'])

// Composables
const { t } = useI18n()
const attrs = useAttrs()

// Non-reactive constants
const guid = generateId()

// FlotoDropdownPicker defaults to mounting overlays into the nearest `.ps`
// (PerfectScrollbar, overflow:hidden), which clips them and pins them to that
// box. At body level Ant can flip the menu to whichever side has room.
const bodyContainer = () => document.body

// Reactive state
const isDescriptionDirty = ref(false)
const formData = ref({ ...props.modelValue })
const description = ref(props.modelValue.description)
const descriptionValue = ref(undefined)
const descriptionToValue = ref(undefined)
const flotoToValueInputRef = ref(null)
const flotoValueInputRef = ref(null)

// --- Computed properties (all match Vue 2 logic exactly) ---

const selectedQualification = computed(() => {
  return props.qualificationOptions.find((o) => o.value === formData.value.qualification) || {}
})

// The saved condition carries only the field id; the name lookup also needs the module form
// (and the catalog item's form, given `parent-id`).
const { isArchivedField, qualificationRules, archivedPlaceholder } = useArchivedField({
  condition: () => formData.value,
  options: () => props.qualificationOptions,
  fieldId: () => formData.value.qualification,
  module: () => attrs['module-name'],
  parentId: () => attrs['parent-id'],
  disabled: () => props.disabled,
})

const qualificationPlaceholder = computed(() => archivedPlaceholder.value || t('select'))

const formDataValue = computed({
  get() {
    return formData.value.value
  },
  set(value) {
    formData.value = { ...formData.value, value }
  },
})

const inputType = computed(() => {
  if (durationOperators.indexOf(formData.value.operator) >= 0) {
    return 'duration'
  }
  if (
    selectedQualification.value.variableOptions &&
    Object.keys(selectedQualification.value.variableOptions).indexOf(formData.value.operator) >= 0
  ) {
    if (['date', 'dateTime'].indexOf(selectedQualification.value.inputType) >= 0) {
      return `${selectedQualification.value.inputType}Variable`
    }
    return 'dropdown'
  }
  if (selectedQualification.value.inputType === 'richtextarea') {
    return 'text'
  }
  if (formData.value.operator === availableOperators.contains) {
    return 'text'
  }
  if (((selectedQualification.value || {}).value || []).indexOf('swCategoryId') >= 0) {
    return 'swCategory'
  }
  return selectedQualification.value.inputType
})

const valueType = computed(() => {
  if (!selectedQualification.value) {
    return
  }
  if (
    selectedQualification.value.variableOptions &&
    (Object.keys(selectedQualification.value.variableOptions || {}) || []).indexOf(
      formData.value.operator
    ) >= 0
  ) {
    if (
      ['dateVariable', 'dateTimeVariable', 'date', 'dateTime'].indexOf(
        selectedQualification.value.inputType
      ) >= 0
    ) {
      if (formDataValue.value && /^\d+$/.test(formDataValue.value)) {
        return selectedQualification.value.valueType
      }
    }
    return 'variable'
  }
  return selectedQualification.value.valueType
})

const maxLimitDetails = computed(() => {
  let maxLimitValue = 0
  let maxLimitTextValue = ''

  if (
    attrs['max-days'] &&
    selectedQualification.value.inputType === 'duration' &&
    descriptionValue.value
  ) {
    const unit = descriptionValue.value.split(' ')[1]

    switch (unit) {
      case 'Months':
      case t('months', 2):
        maxLimitValue = 12 * 30 * 24 * 60
        maxLimitTextValue = `12 ${t('months', 12)}`
        break
      case 'Days':
      case t('days', 2):
        maxLimitValue = attrs['max-days'] * 24 * 60
        maxLimitTextValue = `${attrs['max-days']} ${t('days', attrs['max-days'])}`
        break
      case 'Hours':
      case t('hours', 2):
        maxLimitValue = 720 * 60
        maxLimitTextValue = `${720} ${t('hours', 720)}`
        break
      case 'Minutes':
      case t('minutes', 2):
        maxLimitValue = 43200
        maxLimitTextValue = `${43200} ${t('minutes', 43200)}`
        break
      default:
        break
    }
  } else {
    maxLimitValue = selectedQualification.value.max * 60
    maxLimitTextValue = `${selectedQualification.value.max} ${t(
      'hours',
      selectedQualification.value.max
    )}`
  }

  return {
    maxLimit: maxLimitValue,
    maxLimitText: maxLimitTextValue,
  }
})

const isMultipleValue = computed(() => {
  return (
    [
      'in',
      'not_in',
      'all_members_exist',
      'any_member_or_all_members_exist',
      'no_members_exist',
      'not_any_members_exist',
    ].indexOf(formData.value.operator) >= 0
  )
})

const additionalOption = computed(() => {
  let option = []
  const inputType = selectedQualification.value.inputType
  // company hides "none" when the selected operator is a member-exist one (members_exist_with_not_any_members_exist); shows it otherwise
  const memberExistOperators = [
    'any_member_or_all_members_exist',
    'all_members_exist',
    'not_any_members_exist',
  ]
  const companyHasNone =
    inputType !== 'company' || memberExistOperators.indexOf(formData.value.operator) < 0
  if (
    [
      'location',
      'category',
      'swCategory',
      'dependent',
      'projectType',
      'department',
      'product',
      'vendor',
      'softwareType',
      'company',
    ].indexOf(inputType) >= 0 &&
    companyHasNone &&
    !((selectedQualification.value.variableOptions || {})[formData.value.operator] || []).length
  ) {
    option = [
      {
        id: 0,
        value: 0,
        key: 0,
        label: t('none'),
        name: t('none'),
        text: t('none'),
      },
    ]
  }
  if (selectedQualification.value.inputType === 'leaveType') {
    option = [
      {
        text: t('available'),
        name: t('available'),
        label: t('available'),
        key: 0,
        id: 0,
        value: 0,
        color: '#89c540',
      },
    ]
  }
  if (
    selectedQualification.value.customFieldType === 'dropdown' &&
    selectedQualification.value.inputType === 'dropdown'
  ) {
    option = [{ text: t('none'), key: '', id: '' }]
  }
  return option
})

const valueRules = computed(() => {
  const rules = { required: true }
  if (selectedQualification.value.inputType === 'email') {
    rules.email = true
  }
  if (['date', 'dateTime'].indexOf(selectedQualification.value.inputType) >= 0) {
    rules.nonzero = true
    if (formData.value.toValue) {
      if (inputType.value === 'duration') {
        rules.max_timestamp = [
          Moment.duration(formData.value.toValue, 'milliseconds').asMinutes(),
          descriptionToValue.value,
        ]
      } else {
        rules.max_date = formData.value.toValue
      }
    }
  }
  if (['number'].indexOf(selectedQualification.value.inputType) >= 0) {
    rules.min_value = selectedQualification.value.min
    rules.max_value = selectedQualification.value.max
    rules.nonzero = false
  }
  if (['number'].indexOf(selectedQualification.value.inputType) >= 0 && formData.value.toValue) {
    rules.max_value = formData.value.toValue
  }
  if (['duration', 'estimatedTime'].indexOf(selectedQualification.value.inputType) >= 0) {
    if (betweenOperators.indexOf(formData.value.operator) === -1) {
      if (selectedQualification.value.max) {
        rules.max_timestamp = [maxLimitDetails.value.maxLimit, maxLimitDetails.value.maxLimitText]
      }
      if (selectedQualification.value.min) {
        rules.min_timestamp = selectedQualification.value.min
        rules.nonzero = true
      }
    }
  }
  // for custom field dropdown
  if (selectedQualification.value.customFieldType === 'dropdown') {
    rules.required = false
    rules.required_list_with_none = true
  }
  if (
    ['assetHardware', 'hardwareAssetPicker', 'softwareSuite'].indexOf(
      selectedQualification.value.inputType
    ) >= 0
  ) {
    rules.nonzero = true
  }
  if (selectedQualification.value.inputType === 'ip_range') {
    rules.ip = true
  }
  return rules
})

const toValueRules = computed(() => {
  const rules = { required: true }
  if (
    ['date', 'dateTime', 'durationCalender'].indexOf(selectedQualification.value.inputType) >= 0
  ) {
    if (inputType.value === 'duration') {
      rules.nonzero = true
      rules.min_timestamp = [
        Moment.duration(formDataValue.value, 'milliseconds').asMinutes(),
        descriptionValue.value,
      ]
    } else if (inputType.value === 'durationCalender') {
      const hour = Math.floor(formDataValue.value / 60)
      const min = formDataValue.value % 60
      rules.nonzero = true
      rules.min_value = [formDataValue.value, Moment(`${hour}:${min}`, 'k:m').format('hh:mm A')]
    } else {
      rules.nonzero = true
      rules.min_date = formDataValue.value
    }
  }
  if (['number'].indexOf(selectedQualification.value.inputType) >= 0) {
    rules.min_value = selectedQualification.value.min
    rules.max_value = selectedQualification.value.max
    rules.nonzero = false
  }
  if (['number'].indexOf(selectedQualification.value.inputType) >= 0) {
    rules.min_value = formDataValue.value
  }
  if (selectedQualification.value.inputType === 'ip_range') {
    rules.ip = true
    rules.ip_range = [formDataValue.value]
  }
  if (['duration'].indexOf(selectedQualification.value.inputType) >= 0) {
    rules.nonzero = true
  }
  return rules
})

const fromValueAttrs = computed(() => {
  const selInputType = selectedQualification.value.inputType
  const a = {
    ...attrs,
    label: selectedQualification.value.label,
    unit: selectedQualification.value.unit,
  }
  if (['date', 'dateTime'].indexOf(selInputType) >= 0 && formData.value.toValue) {
    a['max-date'] = formData.value.toValue
    if (selInputType === 'date') {
      a['show-time'] = false
    }
  }
  if (['number'].indexOf(selInputType) >= 0 && formData.value.toValue) {
    a.max = formData.value.toValue
  }
  if (
    props.allowFilterWithAutomationStatuses &&
    (selInputType === 'taskStatus' ||
      (selInputType === 'status' && attrs['module-name'] === Constants.TASK))
  ) {
    a.allowedAutomationStatuses = ['not started']
  }
  return a
})

const toValueAttrs = computed(() => {
  const a = {
    ...attrs,
    label: selectedQualification.value.label,
    unit: selectedQualification.value.unit,
  }
  if (
    ['date', 'dateTime'].indexOf(selectedQualification.value.inputType) >= 0 &&
    formDataValue.value
  ) {
    a['min-date'] = formDataValue.value
    if (selectedQualification.value.inputType === 'date') {
      a['show-time'] = false
    }
  }
  if (['number'].indexOf(selectedQualification.value.inputType) >= 0 && formDataValue.value) {
    a.min = formDataValue.value
  }
  return a
})

const fieldDetailsOptions = computed(() => {
  if (selectedQualification.value) {
    return selectedQualification.value.fieldDetailsOptions || []
  }
  return []
})

const getAllowedUnits = computed(() => {
  // leave_duration is a leave-length field, not a relative-date filter — keep coarse units
  if (selectedQualification.value.value === 'leave_duration') {
    return ['days', 'months']
  }
  return ['days', 'hours', 'minutes', 'months']
})

// --- Methods (match Vue 2 exactly) ---

const handleDaytimeUnitChange = (unit) => {
  if (
    flotoToValueInputRef.value &&
    flotoToValueInputRef.value.$children &&
    flotoToValueInputRef.value.$children[0] &&
    flotoToValueInputRef.value.$children[0].setTimeUnit
  ) {
    flotoToValueInputRef.value.$children[0].setTimeUnit(unit)
  }
}

const handleToDaytimeUnitChange = (unit) => {
  if (
    flotoValueInputRef.value &&
    flotoValueInputRef.value.$children &&
    flotoValueInputRef.value.$children[0] &&
    flotoValueInputRef.value.$children[0].setTimeUnit
  ) {
    flotoValueInputRef.value.$children[0].setTimeUnit(unit)
  }
}

const handleQualificationChange = (change) => {
  formData.value = { ...formData.value, ...change }
}

const handleDescriptionValueChange = (value) => {
  descriptionValue.value = value
}

const handleToDescriptionValueChange = (value) => {
  descriptionToValue.value = value
}

const itemSelected = (valueOption) => {
  if (!valueOption || isDescriptionDirty.value || !props.useDescription) {
    return
  }
  let text = ''
  if (Array.isArray(valueOption)) {
    text = valueOption.map((v) => (v || {}).text || (v || {}).name || (v || {}).label).join(', ')
  } else {
    text = valueOption.text || valueOption.name || valueOption.label
  }
  const descriptionText = `${selectedQualification.value.label} ${t(
    formData.value.operator
  )} ${text}`
  description.value = descriptionText
  if (selectedQualification.value.inputType === 'durationCalender') {
    formData.value = { ...formData.value, description: descriptionText }
  }
  if (betweenOperators.indexOf(formData.value.operator) >= 0 && formData.value.toValue) {
    formData.value = { ...formData.value, toValue: undefined }
  }
}

const toValueItemSelected = (valueOption) => {
  if (!valueOption || isDescriptionDirty.value || !props.useDescription) {
    return
  }
  let text = ''
  if (Array.isArray(valueOption)) {
    text = valueOption.map((v) => v.text || v.name || v.label).join(', ')
  } else {
    text = valueOption.text || valueOption.name || valueOption.label
  }
  const r = new RegExp(`(${t('to')}.*)`)
  if ((description.value || '').match(r)) {
    description.value = `${(description.value || '').replace(r, `${t('to')} ${text}`)}`
  } else {
    description.value = `${description.value || ''} ${t('to')} ${text}`
  }
}

const clearValue = () => {
  formData.value = {
    ...formData.value,
    operator: undefined,
    value: undefined,
  }
}

// --- Watchers ---
// Pattern: one formData deep watcher (#2) emits ALL changes to the parent; the
// property watchers only mutate formData. The parent (batch/binary-qual-list)
// re-clones and echoes modelValue back on every change — watcher #1 absorbs
// that echo with a content check (IsEqual), not a timing flag, so no emit loop
// is possible and no watcher side-effect is ever timing-suppressed.

// 1. Sync from parent prop → formData. Skip the echo of our own emit (same
//    content) so it neither re-emits (loop) nor reverts an in-flight edit.
watch(
  () => props.modelValue,
  (newValue) => {
    if (IsEqual(newValue, formData.value)) return
    formData.value = { ...newValue }
    description.value = newValue.description
  },
  { deep: true }
)

// 2. Single formData watcher — handles ALL emissions to parent
watch(
  formData,
  () => {
    emit('update:model-value', { ...formData.value })
  },
  { deep: true }
)

// 3. Sync valueType computed → formData.valueType
watch(valueType, (newValue, prevValue) => {
  // an archived row has no option to derive from, so keep the saved valueType
  if (newValue !== prevValue && !isArchivedField.value) {
    formData.value = { ...formData.value, valueType: newValue }
  }
})

// 4. Reset formData if current qualification is removed from options —
//    except deleted custom fields, which stay and render as "(Archived)".
watch(
  props.qualificationOptions,
  (newValue, prevValue) => {
    if (
      newValue !== prevValue &&
      newValue.length > 0 &&
      formData.value.qualification &&
      !newValue.find((v) => v.value === formData.value.qualification) &&
      !isMissingCustomField(formData.value, newValue)
    ) {
      formData.value = {
        ...formData.value,
        qualification: undefined,
        operator: undefined,
        value: undefined,
      }
    }
  },
  { immediate: true, deep: true }
)

// A deleted field is never offered, so one seen here only stopped applying (e.g. type changed).
// Watcher #4 misses a replaced options array, so that reset happens here.
const offeredQualifications = new Set()
watch(
  [() => props.qualificationOptions, () => formData.value.qualification],
  ([options, qualification]) => {
    if (options.find((o) => o.value === qualification)) {
      offeredQualifications.add(qualification)
    } else if (options.length && offeredQualifications.has(qualification)) {
      formData.value = {
        ...formData.value,
        qualification: undefined,
        operator: undefined,
        value: undefined,
      }
    }
  },
  { immediate: true }
)

// 5. Qualification changed — reset operator, value, valueType, description.
//    Runs synchronously and applies every reset in ONE formData write, so
//    watcher #2 emits the fully-formed operand once — no intermediate
//    half-updated emit. valueType is computed from newData.operator (the new
//    default), not the stale formData.operator.
watch(
  () => formData.value.qualification,
  () => {
    if (props.useDescription) {
      description.value = `${selectedQualification.value.label || ''}`
    }
    const newData = {
      operandType: selectedQualification.value.operandType,
    }
    // prefill operator first — valueType depends on it
    if (selectedQualification.value.operators && selectedQualification.value.operators.length) {
      newData.operator = (selectedQualification.value.operators[0] || {}).key
    }
    // compute valueType using newData.operator (not the stale formData.operator)
    const qual = selectedQualification.value
    if (
      qual.variableOptions &&
      Object.keys(qual.variableOptions || {}).indexOf(newData.operator) >= 0
    ) {
      newData.valueType = 'variable'
    } else {
      newData.valueType = qual.valueType
    }
    // prefill value based on inputType
    if (selectedQualification.value.inputType === 'boolean') {
      newData.value = false
    } else {
      newData.value =
        selectedQualification.value.min &&
        (['duration', 'estimatedTime'].indexOf(selectedQualification.value.inputType) >= 0 ||
          ['duration'].indexOf(inputType.value) >= 0)
          ? Moment.duration(
              selectedQualification.value.min,
              onlyDaysdurationOperators.indexOf(newData.operator) >= 0 ? 'days' : 'hours'
            ).asMilliseconds()
          : undefined
    }
    if (selectedQualification.value.operandType === 'customField') {
      if (
        selectedQualification.value.inputType === 'dependent' ||
        selectedQualification.value.customFieldType === 'dependent'
      ) {
        newData.leftOperandAdditionalParams = { dependentField: true }
      } else {
        newData.leftOperandAdditionalParams = { dependentField: false }
      }
    }
    newData.toValue = undefined
    formData.value = { ...formData.value, ...newData }
    isDescriptionDirty.value = false
  },
  { flush: 'sync' }
)

// 6. Operator changed — reset value, update description
watch(
  () => formData.value.operator,
  (operator, prevOperator) => {
    if (!isDescriptionDirty.value && props.useDescription) {
      let value = ''
      if (['number'].indexOf(inputType.value) >= 0) {
        value = convertValueForDescription(
          selectedQualification.value.inputType,
          formDataValue.value
        )
      }
      description.value = `${selectedQualification.value.label || ''} ${t(
        formData.value.operator || ''
      )} ${value}`
    }

    const unchangedInputTypes = ['boolean']
    if (unchangedInputTypes.indexOf(selectedQualification.value.inputType) === -1) {
      formDataValue.value =
        selectedQualification.value.min &&
        (['duration', 'estimatedTime'].indexOf(selectedQualification.value.inputType) >= 0 ||
          ['duration'].indexOf(inputType.value) >= 0)
          ? Moment.duration(
              selectedQualification.value.min,
              onlyDaysdurationOperators.indexOf(operator) >= 0 ? 'days' : 'hours'
            ).asMilliseconds()
          : undefined
    }
    if (['number'].indexOf(inputType.value) >= 0) {
      formDataValue.value = selectedQualification.value.min || 0
      if (betweenOperators.indexOf(operator) >= 0) {
        formData.value.toValue = selectedQualification.value.min || 0
      }
    }
    if (betweenOperators.indexOf(prevOperator) >= 0) {
      formData.value.toValue = undefined
    }
    // Operator change can flip the operand between a real value and a variable
    // (e.g. "equal" supports the "current user" variable while "in"/"not_in"
    // take real values). Sync formData.valueType here — synchronously, before
    // the emit — so the payload builds the correct operand type. The async
    // valueType watcher (#3) is too late: the stale value is emitted and
    // echoed back from the parent first.
    if (formData.value.valueType !== valueType.value) {
      formData.value = { ...formData.value, valueType: valueType.value }
    }
  },
  { flush: 'sync' }
)

// 7. Value changed — update description
watch(formDataValue, (newValue, prevValue) => {
  if (IsEqual(newValue, prevValue)) {
    return
  }

  if (!isDescriptionDirty.value && props.useDescription) {
    if (
      !selectedQualification.value.inputType ||
      [
        'dateTime',
        'date',
        'emailAsText',
        'number',
        'estimatedTime',
        'duration',
        'tags',
        'multiStringValue',
        'emails',
        'text',
        'boolean',
        'richtextarea',
        'description',
      ].indexOf(selectedQualification.value.inputType) >= 0 ||
      ['duration', 'text'].indexOf(inputType.value) >= 0
    ) {
      let descriptionText = ''
      let currentInputType = selectedQualification.value.inputType
      if (['multiStringValue'].indexOf(selectedQualification.value.inputType) >= 0) {
        currentInputType = inputType.value
      }
      const value = convertValueForDescription(currentInputType, newValue)
      if (['duration'].indexOf(inputType.value) >= 0) {
        descriptionText = `${selectedQualification.value.label || ''} ${t(
          formData.value.operator || ''
        )} ${descriptionValue.value || value}`
      } else {
        descriptionText = `${selectedQualification.value.label || ''} ${t(
          formData.value.operator || ''
        )} ${value || ''}`
      }
      description.value = descriptionText
      formData.value = { ...formData.value, description: descriptionText }
    }
  }

  if (
    valueType.value === 'long' &&
    (newValue !== Constants.CURRENT_DATE_VALUE || newValue !== Constants.CURRENT_DATE_TODAY) &&
    (newValue !== Constants.CURRENT_DATE_TIME_VALUE || newValue !== Constants.CURRENT_DATE_TIME)
  ) {
    formData.value = { ...formData.value, valueType: 'long' }
  }
})

// 8. toValue changed — update description
watch(
  () => formData.value.toValue,
  (newValue) => {
    if (!isDescriptionDirty.value && props.useDescription) {
      if (
        [
          'dateTime',
          'date',
          'number',
          'estimatedTime',
          'duration',
          'tags',
          'emails',
          'text',
          'boolean',
          'richtextarea',
        ].indexOf(selectedQualification.value.inputType) >= 0 ||
        inputType.value === 'duration'
      ) {
        const value =
          ['duration'].indexOf(inputType.value) >= 0
            ? descriptionToValue.value
            : convertValueForDescription(selectedQualification.value.inputType, newValue)
        const checkFormDataValue =
          ['number'].indexOf(inputType.value) >= 0
            ? formDataValue.value >= 0
            : !!formDataValue.value
        const descriptionText = `${selectedQualification.value.label} ${t(
          formData.value.operator || ''
        )} ${
          checkFormDataValue
            ? ['duration'].indexOf(inputType.value) >= 0
              ? descriptionValue.value
              : convertValueForDescription(
                  selectedQualification.value.inputType,
                  formDataValue.value
                )
            : ''
        } ${value ? '-' : ''} ${value || ''}`
        description.value = descriptionText
        formData.value = { ...formData.value, description: descriptionText }
      }
    }
  }
)

// 9. Description watcher — matches Vue 2 created() conditional $watch
if (props.useDescription) {
  watch(description, (newValue) => {
    emit('change', {
      ...formData.value,
      description: newValue,
    })
  })
}
</script>

<style lang="less">
@import './archived-qualification.less';

.qualification-input {
  border: 1px solid var(--border-color);
  .@{ant-prefix}-form-item {
    padding-bottom: 0 !important;
    margin-bottom: 0 !important;
  }
}
.top-alignment {
  top: 3px;
  right: 3px;
}
</style>
