<template>
  <FlotoScrollDropdown
    v-if="hasGroupedOptions"
    ref="dropdownRef"
    avoid-keyboard-navigation
    @show="handleShow"
  >
    <template v-slot:trigger="triggerSlotData">
      <MultipleTrigger
        :selected-items="modelValue"
        :options="optionsWithDisplayText"
        :placeholder="t('select')"
        :allow-clear="true"
        @change="handleChange"
        @click="triggerSlotData.toggle"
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
      v-if="(modelValue || []).length"
      class="px-2 mb-2 mt-0"
      :class="{
        'dropdown-selected-items-container': (modelValue || []).length > 4,
      }"
    >
      <div class="text-primary mb-1">
        {{ tc('selected_item', 2) }}
      </div>
      <MultipleTrigger
        :selected-items="modelValue"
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
          }"
          @click="handleSelectOption(item.key)"
        >
          {{ item.text || item.label }}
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
    multiple
    allow-clear
    v-bind="$attrs"
    :module-name="moduleName"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import GroupBy from 'lodash/groupBy'
import { searchList } from '@utils/arr'
import MultipleTrigger from '@components/tree-picker/multiple-trigger.vue'
import { useI18n } from '@/composables/useI18n'
import { getActionFields } from '../helpers/action-field-utils'

defineOptions({ name: 'ActionValueDropdown' })

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  actionKeys: {
    type: Array,
    default() {
      return []
    },
  },
  actionInputTabKeys: {
    type: Array,
    default() {
      return []
    },
  },
  formFields: { type: Array, required: true },
  moduleName: { type: String, required: true },
  action: { type: String, required: true },
})

const emit = defineEmits(['change', 'update:modelValue'])

const { t, tc } = useI18n()

const searchTerm = ref('')
const dropdownRef = ref(null)
const searchBox = ref(null)

const menuClass = 'ant-dropdown-menu'
const menuItemClass = 'ant-dropdown-menu-item'
const menuItemDisabledClass = 'ant-dropdown-menu-item-disabled'
const menuItemSelectedClass = 'ant-dropdown-menu-item-selected'

const options = computed(() => {
  if (['hide', 'show'].indexOf(props.action) === -1) {
    const fields = getActionFields(props.moduleName, props.formFields)
    const o = props.actionKeys.filter((a) => {
      const item = fields.find((f) => f.paramName === a.key)
      if (!item && a.key !== 'linkAssetIds' && a.key !== 'linkCiIds') {
        return false
      }
      return true
    })
    return [...o, ...props.actionInputTabKeys]
  }
  return [...props.actionKeys, ...props.actionInputTabKeys]
})

const hasGroupedOptions = computed(() => {
  return options.value.some((o) => o.groupName != null && o.groupName !== '')
})

const optionsWithGroupKey = computed(() => {
  return options.value.map((o) => ({
    ...o,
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
  const selectedKeys = props.modelValue || []
  return filteredOptionsForGrouping.value.filter((o) => selectedKeys.indexOf(o.key) === -1)
})

const groupedOptions = computed(() => {
  return GroupBy(unselectedOptionsForGrouping.value, 'groupKey')
})

const optionsWithDisplayText = computed(() => {
  return optionsWithGroupKey.value.map((o) => {
    const groupPart = o.groupKey != null && o.groupKey !== '' ? `${groupLabel(o.groupKey)} - ` : ''
    const itemLabel = o.text || o.label
    return {
      ...o,
      text: `${groupPart}${itemLabel}`,
    }
  })
})

// created() logic — top-level in script setup
if ((props.modelValue || []).length) {
  const deletedFields = []
  const validKeys = [...props.actionKeys, ...props.actionInputTabKeys].map((a) => a.key)
  props.modelValue.forEach((v) => {
    if (validKeys.indexOf(v) === -1) {
      deletedFields.push(v)
    }
  })
  if (deletedFields.length) {
    const value = props.modelValue.filter((v) => deletedFields.indexOf(v) === -1)
    emit('change', value)
    emit('update:modelValue', value)
  }
}

const groupLabel = (groupKey) => {
  if (!groupKey) return tc('request_fields')
  return tc(groupKey) || groupKey
}

const handleSelectOption = (key) => {
  const current = props.modelValue || []
  const idx = current.indexOf(key)
  const next = idx >= 0 ? current.filter((_, i) => i !== idx) : [...current, key]
  emit('change', next)
  emit('update:modelValue', next)
}

const handleShow = () => {
  setTimeout(() => {
    searchBox.value && searchBox.value.focus()
  }, 200)
}

const handleChange = (value) => {
  emit('change', value)
  emit('update:modelValue', value)
}
</script>
