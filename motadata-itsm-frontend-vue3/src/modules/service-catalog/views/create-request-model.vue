<template>
  <FlotoContentLoader :loading="loading">
    <CreateChangeModel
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
import CreateChangeModel from '@modules/change-model/views/create.vue'
import { getServiceCatalogApi } from '../service-catalog-api'

defineOptions({ name: 'CreateServiceCatalogRequestModel' })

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
