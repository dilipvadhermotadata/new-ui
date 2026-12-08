<template>
  <TreePicker
    ref="treePickerRef"
    :options="lazyOptions"
    :value="modelValue"
    searchable
    :placeholder="placeholder"
    :unassigned-value="unassignedValue"
    :multiple="multiple"
    :full-path="fullPath"
    v-bind="attrs"
    :as-input="asInput"
    :only-leaf-node-selectable="isOnlyLeafNodeSelectable"
    @blur="emit('blur')"
    @show="hasOpened = true"
    @update:value="emit('update:modelValue', $event)"
    @selected="emit('selected', $event)"
    :placement="placement"
  >
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData">
        <MTooltip v-if="suggestedItem && !modelValue && !asInput">
          <template v-slot:trigger>
            <MTag
              class="flex items-center"
              :variant="undefined"
              :closable="false"
              :style="{
                ...currentStyle,
              }"
            >
              <MIcon name="lightbulb-exclamation" />
              <span class="blink_me mx-2">
                {{ suggestedItem.name }}
              </span>
            </MTag>
          </template>
          {{ t('suggested_value', { value: (suggestedItem || {}).name }) }}
        </MTooltip>
      </slot>
    </template>
    <template v-if="suggestedItem && !modelValue" v-slot:before-menu>
      <div class="suggested-item-container" @click="handleSuggestedItemSelect">
        <MTooltip placement="topLeft">
          <template v-slot:trigger>
            <div class="text-ellipsis">
              <div class="font-bold">
                {{ t('suggested_value_label') }}
              </div>
              {{ suggestedItem.name }}
            </div>
          </template>
          {{ suggestedItem.name }}
        </MTooltip>
      </div>
    </template>
  </TreePicker>
</template>

<script setup>
import { ref, computed, onMounted, useAttrs } from 'vue'
import SortBy from 'lodash/sortBy'
import { usePreferenceComputed } from '@/state/preference'
import { getTagStyleFromColor } from '@/utils/color'
import { flattenRecursive, buildHierarchy, findValuePathWithItems } from '@/data/recursive'
import { useCategoryComputed, useCategoryConfigComputed } from '@/state/category'
import { buildRelationalQualificationStructure } from '../../data/qualification'
import TreePicker from '@/components/tree-picker/_base-tree-picker.vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { searchCategoriesApi } from '@/modules/category/category-api'

defineOptions({
  name: 'FlotoCategoryPicker',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  moduleName: { type: String, default: undefined, required: true },
  validateArchivedValue: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
  placeholder: {
    type: String,
    default: undefined,
  },
  unassignedValue: { type: [String, Number], default: 0 },
  modelValue: { type: [Number, Array, String], default: undefined },
  suggestedValue: { type: [Number, Array, String], default: undefined },
  asInput: { type: Boolean, default: true },
  onlyLeafNodeSelectable: { type: Boolean, default: true },
  fullPath: { type: Boolean, default: false },
  ignoreHeirarchyConfig: { type: Boolean, default: false },
  placement: { type: String, default: 'bottomLeft' },
})

// Emits
const emit = defineEmits(['blur', 'selected', 'update:modelValue'])

// Composables
const { t, tc } = useI18n()
// Store composables
const { categories, getCategoriesByModule } = useCategoryComputed()
const preferenceComputed = usePreferenceComputed()
const categoryConfigComputed = useCategoryConfigComputed()

// Refs
const treePickerRef = ref(null)
const archivedOptions = ref([])
const hasOpened = ref(false)

// Attrs
const attrs = useAttrs()

// Computed properties
const transformedModuleName = computed(() => {
  if (props.moduleName === Constants.SERVICE_CATALOG) {
    return Constants.REQUEST
  }
  return props.moduleName
})

const isOnlyLeafNodeSelectable = computed(() => {
  if (props.onlyLeafNodeSelectable) {
    if (props.ignoreHeirarchyConfig) {
      return props.onlyLeafNodeSelectable
    }
    const moduleName = transformedModuleName.value
    const key = `allowed${moduleName.charAt(0).toUpperCase() + moduleName.slice(1)}LeafNode`
    return categoryConfigComputed[key]?.value || false
  }
  return false
})

// Full options (expensive) - only after open
const fullOptions = computed(() => {
  const moduleCategories = getCategoriesByModule.value(transformedModuleName.value) || []
  if (!moduleCategories || !moduleCategories.length) {
    return archivedOptions.value || []
  }
  const flattenedOptions = flattenRecursive(moduleCategories)
  const flatOptions = SortBy(
    flattenedOptions.filter((c) => !c.archived),
    'order'
  )
  const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
  const selectedOptions = value.length
    ? flattenedOptions
        .filter((o) => value.indexOf(o.id) >= 0)
        .map((o) => ({ ...o, disabled: true }))
    : []
  let hierarchy = buildHierarchy(flatOptions)
  if (selectedOptions.length) {
    const availableIds = flatOptions.map((f) => f.id)
    hierarchy = hierarchy.concat(selectedOptions.filter((o) => availableIds.indexOf(o.id) === -1))
  }
  return hierarchy.concat(archivedOptions.value)
})

// Minimal options (fast) - before open, include selected items + their ancestors
// so that fullPath can be displayed without loading the entire hierarchy
const minimalOptions = computed(() => {
  if (!props.modelValue) return archivedOptions.value

  const moduleCategories = getCategoriesByModule.value(transformedModuleName.value) || []

  const valueArray = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]

  const collected = []

  valueArray.forEach((id) => {
    if (id == null || isNaN(id)) return
    const path = findValuePathWithItems(moduleCategories, id) || []
    collected.push(...path)
  })

  const byId = {}
  collected.forEach((node) => {
    if (!byId[node.id]) byId[node.id] = node
  })

  const hierarchy = buildHierarchy(Object.values(byId))

  return hierarchy.concat(archivedOptions.value)
})

// Provide lazy options like Vue 2: minimal before open, full after
const lazyOptions = computed(() => {
  const baseOptions = hasOpened.value ? fullOptions.value : minimalOptions.value
  if (attrs['additional-options']) {
    return (attrs['additional-options'] || []).concat(baseOptions)
  }
  return baseOptions
})

const suggestedItem = computed(() => {
  if (props.suggestedValue && !props.modelValue) {
    return lazyOptions.value.find((o) => o.id === props.suggestedValue)
  }
  return null
})

const currentStyle = computed(() => {
  if (suggestedItem.value) {
    return getTagStyleFromColor('#89c53b', preferenceComputed.theme)
  }
  return {}
})

// Methods
const fetchMissingCategories = (missingCategories) => {
  searchCategoriesApi(
    props.moduleName,
    {
      quals: [buildRelationalQualificationStructure('id', 'in', missingCategories, 'long', 'db')],
    },
    undefined,
    undefined,
    { archived: true }
  ).then((data) => {
    archivedOptions.value = Object.freeze(
      (data.items || []).map((c) => ({
        ...c,
        disabled: c.archived || c.disabled,
      }))
    )
  })
}

const handleSuggestedItemSelect = () => {
  emit('update:modelValue', props.suggestedValue)
  emit('blur')
  treePickerRef.value && treePickerRef.value.handleHide()
}

// Lifecycle
onMounted(() => {
  if (props.modelValue) {
    const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
    const flattenedOptions = flattenRecursive(fullOptions.value)
    const allAvailableUserIds = flattenedOptions.map((u) => u.id)
    const missingCategories = v.filter(
      (userId) => allAvailableUserIds.indexOf(userId) === -1 && !isNaN(userId)
    )
    if (missingCategories.length) {
      if (props.validateArchivedValue && !props.multiple) {
        emit('update:modelValue', props.unassignedValue)
      } else {
        fetchMissingCategories(missingCategories)
      }
    }
  }
})

// Expose refs for parent component access
defineExpose({
  treePickerRef,
})
</script>
<style lang="less" scoped>
.suggested-item-container {
  display: flex;
  flex-direction: column;
  cursor: pointer;
  margin: 0 8px;
  padding: 8px;
  border-radius: 4px;

  color: var(--secondary-green);
  background: var(--success-outline-button-hover-bg);
}
</style>
