<template>
  <div class="flex flex-1 flex-col">
    <div class="tabs">
      <MAffix>
        <MTab v-model:activeKey="currentTab" class="affixed-tab" position="top">
          <MTabPane
            key="bandwidth_limit_setting"
            :tab="tc('bandwidth_utilization')"
            class="flex flex-col h-100"
          />
          <MTabPane
            key="relay_server_settings"
            :tab="tc('relay_server_settings')"
            class="flex flex-col h-100"
          />
        </MTab>
      </MAffix>
    </div>
    <div class="flex flex-col flex-1">
      <BandwidthUtilization v-if="currentTab === 'bandwidth_limit_setting'" />
      <RelayServerSettings v-if="currentTab === 'relay_server_settings'" />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BandwidthUtilization from '../components/patch-settings/bandwidth-utilization.vue'
import RelayServerSettings from '../components/patch-settings/relay-server-settings.vue'

defineOptions({ name: 'AccessControls' })

const { tc } = useI18n()
const currentTab = ref('bandwidth_limit_setting')
</script>
