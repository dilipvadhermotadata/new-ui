<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { osPlatformOptions } from '@/modules/computer/helpers/options-map'

defineOptions({ name: 'OsPlatformPicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(osPlatformOptions()))
</script>
