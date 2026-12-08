<template>
  <FlotoContentLoader :loading="loading">
    <PrintTemplateCreate
      v-if="parentService.id"
      :module-name="Constants.SERVICE_CATALOG"
      :parent-id="parentService.id"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Constants from '@constants'
import PrintTemplateCreate from '@modules/print-template/views/create.vue'
import { getServiceCatalogApi } from '../service-catalog-api'

defineOptions({ name: 'CreateServiceCatalogPrintTemplate' })

const route = useRoute()
const router = useRouter()
const loading = ref(false)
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
