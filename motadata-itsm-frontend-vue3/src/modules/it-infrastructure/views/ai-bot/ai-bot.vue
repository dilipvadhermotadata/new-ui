<template>
  <AdminPage remove-scroll>
    <FlotoFixedView>
      <MTab v-model:activeKey="currentTab" position="left" class="!px-4 flex-tab admin-hide-tabnav">
        <MTabPane key="chat_flow" :tab="t('chat_flow')" class="flex flex-col h-100">
          <div v-if="currentTab === 'chat_flow'" class="w-full flex-1 min-h-full flex flex-col">
            <div class="flex flex-col flex-1 h-full">
              <ChatFlowList key="chat_flow h-full" />
            </div>
          </div>
        </MTabPane>
        <MTabPane key="slack_app_config" :tab="tc('slack_app_config')" class="flex flex-col h-100">
          <div
            v-if="currentTab === 'slack_app_config'"
            class="w-full flex-1 min-h-0 flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 min-h-full">
                <SlackAppConfig key="slack_app_config" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="teams_app_config" :tab="tc('teams_app_config')" class="flex flex-col h-100">
          <div
            v-if="currentTab === 'teams_app_config'"
            class="w-full flex-1 min-h-0 flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 min-h-full">
                <TeamsAppConfig key="teams_app_config" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane
          key="telegram_app_config"
          :tab="tc('telegram_app_config')"
          class="flex flex-col h-100"
        >
          <div
            v-if="currentTab === 'telegram_app_config'"
            class="w-full flex-1 min-h-0 flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 min-h-full">
                <TelegramAppConfig key="telegram_app_config" component-key="aiBot" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane
          key="messenger_app_config"
          :tab="tc('facebook_messenger_app_config')"
          class="flex flex-col h-100"
        >
          <div
            v-if="currentTab === 'messenger_app_config'"
            class="w-full flex-1 min-h-full flex flex-col"
          >
            <div class="flex flex-col flex-1 h-full">
              <MessengerAppConfig key="messenger_app_config" component-key="aiBot" />
            </div>
          </div>
        </MTabPane>
        <MTabPane key="whatsapp_config" :tab="tc('whatsapp_config')" class="flex flex-col h-100">
          <div
            v-if="currentTab === 'whatsapp_config'"
            class="w-full flex-1 min-h-0 flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 min-h-full">
                <WhatsAppConfig key="whatsapp_config" component-key="aiBot" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="viber_config" :tab="tc('viber_config')" class="flex flex-col h-100">
          <div v-if="currentTab === 'viber_config'" class="w-full flex-1 min-h-0 flex flex-col">
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 min-h-full">
                <ViberAppConfig key="viber_config" component-key="aiBot" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="line_app_config" :tab="tc('line_app_config')" class="flex flex-col h-100">
          <div
            v-if="currentTab === 'line_app_config'"
            class="w-full flex-1 min-h-0 flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 min-h-full">
                <LineAppConfig key="line_app_config" component-key="aiBot" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane
          key="google_chat_app_config"
          :tab="tc('google_chat_app_config')"
          class="flex flex-col h-100"
        >
          <div
            v-if="currentTab === 'google_chat_app_config'"
            class="w-full flex-1 min-h-0 flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 min-h-full">
                <GoogleChatAppConfig key="google_chat_app_config" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import ChatFlowList from './chat-flow/chat-flow-list.vue'
import SlackAppConfig from './slack-app-config.vue'
import TeamsAppConfig from './teams-app-config.vue'
import TelegramAppConfig from './telegram-app-config.vue'
import MessengerAppConfig from './messenger-app-config.vue'
import WhatsAppConfig from './whatsapp-config.vue'
import ViberAppConfig from './viber-app-config.vue'
import LineAppConfig from './line-app-config.vue'
import GoogleChatAppConfig from './google-chat-app-config.vue'

defineOptions({ name: 'AiBot' })

const route = useRoute()

const { t, tc } = useI18n()

const currentTab = ref(route.query.tab || 'chat_flow')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)
</script>
