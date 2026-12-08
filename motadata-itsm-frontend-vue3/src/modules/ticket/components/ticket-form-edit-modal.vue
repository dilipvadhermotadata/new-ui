<template>
  <FormHelperProvider>
    <TicketFormEdit v-bind="$attrs" />
  </FormHelperProvider>
</template>

<script setup>
import TicketFormEdit from './ticket-form-edit.vue'
import FormHelperProvider from '@/components/form-helper/form-helper-provider.vue'

defineOptions({
  name: 'TicketFormEditModal',
})
</script>
