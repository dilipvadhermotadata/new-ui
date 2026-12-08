<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :searchable="searchable"
    :multiple="multiple"
    :mandatory="mandatory"
    :model-value="modelValue"
    @update:model-value="handleUpdate"
  />
</template>

<script setup>
import { computed, onMounted, useAttrs } from 'vue'
import { useTaskComputed, useTaskMethods } from '@/state/task'

const attrs = useAttrs()

defineOptions({ name: 'FlotoTaskTypePicker', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: [Number, String], default: undefined },
  searchable: { type: Boolean, default: true },
  excludedTypes: { type: Array, default: () => [] },
  mandatory: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value', 'set-default-value'])

const { taskTypeOptions } = useTaskComputed()
const { initTaskType } = useTaskMethods()

const currentOptions = computed(() => {
  let currentList = taskTypeOptions.value || []
  if (props.excludedTypes.length) {
    currentList = currentList.filter(
      (t) => !props.excludedTypes.includes((t.systemName || '').toLowerCase())
    )
  }
  return currentList
})

const options = computed(() => currentOptions.value)

// Event handlers
const handleUpdate = (value) => {
  emit('update:model-value', value)
}

const handleChange = (value) => {
  emit('update:model-value', value)
}

// Set default value if needed
function setDefaultValue() {
  const defaultValueSystemName = attrs['defalut-task-type-system-name'] || 'Implementation'
  const value = props.modelValue
  const multiple = props.multiple

  if (!multiple && !value && props.mandatory && defaultValueSystemName) {
    const defaultValue = options.value.find(
      (v) => (v.systemName || '').toLowerCase() === defaultValueSystemName.toLowerCase()
    )
    if (defaultValue) {
      emit('update:model-value', defaultValue.key)
      emit('set-default-value', defaultValue.key)
    }
  }
}

onMounted(() => {
  // Self-heal: task types are warmed only by the task/project/ticket bootstraps,
  // so a persisted task-type id shown in another context (e.g. support-portal
  // change detail) renders "---". Warm the bucket when it's cold; init() dedups
  // when already loaded, so warmed pages incur no extra request.
  if (!options.value.length) initTaskType()
  setDefaultValue()
})
</script>
