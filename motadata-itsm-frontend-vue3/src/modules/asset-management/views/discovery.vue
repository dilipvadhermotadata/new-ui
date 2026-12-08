<template>
  <AdminPage :remove-scroll="true">
    <FlotoFixedView>
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        class="!px-4 !pl-2 min-h-full h-full flex-tab admin-hide-tabnav"
      >
        <MTabPane
          v-if="hasAssetModule || hasCmdbModule"
          key="discovery_service"
          :tab="tc('discovery_service')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'discovery_service'" class="flex-1">
            <DiscoveryService />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasCmdbModule"
          key="networkscan"
          :tab="tc('network_scan')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'networkscan'" class="flex-1">
            <NetworkScanList :key="currentTab" />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasCmdbModule"
          key="cloudnetwork"
          :tab="tc('cloud_network')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'cloudnetwork'" class="flex-1">
            <CloudNetworkList :key="currentTab" type="cloud_network" />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasCmdbModule"
          key="private_cloud_network"
          :tab="tc('private_cloud_network')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'private_cloud_network'" class="flex-1">
            <CloudNetworkList :key="currentTab" type="private_cloud_network" />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasCmdbModule"
          key="domainscan"
          :tab="tc('domain_scan')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'domainscan'" class="flex-1">
            <DomainScanList :key="currentTab" />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasCmdbModule"
          key="sccmscan"
          :tab="tc('sccm_scan')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'sccmscan'" class="flex-1">
            <SCCMScanList :key="currentTab" />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasCmdbModule"
          key="chromeos"
          :tab="tc('chromeos_scan')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'chromeos'" class="flex-1">
            <ChromeOsScanList :key="currentTab" />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule"
          key="dns_configuration"
          :tab="tc('dns_configuration')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'dns_configuration'" class="flex-1">
            <DnsConfiguration />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule && hasCmdbModule"
          key="discovery_preference_rule"
          :tab="tc('discovery_preference_rule')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'discovery_preference_rule'" class="flex-1">
            <DiscoveryPreferenceRuleContainer />
          </FlotoScrollView>
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import NetworkScanList from '../components/discovery-component/network-scan-list.vue'
import ChromeOsScanList from '../components/discovery-component/chrome-os-scan-list.vue'
import CloudNetworkList from '../components/discovery-component/cloud-network-list.vue'
import DomainScanList from '../components/discovery-component/domain-scan-list.vue'
import SCCMScanList from '../components/discovery-component/sccm-scan-list.vue'
import DiscoveryService from '../components/discovery-component/discovery-service/discovery-service.vue'
import DnsConfiguration from '../components/discovery-component/dns-configuration.vue'
import DiscoveryPreferenceRuleContainer from '../components/discovery-preference-rule/discovery-preference-rule-container.vue'

defineOptions({ name: 'Discovery' })

const { tc } = useI18n()
const { availableModules } = useLicenseComputed()

const route = useRoute()

const selectedTab = ref(route.query.tab || 'discovery_service')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) selectedTab.value = tab
  }
)

const currentTab = computed({
  get() {
    return selectedTab.value
  },
  set(value) {
    selectedTab.value = value
  },
})

const hasAssetModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.CMDB) >= 0
})
</script>
