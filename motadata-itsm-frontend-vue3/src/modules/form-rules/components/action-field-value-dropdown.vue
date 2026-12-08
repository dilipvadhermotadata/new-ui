<template>
  <div class="flex flex-1 w-full min-w-0">
    <div v-if="!multiple" class="action-type-picker w-1/3 pr-2">
      <FlotoDropdownPicker
        :model-value="modelValue.setFieldActionType"
        @update:model-value="handleSetFieldActionTypeChange"
        as-input
        :allow-clear="false"
        :disabled="(currentActionField.fieldActionTypeOptions || []).length === 1"
        :placeholder="tc('select')"
        :options="currentActionField.fieldActionTypeOptions"
      />
    </div>
    <FlotoFormItem
      id="value-input"
      :model-value="modelValue.fieldValue"
      rules="required|nonzero"
      class="flex-1 min-w-0 value-form-item"
      :validation-label="t('value')"
      :vid="`${guid}-value`"
    >
      <FlotoScrollDropdown
        v-if="modelValue.setFieldActionType === 'from' && hasGroupedFieldValueOptions"
        ref="fieldValueDropdownRef"
        avoid-keyboard-navigation
        class="flex-1 w-full"
        @show="handleFieldValueShow"
      >
        <template v-slot:trigger="triggerSlotData">
          <MultipleTrigger
            v-if="isMultiFieldTarget"
            :selected-items="normalizedFieldValue"
            :options="fieldValueOptionsWithDisplayText"
            :placeholder="t('select')"
            :allow-clear="true"
            @change="handleFieldValueChangeFromGrouped"
            @click="triggerSlotData.toggle"
          />
          <DropdownTrigger
            v-else
            :toggle="triggerSlotData.toggle"
            as-input
            allow-clear
            :selected-item="selectedSourceItem"
            :placeholder="t('select')"
            @click="triggerSlotData.toggle"
            @reset="handleFieldValueChangeFromGrouped([])"
          />
        </template>
        <div class="p-2 pb-0">
          <FlotoFormItem
            ref="fieldValueSearchBox"
            v-model="fieldValueSearchTerm"
            class="search-box [&,&.ant-form-item,&_.ant-form-item,&_.ant-form-item-control]:!pb-0 [&,&.ant-form-item,&_.ant-form-item,&_.ant-form-item-control]:!mb-0"
            :auto-focus="false"
            :placeholder="t('search')"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </FlotoFormItem>
        </div>
        <div
          v-if="isMultiFieldTarget && normalizedFieldValue.length"
          class="px-2 mb-2 mt-0"
          :class="{
            'dropdown-selected-items-container': normalizedFieldValue.length > 4,
          }"
        >
          <div class="text-primary mb-1">
            {{ tc('selected_item', 2) }}
          </div>
          <MultipleTrigger
            :selected-items="normalizedFieldValue"
            :options="fieldValueOptionsWithDisplayText"
            :allow-clear="false"
            disabled
            as-tag
            can-remove-selected-items-pill
            display-all-selected-items-pill
            :as-input="false"
            @change="handleFieldValueChangeFromGrouped"
          />
          <MDivider class="mb-0 mt-1" />
        </div>
        <div
          v-for="(groupItems, groupKey) in groupedFieldValueOptions"
          v-show="groupItems.length"
          :key="groupKey"
        >
          <MMenu :class="menuClass">
            <MMenuItem
              v-if="groupKey"
              :class="{ 'cursor-default': true, [menuItemSelectedClass]: true }"
            >
              <h6 class="py-0 my-0">{{ groupLabel(groupKey) }}</h6>
            </MMenuItem>
            <MMenuItem
              v-for="item in groupItems"
              :key="item.key"
              :class="{
                'scroll-dropdown-menu-item': true,
                [menuItemClass]: true,
                [menuItemDisabledClass]: item.disabled,
                [menuItemSelectedClass]:
                  !isMultiFieldTarget && item.key === normalizedFieldValue[0],
              }"
              @click="handleSelectFieldValueOption(item.key)"
            >
              {{ item.text || item.label }}
            </MMenuItem>
          </MMenu>
        </div>
      </FlotoScrollDropdown>
      <FlotoDropdownPicker
        v-else-if="modelValue.setFieldActionType === 'from'"
        :model-value="modelValue.fieldValue"
        @update:model-value="handleFieldValueChange"
        class="flex-1 w-full"
        as-input
        searchable
        :options="currentActionField.fieldDetailsOptions"
      />
      <FlotoValueInput
        v-else
        :model-value="modelValue.fieldValue"
        @update:model-value="handleFieldValueChange"
        class="flex-1"
        :input-type="currentActionField.inputType"
        :value-type="currentActionField.valueType"
        :module-name="moduleName"
        :options="currentActionField.options"
        auto-focus
        :multiple="
          multiple ||
          ['checkbox', 'multiSelectDropdown'].indexOf(currentActionField.customFieldType) >= 0 ||
          ['assignedUserIds'].indexOf(currentActionField.paramName) >= 0
        "
      />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import GroupBy from 'lodash/groupBy'
import { searchList } from '@utils/arr'
import { fieldValueOperators } from '@data/operator'
import { getActionFields } from '../helpers/action-field-utils'
import MultipleTrigger from '@components/tree-picker/multiple-trigger.vue'
import DropdownTrigger from '@components/dropdown-trigger.vue'

defineOptions({ name: 'ActionFieldValueDropdown' })

const props = defineProps({
  modelValue: {
    type: [String, Number, Array, Object],
    default() {
      return {}
    },
  },
  formFields: { type: Array, required: true },
  fieldId: { type: String, required: true },
  moduleName: { type: String, required: true },
  multiple: { type: Boolean, default: false },
  qualificationOptions: { type: Array, required: true },
  defaultData: {
    type: Object,
    required: true,
    default() {
      return {}
    },
  },
  fromSourceOptions: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()

const fieldValueSearchTerm = ref('')
const fieldValueDropdownRef = ref(null)
const fieldValueSearchBox = ref(null)

const menuClass = 'ant-dropdown-menu'
const menuItemClass = 'ant-dropdown-menu-item'
const menuItemDisabledClass = 'ant-dropdown-menu-item-disabled'
const menuItemSelectedClass = 'ant-dropdown-menu-item-selected'

const currentActionField = computed(() => {
  const supportData = Object.freeze(
    props.qualificationOptions.filter((qualification) => {
      return (
        (
          qualification.operators.filter(
            (operator) => fieldValueOperators.indexOf(operator.key) >= 0
          ) || []
        ).length > 0
      )
    })
  )
  const fields = getActionFields(
    props.moduleName,
    props.formFields,
    supportData,
    props.fromSourceOptions
  )
  return fields.find((f) => f.paramName === props.fieldId)
})

const fieldDetailsOptions = computed(() => {
  const opts = currentActionField.value?.fieldDetailsOptions || []
  return opts.map((o) => ({
    ...o,
    key: o.key ?? o.value,
    text: o.text ?? o.label,
  }))
})

const hasGroupedFieldValueOptions = computed(() => {
  return fieldDetailsOptions.value.some((o) => o.groupName != null && o.groupName !== '')
})

const normalizedFieldValue = computed(() => {
  const fv = props.modelValue?.fieldValue
  if (Array.isArray(fv)) return fv
  return fv != null && fv !== '' ? [fv] : []
})

// Single-select targets pick exactly one source — the grouped From trigger
// should show plain text (e.g. "Requester Fields - Manager") rather than the
// multi-select removable pill. Multi-select targets keep the pill UI.
const isMultiFieldTarget = computed(() => {
  return props.multiple
})

const selectedSourceItem = computed(() => {
  const key = normalizedFieldValue.value[0]
  if (key === undefined) return undefined
  const match = fieldValueOptionsWithDisplayText.value.find((o) => o.key === key)
  return match || { key, text: String(key) }
})

const fieldValueOptionsWithGroupKey = computed(() => {
  return fieldDetailsOptions.value.map((o) => ({
    ...o,
    groupKey: o.groupName != null ? String(o.groupName) : '',
  }))
})

const filteredFieldValueOptionsForGrouping = computed(() => {
  if (!fieldValueSearchTerm.value) {
    return fieldValueOptionsWithGroupKey.value
  }
  return searchList(fieldValueOptionsWithGroupKey.value, fieldValueSearchTerm.value, 'text')
})

const unselectedFieldValueOptionsForGrouping = computed(() => {
  // Single-source From keeps the chosen field in the list (highlighted); only
  // multi-target hides already-picked sources, since those surface as pills above.
  if (!isMultiFieldTarget.value) {
    return filteredFieldValueOptionsForGrouping.value
  }
  const selectedKeys = normalizedFieldValue.value || []
  return filteredFieldValueOptionsForGrouping.value.filter(
    (o) => selectedKeys.indexOf(o.key) === -1
  )
})

const groupedFieldValueOptions = computed(() => {
  return GroupBy(unselectedFieldValueOptionsForGrouping.value, 'groupKey')
})

const fieldValueOptionsWithDisplayText = computed(() => {
  return fieldValueOptionsWithGroupKey.value.map((o) => {
    const groupPart = o.groupKey != null && o.groupKey !== '' ? `${groupLabel(o.groupKey)} - ` : ''
    const itemLabel = o.text || o.label
    return {
      ...o,
      text: `${groupPart}${itemLabel}`,
    }
  })
})

const groupLabel = (groupKey) => {
  if (!groupKey) return tc('request_fields')
  return tc(groupKey) || groupKey
}

const handleSelectFieldValueOption = (key) => {
  handleFieldValueChangeFromGrouped([key])
  fieldValueDropdownRef.value && fieldValueDropdownRef.value.hide()
}

const handleFieldValueShow = () => {
  setTimeout(() => {
    fieldValueSearchBox.value && fieldValueSearchBox.value.focus()
  }, 200)
}

const handleFieldValueChangeFromGrouped = (value) => {
  const fieldValue = Array.isArray(value) && value.length ? value[0] : undefined
  emit('update:modelValue', { ...props.modelValue, fieldValue })
}

const handleFieldValueChange = (val) => {
  emit('update:modelValue', { ...props.modelValue, fieldValue: val })
}

const handleSetFieldActionTypeChange = (val) => {
  // Toggling To↔From must drop the previous value — a 'to' literal isn't a
  // valid 'from' source-key and vice versa, so leaving fieldValue behind
  // would render the picker as the raw stale id (e.g. "requester.360").
  emit('update:modelValue', {
    ...props.modelValue,
    setFieldActionType: val,
    fieldValue: undefined,
  })
}

watch(
  () => props.fieldId,
  () => {
    emit('update:modelValue', { ...props.defaultData })
  }
)

watch(
  () => currentActionField.value?.fieldActionTypeOptions,
  (newValue, prevValue) => {
    if (newValue !== prevValue) {
      // Clear fieldValue explicitly — spreading props.modelValue here would
      // re-apply the previous target's stale fieldValue (the props.modelValue
      // reset from the fieldId watcher hasn't propagated back yet at this
      // point), which is what made the From picker show the orphan source
      // id after switching target fields.
      emit('update:modelValue', {
        ...props.modelValue,
        setFieldActionType: 'to',
        fieldValue: undefined,
      })
    }
  }
)

// Self-heal: if the resolved currentActionField no longer lists the current
// From source as an option (target swapped, source went away, etc.), clear
// the orphan value so the trigger renders the Select placeholder instead of
// the raw key.
watch(
  () => [currentActionField.value?.fieldDetailsOptions, props.modelValue?.fieldValue],
  ([opts, fv]) => {
    if (props.modelValue?.setFieldActionType !== 'from') return
    if (fv === undefined || fv === null || fv === '') return
    const keys = (opts || []).map((o) => o.key)
    if (Array.isArray(fv)) {
      const filtered = fv.filter((v) => keys.indexOf(v) >= 0)
      if (filtered.length !== fv.length) {
        emit('update:modelValue', {
          ...props.modelValue,
          fieldValue: filtered.length ? filtered : undefined,
        })
      }
      return
    }
    if (keys.indexOf(fv) === -1) {
      emit('update:modelValue', { ...props.modelValue, fieldValue: undefined })
    }
  },
  { immediate: true }
)
</script>
<style lang="less" scoped>
// Collapse the reserved validation padding so the value column matches the
// height of its sibling dropdowns in the action row (keeps the row top-aligned).
.value-form-item {
  padding-bottom: 0 !important;
  margin-bottom: 0 !important;
}
.action-type-picker:has(.@{ant-prefix}-input-affix-wrapper-disabled) {
  cursor: not-allowed !important;
}
.action-type-picker :deep(.dropdown-trigger-input.@{ant-prefix}-input-affix-wrapper-disabled) {
  background-color: var(--page-background-color) !important;
  color: inherit !important;
  pointer-events: none !important;
}
</style>
