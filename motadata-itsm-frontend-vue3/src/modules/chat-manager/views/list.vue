<template>
  <FlotoFixedView class="min-h-0 h-full">
    <div class="flex flex-col">
      <FlotoPageHeader :title="t('chat')" />
    </div>
    <MDivider class="mt-0" />

    <MTab v-model:activeKey="currentTab" tabPosition="left" class="!px-4 flex-tab flex-1 min-h-0">
      <MTabPane key="requester-chat" :tab="t('requester_chat')" class="flex flex-col h-full">
        <RequesterChatList v-if="currentTab === 'requester-chat'" :key="currentTab" />
      </MTabPane>

      <MTabPane key="collaboration-chat" :tab="t('collaboration')" class="flex flex-col h-full">
        <CollaborationChatList v-if="currentTab === 'collaboration-chat'" />
      </MTabPane>

      <MTabPane
        v-if="hasChatSupportedModulesInLicense"
        key="ai-bot-chat"
        :tab="t('ai_bot')"
        class="flex flex-col h-full"
      >
        <AIBotChatList v-if="currentTab === 'ai-bot-chat'" />
      </MTabPane>

      <MTabPane
        v-if="hasChatSupportedModulesInLicense"
        key="unanswer-bot-response"
        :tab="t('unanswer_bot_response')"
        class="flex flex-col h-full"
      >
        <UnAnswerBotResponse v-if="currentTab === 'unanswer-bot-response'" />
      </MTabPane>
    </MTab>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useTechnicianMethods } from '@/state/technician/helpers'
import RequesterChatList from '../components/requester-chat-list.vue'
import CollaborationChatList from '../components/collaboration-chat-list.vue'
import AIBotChatList from '../components/ai-bot-chat-list.vue'
import UnAnswerBotResponse from '../components/un-answer-bot-response.vue'
import constants from '@/constants'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/modules/chat-manager/views/list.vue
// Changes: Converted to Composition API, using MTab components from UI library

defineOptions({
  name: 'ChatList',
})

const { t } = useI18n()
const { availableModules } = useLicenseComputed()
const { initTechnicians } = useTechnicianMethods()

onMounted(() => {
  initTechnicians?.()
})

// State
const currentTab = ref('requester-chat')

// Computed
const hasChatSupportedModulesInLicense = computed(() => {
  const modules = availableModules.value || []
  return (
    modules.indexOf(constants.REQUEST) >= 0 &&
    modules.indexOf(constants.CHAT) >= 0 &&
    modules.indexOf(constants.CHATBOT) >= 0
  )
})
</script>
