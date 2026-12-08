<template>
  <FlotoScrollDropdown
    v-if="hasGroupedOptions"
    ref="dropdownRef"
    avoid-keyboard-navigation
    @show="handleShow"
  >
    <template v-slot:trigger="triggerSlotData">
      <MultipleTrigger
        v-if="multiple"
        :selected-items="normalizedValue"
        :options="optionsWithDisplayText"
        :placeholder="t('select')"
        :allow-clear="true"
        @change="handleChange"
        @click="triggerSlotData.toggle"
      />
      <DropdownTrigger
        v-else
        :toggle="triggerSlotData.toggle"
        as-input
        :selected-item="selectedItemSingle"
        :placeholder="t('select')"
        @reset="handleChange(undefined)"
      />
    </template>
    <div class="p-2 pb-0">
      <FlotoFormItem
        ref="searchBox"
        v-model="searchTerm"
        class="search-box"
        :auto-focus="false"
        :placeholder="t('search')"
      >
        <template v-slot:prefix>
          <MIcon name="search" />
        </template>
      </FlotoFormItem>
    </div>
    <div
      v-if="multiple && normalizedValue.length"
      class="px-2 mb-2 mt-0"
      :class="{
        'dropdown-selected-items-container': normalizedValue.length > 4,
      }"
    >
      <div class="text-primary mb-1">
        {{ tc('selected_item', 2) }}
      </div>
      <MultipleTrigger
        :selected-items="normalizedValue"
        :options="optionsWithDisplayText"
        :allow-clear="false"
        disabled
        as-tag
        can-remove-selected-items-pill
        display-all-selected-items-pill
        :as-input="false"
        @change="handleChange"
      />
      <MDivider class="mb-0 mt-1" />
    </div>
    <div
      v-for="(groupItems, groupKey) in groupedOptions"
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
            [menuItemSelectedClass]: !multiple && item.key === modelValue,
          }"
          @click="handleSelectOption(item.key)"
        >
          {{ item.text || item.label || item.name }}
        </MMenuItem>
      </MMenu>
    </div>
  </FlotoScrollDropdown>
  <FlotoDropdownPicker
    v-else
    :model-value="modelValue"
    @update:model-value="handleChange"
    as-input
    searchable
    :options="options"
    :multiple="multiple"
    allow-clear
    v-bind="$attrs"
    :module-name="moduleName"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import GroupBy from 'lodash/groupBy'
import { searchList } from '@utils/arr'
import DropdownTrigger from '@components/dropdown-trigger.vue'
import MultipleTrigger from '@components/tree-picker/multiple-trigger.vue'
import { useI18n } from '@/composables/useI18n'
import {
  getActionFields,
  showHideOptionsUnSupportedSystemFields,
} from '../helpers/action-field-utils'

defineOptions({ name: 'ActionFieldDropdown' })

const props = defineProps({
  modelValue: {
    type: [String, Array],
    default: undefined,
  },
  actionKeys: {
    type: Array,
    default() {
      return []
    },
  },
  formFields: { type: Array, required: true },
  action: { type: String, required: true },
  moduleName: { type: String, required: true },
  multiple: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { t, tc } = useI18n()

const searchTerm = ref('')
const dropdownRef = ref(null)
const searchBox = ref(null)

const menuClass = 'ant-dropdown-menu'
const menuItemClass = 'ant-dropdown-menu-item'
const menuItemDisabledClass = 'ant-dropdown-menu-item-disabled'
const menuItemSelectedClass = 'ant-dropdown-menu-item-selected'

const options = computed(() => {
  if (
    ['show_options', 'hide_options', 'filter_data', 'set_value', 'clear_value'].indexOf(
      props.action
    ) >= 0
  ) {
    const fields = getActionFields(props.moduleName, props.formFields)
    const o = props.actionKeys.filter((a) => {
      const item = fields.find((f) => f.paramName === a.key)
      if (!item) {
        return false
      }
      if (['set_value', 'clear_value'].indexOf(props.action) >= 0) {
        return (
          (item.isSystemField &&
            item.inputType !== 'attachment' &&
            item.inputType !== 'description' &&
            item.inputType !== 'fileAttachments' &&
            item.inputType !== 'template' &&
            item.inputType !== 'transition_model') ||
          (!item.isSystemField && item.customFieldType !== 'upload')
        )
      }
      if (item && ['show_options', 'hide_options'].indexOf(props.action) >= 0) {
        let unSupportedFields = showHideOptionsUnSupportedSystemFields
        return (
          (item.isSystemField && unSupportedFields.indexOf(item.inputType) === -1) ||
          item.customFieldType === 'dropdown' ||
          item.customFieldType === 'dependent'
        )
      }
      // for data filter set only user contains system and custom dropdowns
      if (item && ['filter_data'].indexOf(props.action) >= 0) {
        return (
          (item.isSystemField &&
            [
              'requester',
              'technician',
              'requesterid',
              'change_reviewer',
              'change_implementor',
              'change_manager',
            ].indexOf(item.inputType) >= 0) ||
          (item.customFieldType === 'dropdown' &&
            ['requester', 'technician'].indexOf(item.inputType) >= 0)
        )
      }
      return item.isSystemField && item.inputType !== 'requester'
    })
    return o
  }
  return props.actionKeys
})

const hasGroupedOptions = computed(() => {
  return options.value.some((o) => o.groupName != null && o.groupName !== '')
})

const normalizedValue = computed(() => {
  if (props.multiple) {
    return Array.isArray(props.modelValue)
      ? props.modelValue
      : props.modelValue
        ? [props.modelValue]
        : []
  }
  return props.modelValue ? [props.modelValue] : []
})

const optionsWithGroupKey = computed(() => {
  return options.value.map((o) => ({
    ...o,
    key: o.key || o.paramName,
    groupKey: o.groupName != null ? String(o.groupName) : '',
  }))
})

const filteredOptionsForGrouping = computed(() => {
  if (!searchTerm.value) {
    return optionsWithGroupKey.value
  }
  return searchList(optionsWithGroupKey.value, searchTerm.value, 'text')
})

const unselectedOptionsForGrouping = computed(() => {
  // Single-select keeps the chosen item in the list (highlighted); only
  // multi-select hides already-picked items, since those surface as pills above.
  if (!props.multiple) {
    return filteredOptionsForGrouping.value
  }
  const selectedKeys = normalizedValue.value || []
  return filteredOptionsForGrouping.value.filter((o) => selectedKeys.indexOf(o.key) === -1)
})

const groupedOptions = computed(() => {
  return GroupBy(unselectedOptionsForGrouping.value, 'groupKey')
})

const optionsWithDisplayText = computed(() => {
  return optionsWithGroupKey.value.map((o) => {
    const groupPart = o.groupKey != null && o.groupKey !== '' ? `${groupLabel(o.groupKey)} - ` : ''
    const itemLabel = o.text || o.label || o.name
    return {
      ...o,
      text: `${groupPart}${itemLabel}`,
    }
  })
})

const selectedItemSingle = computed(() => {
  if (!props.modelValue || !optionsWithDisplayText.value.length) return undefined
  const option = optionsWithDisplayText.value.find((o) => o.key === props.modelValue)
  return option || { text: props.modelValue }
})

const groupLabel = (groupKey) => {
  if (!groupKey) return tc('request_fields')
  return tc(groupKey) || groupKey
}

const handleSelectOption = (key) => {
  if (props.multiple) {
    const current = normalizedValue.value
    const idx = current.indexOf(key)
    const next = idx >= 0 ? current.filter((_, i) => i !== idx) : [...current, key]
    emit('update:modelValue', next)
    emit('change', next)
  } else {
    emit('update:modelValue', key)
    emit('change', key)
    dropdownRef.value && dropdownRef.value.hide()
  }
}

const handleShow = () => {
  setTimeout(() => {
    searchBox.value && searchBox.value.focus()
  }, 200)
}

const handleChange = (value) => {
  emit('update:modelValue', value)
  emit('change', value)
}
</script>
