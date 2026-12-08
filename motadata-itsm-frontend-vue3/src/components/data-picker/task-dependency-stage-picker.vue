<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" />
</template>

<script setup>
import { computed } from 'vue'
import Range from 'lodash/range'
import DeepClone from 'lodash/cloneDeep'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

defineOptions({
  name: 'TaskDependencyStagePicker',
})

const _t = getRootPluaralTranslator()
const t = getRootTranslator()
const unassignedValue = null

const taskDependencyStageOptions = () => {
  const stages = []
  Range(1, 16).forEach((r) => {
    stages.push({ text: `${t('stage_count', { count: r })}`, key: r })
  })
  return stages
}

const options = computed(() => DeepClone(taskDependencyStageOptions()))
</script>
