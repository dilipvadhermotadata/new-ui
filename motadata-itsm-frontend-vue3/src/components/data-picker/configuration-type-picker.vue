<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { configurationTypeOptions } from '@/modules/remote-deployment/helpers/options-map'

defineOptions({ name: 'ConfigurationTypePicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(configurationTypeOptions()))
</script>
