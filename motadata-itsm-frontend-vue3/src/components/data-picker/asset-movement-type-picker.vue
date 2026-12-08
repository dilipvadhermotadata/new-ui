<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { assetMovementTypeOptions } from '@/modules/asset-management/helpers/option-map'

defineOptions({ name: 'AssetMovementTypePicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(assetMovementTypeOptions()))
</script>
