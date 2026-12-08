<template>
  <FormRulesProvider :module-name="Constants.TASK">
    <TaskList v-bind="$attrs" />
  </FormRulesProvider>
</template>

<script setup>
import TaskList from './task-list.vue'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import Constants from '@/constants'

defineOptions({ name: 'TaskListView' })
</script>
