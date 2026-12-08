<template>
  <div class="h-100 signup-page">
    <SystemSignup v-if="!isCustom" v-bind="$attrs" />
    <CustomSignup v-if="isCustom" :page-content="pageContent" v-bind="$attrs" />
  </div>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import SystemSignup from './signup/system-signup.vue'
import CustomSignup from './signup/custom-signup.vue'
import { useBrandingStore } from '@state/branding'
import { QUERY_STRING_TEXT } from '@/js/static-page-script'

defineOptions({
  name: 'Signup',
})

// Reactive data
const isCustom = ref(false)
const pageContent = ref(undefined)

// Router
const route = useRoute()

// Stores
const brandingStore = useBrandingStore()

// Computed properties
const branding = computed(() => {
  return brandingStore.branding || {}
})

// Watchers
watch(
  () => branding.value.pagesCustomization,
  (newValue) => {
    if (route.query[QUERY_STRING_TEXT] && route.query[QUERY_STRING_TEXT] === 'true') {
      return
    }

    if (newValue && Array.isArray(newValue)) {
      const currentPage = newValue.find((v) => v.pageType === 'page_requester_self_register')
      if (currentPage && currentPage.enabled && currentPage.pageContent) {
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

<style scoped>
.signup-page {
  height: 100%;
}
</style>
