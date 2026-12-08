<template>
  <div class="flex flex-1 flex-col min-h-0 h-full">
    <div class="flex flex-col flex-1 min-h-0">
      <FlotoForm>
        <template v-slot:submit>
          <span />
        </template>
        <MRow>
          <MCol :size="3">
            <FlotoFormItem
              :label="tc('poller')"
              v-model="pollerId"
              :rules="{
                required: isSaasApplication,
                nonzero: isSaasApplication,
              }"
            >
              <PollerConfigPicker
                v-model="pollerId"
                as-input
                :allow-clear="!isSaasApplication"
                :mandatory="isSaasApplication"
                @change="handleChange"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </FlotoForm>
      <div class="tabs mb-4">
        <MAffix>
          <MTab v-model:activeKey="currentTab" class="affixed-tab" position="top">
            <MTabPane v-if="pollerId" key="pending" :tab="t('pending_agent_installation')" />
            <MTabPane key="running" :tab="t('running_agent_installation')" />
            <MTabPane key="completed" :tab="t('completed_agent_installation')" />
          </MTab>
        </MAffix>
      </div>
      <AgentPendingTab v-if="currentTab === 'pending'" :key="pollerId" :parent-id="pollerId" />
      <AgentRunningTab v-if="currentTab === 'running'" :key="pollerId" :parent-id="pollerId" />
      <div v-if="currentTab === 'completed'" class="!flex flex-col flex-1 min-h-0">
        <AgentDiscoveryProgressListContainer
          :key="pollerId"
          :status="currentTab"
          :parent-id="pollerId"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import AgentDiscoveryProgressListContainer from './agent-discovery-progress-list-container.vue'
import AgentRunningTab from './agent-running-tab.vue'
import AgentPendingTab from './agent-pending-tab.vue'
import PollerConfigPicker from '@/components/data-picker/poller-config-picker.vue'

defineOptions({ name: 'AgentScanHistory' })

const { t, tc } = useI18n()
const { isSaasApplication } = useLicenseComputed()

const pollerId = ref(0)
const currentTab = ref(undefined)

function handleChange() {
  if (pollerId.value) {
    currentTab.value = 'pending'
  } else {
    currentTab.value = 'running'
  }
}

onMounted(() => {
  currentTab.value = pollerId.value ? 'pending' : 'running'
})
</script>
