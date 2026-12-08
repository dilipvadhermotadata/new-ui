<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { vulnApprovalStatusOptions } from '@/modules/vulnerability/helpers/options-map'

defineOptions({ name: 'VulnApprovalStatusPicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(vulnApprovalStatusOptions()))
</script>
