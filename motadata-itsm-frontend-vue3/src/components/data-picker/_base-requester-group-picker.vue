<script setup>
import { computed, watch, reactive, onMounted, useAttrs } from 'vue'
import { useUserGroupComputed, useUserGroupMethods } from '@/state/user-group'
import { getGroupsApi } from '@/modules/user-groups/user-groups-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'

defineOptions({
  name: 'FlotoRequesterGroupPicker',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  modelValue: {
    type: [Number, Array],
    default: undefined,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
  overlayClassName: {
    type: String,
    default: 'picker-overlay wide-picker-overlay',
  },
})

// Emits
const emit = defineEmits(['change', 'update:modelValue'])

// Data / Reactive State
const state = reactive({
  unassignedValue: 0,
  archivedOptions: [],
})

const { requesterGroupsOptions } = useUserGroupComputed()
const { fetchRequesterGroups: loadRequesterGroups } = useUserGroupMethods()

// Own the fetch here so callers don't have to prefetch eagerly; the store no-ops when already loaded.
onMounted(() => loadRequesterGroups())

// Computed
const options = computed(() => {
  return requesterGroupsOptions.value.concat(state.archivedOptions)
})

// Methods
const fetchRequesterGroups = (missingItems) => {
  getGroupsApi(
    'requester',
    {
      quals: [buildRelationalQualificationStructure('id', 'in', missingItems, 'long', 'db')],
    },
    undefined,
    undefined,
    { archived: true }
  ).then((data) => {
    state.archivedOptions = Object.freeze(
      (data.items || []).map((c) => ({
        key: c.id,
        text: c.name,
        disabled: c.archived || c.disabled,
        archived: c.archived,
      }))
    )
  })
}

// Watcher for value prop
// useAttrs, not getCurrentInstance() in the watcher: that is null when the watcher re-fires, so
// an extra option (the condition builder's None) read as a missing id and its fetch listed all twice.
const attrs = useAttrs()

watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue) {
      const v = Array.isArray(newValue) ? newValue : [newValue]
      const allAvailableIds = (attrs['additional-options'] || [])
        .concat(options.value)
        .map((u) => u.key || u.id || u.value)
      const missingItems = v.filter((userId) => allAvailableIds.indexOf(userId) === -1)
      if (missingItems.length) {
        fetchRequesterGroups(missingItems)
      }
    }
  },
  { immediate: true }
)
</script>

<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :unassigned-value="state.unassignedValue"
    :searchable="searchable"
    :overlay-class-name="overlayClassName"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>
