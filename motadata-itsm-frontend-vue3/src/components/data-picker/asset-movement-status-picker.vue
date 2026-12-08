<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { assetMovementStatusOptions } from '@/modules/asset-management/helpers/option-map'

defineOptions({ name: 'AssetMovementStatusPicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(assetMovementStatusOptions()))
</script>
