<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :unassigned-value="unassignedValue"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import {
  returnableTypeOptions,
  transferTypeOptions,
} from '@/modules/asset-management/helpers/option-map'

defineOptions({
  name: 'AssetMovementReturnableTypePicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: undefined,
  },
  type: {
    type: String,
    default: 'send_to_repair',
  },
})

const emit = defineEmits(['update:modelValue'])

const unassignedValue = null

const options = computed(() => {
  if (props.type === 'asset_transfer') {
    return DeepClone(transferTypeOptions())
  }
  return DeepClone(returnableTypeOptions())
})
</script>
