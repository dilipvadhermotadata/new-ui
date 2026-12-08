<template>
  <FormRulesProvider :module-name="constants.TASK">
    <TaskList v-bind="$attrs" />
  </FormRulesProvider>
</template>

<script setup>
import FormRulesProvider from '@components/providers/form-rules-provider/form-rules-provider.vue'
import TaskList from './list.vue'

defineOptions({ name: 'ListView' })

// Constants
const constants = {
  TASK: 'task',
}
</script>
