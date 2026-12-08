<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :unassigned-value="state.unassignedValue"
    :searchable="searchable"
    :mandatory="mandatory"
    :validate-archived-value="validateArchivedValue"
    :multiple="multiple"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { computed, watch, reactive, useAttrs, onMounted, nextTick } from 'vue'
import { getDropdownItemValue } from '@/utils/value'
import { useProjectTypeComputed, useProjectTypeMethods } from '@/state/project-type'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { getProjectTypesApi } from '@/modules/project-management/project-management-api'

defineOptions({
  name: 'FlotoProjectTypePicker',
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
  mandatory: {
    type: Boolean,
    default: false,
  },
  validateArchivedValue: {
    type: Boolean,
    default: false,
  },
  multiple: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['change', 'update:modelValue'])

const state = reactive({
  unassignedValue: 0,
  archivedOptions: [],
})

const { projectTypeOptions, isProjectTypeLoadedOption } = useProjectTypeComputed()
const { fetchProjectTypes } = useProjectTypeMethods()

const options = computed(() => {
  // @TODO when value is given and total is more than 1000 then we need to use search api to get items
  const optionsValue = projectTypeOptions.value
  const filteredOptions = optionsValue.filter((c) => !c.archived)
  const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
  const selectedOptions = value.length
    ? optionsValue.filter((o) => value.indexOf(o.id) >= 0).map((o) => ({ ...o, disabled: true }))
    : []
  let availableOptions = filteredOptions
  if (selectedOptions.length) {
    const availableIds = filteredOptions.map((f) => f.id)
    availableOptions = availableOptions.concat(
      selectedOptions.filter((o) => availableIds.indexOf(o.id) === -1)
    )
  }
  return availableOptions.concat(state.archivedOptions)
})

const setDefaultValue = () => {
  if (isProjectTypeLoadedOption.value && !props.modelValue && props.mandatory) {
    const defaultValue = options.value[0]
    if (defaultValue) {
      nextTick(() => {
        emit('change', defaultValue.key)
      })
    }
  }
}

const fetchMissingItems = (missingItems) => {
  if (!isProjectTypeLoadedOption.value || !missingItems.length) {
    return
  }
  getProjectTypesApi(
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
  if (!isProjectTypeLoadedOption.value) {
    fetchProjectTypes()
  } else {
    setDefaultValue()
  }
})

watch(
  () => isProjectTypeLoadedOption.value,
  () => {
    setDefaultValue()
  },
  { immediate: true }
)

// useAttrs, not getCurrentInstance() in the watcher: that is null when the watcher re-fires, so
// an extra option (the condition builder's None) read as a missing id and its fetch listed all twice.
const attrs = useAttrs()

watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue) {
      const v = Array.isArray(newValue) ? newValue : [newValue]
      const availableOptions = attrs['additional-options']
        ? (attrs['additional-options'] || []).concat(options.value)
        : options.value
      const allAvailableServiceIds = availableOptions.map((u) => getDropdownItemValue(u))
      const missingItems = v.filter((id) => allAvailableServiceIds.indexOf(id) === -1)
      if (missingItems.length) {
        if (props.validateArchivedValue && !props.multiple) {
          emit('change', state.unassignedValue)
        } else {
          fetchMissingItems(missingItems)
        }
      }
    }
  },
  { immediate: true }
)
</script>
