<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { patchSourceOptions } from '@/modules/patch/helpers/options-map'

defineOptions({ name: 'PatchSourcePicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(patchSourceOptions()))
</script>
