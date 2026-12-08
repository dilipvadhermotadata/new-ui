<template>
  <a class="mx-2" @click="triggerAction">
    <slot>
      <MButton
        variant="transparent"
        class="small-icon-button"
        @click="currentSelectedItemId = resource.id"
      >
        <MTooltip>
          <template v-slot:trigger>
            <MIcon name="eye" size="lg" />
          </template>
          {{ tc('action') }}
        </MTooltip>
      </MButton>
    </slot>
    <FlotoDrawer :open="showDrawer" width="65%" @hide="hideDrawer">
      <template v-if="type === 'agent'" v-slot:title>
        <ResourceListTitle :name="resource.name" :subject="resource.hostName" />
      </template>
      <template v-else v-slot:title>
        {{ tc('log_download_requests') }}:
        {{ resource.name }}
      </template>
      <template #default>
        <div v-if="type === 'agent'" class="flex flex-1 flex-col">
          <div class="bg-gradient rounded p-4 border border-solid border-neutral-lighter mb-4">
            <MRow :gutter="16">
              <MCol :size="6">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('ip_address') }}:</span>
                  <span class="text-neutral font-semibold">{{ resource.ipAddress || '---' }}</span>
                </div>
              </MCol>
              <MCol :size="6">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('credential_profile') }}:</span>
                  <span class="text-neutral font-semibold">{{
                    resource.credentialProfileName || '---'
                  }}</span>
                </div>
              </MCol>
              <MCol :size="6" class="mt-2">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('os') }}:</span>
                  <span class="text-neutral font-semibold">{{ resource.osName || '---' }}</span>
                </div>
              </MCol>
              <MCol :size="6" class="mt-2">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('last_sync_date') }}:</span>
                  <span class="text-neutral font-semibold">
                    <span v-if="resource.lastRefreshCallTime">{{
                      datetime(resource.lastRefreshCallTime)
                    }}</span>
                    <span v-else>---</span>
                  </span>
                </div>
              </MCol>
              <MCol :size="6" class="mt-2">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('version') }}:</span>
                  <span class="text-neutral font-semibold">{{
                    resource.agentVersion || '---'
                  }}</span>
                </div>
              </MCol>
              <MCol :size="6" class="mt-2">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('architecture') }}:</span>
                  <span class="text-neutral font-semibold">
                    <span v-if="resource.architecture">{{ tc(resource.architecture) }}</span>
                    <span v-else>---</span>
                  </span>
                </div>
              </MCol>
            </MRow>
          </div>
          <div class="tabs">
            <MAffix>
              <MTab
                :active-key="currentTab"
                class="affixed-tab"
                position="top"
                @update:active-key="currentTab = $event"
              >
                <MTabPane key="request_log" :tab="tc('request_log')" />
                <MTabPane key="agent_task_history" :tab="tc('task_history')" />
              </MTab>
            </MAffix>
          </div>
          <div class="flex flex-col flex-1">
            <AgentLogRequestDrawer
              v-if="currentTab === 'request_log'"
              :resource="resource"
              :type="type"
            />
            <AgentTaskHistoryDrawer
              v-if="currentTab === 'agent_task_history'"
              :resource="resource"
              :type="type"
            />
          </div>
        </div>
        <AgentLogRequestDrawer v-else :resource="resource" :type="type" @refresh="refresh" />
      </template>
      <template v-slot:actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>
<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime.js'
import AgentLogRequestDrawer from './agent-log-request-drawer.vue'
import AgentTaskHistoryDrawer from './agent-task-history-drawer.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'

defineOptions({ name: 'AgentLogTaskDrawer' })

const { t, tc } = useI18n()

const props = defineProps({
  resource: { type: Object, required: true },
  type: {
    type: String,
    default: 'agent',
  },
})

const emit = defineEmits(['trigger'])

const showDrawer = ref(false)
const currentTab = ref('request_log')
const currentSelectedItemId = ref(null)
const listRef = ref(null)

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}

function hideDrawer() {
  showDrawer.value = false
}

function refresh() {
  if (listRef.value) {
    listRef.value.refresh()
  }
}
</script>
