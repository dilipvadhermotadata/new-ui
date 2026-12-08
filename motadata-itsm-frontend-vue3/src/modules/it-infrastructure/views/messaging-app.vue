<template>
  <AdminPage>
    <FlotoFixedView>
      <MTab v-model:activeKey="currentTab" position="left" class="px-4 flex-tab">
        <MTabPane key="telegram" :tab="t('telegram')" class="flex flex-col h-full">
          <div v-if="currentTab === 'telegram'" class="w-full flex-1 min-h-full flex flex-col">
            <FlotoScrollView>
              <div class="flex flex-col flex-1">
                <TelegramAppConfig key="telegram" component-key="messagingApp" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="whatsapp" :tab="t('whatsapp')" class="flex flex-col h-full">
          <div v-if="currentTab === 'whatsapp'" class="w-full flex-1 min-h-full flex flex-col">
            <FlotoScrollView>
              <div class="flex flex-col flex-1">
                <MessagingAppWhatsAppConfig key="whatsapp" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="messenger" :tab="tc('facebook_messenger')" class="flex flex-col h-full">
          <div v-if="currentTab === 'messenger'" class="w-full flex-1 min-h-full flex flex-col">
            <FlotoScrollView>
              <div class="flex flex-col flex-1">
                <MessengerAppConfig key="messenger" component-key="messagingApp" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import TelegramAppConfig from './ai-bot/telegram-app-config.vue'
import MessagingAppWhatsAppConfig from './ai-bot/messaging-app-whatsapp-app-config.vue'
import MessengerAppConfig from './ai-bot/messenger-app-config.vue'

defineOptions({ name: 'MessagingApp' })

const { t, tc } = useI18n()
const currentTab = ref('telegram')
</script>
