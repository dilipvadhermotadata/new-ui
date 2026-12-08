<template>
  <div class="h-100">
    <System404 v-if="!isCustom" v-bind="$attrs" />
    <Custom404 v-if="isCustom" :page-content="pageContent" v-bind="$attrs" />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import System404 from './_404/system-404.vue'
import Custom404 from './_404/custom-404.vue'
import { useBrandingStore } from '@state/branding/brandingStore'
import { QUERY_STRING_TEXT } from '@/js/static-page-script'

defineOptions({
  name: 'Error404',
  page: {
    title: '404NotFound',
    meta: [{ name: 'description', content: '404' }],
  },
})

const route = useRoute()
const brandingStore = useBrandingStore()

const isCustom = ref(false)
const pageContent = ref(undefined)

// Watch for branding pagesCustomization changes (equivalent to Vue 2 branding mixin)
watch(
  () => brandingStore.branding?.pagesCustomization,
  (newValue) => {
    // Skip custom page if system page query parameter is present
    if (route.query[QUERY_STRING_TEXT] && route.query[QUERY_STRING_TEXT] === 'true') {
      return
    }

    // Find page_404 configuration
    if (newValue && Array.isArray(newValue)) {
      const currentPage = newValue.find((v) => v.pageType === 'page_404')
      if (currentPage?.enabled && currentPage.pageContent) {
        isCustom.value = true
        pageContent.value = currentPage.pageContent
      } else {
        isCustom.value = false
        pageContent.value = undefined
      }
    }
  },
  { immediate: true }
)
</script>
