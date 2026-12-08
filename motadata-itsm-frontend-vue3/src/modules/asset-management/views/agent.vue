<template>
  <AdminPage :remove-scroll="true">
    <FlotoFixedView>
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        class="!px-4 !pl-2 min-h-full h-full flex-tab admin-hide-tabnav"
      >
        <MTabPane
          v-if="hasAssetModule || hasPatchModule || hasCmdbModule || hasVulnModule"
          key="agent_installation"
          :tab="tc('agent_installation')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'agent_installation'" class="flex-1">
            <AgentNetworkScanList
              :key="currentTab"
              :is-opted-agent-server-secure-communication="isOptedAgentServerSecureCommunication"
            />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasPatchModule || hasCmdbModule || hasVulnModule"
          key="agent_build"
          :tab="tc('agent_build')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'agent_build'" class="flex-1">
            <AgentBuildList
              :key="currentTab"
              :is-opted-agent-server-secure-communication="isOptedAgentServerSecureCommunication"
            />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasPatchModule || hasCmdbModule || hasVulnModule"
          key="agent_installation_history"
          :tab="tc('agent_installation_history')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'agent_installation_history'" class="flex-1">
            <AgentScanHistory :key="currentTab" />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasPatchModule || hasCmdbModule || hasVulnModule"
          key="agents"
          :tab="tc('agent')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'agents'" class="flex-1">
            <DiscoveryAgentsList
              :key="currentTab"
              selectable
              has-actions
              searchable
              allow-bulk-action
              show-agent-kpi
              show-agent-actions
            />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasCmdbModule"
          key="mobile_agents"
          :tab="tc('mobile_agent')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'mobile_agents'" class="flex-1">
            <MobileAgentsList
              :key="currentTab"
              selectable
              has-actions
              searchable
              allow-bulk-action
            />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane key="discovery_poller" :tab="tc('discovery_poller')" class="flex flex-col h-full">
          <FlotoScrollView v-if="currentTab === 'discovery_poller'" class="flex-1">
            <DiscoveryPollerConfigList
              :key="currentTab"
              selectable
              searchable
              allow-bulk-action
              :is-opted-agent-server-secure-communication="isOptedAgentServerSecureCommunication"
            />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          key="agent_credential_profile"
          :tab="tc('agent_credential_profile')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'agent_credential_profile'" class="flex-1">
            <CredentialProfileList
              :key="currentTab"
              selectable
              searchable
              allow-bulk-action
              :is-opted-agent-server-secure-communication="isOptedAgentServerSecureCommunication"
              :credential-type="Constants.AGENT"
              @refresh-preference="getAgentServerCommunicationPreferences"
            />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane key="agent_audit" :tab="tc('agent_audit')" class="flex flex-col h-full">
          <AdminAudit
            v-if="currentTab === 'agent_audit'"
            class="flex-1"
            :module-name="Constants.AGENT"
            hide-title
          />
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>
<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import AgentNetworkScanList from '../components/discovery-component/agent-network-scan-list.vue'
import AgentScanHistory from '../components/discovery-component/agent-scan-history/agent-scan-history.vue'
import DiscoveryAgentsList from '../components/discovery-component/discovery-agents-list.vue'
import MobileAgentsList from '../components/discovery-component/mobile-agents-list.vue'
import AgentBuildList from '../components/discovery-component/agent-build-list.vue'
import DiscoveryPollerConfigList from '../components/discovery-component/discovery-poller-config.vue'
import CredentialProfileList from '../components/discovery-component/credential-profile-list.vue'
import AdminAudit from '../../organization/components/admin-audit/admin-audit.vue'
import { getAgentSettingApi } from '../api/discovery-agents-api'

defineOptions({ name: 'Agent' })

const { tc } = useI18n()
const { availableModules } = useLicenseComputed()

const hasAnyAssetModule =
  (availableModules.value || []).indexOf(Constants.ASSET) >= 0 ||
  (availableModules.value || []).indexOf(Constants.CMDB) >= 0 ||
  (availableModules.value || []).indexOf(Constants.PATCH) >= 0

const route = useRoute()

const selectedTab = ref(
  route.query.tab || (hasAnyAssetModule ? 'agent_installation' : 'discovery_poller')
)
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) selectedTab.value = tab
  }
)
const agentServerCommunicationPreferences = ref({})

const isOptedAgentServerSecureCommunication = computed(() => {
  return !!agentServerCommunicationPreferences.value.optForMoreSecureCommunication
})

const hasAssetModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.CMDB) >= 0
})

const hasPatchModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.PATCH) >= 0
})

const hasVulnModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.VULN) >= 0
})

const currentTab = computed({
  get() {
    return selectedTab.value
  },
  set(value) {
    selectedTab.value = value
  },
})

const getAgentServerCommunicationPreferences = () => {
  return getAgentSettingApi().then((response) => {
    agentServerCommunicationPreferences.value = response
  })
}

onMounted(() => {
  getAgentServerCommunicationPreferences()
})
</script>
