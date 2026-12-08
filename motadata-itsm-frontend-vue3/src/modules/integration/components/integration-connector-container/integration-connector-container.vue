<template>
  <div class="flex flex-1 flex-col h-full">
    <div class="tabs">
      <MAffix>
        <MTab v-model:activeKey="currentTab" class="affixed-tab" position="top">
          <MTabPane key="integration_connector_list" :tab="tc('integration_connector_list')" />
          <MTabPane
            key="integration_connector_credential_profile"
            :tab="tc('integration_connector_credential_profile')"
          />
          <MTabPane key="integration_connector_audit" :tab="tc('integration_connector_audit')" />
        </MTab>
      </MAffix>
    </div>
    <div class="flex flex-col flex-1">
      <DiscoveryAgentsList
        v-if="currentTab === 'integration_connector_list'"
        :hidden-columns="['pollerId', 'lastUsedTime', 'usageDuration']"
        hide-setting-btn
        searchable
        scrollable
        allow-bulk-action
        selectable
        has-actions
        :exclude-os-platform-qualification="true"
        :type="Constants.INTEGRATION_CONNECTOR"
        :fetch-fn="getIntegrationConnectors"
        :delete-fn="deleteIntegrationConnector"
        :restore-fn="restoreintegrationConnector"
        class="h-full!"
      />
      <FlotoFixedView v-if="currentTab === 'integration_connector_credential_profile'">
        <CredentialProfileList
          selectable
          searchable
          allow-bulk-action
          :credential-type="Constants.INTEGRATION_CONNECTOR"
        />
      </FlotoFixedView>
      <AdminAudit
        v-if="currentTab === 'integration_connector_audit'"
        :module-name="Constants.INTEGRATION_CONNECTOR"
        hide-title
      />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import DiscoveryAgentsList from '@modules/asset-management/components/discovery-component/discovery-agents-list.vue'
import CredentialProfileList from '@modules/asset-management/components/discovery-component/credential-profile-list.vue'
import AdminAudit from '@modules/organization/components/admin-audit/admin-audit.vue'
import {
  getIntegrationConnectorsApi,
  deleteIntegrationConnectorApi,
  restoreIntegrationConnectorApi,
} from '../../integration-connector-api'

defineOptions({ name: 'IntegrationConnectorContainer' })

const { tc } = useI18n()

const currentTab = ref('integration_connector_list')

function getIntegrationConnectors(searchCriterias, filter, limit, offset) {
  return getIntegrationConnectorsApi(searchCriterias, filter, limit, offset)
}

function deleteIntegrationConnector(arr) {
  return deleteIntegrationConnectorApi(arr)
}

function restoreintegrationConnector(arr) {
  return restoreIntegrationConnectorApi(arr)
}
</script>
