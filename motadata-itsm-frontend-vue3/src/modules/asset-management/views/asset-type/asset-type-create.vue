<template>
  <AssetTypeForm
    :default-value="defaultValue"
    :processing="processing"
    @submit="handleCreateAssetType"
  />
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import Constants from '@/constants'
import AssetTypeForm from '../../components/asset-type/asset-type-form.vue'
import { createAssetTypeApi } from '../../api/asset-type-api.js'
import { useAssetTypeMethods } from '@/state/asset-type/helpers'
import { useCiTypeMethods } from '@/state/ci-type/helpers'

defineOptions({ name: 'CreateAssetType' })

const route = useRoute()
const router = useRouter()
const modules = useModules()
const { fetchAssetTypes } = useAssetTypeMethods()
const { fetchCiTypes } = useCiTypeMethods()

const defaultValue = {}
const processing = ref(false)

const handleCreateAssetType = (data) => {
  processing.value = true
  createAssetTypeApi(route.query.moduleName, route.query.type, data)
    .then(({ id }) => {
      const refreshFn =
        route.query.moduleName === Constants.CMDB ? fetchCiTypes : fetchAssetTypes
      return refreshFn({ force: true }).then(() => {
        processing.value = false
        router.push(
          modules.getModuleRoute('asset-management', 'edit-asset-type', {
            params: { id },
            query: {
              ...route.query,
            },
          })
        )
      })
    })
    .finally(() => (processing.value = false))
}
</script>
