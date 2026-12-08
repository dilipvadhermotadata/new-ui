<template>
  <FlotoTreePicker
    :options="lazyOptions"
    :value="modelValue"
    searchable
    :placeholder="placeholderText"
    :unassigned-value="unassignedValue"
    :multiple="multiple"
    :full-path="fullPath"
    v-bind="$attrs"
    :as-input="asInput"
    :only-leaf-node-selectable="isOnlyLeafNodeSelectable"
    @blur="$emit('blur')"
    @show="hasOpened = true"
    @update:model-value="$emit('update:modelValue', $event)"
    @selected="$emit('selected', $event)"
  >
    <template #trigger="slotData">
      <slot name="trigger" v-bind="slotData"> </slot>
    </template>
  </FlotoTreePicker>
</template>

<script setup>
import { ref, computed, onMounted, useAttrs } from 'vue'
import SortBy from 'lodash/sortBy'
import { flattenRecursive, buildHierarchy, findValuePathWithItems } from '@data/recursive'
import {
  useDepartmentComputed,
  useDepartmentConfigComputed,
  getDepartmentsApi,
} from '@/state/department'
import { buildRelationalQualificationStructure } from '@data/qualification'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'FlotoDepartmentPicker',
  inheritAttrs: false,
})

const props = defineProps({
  moduleName: { type: String, default: undefined },
  validateArchivedValue: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
  placeholder: {
    type: String,
    default: undefined,
  },
  unassignedValue: { type: [String, Number], default: 0 },
  modelValue: { type: [Number, Array, String], default: undefined },
  asInput: { type: Boolean, default: true },
  onlyLeafNodeSelectable: { type: Boolean, default: true },
  fullPath: { type: Boolean, default: false },
  ignoreHeirarchyConfig: { type: Boolean, default: false },
})

const emit = defineEmits(['blur', 'update:modelValue', 'selected'])

const { tc } = useI18n()
const attrs = useAttrs()
const { departmentOptions } = useDepartmentComputed()
// Kept undestructured so the per-module leaf-node flag can be looked up by key.
const departmentConfigComputed = useDepartmentConfigComputed()

const archivedOptions = ref([])
const hasOpened = ref(false)

const placeholderText = computed(() => {
  return props.placeholder || tc('select')
})

const transformedModuleName = computed(() => {
  if (props.moduleName === Constants.SERVICE_CATALOG) {
    return Constants.REQUEST
  }
  return props.moduleName
})

const isOnlyLeafNodeSelectable = computed(() => {
  if (props.onlyLeafNodeSelectable && transformedModuleName.value) {
    if (props.ignoreHeirarchyConfig) {
      return props.onlyLeafNodeSelectable
    }
    return (
      departmentConfigComputed[`${transformedModuleName.value}OnlyLeafNodeSelectable`]?.value ||
      false
    )
  }
  return false
})

// Full tree - compute after open
const fullOptions = computed(() => {
  const deptOptions = departmentOptions.value
  const flattenedOptions = flattenRecursive(deptOptions)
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

// Minimal options - selected items + their ancestors before open
// This allows fullPath display without loading the full hierarchy
const minimalOptions = computed(() => {
  if (!props.modelValue) return archivedOptions.value

  const tree = departmentOptions.value || []
  const valueArray = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]

  const collected = []

  valueArray.forEach((id) => {
    if (id == null || isNaN(id)) return
    const path = findValuePathWithItems(tree, id) || []
    collected.push(...path)
  })

  const byId = {}
  collected.forEach((node) => {
    if (!byId[node.id]) byId[node.id] = node
  })

  const hierarchy = buildHierarchy(Object.values(byId))

  return hierarchy.concat(archivedOptions.value)
})

const lazyOptions = computed(() => {
  const base = hasOpened.value ? fullOptions.value : minimalOptions.value
  if (attrs['additional-options']) {
    return (attrs['additional-options'] || []).concat(base)
  }
  return base
})

const fetchMissingDepartments = (departmentIds) => {
  getDepartmentsApi(
    {
      quals: [buildRelationalQualificationStructure('id', 'in', departmentIds, 'long', 'db')],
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

onMounted(() => {
  if (props.modelValue) {
    const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
    const flattenedOptions = attrs['additional-options']
      ? (attrs['additional-options'] || []).concat(flattenRecursive(fullOptions.value))
      : flattenRecursive(fullOptions.value)
    const allAvailableUserIds = flattenedOptions.map((u) => u.id)
    const missingDepartments = v.filter(
      (userId) => allAvailableUserIds.indexOf(userId) === -1 && !isNaN(userId)
    )
    if (missingDepartments.length) {
      if (props.validateArchivedValue && !props.multiple) {
        emit('update:modelValue', props.unassignedValue)
      } else {
        fetchMissingDepartments(missingDepartments)
      }
    }
  }
})
</script>
