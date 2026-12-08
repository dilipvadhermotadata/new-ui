<template>
  <AppInstanceList :resource-id="formData.id" :resource="formData" />
</template>

<script setup>
defineOptions({ name: 'AppConfigurationForm' })

import AppInstanceList from './app-instance-container/app-instance-list.vue'

defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})
</script>
