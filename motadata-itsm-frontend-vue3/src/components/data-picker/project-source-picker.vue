<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import { ProjectSourceOptions } from './project-source-options.js'

defineOptions({ name: 'ProjectSourcePicker' })

const { __tc } = useI18n()
const unassignedValue = ref(null)

const options = computed(() => DeepClone(ProjectSourceOptions()))
</script>
