<template>
  <InstallationCommandList
    type="remotedeployment"
    :has-actions="moduleName !== constants.REGISTRY_REMOTE_DEPLOYMENT"
    :config-type="moduleName"
    :resource-id="resourceId"
    searchable
    :hidden-columns="['origin']"
    :show-no-data="true"
    empty-icon="lucide-download"
    :empty-title="t('no_deployments_found')"
    :empty-subtitle="t('no_endpoint_deployments_subtitle')"
    status-filterable
    card-view
    view-mode-storage-key="remote-deployment-deployment-tab-view-mode"
  >
    <template #action="{ item }">
      <a class="text-secondary remove-action" @click="downloadInstallation(item)">
        <MIcon
          v-if="
            [
              'awaiting_download',
              'downloading_file_server',
              'downloading_distribution_server',
            ].indexOf(item.executionStatus) >= 0 ||
            (item.executionStatus === 'failed' && item.configDownloadStatus === 'failed')
          "
          name="download"
          size="lg"
        />
      </a>
    </template>
  </InstallationCommandList>
</template>

<script setup>
import InstallationCommandList from '@/components/item-selection-list/command-list.vue'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { downloadInstallationApi } from '@/modules/patch/patch-api'

// Component name
defineOptions({
  name: 'RemoteDeploymentInstallationTab',
})

const { t } = useI18n()

// Props
const props = defineProps({
  resourceId: {
    type: Number,
    required: true,
  },
  resource: {
    type: Object,
    default: () => ({}),
  },
  moduleName: {
    type: String,
    required: true,
  },
})

// Methods
const downloadInstallation = (item) => {
  return downloadInstallationApi(item.configDownloadStatusId, props.resourceId)
}
</script>
