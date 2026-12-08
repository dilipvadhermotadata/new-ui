<template>
  <div class="h-100 forgot-password-page">
    <SystemForgotPassword v-if="!isCustom" v-bind="$attrs" />
    <CustomForgotPassword v-if="isCustom" :page-content="pageContent" v-bind="$attrs" />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import SystemForgotPassword from './forgot-password/system-forgot-password.vue'
import CustomForgotPassword from './forgot-password/custom-forgot-password.vue'
import { useBrandingStore } from '@state/branding'
import { QUERY_STRING_TEXT } from '@/js/static-page-script'

defineOptions({
  name: 'ForgotPassword',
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
      const currentPage = newValue.find((v) => v.pageType === 'page_forgot_password')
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
.forgot-password-page {
  height: 100%;
}
</style>
