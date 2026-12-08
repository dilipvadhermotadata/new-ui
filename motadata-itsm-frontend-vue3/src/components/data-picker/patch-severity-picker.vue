<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { patchSeverityOptions } from '@/modules/patch/helpers/options-map'

defineOptions({ name: 'PatchSeverityPicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(patchSeverityOptions()))
</script>
