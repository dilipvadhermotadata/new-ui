<template>
  <div class="h-100 multi-factor-auth-login-page">
    <SystemMultiFactorAuthLogin v-if="!isCustom" v-bind="$attrs" />
    <CustomMultiFactorAuthLogin v-if="isCustom" :page-content="pageContent" v-bind="$attrs" />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import SystemMultiFactorAuthLogin from './two-factor-auth-login/system-multi-factor-auth-login.vue'
import CustomMultiFactorAuthLogin from './two-factor-auth-login/custom-multi-factor-auth-login.vue'
import { useBrandingStore } from '@state/branding'
import { QUERY_STRING_TEXT } from '@/js/static-page-script'

defineOptions({
  name: 'MultiFactorAuthLogin',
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
      const currentPage = newValue.find((v) => v.pageType === 'page_mfa')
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
.multi-factor-auth-login-page {
  height: 100%;
}
</style>
