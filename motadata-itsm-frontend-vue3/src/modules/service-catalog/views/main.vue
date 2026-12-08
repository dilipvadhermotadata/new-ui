<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <!-- Header removed for now. This module routes outside /admin, so
           admin/views/main.vue never renders the shell header for it — it was
           mirrored here from the same module-map metadata. Uncomment this block
           (plus `showAdminHeader` and its imports in the script) to restore it.
      <div v-if="showAdminHeader" class="admin-shell__page-header">
        <AdminPageHeader
          :title="__rootT('service_catalog')"
          :description="__mt(ITEM_META['service-catalog'].description)"
          :guide-link="ITEM_DOC_LINKS['service-catalog']"
        />
      </div>
      -->
      <RouterView :key="route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
defineOptions({ name: 'ServiceCatalogMain' })

import { computed, ref, watch, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useCategoryMethods } from '@state/category/helpers'
import { useModulesStore } from '@state/modulesStore'
import { useAdminSidebar } from '@modules/admin/use-admin-sidebar'
// Header commented out in the template — restore these with it.
// import AdminPageHeader from '@modules/admin/components/admin-page-header.vue'
// import { __rootT, __mt } from '@modules/admin/admin-module-map/translators'
// import { ITEM_META } from '@modules/admin/admin-module-map/meta'
// import { ITEM_DOC_LINKS } from '@modules/admin/admin-module-map/doc-links'
import constants from '@constants'
import { useInitServiceCatalogModule } from '../composables/useInitServiceCatalogModule'

const initServiceCatalogModule = useInitServiceCatalogModule()

// Composables
const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

// Store composables
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()
const { fetchCategories } = useCategoryMethods()

// Set current module (Vue 2 did this automatically via route meta mixin)
modulesStore.setCurrentModule('service-catalog')

// Reactive data
const hasPermission = ref(false)

// Route guards
onBeforeRouteLeave((to, from, next) => {
  fetchCategories(constants.SERVICE_CATALOG)
  next()
})

const isPortalRoute = computed(() => route.meta?.requesterPortal === true)

// Only the list route, matching the shell — drill-downs (create/edit) open header-less.
// const showAdminHeader = computed(() => !isPortalRoute.value && route.name === 'service-catalog')

const { setRouteForceCollapsed } = useAdminSidebar()
watch(isPortalRoute, (isPortal) => setRouteForceCollapsed(!isPortal), {
  immediate: true,
})

if (!isPortalRoute.value && myAllowedModules.value.indexOf('admin.service_catalog') === -1) {
  router.replace({ name: '404' })
} else if (isPortalRoute.value && myAllowedModules.value.indexOf(constants.REQUEST) === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}

// Init module stores (pre-load statuses, categories, priorities, etc.)
onMounted(() => {
  initServiceCatalogModule(constants.SERVICE_CATALOG)
})
</script>
