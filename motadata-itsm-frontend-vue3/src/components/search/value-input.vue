<template>
  <MRow
    class="h-100 ignore-mousetrap min-w-0"
    :class="{ 'overflow-hidden': !isDateField }"
    v-bind="advancedValueInput ? { gutter: 0 } : {}"
  >
    <!-- dummy input for focus on mount -->
    <!-- <input ref="dummyInputRef" style="width: 0; border: none" /> -->
    <MCol class="flex flex-col h-100 min-w-0">
      <div v-if="operators.length" class="flex-col flex">
        <MCol>
          <div class="!pt-2">
            <small class="text-neutral">{{ t('operator') }}</small>
          </div>
          <div>
            <!-- A lone operator normally shows as a static tag, but a range operator
                 owns two value inputs below it — it reads as a picker, not a label.
                 Sources can opt out with showOperatorDropdown. -->
            <div
              v-if="
                allOperators.length <= 1 && !isSingleBetweenOperator && !source.showOperatorDropdown
              "
            >
              <MCheckableTag
                v-for="o in allOperators"
                :key="o.value"
                :class="{ disabled: o.disabled }"
                :checked="currentOperator.value === o.value"
                @input="currentOperator = o"
              >
                {{ o.name }}
              </MCheckableTag>
            </div>
            <FlotoDropdownPicker
              v-else
              as-input
              searchable
              v-bind="$attrs"
              :allow-clear="false"
              :aria-label="t('operator')"
              :options="allOperators"
              :get-popup-container="getPopupContainer"
              :model-value="currentOperator ? currentOperator.value : undefined"
              @update:model-value="handleChange"
            />
          </div>
          <div>
            <MDivider class="!mb-2 !mt-2 dropdown-divider" />
          </div>
        </MCol>
      </div>
      <div class="flex-1 overflow-hidden" style="min-width: 300px">
        <FlotoForm
          v-if="unaryOperators.indexOf(currentOperator.value) === -1 && !isAllUnary"
          ref="form"
          class="h-100 flex flex-col"
          layout="vertical"
          :show-notification="false"
          @submit="formSubmitted"
        >
          <div class="min-h-0 max-h-[40vh] overflow-auto">
            <component :is="isDateField ? 'div' : 'FlotoScrollView'" class="h-full">
              <MCol v-if="source.moduleNameSelection">
                <FlotoFormItem
                  v-model="selectedSourceModel"
                  :validation-label="t('module')"
                  rules="required"
                >
                  <FlotoModuleSelector
                    v-model="selectedSourceModel"
                    as-dropdown
                    :multiple="source.onlyModuleNameSelection"
                    :get-popup-container="getPopupContainer"
                    :available-modules="
                      moduleName === Constants.APPROVAL
                        ? options.map((o) => o.key)
                        : [
                            Constants.REQUEST,
                            Constants.PROBLEM,
                            Constants.CHANGE,
                            Constants.RELEASE,
                            Constants.PROJECT,
                          ]
                    "
                  />
                </FlotoFormItem>
              </MCol>
              <MCol v-if="isDropdown || fieldValueOperators.indexOf(currentOperator.value) >= 0">
                <MInput
                  v-if="isSearchAllowed"
                  ref="searchBox"
                  v-model="searchTerm"
                  :placeholder="t('search')"
                  class="mb-2"
                >
                  <template v-slot:suffix>
                    <MIcon name="search" />
                  </template>
                </MInput>
                <FlotoFormItem
                  class="m-0 p-0"
                  :label="t('value')"
                  :rules="dropdownValuesValidation"
                  :module-name="moduleName"
                  v-model="selectedValue"
                >
                  <DropdownValues
                    :key="currentOperator.value"
                    v-model="selectedValue"
                    :options="getDropdownValueOptions"
                    :single-value-selection="
                      ['equal', 'not_equal', ...fieldValueOperators].indexOf(
                        currentOperator.value
                      ) >= 0
                    "
                  />
                </FlotoFormItem>
              </MCol>
              <MCol v-else-if="isDateSpecialField">
                <CreatedTime
                  v-model:value="selectedValue"
                  v-model:to-value="selectedToValue"
                  :operator="currentOperator"
                  :type="type"
                  :module-name="moduleName"
                  :allow-time="allowTime"
                />
              </MCol>
              <MCol v-else>
                <FlotoFormItem
                  v-model="selectedValue"
                  vid="fromDateTime"
                  :validation-label="t('value')"
                  :rules="validationRules"
                  class="m-0 p-0"
                >
                  <FlotoDropdownPicker
                    v-if="fieldValueOperators.indexOf(currentOperator.value) >= 0"
                    id="field-value-input"
                    v-model="selectedValue"
                    as-input
                    searchable
                    :options="source.fieldDetailsOptions"
                    v-bind="$attrs"
                  />

                  <FlotoValueInput
                    v-else
                    v-model="selectedValue"
                    :input-type="getInputType"
                    :value-type="valueType"
                    :day-time-trigger-style="{ 'mb-6': true }"
                    :get-popup-container="getPopupContainer"
                    :placeholder="placeholder"
                    :module-name="moduleName"
                    :operator="currentOperator.value"
                    :rules="valueInputValidationRules"
                    :additional-options="additionalOptions"
                    :available-asset-type="
                      availableAssetType || searchBarContext.availableAssetType
                    "
                    :available-ci-type="availableCiType || searchBarContext.availableCiType"
                    :available-flat-asset-type="searchBarContext.availableFlatAssetType"
                    :auto-complete-search="paramName === 'tags'"
                    :credential-profile-type="credentialProfileType"
                    :is-requester="isRequester"
                    v-bind="fromInputSpecificProps"
                    auto-focus
                    multiple
                  />
                </FlotoFormItem>
                <template v-if="betweenOperators.indexOf(currentOperator.value) >= 0">
                  <div class="flex items-center justify-center">
                    {{ t('to') }}
                  </div>
                  <FlotoFormItem
                    v-model="selectedToValue"
                    vid="toDateTime"
                    :validation-label="t('value')"
                    class="m-0 p-0"
                    :rules="{
                      ...validationRules,
                      ...(type === 'number'
                        ? // eslint-disable-next-line
                          { min_value: selectedValue + 1, nonzero: false }
                        : {}),
                      ...(isIpRangeField ? { ip_range: [selectedValue] } : {}),
                    }"
                  >
                    <FlotoValueInput
                      v-model="selectedToValue"
                      :input-type="type"
                      :get-popup-container="getPopupContainer"
                      :value-type="valueType"
                      :placeholder="placeholder"
                      :module-name="moduleName"
                      :operator="currentOperator.value"
                      :additional-options="additionalOptions"
                      :available-asset-type="
                        availableAssetType || searchBarContext.availableAssetType
                      "
                      :available-ci-type="availableCiType || searchBarContext.availableCiType"
                      multiple
                      v-bind="inputSpecificProps"
                    />
                  </FlotoFormItem>
                </template>
              </MCol>
            </component>
          </div>
          <template v-slot:submit="{ invalid }">
            <div class="py-2">
              <MCol class="flex justify-end">
                <MButton :disabled="invalid" outline size="small" type="submit">
                  {{ t('done') }}
                </MButton>
              </MCol>
            </div>
          </template>
        </FlotoForm>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, inject, watch, onMounted, getCurrentInstance } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  unaryOperators,
  durationOperators,
  betweenOperators,
  fieldValueOperators,
  stringMatchOperators,
} from '@data/operator'
import DropdownValues from './value-picker/dropdown-values.vue'
import CreatedTime from './value-picker/created-time.vue'
import Constants from '@constants'

defineOptions({ name: 'ValueInput' })
// i18n (template mainly uses t/t via global, but keep t if needed)
const { t } = useI18n()
// Props
const props = defineProps({
  type: { type: String, required: true },
  moduleName: { type: String, required: true },
  valueType: { type: String, required: true },
  paramName: { type: String, default: undefined },
  placeholder: { type: String, default: undefined },
  allowDecimal: { type: Boolean, default: false },
  allowTime: { type: Boolean, default: false },
  value: { type: [String, Object, Array, Number, Boolean], default: undefined },
  toValue: { type: [String, Object, Array, Number], default: undefined },
  sourceModel: { type: [String], default: undefined },
  operator: { type: [String, Object], default: undefined },
  customFieldType: { type: String, default: undefined },
  operators: { type: Array, default: () => [] },
  options: { type: Array, default: () => [] },
  additionalOptions: { type: Array, default: () => [] },
  availableAssetType: { type: [String, Array], default: undefined },
  availableCiType: { type: [String, Array, Number], default: undefined },
  source: { type: Object, required: true },
  advancedValueInput: { type: Boolean, default: false },
  credentialProfileType: { type: String, default: 'agent' },
  isRequester: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['selected'])

// Inject
const searchBarContext = inject('searchBarContext')

// State
const isAllUnary = (props.operators || []).every((o) => unaryOperators.indexOf(o.key) !== -1)
const currentOperator = ref(
  props.operator?.value ? props.operator : isAllUnary ? {} : props.operators[0]
)
const selectedValue = ref(undefined)
const selectedToValue = ref(undefined)
const searchTerm = ref('')
const preparedValueOptions = ref([])
const selectedSourceModel = ref('')

// Computed
const dropdownValuesValidation = computed(() => {
  const rules = { required: true, min: 1 }
  if (props.customFieldType === 'dropdown') {
    rules.required = false
    rules.min = 0
    rules.required_list_with_none = true
  }
  return rules
})

const isIpRangeField = computed(() => props.paramName === 'ip_range')

const validationRules = computed(() => {
  const rules = {}
  if (props.type !== 'boolean') {
    rules.required = true
  }
  if (['date', 'dateTime'].indexOf(props.type) >= 0) {
    rules.nonzero = true
  }
  if (isIpRangeField.value) {
    rules.ip = true
  }
  return rules
})

const valueInputValidationRules = computed(() => {
  const rules = {}
  if (['tags', 'multiStringValue'].indexOf(props.type) >= 0) {
    rules.required = true
  }
  return rules
})

const isDateField = computed(() => {
  return isDateSpecialField.value || ['date', 'dateTime'].indexOf(props.type) >= 0
})

const isDateSpecialField = computed(() => {
  return ['createdTime', 'dueBy', 'createdDate'].indexOf(props.type) >= 0
})

const allOperators = computed(() => {
  if (isDateSpecialField.value) {
    if (selectedValue.value && /^[a-z]+/.test(selectedValue.value)) {
      return props.operators.map((o) => ({
        ...o,
        readOnly: ['between', ...durationOperators].indexOf(o.value) >= 0,
      }))
    } else {
      return props.operators.map((o) => ({ ...o, readOnly: false }))
    }
  }
  return props.operators
})

const isSingleBetweenOperator = computed(
  () =>
    allOperators.value.length === 1 && betweenOperators.indexOf(allOperators.value[0].value) >= 0
)

const isDropdown = computed(() => {
  if (props.type === 'requester' && currentOperator.value?.value === 'equal') {
    return true
  }
  return props.type === 'dropdown'
})

const fromInputSpecificProps = computed(() => {
  if (props.paramName === 'used_by_users') {
    return { keepUnassigned: true }
  }
  if (['date', 'dateTime'].indexOf(props.type) >= 0) {
    return {
      maxDate:
        betweenOperators.indexOf(currentOperator.value?.value) >= 0
          ? selectedToValue.value
          : undefined,
      allowClear: props.customFieldType !== 'datetime',
    }
  }
  if (props.type === 'number') {
    return { precision: props.allowDecimal ? 2 : 0 }
  }
  if (
    props.type === 'dependent' ||
    props.type === 'multiSelectDropdown' ||
    props.type === 'approvalModuleSelector' ||
    props.type === 'service_catalog'
  ) {
    return { options: props.options }
  }
  return {}
})

const inputSpecificProps = computed(() => {
  if (['date', 'dateTime'].indexOf(props.type) >= 0) {
    return {
      minDate: selectedValue.value,
      allowClear: props.customFieldType !== 'datetime',
    }
  }
  if (props.type === 'number') {
    return { precision: props.allowDecimal ? 2 : 0 }
  }
  return {}
})

const getInputType = computed(() => {
  if (props.type === 'dateTime' || props.type === 'date') {
    return durationOperators.indexOf(currentOperator.value?.value) >= 0 ? 'duration' : 'date'
  }
  if (['barCode', 'hostName', 'computerUuid'].indexOf(props.paramName) >= 0) {
    return currentOperator.value?.value === 'contains' ? 'string' : props.type
  }
  if (['email'].indexOf(props.paramName) >= 0) {
    return stringMatchOperators.indexOf(currentOperator.value?.value) >= 0 ? 'string' : props.type
  }
  if (props.paramName === 'swCategoryId') {
    return 'swCategory'
  }
  // Collapse tags/multiStringValue inputs to a single string input when a
  // string-match operator (contains/start_with/end_with) is selected — e.g.
  // version fields that keep In/Not In but also expose string-match operators.
  if (
    ['tags', 'multiStringValue'].indexOf(props.type) >= 0 &&
    stringMatchOperators.indexOf(currentOperator.value?.value) >= 0
  ) {
    return 'string'
  }
  return props.type
})

const isSearchAllowed = computed(() => true)

const getDropdownValueOptions = computed(() => {
  let currentOptions =
    fieldValueOperators.indexOf(currentOperator.value?.value) >= 0
      ? props.source.fieldDetailsOptions
      : props.options
  if (isSearchAllowed.value) {
    return preparedValueOptions.value
  }
  return currentOptions
})

// Watchers
watch(
  () => currentOperator.value,
  (newValue, prevValue) => {
    if (newValue && unaryOperators.indexOf(newValue.value) >= 0) {
      emit('selected', {
        operator: newValue,
        value: undefined,
        toValue: undefined,
      })
    }
    if (
      (props.type === 'requester' &&
        props.options.length &&
        props.operators.find((o) => o.value === 'equal')) ||
      ['between', ...durationOperators].indexOf(newValue.value) >= 0
    ) {
      if (['number'].indexOf(props.type) >= 0) {
        selectedValue.value = 0
      } else {
        selectedValue.value = undefined
      }
    }
    if (newValue !== prevValue && (props.source.fieldDetailsOptions || []).length) {
      selectedValue.value = undefined
    }
    if (newValue !== prevValue && isDropdown.value) {
      selectedValue.value = undefined
    }
    if (
      (['barCode', 'hostName'].indexOf(props.paramName) >= 0 && props.type === 'tags') ||
      (['email'].indexOf(props.paramName) >= 0 && props.type === 'emails')
    ) {
      selectedValue.value = undefined
    }
    // For tags/multiStringValue fields that expose both list (in/not_in, array)
    // and string-match (contains/start_with/end_with, scalar) operators, the
    // value shape differs — clear the stale value when crossing that boundary.
    if (['tags', 'multiStringValue'].indexOf(props.type) >= 0) {
      const wasStringMatch = stringMatchOperators.indexOf(prevValue?.value) >= 0
      const isStringMatch = stringMatchOperators.indexOf(newValue?.value) >= 0
      if (wasStringMatch !== isStringMatch) {
        selectedValue.value = undefined
      }
    }
    if (newValue.value === 'equal' && props.paramName === 'technicianId') {
      props.source.searchableDropdown = false
    } else {
      props.source.searchableDropdown = true
    }
  }
)

watch(
  () => selectedValue.value,
  (newValue) => {
    if (
      isDateSpecialField.value &&
      typeof newValue === 'string' &&
      ['between', ...durationOperators].indexOf(currentOperator.value?.value) >= 0
    ) {
      // Time-enabled date fields drop `equal`, so never assign the find() miss —
      // an undefined operator blanks the popup until a page refresh.
      const next =
        allOperators.value.find((o) => o.value === 'equal') ||
        allOperators.value.find(
          (o) =>
            unaryOperators.indexOf(o.value) === -1 &&
            ['between', ...durationOperators].indexOf(o.value) === -1
        )
      if (next) {
        currentOperator.value = next
      }
    }
  }
)

watch(
  () => props.value,
  (newValue) => {
    if (['number'].indexOf(props.type) >= 0 && !newValue) {
      selectedValue.value = 0
    } else {
      selectedValue.value = props.value
      selectedSourceModel.value = props.sourceModel || ''
    }
  },
  { immediate: true }
)

watch(
  () => props.toValue,
  (newValue) => {
    if (['number'].indexOf(props.type) >= 0 && !newValue) {
      selectedToValue.value = 0
    } else {
      selectedToValue.value = props.toValue
    }
  },
  { immediate: true }
)

watch(searchTerm, (newValue) => {
  let currentOptions =
    fieldValueOperators.indexOf(currentOperator.value?.value) >= 0
      ? props.source.fieldDetailsOptions
      : props.options
  if (newValue && isSearchAllowed.value) {
    preparedValueOptions.value = currentOptions.filter(
      (o) =>
        (o.name || o.systemName || o.displayName || o.text || o.label || '')
          .toLowerCase()
          .indexOf((newValue || '').toLowerCase()) >= 0
    )
  } else {
    preparedValueOptions.value = currentOptions
  }
})

onMounted(() => {
  if (searchTerm.value === '' || !searchTerm.value) {
    preparedValueOptions.value =
      fieldValueOperators.indexOf(currentOperator.value?.value) >= 0
        ? props.source.fieldDetailsOptions
        : props.options
  }
})

// Methods
function handleChange(itemKey) {
  const item = allOperators.value.find((o) => o.value === itemKey)
  currentOperator.value = item
  preparedValueOptions.value =
    fieldValueOperators.indexOf(currentOperator.value?.value) >= 0
      ? props.source.fieldDetailsOptions
      : props.options
}
function getPopupContainer() {
  const e = /** @type {HTMLElement} */ (getCurrentInstance()?.proxy?.$el)?.closest?.('.__panel')
  if (e) return e
  return document.body
}

function formSubmitted() {
  let displayValue = undefined
  if (props.type === 'dropdown' && props.options && selectedValue.value) {
    const option = props.options.find(
      (opt) =>
        opt.id === selectedValue.value ||
        opt.key === selectedValue.value ||
        opt.value === selectedValue.value
    )
    if (option) {
      displayValue = option.text || option.name
    }
  }

  emit('selected', {
    operator: currentOperator.value,
    value: selectedValue.value,
    toValue: selectedToValue.value,
    sourceModel: selectedSourceModel.value,
    displayValue,
  })
}
</script>

<style lang="less" scoped>
.checkbox-menu {
  display: flex;
  flex-direction: column;
}
</style>
