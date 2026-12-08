<template>
  <InstallationCommandList
    type="patch"
    searchable
    :config-type="constants.PATCH_REMOTE_DEPLOYMENT"
    :resource-id="resourceId"
    :show-no-data="true"
    :hidden-columns="['result']"
    status-filterable
    card-view
    view-mode-storage-key="patch-deployment-tab-view-mode"
    empty-icon="lucide-download"
    :empty-title="t('no_deployments_found')"
    :empty-subtitle="t('no_deployments_found_subtitle')"
  />
</template>

<script setup>
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import InstallationCommandList from '@/components/item-selection-list/command-list.vue'

defineOptions({ name: 'PatchInstallationTab' })

const { t } = useI18n()

// Props
const props = defineProps({
  resourceId: {
    type: Number,
    required: true,
  },
})

// Constants
const constants = Constants
</script>
