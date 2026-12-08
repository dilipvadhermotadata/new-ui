<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { patchDownloadStatusOptions } from '@/modules/patch/helpers/options-map'

defineOptions({ name: 'PatchDownloadStatusPicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(patchDownloadStatusOptions()))
</script>
