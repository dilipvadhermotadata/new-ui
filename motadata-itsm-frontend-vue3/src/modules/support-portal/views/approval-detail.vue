<template>
  <ApprovalDetail :back-link="backLink" />
</template>

<script setup>
import { computed } from 'vue'
import ApprovalDetail from '@modules/my-approval/views/detail.vue'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'MyApprovalDetail',
})

// Composables
const modulesStore = useModulesStore()

// Computed properties
const backLink = computed(() => {
  return modulesStore.getRoute('my-approvals')
})
</script>
