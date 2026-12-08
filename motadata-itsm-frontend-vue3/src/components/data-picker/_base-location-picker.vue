<template>
  <FlotoTreePicker
    :options="lazyOptions"
    :value="modelValue"
    searchable
    :placeholder="placeholderText"
    :unassigned-value="unassignedValue"
    :multiple="multiple"
    v-bind="attrs"
    :as-input="asInput"
    :only-leaf-node-selectable="isOnlyLeafNodeSelectable"
    @blur="emit('blur')"
    @show="hasOpened = true"
    @update:value="emit('update:modelValue', $event)"
    @selected="emit('selected', $event)"
  >
    <template #trigger="slotData">
      <slot name="trigger" v-bind="slotData"></slot>
    </template>
  </FlotoTreePicker>
</template>

<script setup>
import { ref, computed, onMounted, useAttrs } from 'vue'
import SortBy from 'lodash/sortBy'
import { flattenRecursive, buildHierarchy, findValuePathWithItems } from '@/data/recursive'
import { useI18n } from '@/composables/useI18n'
import {
  useLocationComputed,
  useLocationConfigComputed,
  useLocationMethods,
} from '@/state/location'
import constants from '@/constants'

defineOptions({
  name: 'FlotoLocationPicker',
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
  onlyLeafNodeSelectable: { type: Boolean, default: true },
  asInput: { type: Boolean, default: true },
  ignoreHeirarchyConfig: { type: Boolean, default: false },
})

const emit = defineEmits(['blur', 'update:modelValue', 'selected'])

const { tc } = useI18n()
const attrs = useAttrs()

const archivedOptions = ref([])
const hasOpened = ref(false)

const { locationOptions } = useLocationComputed()
const { resolveLocations } = useLocationMethods()
// Kept undestructured so the per-module leaf-node flag can be looked up by key.
const locationConfigComputed = useLocationConfigComputed()

// Full options - after open
const fullOptions = computed(() => {
  const flattenedOptions = flattenRecursive(locationOptions.value)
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
// This supports fullPath display without loading the entire hierarchy
const minimalOptions = computed(() => {
  if (!props.modelValue) return archivedOptions.value

  const tree = locationOptions.value || []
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

const transformedModuleName = computed(() => {
  if (props.moduleName === constants.SERVICE_CATALOG) {
    return constants.REQUEST
  }
  return props.moduleName
})

const isOnlyLeafNodeSelectable = computed(() => {
  if (props.onlyLeafNodeSelectable) {
    if (props.ignoreHeirarchyConfig) {
      return props.onlyLeafNodeSelectable
    }
    return (
      locationConfigComputed[`${transformedModuleName.value}OnlyLeafNodeSelectable`]?.value || false
    )
  }
  return false
})

const fetchMissingLocations = (locationIds) => {
  resolveLocations(locationIds).then((items) => {
    archivedOptions.value = Object.freeze(
      items.map((c) => ({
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
    const missingLocations = v.filter(
      (userId) => allAvailableUserIds.indexOf(userId) === -1 && !isNaN(userId)
    )
    if (missingLocations.length) {
      if (props.validateArchivedValue && !props.multiple) {
        emit('update:modelValue', props.unassignedValue)
      } else {
        fetchMissingLocations(missingLocations)
      }
    }
  }
})

const placeholderText = computed(() => {
  return props.placeholder || tc('select')
})
</script>
