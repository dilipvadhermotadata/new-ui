<template>
  <div class="flex flex-1 flex-col h-full min-h-0">
    <div class="flex">
      <span class="flex-1">
        <FlotoForm>
          <template v-slot:submit>
            <span />
          </template>
          <MRow>
            <MCol :size="3">
              <FlotoFormItem
                v-model="pollerId"
                :label="tc('poller')"
                :rules="{
                  required: isSaasApplication,
                  nonzero: isSaasApplication,
                }"
              >
                <PollerConfigPicker
                  v-model="pollerId"
                  as-input
                  :mandatory="isSaasApplication"
                  @change="handleChange"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </FlotoForm>
      </span>
    </div>
    <div class="tabs">
      <MAffix>
        <MTab v-model:activeKey="currentTab" class="affixed-tab" position="top">
          <MTabPane v-if="pollerId" key="pending" :tab="t('pending_scan')" />
          <MTabPane key="running" :tab="t('running_scan')" />
          <MTabPane key="completed" :tab="t('completed_scan')" />
        </MTab>
      </MAffix>
    </div>
    <div class="flex flex-col flex-1 min-h-0">
      <PendingTab v-if="currentTab === 'pending'" :key="pollerId" :parent-id="pollerId" />
      <RunningTab v-if="currentTab === 'running'" :key="pollerId" :parent-id="pollerId" />
      <div v-if="currentTab === 'completed'" class="flex flex-col flex-1 min-h-0">
        <DiscoveryProgressListContainer
          :key="pollerId"
          :status="currentTab"
          :parent-id="pollerId"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import DiscoveryProgressListContainer from './discovery-progress-list-container.vue'
import RunningTab from './running-tab.vue'
import PendingTab from './pending-tab.vue'
import PollerConfigPicker from '@/components/data-picker/poller-config-picker.vue'

defineOptions({ name: 'DiscoveryService' })

const { t, tc } = useI18n()
const { isSaasApplication } = useLicenseComputed()

const emit = defineEmits(['change'])

const pollerId = ref(0)
const currentTab = ref('running')
const discoveryServiceStatus = ref(null)

function getStatus(s) {
  if (s === 'idle') {
    return 'Idle'
  }
  if (s === 'busy') {
    return 'Running'
  }
  if (s === 'not_started') {
    return 'Not Started'
  }
  return '---'
}

function handleChange(value) {
  if (value) {
    currentTab.value = 'pending'
  } else {
    currentTab.value = 'running'
  }
  emit('change', value)
}
</script>
