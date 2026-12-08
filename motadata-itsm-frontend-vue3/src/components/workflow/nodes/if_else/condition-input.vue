<template>
  <div class="flex qualification-input !px-0">
    <div class="flex-1">
      <div
        class="wf-cond-box"
        :class="{
          'is-two-row': isBetweenOperator,
          'is-tall-value': isTallValue,
          'has-archived-field': isArchivedField,
        }"
      >
        <!-- Condition | Operator | Value (| To) joined into ONE continuous pill
             (Figma): cells sit flush and share a single hairline border; outer ends
             rounded 8px (see condition-input.less). For range (between) operators the
             row WRAPS — line 1 = Condition + Operator (each size 6), line 2 = the two
             values (each size 6); per-line rounding handled in the .less. -->
        <MRow
          :gutter="0"
          :class="[isBetweenOperator ? 'flex-wrap' : 'flex-no-wrap', 'items-stretch']"
        >
          <MCol
            :size="isBetweenOperator ? 6 : conditionSize"
            class="wf-cond-cell min-w-0"
            :class="{ 'archived-qualification': isArchivedField }"
          >
            <FlotoFormItem
              id="condition-picker"
              :model-value="formData.qualification"
              :rules="qualificationRules"
              hide-message
              class="flex-1"
              :wrapper-col="{ span: 12 }"
              :label="''"
              :validation-label="tc('condition')"
              :vid="`${guid}-condition`"
            >
              <slot
                name="qualification-picker"
                :value="formData"
                :options="qualificationOptions"
                :change="handleQualificationChange"
                :archived-label="isArchivedField ? archivedFieldLabel : ''"
                @select="clearValue"
              >
                <AssetQualificationDropdown
                  v-if="
                    (attrs['module-name'] === ASSET_CONST || attrs['module-name'] === CMDB_CONST) &&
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
                  :placeholder="qualificationPlaceholder || __t('select_condition')"
                  :options="qualificationOptions"
                  @select="clearValue"
                />
              </slot>
            </FlotoFormItem>
          </MCol>
          <!-- archived_field_info is served by the backend locale API -->
          <MCol v-if="isArchivedField" class="flex items-center flex-no-grow px-2" auto-size>
            <MTooltip>
              <template v-slot:trigger>
                <span class="archived-field-info inline-flex items-center" tabindex="0">
                  <MIcon name="info-circle" class="text-neutral-light" />
                </span>
              </template>
              {{ t('archived_field_info') }}
            </MTooltip>
          </MCol>
          <MCol
            v-if="(selectedQualification.operators || []).length"
            :size="isBetweenOperator ? 6 : operatorSize"
            class="wf-cond-cell min-w-0"
          >
            <FlotoFormItem
              id="operator-picker"
              :model-value="formData.operator"
              rules="required"
              hide-message
              :wrapper-col="{ span: 12 }"
              :label="''"
              :validation-label="t('operator')"
              :vid="`${guid}-operator`"
            >
              <FlotoDropdownPicker
                v-model="formData.operator"
                :disabled="disabled"
                as-input
                :placeholder="__t('select_operator')"
                :options="selectedQualification.operators"
              />
            </FlotoFormItem>
          </MCol>
          <MCol
            v-if="
              (selectedQualification.operators || []).length &&
              unaryOperators.indexOf(formData.operator) === -1
            "
            :size="isBetweenOperator ? 6 : valueSize"
            class="wf-cond-cell min-w-0"
          >
            <FlotoFormItem
              :model-value="formDataValue"
              :rules="valueRules"
              hide-message
              :wrapper-col="{ span: 12 }"
              :label="''"
              :validation-label="t('value')"
              :vid="`${guid}-value`"
            >
              <template
                v-if="
                  [
                    'request_merged_to',
                    'request_related_to',
                    'request.id',
                    'problem.id',
                    'change.id',
                    'release.id',
                  ].indexOf(formData.qualification) >= 0
                "
              >
                <ReferenceFieldSelector
                  v-model="formDataValue"
                  :placeholder="tc('select')"
                  :input-type="selectedQualification.inputType"
                  :value-type="selectedQualification.valueType"
                  is-related-field
                  :drawer-title="t('select_attribute')"
                  :is-array="isMultipleValue"
                  is-condition
                  @add-array-reference="handleAddArrayReference"
                  @description="handleCustomDescription"
                />
              </template>
              <template v-else>
                <FlotoDropdownPicker
                  v-if="fieldValueOperators.indexOf(formData.operator) >= 0"
                  id="field-value-input"
                  v-model="formDataValue"
                  as-input
                  searchable
                  :options="fieldDetailsOptions"
                  @selected="itemSelected"
                />
                <SelectorCombo
                  v-else
                  :key="`from-value-${formData.qualification}`"
                  id="from-value-input"
                  ref="selectorComboRef"
                  v-model="formDataValue"
                  :hidden-types="hideExpression ? ['expression'] : []"
                  :value-origin-type="formData.valueOriginType"
                  :disabled="disabled"
                  class="w-full"
                  @update:value-origin-type="setOriginType('valueOriginType', $event)"
                >
                  <template v-slot:direct>
                    <!-- Only `boolean` (an MSwitch) still needs this wrapper. The tag
                         types render FlotoTagsInput, which brings its own box —
                         .tag-input-container would add a second one in the stacked
                         layout, and pin a 30px flex row around the chips. -->
                    <div
                      class="flex-grow"
                      :class="{
                        'tag-input-container': selectedQualification.inputType === 'boolean',
                      }"
                    >
                      <FlotoValueInput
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
                        @selected="
                          (opt) => {
                            displayValueText = Array.isArray(opt)
                              ? opt.map((v) => v?.text || v?.name || v?.label).join(', ')
                              : opt?.text || opt?.name || opt?.label || undefined
                            itemSelected(opt)
                          }
                        "
                        @descriptionValue="handleDescriptionValueChange"
                        @timeUnit="handleDaytimeUnitChange"
                        @error="onTagError"
                      />
                    </div>
                  </template>
                  <template v-slot:reference>
                    <ReferenceFieldSelector
                      v-model="formDataValue"
                      :placeholder="tc('select')"
                      :input-type="inputType"
                      :value-type="valueType"
                      :field="selectedQualification"
                      is-condition
                      :drawer-title="t('select_attribute')"
                      :is-array="isMultipleValue"
                      @add-array-reference="handleAddArrayReference"
                      @description="handleCustomDescription"
                    />
                  </template>
                  <template v-slot:expression>
                    <ExpressionBuilder
                      v-model="formDataValue"
                      :placeholder="tc('value')"
                      :is-array="isMultipleValue"
                      @update:model-value="itemSelected"
                      @add-array-reference="handleAddArrayReference"
                    />
                  </template>
                </SelectorCombo>
              </template>
            </FlotoFormItem>
          </MCol>
          <MCol v-if="isBetweenOperator" :size="6" class="wf-cond-cell min-w-0">
            <FlotoFormItem
              :model-value="formDataToValue"
              :rules="toValueRules"
              hide-message
              :wrapper-col="{ span: 12 }"
              :label="''"
              :validation-label="t('to')"
              :vid="`${guid}-to`"
            >
              <SelectorCombo
                id="to-input"
                ref="selectorComboToRef"
                v-model="formDataToValue"
                :hidden-types="hideExpression ? ['expression'] : []"
                :value-origin-type="formData.toValueOriginType"
                :disabled="disabled"
                class="w-full"
                @update:value-origin-type="setOriginType('toValueOriginType', $event)"
              >
                <template v-slot:direct>
                  <div class="flex-grow">
                    <FlotoValueInput
                      v-model="formDataToValue"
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
                  </div>
                </template>
                <template v-slot:reference>
                  <ReferenceFieldSelector
                    v-model="formDataToValue"
                    :placeholder="tc('select')"
                    :input-type="inputType"
                    :value-type="valueType"
                    :field="selectedQualification"
                    :drawer-title="t('select_attribute')"
                    :is-array="isMultipleValue"
                    is-condition
                    @add-array-reference="handleAddArrayReference"
                    @description="handleToValueCustomDescription"
                  />
                </template>
                <template v-slot:expression>
                  <ExpressionBuilder
                    v-model="formDataToValue"
                    :placeholder="tc('value')"
                    :is-array="isMultipleValue"
                    @update:model-value="toValueItemSelected"
                    @add-array-reference="handleAddArrayReference"
                  />
                </template>
              </SelectorCombo>
            </FlotoFormItem>
          </MCol>
        </MRow>
      </div>

      <!-- One COMMON validation message per condition box: when any required field
           (condition / operator / value) is empty, show a single merged sentence
           naming the missing fields — instead of a separate message per field. The
           per-field inline messages are hidden (hide-message on each FlotoFormItem).
           Non-required errors (min/max range) still surface via requiredMessage's
           fallback to the first active error. -->
      <p v-if="commonValidationMessage" class="wf-cond-error">
        {{ commonValidationMessage }}
      </p>
      <p v-else-if="tagError" class="wf-cond-error">{{ tagError }}</p>
      <!-- For the workflopw only need to add in input container, as managing inputs differently in workflow -->
      <p v-else-if="isTagValue && !disabled" class="wf-cond-hint">
        {{ t('press_enter_or_return_to_add') }}
      </p>
    </div>
    <!-- <MRow
      v-if="!disabled"
      :gutter="16"
      class="justify-end relative"
      :style="showLabels ? { top: '25px', marginTop: '-25px' } : {}"
    >
      <MCol class="flex-no-grow" auto-size>
        <slot name="actions" />
        <MTooltip placement="bottomRight">
          <template v-slot:trigger>
            <MButton variant="transparent" class="small-icon-button ml-2" @click="emit('remove')">
              <MIcon id="remove-condition-icon" name="times" size="lg" />
            </MButton>
          </template>
          {{ t('remove_condition') }}
        </MTooltip>
      </MCol>
    </MRow> -->
  </div>
</template>

<script setup>
import {
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  nextTick,
  inject,
  useAttrs,
  defineAsyncComponent,
} from 'vue'
import { inferValueOriginType as inferOriginType } from '../../helpers/value-origin'
import { useFormErrors } from 'vee-validate'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { convertValueForDescription } from '@utils/value'
import { isMissingCustomField } from '@utils/archived-selection'
import { useArchivedField } from '@components/qualification/use-archived-field'
import Moment from 'moment'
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
import IsEqual from 'lodash/isEqual'
import ReferenceFieldSelector from '../reference-field-selector.vue'
import SelectorCombo from '../selector-combo.vue'
import {
  formatReferenceForDescription as formatRefHelper,
  convertExpressionToDisplay as convExprHelper,
} from '../helpers/description-format'

const ExpressionBuilder = defineAsyncComponent(
  () => import('../expression-builder/expressionBuilder.vue')
)

defineOptions({ name: 'ConditionInput' })

const { t, tc, __t } = useI18n()
const canvasContext = inject('canvasContext')
const liveAttrs = useAttrs()
const { style, class: _, ...attrs } = liveAttrs

// Constants for asset/cmdb checks
const ASSET_CONST = constants.ASSET || 'asset'
const CMDB_CONST = constants.CMDB || 'cmdb'

const props = defineProps({
  modelValue: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  qualificationOptions: { type: Array, required: true },
  useDescription: { type: Boolean, required: true },
  showLabels: { type: Boolean, required: true },
  conditionSize: { type: Number, required: true },
  operatorSize: { type: Number, required: true },
  valueSize: { type: Number, required: true },
  assetQualificationPickerWithFilter: { type: Boolean, default: false },
  allowFilterWithAutomationStatuses: { type: Boolean, default: false },
  // Only for naming a deleted catalog item field; kept out of `attrs` so value inputs don't get it.
  catalogItemId: { type: [Number, String], default: undefined },
})

const emit = defineEmits(['update:modelValue', 'remove', 'validation-message'])

const guid = generateId()

// A reference value may be array-wrapped (a single reference under a multi-value
// operator, e.g. ["$.ReferenceValueRest.{{...}}"]). Returns the inner reference
// token string for description display, or null when the value is not a reference.
function asReferenceString(val) {
  const probe = Array.isArray(val) ? val[0] : val
  return typeof probe === 'string' && probe.indexOf('$.') >= 0 ? probe : null
}

const internalFormData = reactive({
  ...props.modelValue,
  valueOriginType: inferOriginType(props.modelValue.value, props.modelValue.valueOriginType),
  toValueOriginType: inferOriginType(props.modelValue.toValue, props.modelValue.toValueOriginType),
})

const isDescriptionDirty = ref(false)
const description = ref(props.modelValue.description)
const descriptionValue = ref(undefined)
const descriptionToValue = ref(undefined)
const displayValueText = ref(undefined)
const customReferenceDescription = ref(null)
const customToValueDescription = ref(null)

const tagError = ref('')
function onTagError(msg) {
  tagError.value = msg || ''
}

// itemSelected's @selected handler can re-fire for the same value (e.g. on blur)
// without the value actually changing — tracked so a stale toValue isn't wiped
// out from under a between-operator condition that's already fully filled in.
const lastSelectedFromValue = ref(props.modelValue.value)

const formData = computed({
  get() {
    return internalFormData
  },
  set(value) {
    Object.assign(internalFormData, value)
    emit('update:modelValue', { ...value })
  },
})

function setOriginType(key, val) {
  internalFormData[key] = val
  emit('update:modelValue', { ...internalFormData })
}

// Range operators (between / not-between) take TWO values — the row wraps to a
// second line for them (Condition + Operator on line 1, both values on line 2).
const isBetweenOperator = computed(() => betweenOperators.indexOf(formData.value.operator) >= 0)

const formDataValue = computed({
  get() {
    return formData.value.value
  },
  set(value) {
    Object.assign(internalFormData, { ...internalFormData, value })
    emit('update:modelValue', { ...internalFormData })
  },
})

// Must stay a computed with an emitting setter: `v-model="formData.toValue"` would only
// mutate internalFormData, so the parent never learns the range's end value and it is lost
// on remount (reopening the node).
const formDataToValue = computed({
  get() {
    return formData.value.toValue
  },
  set(toValue) {
    Object.assign(internalFormData, { ...internalFormData, toValue })
    emit('update:modelValue', { ...internalFormData })
  },
})

const hideExpression = computed(() => {
  const validValueTypes = ['string', 'integer', 'listString', 'listInteger']
  const allowedInputTypes = [
    'description',
    'datetime',
    'dateTime',
    'date',
    'notifyBeforeHours',
    'number',
    'duration',
    'richtextarea',
  ]

  const vType = valueType.value
  const iType = inputType.value

  if (!vType && !iType) return true

  const isValueTypeValid = validValueTypes.includes(vType)
  const isInputTypeAllowed = allowedInputTypes.includes(iType)

  if (vType === 'long' && iType === 'dateTime') {
    return false
  }

  return !(isValueTypeValid || isInputTypeAllowed)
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
      case tc('months', 2):
        maxLimitValue = 12 * 30 * 24 * 60
        maxLimitTextValue = t('number_with_unit', { number: 12, unit: tc('months', 12) })
        break
      case 'Days':
      case tc('days', 2):
        maxLimitValue = (attrs['max-days'] || 365) * 24 * 60
        maxLimitTextValue = t('number_with_unit', {
          number: attrs['max-days'],
          unit: tc('days', attrs['max-days']),
        })
        break
      case 'Hours':
      case tc('hours', 2):
        maxLimitValue = 720 * 60
        maxLimitTextValue = t('number_with_unit', { number: 720, unit: tc('hours', 720) })
        break
      case 'Minutes':
      case tc('minutes', 2):
        maxLimitValue = 43200
        maxLimitTextValue = t('number_with_unit', { number: 43200, unit: tc('minutes', 43200) })
        break
      default:
        break
    }
  } else {
    maxLimitValue = (selectedQualification.value.max || 0) * 60
    maxLimitTextValue = t('number_with_unit', {
      number: selectedQualification.value.max,
      unit: tc('hours', selectedQualification.value.max),
    })
  }

  return {
    maxLimit: maxLimitValue,
    maxLimitText: maxLimitTextValue,
  }
})

const inputType = computed(() => {
  if (durationOperators.indexOf(internalFormData.operator) >= 0) {
    return 'duration'
  }
  if (
    selectedQualification.value.variableOptions &&
    Object.keys(selectedQualification.value.variableOptions).indexOf(internalFormData.operator) >= 0
  ) {
    if (['date', 'dateTime'].indexOf(selectedQualification.value.inputType) >= 0) {
      return `${selectedQualification.value.inputType}Variable`
    }
    return 'dropdown'
  }
  if (selectedQualification.value.inputType === 'richtextarea') {
    return 'text'
  }
  if (internalFormData.operator === availableOperators.contains) {
    return 'text'
  }
  if (((selectedQualification.value || {}).value || []).indexOf('swCategoryId') >= 0) {
    return 'swCategory'
  }
  if (
    (selectedQualification.value || {}).inputType === 'dateTime' &&
    internalFormData.operator === 'equal'
  ) {
    return 'date'
  }
  return selectedQualification.value.inputType
})

const valueType = computed(() => {
  if (!selectedQualification.value) {
    return undefined
  }
  if (
    selectedQualification.value.variableOptions &&
    (Object.keys(selectedQualification.value.variableOptions || {}) || []).indexOf(
      internalFormData.operator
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

const matchedOption = computed(() =>
  props.qualificationOptions.find((o) => o.value === internalFormData.qualification)
)

const selectedQualification = computed(() =>
  matchedOption.value && !matchedOption.value.isArchivedField ? matchedOption.value : {}
)

// A deleted field is never offered, so one seen here only stopped applying (e.g. type changed).
const offeredQualifications = new Set()
watch(
  matchedOption,
  (option) => {
    if (option && !option.isArchivedField) offeredQualifications.add(option.value)
  },
  { immediate: true }
)

// Wait Until stores a node reference, so its flagged option carries the field id, module and item.
const {
  isArchivedField,
  archivedFieldLabel,
  qualificationRules,
  archivedPlaceholder: qualificationPlaceholder,
} = useArchivedField({
  condition: () => internalFormData,
  options: () => props.qualificationOptions,
  fieldId: () => matchedOption.value?.fieldId || internalFormData.qualification,
  module: () => matchedOption.value?.lookupModule || liveAttrs['module-name'],
  parentId: () => matchedOption.value?.catalogItemId || props.catalogItemId,
  disabled: () => props.disabled,
})

// Wide / tall value inputs (rich text, and multi-entry tag/email pickers) read
// poorly squeezed in the third cell inline — stack them full-width below it.
const isTallValue = computed(
  () =>
    (internalFormData.valueOriginType || 'direct') === 'direct' &&
    [
      'richtextarea',
      'richtext',
      'bigtext',
      'html',
      'tags',
      'multiStringValue',
      'emails',
      'ccemail',
    ].includes(selectedQualification.value?.inputType)
)

const isTagValue = computed(
  () =>
    (internalFormData.valueOriginType || 'direct') === 'direct' &&
    ['tags', 'multiStringValue', 'emails', 'ccemail'].includes(
      selectedQualification.value?.inputType
    )
)

const isMultipleValue = computed(() => {
  return (
    [
      'in',
      'not_in',
      'all_members_exist',
      'any_member_or_all_members_exist',
      'no_members_exist',
      'not_any_members_exist',
    ].indexOf(internalFormData.operator) >= 0
  )
})

const additionalOption = computed(() => {
  let option = []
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
    ].indexOf(selectedQualification.value.inputType) >= 0 &&
    !((selectedQualification.value.variableOptions || {})[internalFormData.operator] || []).length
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

  if (
    internalFormData.valueOriginType === 'expression' ||
    internalFormData.valueOriginType === 'reference'
  ) {
    return rules
  }

  if (
    [
      'request_merged_to',
      'request_related_to',
      'request.id',
      'problem.id',
      'change.id',
      'release.id',
    ].indexOf(internalFormData.qualification) >= 0
  ) {
    return rules
  }
  if (selectedQualification.value.inputType === 'email') {
    rules.email = true
  }
  if (['date', 'dateTime'].indexOf(selectedQualification.value.inputType) >= 0) {
    rules.nonzero = true
    if (internalFormData.toValue) {
      if (inputType.value === 'duration') {
        rules.max_timestamp = [
          Moment.duration(internalFormData.toValue, 'milliseconds').asMinutes(),
          descriptionToValue.value,
        ]
      } else {
        rules.max_date = internalFormData.toValue
      }
    }
  }
  if (['number'].indexOf(selectedQualification.value.inputType) >= 0) {
    rules.min_value = selectedQualification.value.min
    rules.max_value = selectedQualification.value.max
    rules.nonzero = false
  }
  if (['number'].indexOf(selectedQualification.value.inputType) >= 0 && internalFormData.toValue) {
    rules.max_value = internalFormData.toValue
  }
  if (['duration', 'estimatedTime'].indexOf(selectedQualification.value.inputType) >= 0) {
    if (betweenOperators.indexOf(internalFormData.operator) === -1) {
      if (selectedQualification.value.max) {
        rules.max_timestamp = [maxLimitDetails.value.maxLimit, maxLimitDetails.value.maxLimitText]
      }
      if (selectedQualification.value.min) {
        rules.min_timestamp = selectedQualification.value.min
        rules.nonzero = true
      }
    }
  }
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
    internalFormData.toValueOriginType === 'expression' ||
    internalFormData.toValueOriginType === 'reference'
  ) {
    return rules
  }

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
  const iType = selectedQualification.value.inputType
  const attrsCopy = {
    ...attrs,
    label: selectedQualification.value.label,
    unit: selectedQualification.value.unit,
  }

  if (selectedQualification.value.nodeModuleName) {
    attrsCopy['module-name'] = selectedQualification.value.nodeModuleName
  }
  if (selectedQualification.value.nodeSubModuleName) {
    attrsCopy['sub-module-name'] = selectedQualification.value.nodeSubModuleName
  }

  if (['date', 'dateTime'].indexOf(iType) >= 0 && internalFormData.toValue) {
    attrsCopy['max-date'] = internalFormData.toValue
    if (iType === 'date') {
      attrsCopy['show-time'] = false
    }
  }
  if (['number'].indexOf(iType) >= 0 && internalFormData.toValue) {
    attrsCopy.max = internalFormData.toValue
  }
  if (
    props.allowFilterWithAutomationStatuses &&
    (iType === 'taskStatus' ||
      (iType === 'status' &&
        (selectedQualification.value.nodeModuleName || attrs['module-name']) === constants.TASK))
  ) {
    attrsCopy.allowedAutomationStatuses = ['not started']
  }

  // `is-workflow-module` makes FlotoValueInput render a full RICH-TEXT editor for a
  // `description` value. That's right for actions (authoring a description) but NOT
  // for a CONDITION, where you just match text — so gate it off for description here
  // (falls through to a plain text input). Other types (e.g. datetime show-time) keep
  // the workflow-module behaviour.
  if (iType !== 'description') {
    attrsCopy['is-workflow-module'] = true
  }

  // Workflow opts in to the inline chip-box tags input; other modules keep the old
  // "+"-button picker (see tagsComponent in _base-value-input.vue). Unconditional —
  // unlike is-workflow-module above, this only affects the tag input types.
  attrsCopy['use-new-tags-input'] = true

  if (!inputType.value) {
    attrsCopy.placeholder = t('select')
  }
  return attrsCopy
})

const toValueAttrs = computed(() => {
  const attrsCopy = {
    ...attrs,
    label: selectedQualification.value.label,
    unit: selectedQualification.value.unit,
  }

  if (selectedQualification.value.nodeModuleName) {
    attrsCopy['module-name'] = selectedQualification.value.nodeModuleName
  }
  if (selectedQualification.value.nodeSubModuleName) {
    attrsCopy['sub-module-name'] = selectedQualification.value.nodeSubModuleName
  }

  if (
    ['date', 'dateTime'].indexOf(selectedQualification.value.inputType) >= 0 &&
    formDataValue.value
  ) {
    attrsCopy['min-date'] = formDataValue.value
    if (selectedQualification.value.inputType === 'date') {
      attrsCopy['show-time'] = false
    }
  }
  if (['number'].indexOf(selectedQualification.value.inputType) >= 0 && formDataValue.value) {
    attrsCopy.min = formDataValue.value
  }

  if (!inputType.value) {
    attrsCopy.placeholder = t('select')
  }
  return attrsCopy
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

// ── Combined validation message for THIS condition box ────────────────────────────
// All vee-validate errors for the enclosing form, keyed by field name (= each
// FlotoFormItem's vid). We only look at THIS condition's fields (vids prefixed with
// `${guid}-`).
const formErrors = useFormErrors()

const conditionFieldErrors = computed(() => {
  const prefix = `${guid}-`
  return Object.entries(formErrors.value || {})
    .filter(([name, msg]) => name.startsWith(prefix) && msg)
    .map(([name, msg]) => ({ key: name.slice(prefix.length), msg }))
})

// Show ONE common message per box:
//  • If any REQUIRED field (condition / operator / value / to) has a fired "required"
//    error, merge the missing field names into a single sentence, e.g.
//    "Condition and Operator are required."
//  • Otherwise (min / max / email / range errors) fall back to the first such message.
const commonValidationMessage = computed(() => {
  const errors = conditionFieldErrors.value
  if (!errors.length) return ''

  const labelFor = {
    condition: tc('condition'),
    operator: t('operator'),
    value: t('value'),
    to: t('to'),
  }
  // "required" fields that have actually fired their required error.
  const missing = errors
    .filter((e) => /required/i.test(e.msg))
    .map((e) => labelFor[e.key])
    .filter(Boolean)

  if (missing.length) {
    // Join with the localized "and": "A", "A and B", "A, B and C".
    let fields
    if (missing.length === 1) {
      fields = missing[0]
    } else {
      fields = `${missing.slice(0, -1).join(', ')} ${t('and')} ${missing[missing.length - 1]}`
    }
    // Reuse the app's own required-message template (i18n-safe) with the merged field
    // list as the {field} param — one common sentence for all missing required fields.
    return t('veevalidaion_messages.required', { field: fields })
  }

  // No mergeable required errors — surface the first NON-required validation error
  // (min_value / max_value / email / range …) at the same common spot. Explicitly
  // skip any remaining "required"-typed message so a min/max error is never shadowed
  // by a raw required message from a field not in `labelFor`.
  const nonRequired = errors.find((e) => !/required/i.test(e.msg))
  return (nonRequired || errors[0]).msg
})

// On-demand picker data loading: fetch store data when inputType changes
watch(
  () => selectedQualification.value?.inputType,
  (newInputType) => {
    if (newInputType && canvasContext?.ensurePickerData) {
      const moduleName = selectedQualification.value?.nodeModuleName || attrs['module-name']
      canvasContext.ensurePickerData([newInputType], moduleName)
    }
  },
  { immediate: true }
)

// Watchers

watch(valueType, (newValue, prevValue) => {
  // an archived row has no option to derive from, so keep the saved valueType
  if (newValue !== prevValue && !isArchivedField.value) {
    Object.assign(internalFormData, { ...internalFormData, valueType: newValue })
    emit('update:modelValue', { ...internalFormData })
  }
})

watch(
  () => props.qualificationOptions,
  (newValue, prevValue) => {
    if (
      newValue !== prevValue &&
      newValue.length > 0 &&
      internalFormData.qualification &&
      !newValue.find((v) => v.value === internalFormData.qualification) &&
      (offeredQualifications.has(internalFormData.qualification) ||
        !isMissingCustomField(internalFormData, newValue))
    ) {
      Object.assign(internalFormData, {
        ...internalFormData,
        qualification: undefined,
        operator: undefined,
        value: undefined,
      })
      emit('update:modelValue', { ...internalFormData })
    }
  },
  { immediate: true }
)

watch(
  () => internalFormData.qualification,
  () => {
    nextTick(() => {
      if (props.useDescription) {
        description.value = `${selectedQualification.value.label}`
      }
      const newData = {
        valueType: valueType.value,
        operandType: selectedQualification.value.operandType,
      }
      if (selectedQualification.value.operators && selectedQualification.value.operators.length) {
        newData.operator = (selectedQualification.value.operators[0] || {}).key
      }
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
      // Changing the attribute resets the value AND its origin back to Direct — a
      // Reference/Expression picked for the previous attribute doesn't carry over.
      newData.valueOriginType = 'direct'
      newData.toValueOriginType = 'direct'
      Object.assign(internalFormData, { ...internalFormData, ...newData })
      emit('update:modelValue', { ...internalFormData })
      isDescriptionDirty.value = false
    })
  }
)

watch(
  () => internalFormData.operator,
  (operator, prevOperator) => {
    if (!isDescriptionDirty.value && props.useDescription) {
      let value = ''
      if (['number'].indexOf(inputType.value) >= 0) {
        value = convertValueForDescription(
          selectedQualification.value.inputType,
          formDataValue.value
        )
      }
      description.value = t('qualification_operator_value', {
        label: selectedQualification.value.label,
        operator: t(internalFormData.operator || ''),
        value,
      })
    }
    const unchangedInputTypes = ['boolean']
    if (unchangedInputTypes.indexOf(selectedQualification.value.inputType) === -1) {
      const newValue =
        selectedQualification.value.min &&
        (['duration', 'estimatedTime'].indexOf(selectedQualification.value.inputType) >= 0 ||
          ['duration'].indexOf(inputType.value) >= 0)
          ? Moment.duration(
              selectedQualification.value.min,
              onlyDaysdurationOperators.indexOf(operator) >= 0 ? 'days' : 'hours'
            ).asMilliseconds()
          : undefined
      Object.assign(internalFormData, { ...internalFormData, value: newValue })
      emit('update:modelValue', { ...internalFormData })
    }
    if (['number'].indexOf(inputType.value) >= 0) {
      const val = selectedQualification.value.min || 0
      Object.assign(internalFormData, { ...internalFormData, value: val })
      if (betweenOperators.indexOf(operator) >= 0) {
        Object.assign(internalFormData, {
          ...internalFormData,
          toValue: selectedQualification.value.min || 0,
        })
      }
      emit('update:modelValue', { ...internalFormData })
    }
    if (betweenOperators.indexOf(prevOperator) >= 0) {
      Object.assign(internalFormData, { ...internalFormData, toValue: undefined })
      emit('update:modelValue', { ...internalFormData })
    }
  }
)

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
      let descStr = ''
      let currentInputType = selectedQualification.value.inputType
      if (['multiStringValue'].indexOf(selectedQualification.value.inputType) >= 0) {
        currentInputType = inputType.value
      }
      let value
      if (internalFormData.valueOriginType === 'direct' && displayValueText.value) {
        value = displayValueText.value
      } else if (typeof newValue === 'object' && newValue !== null && newValue.expression) {
        const display = convertExpressionToDisplay(newValue.expression)
        value = display ? `Expression (${display})` : tc('expression')
      } else if (asReferenceString(newValue)) {
        value = formatReferenceForDescription(asReferenceString(newValue))
      } else {
        // A duration operator on a date attribute keeps inputType 'dateTime', which would
        // run the millisecond duration through the DATE formatter and print an epoch date.
        // The effective type is what recomputeDescription() already uses.
        value = convertValueForDescription(
          ['duration'].indexOf(inputType.value) >= 0 ? inputType.value : currentInputType,
          newValue
        )
      }

      if (['duration'].indexOf(inputType.value) >= 0) {
        descStr = t('qualification_operator_value', {
          label: selectedQualification.value.label,
          operator: t(internalFormData.operator || ''),
          value,
        })
      } else {
        descStr = t('qualification_operator_value', {
          label: selectedQualification.value.label,
          operator: t(internalFormData.operator || ''),
          value: value || '',
        })
      }
      description.value = descStr
      Object.assign(internalFormData, { ...internalFormData, description: descStr })
      emit('update:modelValue', { ...internalFormData })
    }
  }
  if (
    valueType.value === 'long' &&
    newValue !== constants.CURRENT_DATE_VALUE &&
    newValue !== constants.CURRENT_DATE_TODAY &&
    newValue !== constants.CURRENT_DATE_TIME_VALUE &&
    newValue !== constants.CURRENT_DATE_TIME
  ) {
    Object.assign(internalFormData, { ...internalFormData, valueType: 'long' })
    emit('update:modelValue', { ...internalFormData })
  }
})

watch(
  () => internalFormData.toValue,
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
          ['number'].indexOf(inputType.value) >= 0 ? formDataValue.value >= 0 : formDataValue.value
        const fromVal = checkFormDataValue
          ? ['duration'].indexOf(inputType.value) >= 0
            ? descriptionValue.value
            : convertValueForDescription(selectedQualification.value.inputType, formDataValue.value)
          : ''
        const separator = value ? '-' : ''
        const toVal = value || ''
        const descStr = t('qualification_operator_range', {
          label: selectedQualification.value.label,
          operator: t(internalFormData.operator || ''),
          from: fromVal,
          separator,
          to: toVal,
        })
        description.value = descStr
        Object.assign(internalFormData, { ...internalFormData, description: descStr })
        emit('update:modelValue', { ...internalFormData })
      }
    }
  }
)

// Watch description changes
watch(description, (newValue) => {
  if (props.useDescription) {
    Object.assign(internalFormData, { ...internalFormData, description: newValue })
    emit('update:modelValue', { ...internalFormData })
  }
})

onMounted(() => {
  if (props.useDescription) {
    nextTick(() => {
      if (!description.value) {
        recomputeDescription()
      }
    })
  }
})

function handleAddArrayReference(value) {
  Object.assign(internalFormData, { ...internalFormData, isArrayReference: value })
  emit('update:modelValue', { ...internalFormData })
}

function formatReferenceForDescription(referenceValue) {
  if (customReferenceDescription.value) {
    return t('reference_with_path', { path: customReferenceDescription.value })
  }
  const allNodes = (canvasContext && canvasContext.allNodes) || []
  return formatRefHelper(referenceValue, {
    allNodes,
    label: tc('reference'),
  })
}

function convertExpressionToDisplay(expression) {
  const allNodes = (canvasContext && canvasContext.allNodes) || []
  return convExprHelper(expression, { allNodes })
}

function handleCustomDescription(customDesc) {
  customReferenceDescription.value = customDesc
  if (props.useDescription && !isDescriptionDirty.value) {
    nextTick(() => {
      recomputeDescription()
    })
  }
}

function handleToValueCustomDescription(customDesc) {
  customToValueDescription.value = customDesc
  if (props.useDescription && !isDescriptionDirty.value) {
    nextTick(() => {
      recomputeDescription()
    })
  }
}

function recomputeDescription() {
  if (!props.useDescription) return
  const label = (selectedQualification.value || {}).label || ''
  const op = internalFormData.operator || ''
  const opText = op ? t(op) : ''

  if (!label) return

  let descStr = label
  if (unaryOperators.indexOf(op) >= 0) {
    descStr = `${label} ${opText}`
  } else if (betweenOperators.indexOf(op) >= 0) {
    let leftVal
    if (
      typeof formDataValue.value === 'string' &&
      formDataValue.value.includes('$.') &&
      customReferenceDescription.value
    ) {
      leftVal = t('reference_with_path', { path: customReferenceDescription.value })
    } else {
      leftVal = convertValueForDescription(inputType.value, formDataValue.value)
    }

    let rightVal
    if (
      typeof internalFormData.toValue === 'string' &&
      internalFormData.toValue.includes('$.') &&
      customToValueDescription.value
    ) {
      rightVal = t('reference_with_path', { path: customToValueDescription.value })
    } else {
      rightVal = convertValueForDescription(
        selectedQualification.value.inputType,
        internalFormData.toValue
      )
    }

    descStr = `${label} ${opText} ${leftVal || ''} ${rightVal ? '-' : ''} ${rightVal || ''}`
  } else if (op) {
    let formatted
    if (
      typeof formDataValue.value === 'object' &&
      formDataValue.value !== null &&
      formDataValue.value.expression
    ) {
      const display = convertExpressionToDisplay(formDataValue.value.expression)
      formatted = display ? `Expression (${display})` : tc('expression')
    } else if (asReferenceString(formDataValue.value)) {
      if (customReferenceDescription.value) {
        formatted = t('reference_with_path', { path: customReferenceDescription.value })
      } else {
        formatted = formatReferenceForDescription(asReferenceString(formDataValue.value))
      }
    } else {
      formatted = convertValueForDescription(
        selectedQualification.value.inputType || inputType.value,
        formDataValue.value
      )
      if (internalFormData.valueOriginType === 'direct' && displayValueText.value) {
        formatted = displayValueText.value
      }
    }
    descStr = `${label} ${opText} ${formatted || ''}`
  }

  description.value = descStr
  Object.assign(internalFormData, { ...internalFormData, description: descStr })
  emit('update:modelValue', { ...internalFormData })
}

function handleDaytimeUnitChange(unit) {
  // Cross-component sync for time unit - not directly accessible in Vue 3 without refs
}

function handleToDaytimeUnitChange(unit) {
  // Cross-component sync for time unit
}

function handleQualificationChange(change) {
  Object.assign(internalFormData, { ...internalFormData, ...change })
  emit('update:modelValue', { ...internalFormData })
}

function handleDescriptionValueChange(value) {
  descriptionValue.value = value
}

function handleToDescriptionValueChange(value) {
  descriptionToValue.value = value
}

function itemSelected(valueOption) {
  if (!valueOption || isDescriptionDirty.value || !props.useDescription) {
    return
  }
  try {
    let text = ''
    if (Array.isArray(valueOption)) {
      text = valueOption.map((v) => (v || {}).text || (v || {}).name || (v || {}).label).join(', ')
    } else {
      if (typeof valueOption === 'object' && valueOption !== null && valueOption.expression) {
        const display = convertExpressionToDisplay(valueOption.expression)
        text = display ? `Expression (${display})` : tc('expression')
      } else if (typeof valueOption === 'string' && valueOption.includes('$.')) {
        text = formatReferenceForDescription(valueOption)
      } else {
        text = valueOption.text || valueOption.name || valueOption.label || String(valueOption)
      }
    }

    const descStr = t('qualification_operator_value', {
      label: selectedQualification.value.label,
      operator: t(internalFormData.operator),
      value: text,
    })
    description.value = descStr
  } catch (e) {
    const descStr = t('qualification_operator_value', {
      label: selectedQualification.value.label,
      operator: t(internalFormData.operator),
      value: '',
    })
    description.value = descStr
  }

  Object.assign(internalFormData, { ...internalFormData, description: description.value })
  emit('update:modelValue', { ...internalFormData })
  if (
    betweenOperators.indexOf(internalFormData.operator) >= 0 &&
    internalFormData.toValue &&
    !IsEqual(valueOption, lastSelectedFromValue.value)
  ) {
    Object.assign(internalFormData, { ...internalFormData, toValue: undefined })
    emit('update:modelValue', { ...internalFormData })
  }
  lastSelectedFromValue.value = valueOption
}

function toValueItemSelected(valueOption) {
  if (!valueOption || isDescriptionDirty.value || !props.useDescription) {
    return
  }
  let text = ''
  if (Array.isArray(valueOption)) {
    text = valueOption.map((v) => v.text || v.name || v.label).join(', ')
  } else {
    if (typeof valueOption === 'object' && valueOption?.expression) {
      const display = convertExpressionToDisplay(valueOption.expression)
      text = display ? `Expression (${display})` : tc('expression')
    } else if (typeof valueOption === 'string' && valueOption.includes('$.')) {
      text = formatReferenceForDescription(valueOption)
    } else {
      text = convertValueForDescription(
        selectedQualification.value.inputType || inputType.value,
        valueOption
      )
      if (typeof text === 'object') {
        text = valueOption.text || valueOption.name || valueOption.label
      }
    }
  }
  const toText = t('to')
  const r = new RegExp(`(${toText}.*)`, 'i')
  if (description.value.match(r)) {
    description.value = description.value.replace(r, `${toText} ${text}`)
  } else {
    description.value = t('description_to_value', {
      description: description.value,
      value: text,
    })
  }
}

function clearValue() {
  Object.assign(internalFormData, {
    ...internalFormData,
    operator: undefined,
    value: undefined,
    valueOriginType: 'direct',
    toValueOriginType: 'direct',
  })
  emit('update:modelValue', { ...internalFormData })
}
</script>

<style lang="less" src="./condition-input.less"></style>
