<template>
  <div class="h-100 change-password-for-requester-page">
    <SystemChangePasswordForRequester v-if="!isCustom" v-bind="$attrs" />
    <CustomChangePasswordForRequester v-if="isCustom" :page-content="pageContent" v-bind="$attrs" />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import SystemChangePasswordForRequester from './change-password-for-requester/system-change-password-for-requester.vue'
import CustomChangePasswordForRequester from './change-password-for-requester/custom-change-password-for-requester.vue'
import { useBrandingStore } from '@state/branding'
import { QUERY_STRING_TEXT } from '@/js/static-page-script'

defineOptions({
  name: 'ChangePasswordForRequester',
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
      const currentPage = newValue.find((v) => v.pageType === 'page_requester_reset_password')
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
.change-password-for-requester-page {
  height: 100%;
}
</style>
