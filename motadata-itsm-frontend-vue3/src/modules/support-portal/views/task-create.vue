<template>
  <FormRulesProvider :module-name="Constants.TASK">
    <TaskCreate v-bind="$attrs" />
  </FormRulesProvider>
</template>

<script setup>
import TaskCreate from '@/modules/my-tasks/views/create.vue'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import Constants from '@/constants'

defineOptions({ name: 'SupportPortalTaskCreate' })
</script>
