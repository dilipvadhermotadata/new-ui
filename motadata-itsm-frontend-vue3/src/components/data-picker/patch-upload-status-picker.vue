<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { patchUploadStatusOptions } from '@/modules/patch/helpers/options-map'

defineOptions({ name: 'PatchUploadStatusPicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(patchUploadStatusOptions()))
</script>
