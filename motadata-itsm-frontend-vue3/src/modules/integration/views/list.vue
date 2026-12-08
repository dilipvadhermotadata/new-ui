<template>
  <AdminPage remove-scroll>
    <FlotoFixedView no-height>
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        class="px-4 !mx-2 flex-tab admin-hide-tabnav"
      >
        <MTabPane key="rest_integration" :tab="tc('rest_integration')" class="flex flex-col h-100">
          <div
            v-if="currentTab === 'rest_integration'"
            class="w-full flex-1 min-h-full flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <RestIntegrationList :key="currentTab" />
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="app_integration" :tab="tc('app_integration')" class="flex flex-col h-100">
          <div
            v-if="currentTab === 'app_integration'"
            class="w-full flex-1 min-h-full flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <AppIntegrationContainer :key="currentTab" />
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="plugin" :tab="__t('plugin')" class="flex flex-col h-100">
          <div v-if="currentTab === 'plugin'" class="w-full flex-1 min-h-full flex flex-col">
            <FlotoScrollView class="h-full">
              <PluginRegisterList :key="currentTab" />
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="reprot_plugin" :tab="tc('report_plugin')" class="flex flex-col h-100">
          <div v-if="currentTab === 'reprot_plugin'" class="w-full flex-1 min-h-full flex flex-col">
            <FlotoScrollView class="h-full">
              <ReportPluginList :key="currentTab" />
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane
          v-if="availableModules.indexOf(Constants.REQUEST) >= 0"
          key="chat_plugin"
          :tab="tc('chat_plugin')"
          class="flex flex-col h-100"
        >
          <div v-if="currentTab === 'chat_plugin'" class="w-full flex-1 min-h-full flex flex-col">
            <FlotoScrollView class="h-full">
              <ChatPluginList :key="currentTab" />
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="api_credential" :tab="tc('api_credential')" class="flex flex-col h-100">
          <div
            v-if="currentTab === 'api_credential'"
            class="w-full flex-1 min-h-full flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <ApiCredentialList :key="currentTab" />
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="api_integration" :tab="tc('api_integration')" class="flex flex-col h-100">
          <div
            v-if="currentTab === 'api_integration'"
            class="w-full flex-1 min-h-full flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <ApiIntegrationList :key="currentTab" />
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane
          key="integration_connector"
          :tab="tc('integration_connector')"
          class="flex flex-col h-100"
        >
          <div
            v-if="currentTab === 'integration_connector'"
            class="w-full flex-1 min-h-full flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <IntegrationConnectorContainer :key="currentTab" />
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane
          key="webhook_endpoints"
          :tab="tc('webhook_endpoints')"
          class="flex flex-col h-100"
        >
          <div
            v-if="currentTab === 'webhook_endpoints'"
            class="w-full flex-1 min-h-full flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <WebhookEndpointsList :key="currentTab" />
            </FlotoScrollView>
          </div>
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
defineOptions({ name: 'IntegrationList' })

import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import Constants from '@constants'
import RestIntegrationList from '../components/rest-integration/rest-integration-list.vue'
import AppIntegrationContainer from '../components/app-integration/app-integration-container.vue'
import PluginRegisterList from '../../plugin-server/views/list.vue'
import ReportPluginList from '../components/report-plugin-integration/report-plugin-list.vue'
import ChatPluginList from '../components/chat-plugin-integration/chat-plugin-list.vue'
import ApiCredentialList from '../components/api-credential/api-credential-list.vue'
import ApiIntegrationList from '../components/api-integration/api-integration-list.vue'
import IntegrationConnectorContainer from '../components/integration-connector-container/integration-connector-container.vue'
import WebhookEndpointsList from '../components/webhook-endpoints/webhook-endpoints-list.vue'

const { tc, __t } = useI18n()
const { availableModules } = useLicenseComputed()

const route = useRoute()

const currentTab = ref(route.query.tab || 'rest_integration')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)
</script>
