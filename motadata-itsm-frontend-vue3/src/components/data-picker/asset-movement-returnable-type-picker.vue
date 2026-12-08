<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import {
  returnableTypeOptions,
  transferTypeOptions,
} from '@/modules/asset-management/helpers/option-map'

defineOptions({ name: 'AssetMovementReturnableTypePicker' })

const props = defineProps({
  type: {
    type: String,
    default: 'send_to_repair',
  },
})

const unassignedValue = ref(null)

const options = computed(() => {
  return props.type === 'asset_transfer'
    ? DeepClone(transferTypeOptions())
    : DeepClone(returnableTypeOptions())
})
</script>
