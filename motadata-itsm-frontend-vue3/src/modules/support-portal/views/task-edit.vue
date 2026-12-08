<template>
  <FormRulesProvider :module-name="Constants.TASK">
    <TaskEdit v-bind="$attrs" />
  </FormRulesProvider>
</template>

<script setup>
import TaskEdit from '@/modules/my-tasks/views/edit.vue'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import Constants from '@/constants'

defineOptions({ name: 'SupportPortalTaskEdit' })
</script>
