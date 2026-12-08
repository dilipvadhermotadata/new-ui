<template>
  <div class="h-100">
    <System500 v-if="!isCustom" v-bind="$attrs" />
    <Custom500 v-if="isCustom" :page-content="pageContent" v-bind="$attrs" />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import System500 from './_500/system-500.vue'
import Custom500 from './_500/custom-500.vue'
import { useBrandingStore } from '@state/branding/brandingStore'
import { QUERY_STRING_TEXT } from '@/js/static-page-script'

defineOptions({
  name: 'Error500',
  // Page meta moved to router configuration in Vue 3
})

const route = useRoute()
const brandingStore = useBrandingStore()

const isCustom = ref(false)
const pageContent = ref(undefined)

watch(
  () => brandingStore.branding?.pagesCustomization,
  (newValue) => {
    if (route.query[QUERY_STRING_TEXT] === 'true') {
      return
    }

    const currentPage = newValue.find((v) => v.pageType === 'page_500')
    if (currentPage?.enabled && currentPage.pageContent) {
      isCustom.value = true
      pageContent.value = currentPage.pageContent
    }
  },
  { immediate: true }
)
</script>
