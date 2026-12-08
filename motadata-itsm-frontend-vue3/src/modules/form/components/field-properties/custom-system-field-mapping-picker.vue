<template>
  <FlotoDropdownPicker
    v-model="localValue"
    :options="options"
    :searchable="searchable"
    :as-input="asInput"
    :placeholder="placeholder"
    :disabled="disabled"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getCustomFieldSupportedDataApi } from '@modules/form/form-api'

defineOptions({
  name: 'CustomSystemFieldMappingPicker',
})

// Props
const props = defineProps({
  modelValue: { type: [Array, String, Number], default: undefined },
  searchable: { type: Boolean, default: true },
  asInput: { type: Boolean, default: true },
  fieldType: { type: String, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  placeholder: { type: String, default: '' },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Reactive data
const list = ref([])
const unassignedValue = 0

// Computed properties
const options = computed(() => {
  return list.value
})

// Local value computed property with getter and setter
const localValue = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

// Lifecycle
onMounted(() => {
  getCustomFieldSupportedDataApi(props.moduleName, props.fieldType).then((data) => {
    const options = (list.value = data)
    if (props.modelValue) {
      const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
      const archivedValue = value.filter((v) => options.map((o) => o.key).indexOf(v) === -1)
      if (archivedValue.length) {
        const v = value.filter((v) => options.map((o) => o.key).indexOf(v) >= 0)
        emit('update:modelValue', v)
      }
    }
    return options
  })
})
</script>
