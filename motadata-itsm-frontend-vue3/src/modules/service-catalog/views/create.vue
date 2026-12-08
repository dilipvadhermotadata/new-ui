<template>
  <ServiceCatalogForm
    :default-value="defaultValue"
    :processing="processing"
    @submit="handleCreateServiceCatalog"
  />
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import ServiceCatalogForm from '../components/service-catalog-form.vue'
import { createServiceCatalogApi } from '../service-catalog-api'

defineOptions({ name: 'CreateServiceCatalog' })

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const defaultValue = {
  image: '/service-placeholder-1.png',
  status: 'draft',
  categoryId: route.query.categoryId ? Number(route.query.categoryId) : undefined,
  amount: 0,
}

const processing = ref(false)

function handleCreateServiceCatalog(data) {
  processing.value = true
  createServiceCatalogApi(data)
    .then(({ id }) => {
      processing.value = false
      router.push(getModuleRoute('service-catalog', 'edit', { params: { id } }))
    })
    .finally(() => (processing.value = false))
}
</script>
