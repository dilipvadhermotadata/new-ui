<script setup>
import { computed, watch, reactive, onMounted, getCurrentInstance } from 'vue'
import { useSourceComputed, useSourceMethods } from '@/state/source/helpers'
import { searchSourceApi } from '@/modules/request-management/source-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'

defineOptions({
  name: 'FlotoSourcePicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: {
    type: [Number, Array],
    default: undefined,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
  validateArchivedValue: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const state = reactive({
  unassignedValue: 0,
  archivedOptions: [],
})

const { sourceOptions } = useSourceComputed()

const options = computed(() => {
  const filteredOptions = sourceOptions.value.filter((c) => !c.archived)
  const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
  const selectedOptions = value.length
    ? sourceOptions.value.filter((o) => value.includes(o.id)).map((o) => ({ ...o, disabled: true }))
    : []
  let availableOptions = filteredOptions
  if (selectedOptions.length) {
    const availableIds = filteredOptions.map((f) => f.id)
    availableOptions = availableOptions.concat(
      selectedOptions.filter((o) => !availableIds.includes(o.id))
    )
  }
  return availableOptions.concat(state.archivedOptions)
})

const fetchMissingItems = (missingItems) => {
  searchSourceApi(
    {
      quals: [buildRelationalQualificationStructure('id', 'in', missingItems, 'long', 'db')],
    },
    undefined,
    undefined,
    { archived: true }
  ).then((data) => {
    state.archivedOptions = Object.freeze(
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
    const instance = getCurrentInstance()
    const additionalOptions = instance?.vnode?.props?.['additional-options'] || []
    const availableOptions = additionalOptions.concat(options.value)
    const allAvailableServiceIds = availableOptions.map((u) => u.id)
    const missingItems = v.filter((id) => !allAvailableServiceIds.includes(id))
    if (missingItems.length) {
      if (props.validateArchivedValue && !instance?.vnode?.props?.multiple) {
        emit('update:modelValue', state.unassignedValue)
      } else {
        fetchMissingItems(missingItems)
      }
    }
  }
})
</script>

<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :unassigned-value="state.unassignedValue"
    :searchable="searchable"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>
