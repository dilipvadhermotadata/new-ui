<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { patchStatusOptions } from '@/modules/patch/helpers/options-map'

defineOptions({ name: 'PatchStatusPicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(patchStatusOptions()))
</script>
