<template>
  <FlotoContentLoader :loading="loading">
    <CreateWorkflow
      v-if="parentService.id"
      :parent-id="parentService.id"
      :module-name="Constants.SERVICE_CATALOG"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Constants from '@constants'
import CreateWorkflow from '@modules/advanced-workflow/views/create.vue'
import { getServiceCatalogApi } from '../service-catalog-api'

defineOptions({ name: 'CreateServiceCatalogWorkflow' })

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const parentService = ref({})

// created() equivalent
getServiceCatalogApi(route.params.id).then(
  (data) => {
    parentService.value = data
    loading.value = false
  },
  () => router.replace({ name: '404' })
)
</script>
