<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { commandStateOptions } from '@/modules/patch/helpers/options-map'

defineOptions({ name: 'CommandStatePicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(commandStateOptions()))
</script>
