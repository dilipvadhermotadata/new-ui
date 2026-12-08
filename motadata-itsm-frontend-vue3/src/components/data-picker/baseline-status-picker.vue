<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { baselineStatusOtions } from '@/modules/asset-management/helpers/option-map'

defineOptions({ name: 'BaselineStatusPicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(baselineStatusOtions()))
</script>
