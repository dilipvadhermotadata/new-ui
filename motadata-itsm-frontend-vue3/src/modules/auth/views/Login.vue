<template>
  <div class="h-100 login-page">
    <SystemLogin v-if="!isCustom" v-bind="$attrs" />
    <CustomLogin v-if="isCustom" :page-content="pageContent" v-bind="$attrs" />
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SystemLogin from './login/system-login.vue'
import CustomLogin from './login/custom-login.vue'
import { useBrandingStore } from '@state/branding'
import { useSsoConfigStore } from '@state/sso-config'
import { QUERY_STRING_TEXT } from '@src/js/static-page-script'
// import { errorToast } from '@motadata/ui'

// Reactive data
const isCustom = ref(false)
const pageContent = ref(undefined)

// Router
const route = useRoute()
const router = useRouter()

// Stores
const brandingStore = useBrandingStore()
const ssoConfigStore = useSsoConfigStore()

// Methods
const fetchSsoConfig = async () => {
  try {
    const data = await ssoConfigStore.fetch()

    // TODO: Implement SSO redirect logic
    // if (data.enforceSsoLoginOnly && !route.query.email) {
    //   return router.replace('/sso-login')
    // }
    // if (data.ssoEnabled && route.query.redirectFrom) {
    //   errorToast('Please login to continue')
    //   return router.replace('/support-portal')
    // }

    return data
  } catch (error) {
    console.error('❌ Failed to fetch SSO config:', error)
    throw error
  }
}

// Watch for branding changes
watch(
  () => brandingStore.branding?.pagesCustomization,
  (newValue) => {
    if (route.query[QUERY_STRING_TEXT] && route.query[QUERY_STRING_TEXT] === 'true') {
      return
    }

    if (newValue) {
      const currentPage = newValue.find((v) => v.pageType === 'page_login')
      if (currentPage?.enabled && currentPage.pageContent) {
        isCustom.value = true
        pageContent.value = currentPage.pageContent
      }
    }
  },
  { immediate: true }
)

// Lifecycle
onMounted(() => {
  fetchSsoConfig()
})
</script>

<style lang="less">
// .login-page {
//   .sso-provider-btn {

//     width: 233px;
//     height: 41px;
//     overflow: hidden;
//     font-size: 14px !important;
//     font-weight: normal !important;
//     color: var(--neutral-dark) !important;
//     text-overflow: ellipsis;
//     background-color: var(--white-regular) !important;
//     border: 1px solid;
//     border-color: var(--border-color) !important;

//     &:hover {
//       background-color: var(--dropdown-hover-bg) !important;
//     }
//   }

//   .provider-img {
//     background-color: var(--white-regular);
//     border-radius: 2px;
//   }
// }
</style>
