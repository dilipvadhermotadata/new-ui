<template>
  <FlotoModule>
    <RouterView :key="$route.path" />
  </FlotoModule>
</template>

<script setup>
import { onMounted } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import Constants from '@constants'
import { useCategoryMethods, useCategoryConfigMethods } from '@/state/category/helpers'

defineOptions({ name: 'CategoryModule' })
const { fetchCategories } = useCategoryMethods()
const { fetchCategoryConfig } = useCategoryConfigMethods()

// Fetch hierarchy config once when entering the category module (avoids duplicate call from drawer mount)
onMounted(() => {
  fetchCategoryConfig()
})

onBeforeRouteLeave((to, from) => {
  const moduleName = from.params.moduleName || Constants.REQUEST
  fetchCategories(moduleName)
  fetchCategoryConfig()
})
</script>
