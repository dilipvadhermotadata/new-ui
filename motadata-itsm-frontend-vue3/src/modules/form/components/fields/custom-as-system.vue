<template>
  <component
    :is="inputComponent"
    :model-value="modelValue"
    :as-input="asInput"
    :allow-clear="allowClear"
    :mandatory="!allowClear"
    v-bind="computedAttrs"
    :disabled="disabled"
    :module-name="parentModuleName"
    :only-leaf-node-selectable="onlyLeafNodeSelectable"
    ignore-heirarchy-config
    v-on="listeners"
    @requesterIdSelected="$emit('customAsSystemRequesterIdSelected', $event)"
    @change="$emit('change', $event)"
    @update:model-value="handleModelValueUpdate"
  />
</template>

<script setup>
import { computed, useAttrs } from 'vue'
import constants from '@constants'

defineOptions({
  name: 'CustomAsSystemPicker',
  inheritAttrs: false,
})

const props = defineProps({
  moduleName: { type: String, default: undefined },
  fieldReferenceType: { type: String, required: true },
  modelValue: { type: [Number, String, Array], default: undefined },
  asInput: {
    type: Boolean,
    default: true,
  },
  disabled: { type: Boolean, default: false },
  readOnly: { type: Boolean, default: false },
  allowClear: {
    type: Boolean,
    default: true,
  },
  onlyLeafNodeSelectable: { type: Boolean, default: false },
})

const emit = defineEmits(['customAsSystemRequesterIdSelected', 'change', 'update:modelValue'])

// Handle v-model updates
const handleModelValueUpdate = (value) => {
  emit('update:modelValue', value)
}

const attrs = useAttrs()

// Computed properties
const componentMap = computed(() => {
  return {
    technician_group: 'FlotoTechnicianGroupPicker',
    requester_group: 'FlotoRequesterGroupPicker',
    department: 'FlotoDepartmentPicker',
    location: 'FlotoLocationPicker',
    category: 'FlotoCategoryPicker',
    requester: 'FlotoRequesterPicker',
    technician: 'FlotoTechnicianPicker',
  }
})

const parentModuleName = computed(() => {
  if (
    ['category'].indexOf(props.fieldReferenceType) >= 0 &&
    [
      constants.ASSET_HARDWARE,
      constants.ASSET_SOFTWARE,
      constants.ASSET_NON_IT,
      constants.ASSET_CONSUMABLE,
    ].indexOf(props.moduleName) >= 0
  ) {
    return constants.ASSET
  }
  return props.moduleName
})

const isDropdownField = computed(() => {
  return inputComponent.value.indexOf('Picker') >= 0
})

const inputComponent = computed(() => {
  return componentMap.value[props.fieldReferenceType]
})

const computedAttrs = computed(() => {
  const {
    type,
    additionalOptions,
    changeTechnicianOnGroupChange,
    options, // Filter out options - system pickers fetch their own data
    onRequesterSelected,
    onRequesterIdSelected,
    ...rest
  } = attrs
  if (['category', 'department', 'location'].indexOf(props.fieldReferenceType) >= 0) {
    rest.fullPath = true
  }
  if (attrs.applyFormRules && props.fieldReferenceType === 'requester') {
    rest.fullObject = true
  }
  rest['group-id'] = 0
  rest['validate-archived-value'] = false
  return rest
})

const listeners = computed(() => {
  const {
    onRequesterSelected,
    onRequesterIdSelected,
    'onUpdate:modelValue': onUpdateModelValue,
    ...rest
  } = attrs
  return rest
})
</script>
