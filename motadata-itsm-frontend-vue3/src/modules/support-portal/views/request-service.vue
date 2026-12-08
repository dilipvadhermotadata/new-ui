<template>
  <FlotoFixedView>
    <RequestServicePage
      :back-link="
        modulesStore.getRoute('service-list', {
          params: {
            ...(route.params.searchTerm ? { searchTerm: route.params.searchTerm } : {}),
          },
        })
      "
      :created-link="(id) => modulesStore.getRoute('view-request', { params: { id } })"
    />
  </FlotoFixedView>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import RequestServicePage from '@/modules/service-catalog/views/request-service.vue'

defineOptions({
  name: 'RequestService',
})

// Composables
const route = useRoute()
const modulesStore = useModulesStore()
</script>
