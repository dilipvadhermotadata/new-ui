<template>
  <InstallationCommandList
    type="remotedeployment"
    :config-type="Constants.ASSET_CONFIGURATION"
    :resource-id="resourceId"
    :show-no-data="true"
    :has-actions="false"
    :hidden-columns="['severity', 'origin']"
    :asset-configuration-view-link="
      getModuleRoute('asset-management', 'asset-configuration-view', {
        params: {
          id: resourceId,
        },
      })
    "
    :disable-route="true"
  />
</template>

<script setup>
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import InstallationCommandList from '@/components/item-selection-list/command-list.vue'

defineOptions({ name: 'AssetConfigurationInstallationTab' })
const { getModuleRoute } = useModules()

defineProps({
  resourceId: { type: [Number, String], required: true },
  resource: { type: Object, default: () => ({}) },
  moduleName: { type: String, default: undefined },
})
</script>
