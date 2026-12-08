<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useAdminSidebar } from '@/modules/admin/use-admin-sidebar'

const route = useRoute()
const { t } = useI18n()

// Page title
const pageTitle = t('import_batch')

// A wide batch table — when this opens inside the admin shell the nav defaults to its
// collapsed hover-reveal state so the table gets the width. The toggle still overrides it.
const { setRouteForceCollapsed } = useAdminSidebar()
setRouteForceCollapsed(true)
onBeforeUnmount(() => setRouteForceCollapsed(false))
</script>
