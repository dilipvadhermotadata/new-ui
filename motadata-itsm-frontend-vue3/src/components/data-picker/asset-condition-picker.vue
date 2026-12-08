<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { assetConditionOptions } from '@/modules/asset/helpers/option-map'

defineOptions({ name: 'AssetConditionPicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(assetConditionOptions()))
</script>
