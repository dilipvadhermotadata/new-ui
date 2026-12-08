<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { onBeforeRouteLeave } from 'vue-router'
import Constants from '@constants'
import { useFormMethods } from '@/state/form/helpers'
import { useAssetTypeMethods } from '@/state/asset-type/helpers'
import { useCiTypeMethods } from '@/state/ci-type/helpers'
import { useCategoryMethods } from '@/state/category/helpers'
import { useProductTypeMethods } from '@/state/product-type/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useInitAssetManagement } from '../composables/useInitAssetManagement'

defineOptions({ name: 'AssetManagementModule' })

const { fetchAssetForm } = useFormMethods()
const { fetchAssetTypes } = useAssetTypeMethods()
const { fetchCiTypes } = useCiTypeMethods()
const { fetchCategories } = useCategoryMethods()
const { fetchProductTypes } = useProductTypeMethods()

const modulesStore = useModulesStore()
modulesStore.setCurrentModule('asset-management')

const initAssetManagement = useInitAssetManagement()
initAssetManagement()

onBeforeRouteLeave((to, from, next) => {
  if (from.name.indexOf('software-category') >= 0) {
    fetchCategories(Constants.ASSET_SOFTWARE)
  }
  if (from.name.indexOf('assettype') >= 0 || from.name.indexOf('-asset-type') >= 0) {
    fetchAssetForm()
    fetchAssetTypes()
  }
  if (from.name.indexOf('citype') >= 0 || from.name.indexOf('-asset-type') >= 0) {
    fetchAssetForm()
    fetchCiTypes()
  }
  if (from.name.indexOf('product-type') >= 0) {
    fetchProductTypes()
  }
  next()
})
</script>
