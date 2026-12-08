<template>
  <FlotoFixedView>
    <AdminPage remove-scroll>
      <MTab
        position="left"
        v-model:activeKey="currentTab"
        default-active="dataindexing"
        class="!px-4 email-server-tabs flex-tab admin-hide-tabnav"
      >
        <MTabPane key="dataindexing" :tab="__t('data_indexing')" class="flex flex-col h-100">
          <FlotoScrollView>
            <div class="flex flex-col flex-1">
              <DataIndexing v-if="currentTab === 'dataindexing'" />
            </div>
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          key="languagepreference"
          :tab="__t('language_preference')"
          class="flex flex-col h-100"
        >
          <FlotoScrollView class="h-full">
            <div class="flex flex-col flex-1 min-h-full">
              <LanguagePreference v-if="currentTab === 'languagepreference'" />
            </div>
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="!isSaasApplication"
          key="databasebackup"
          :tab="tc('database_backup')"
          class="flex flex-col h-100"
        >
          <FlotoScrollView class="h-full">
            <div class="flex flex-col flex-1 min-h-full overflow-x-hidden">
              <DatabaseBackup :key="dbBackupKey" v-if="currentTab === 'databasebackup'" />
            </div>
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasDataArchiveSupportedModules"
          key="dataarchiving"
          :tab="tc('data_archiving')"
          class="flex flex-col h-100"
        >
          <FlotoScrollView>
            <div class="flex flex-col flex-1">
              <DataArchiving v-if="currentTab === 'dataarchiving'" />
            </div>
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="license.defaultTenant && !isSaasApplication"
          key="productlicense"
          :tab="tc('product_license')"
          class="flex flex-col h-100"
        >
          <FlotoScrollView>
            <div class="flex flex-col flex-1">
              <ProductLicenseUploader v-if="currentTab === 'productlicense'" />
            </div>
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="!isSaasApplication"
          key="logdownload_config"
          :tab="tc('log_config')"
          class="flex flex-col h-100"
        >
          <FlotoScrollView class="h-full">
            <div class="flex flex-col flex-1">
              <LogDownloadConfig v-if="currentTab === 'logdownload_config'" />
            </div>
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="!isSaasApplication"
          key="logdownload"
          :tab="tc('log_download')"
          class="flex flex-col h-100"
        >
          <FlotoScrollView>
            <div class="flex flex-col flex-1">
              <LogDownloadFile v-if="currentTab === 'logdownload'" />
            </div>
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          key="network-troubleshooting"
          :tab="t('network_diagnosis')"
          class="flex flex-col h-100"
        >
          <FlotoScrollView>
            <div class="flex flex-col flex-1">
              <NetworkTrobouleshooting v-if="currentTab === 'network-troubleshooting'" />
            </div>
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="!isSaasApplication"
          key="application-stability-monitoring"
          :tab="tc('application_stability_monitoring')"
          class="flex flex-col h-100"
        >
          <FlotoScrollView>
            <div class="flex flex-col flex-1">
              <ApplicationStabilityMonitoring
                v-if="currentTab === 'application-stability-monitoring'"
              />
            </div>
          </FlotoScrollView>
        </MTabPane>
      </MTab>
    </AdminPage>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import ProductLicenseUploader from '../components/product-license-uploader.vue'
import DataIndexing from '../components/data-indexing-list.vue'
import LanguagePreference from '../components/language-preference-list.vue'
import DatabaseBackup from '../components/database-backup-list.vue'
import DataArchiving from '../components/data-archiving-list.vue'
import LogDownloadConfig from '../components/log-download-config.vue'
import LogDownloadFile from '../components/log-download-file.vue'
import NetworkTrobouleshooting from '../components/network-troubleshooting.vue'
import ApplicationStabilityMonitoring from '../components/application-stability-monitoring.vue'

defineOptions({ name: 'SupportConsole' })

const { t, tc, __t } = useI18n()
const { license, isSaasApplication, availableModules } = useLicenseComputed()

const route = useRoute()

const currentTab = ref(route.query.tab || 'dataindexing')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)
const dbBackupKey = ref(0)

watch(currentTab, (val) => {
  if (val === 'databasebackup') {
    dbBackupKey.value++
  }
})

const hasRequestModule = computed(() => {
  return availableModules.value.indexOf(Constants.REQUEST) >= 0
})

const hasAssetModule = computed(() => {
  return availableModules.value.indexOf(Constants.ASSET) >= 0
})

const hasDataArchiveSupportedModules = computed(() => {
  return (
    hasRequestModule.value ||
    hasAssetModule.value ||
    availableModules.value.indexOf(Constants.PROBLEM) >= 0 ||
    availableModules.value.indexOf(Constants.CHANGE) >= 0 ||
    availableModules.value.indexOf(Constants.RELEASE) >= 0 ||
    availableModules.value.indexOf(Constants.PROJECT) >= 0
  )
})
</script>
