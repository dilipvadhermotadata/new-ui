<template>
  <AdminPage :remove-scroll="true">
    <FlotoContentLoader :loading="loading">
      <MTab v-model="currentTab" position="left" class="!px-4 flex-tab admin-hide-tabnav">
        <MTabPane v-for="tab in availableTabs" :key="tab.key" :tab="`${tc(tab.text)}`">
          <AssetConfigurationList
            v-if="currentTab === tab.key"
            :key="tab.key"
            :module-name="moduleName"
            :asset-config-type="tab.key"
          />
        </MTabPane>
      </MTab>
    </FlotoContentLoader>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { getAssetConfigurationSupportedDataApi } from '../../api/asset-configuration-api.js'
import AssetConfigurationList from './list.vue'

defineOptions({ name: 'AssetConfiguration' })

const route = useRoute()
const { tc } = useI18n()

const loading = ref(true)
const availableTabs = ref([])
const currentTab = ref(route.query.tab || 'usb_configuration')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)
const moduleName = constants.ASSET_CONFIGURATION

getAssetConfigurationSupportedDataApi()
  .then((data) => {
    availableTabs.value = data.map((a) => {
      return {
        key: a.assetConfigurationType.toLowerCase(),
        text: tc(a.assetConfigurationType.toLowerCase()),
      }
    })
    // Honour a deep-linked ?tab (from the nested sidebar menu); otherwise default
    // to the first supported tab once the backend list resolves.
    if (!route.query.tab && availableTabs.value.length) {
      currentTab.value = availableTabs.value[0].key
    }
  })
  .finally(() => (loading.value = false))
</script>
