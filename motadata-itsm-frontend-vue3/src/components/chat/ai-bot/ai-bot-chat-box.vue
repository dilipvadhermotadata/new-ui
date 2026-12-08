<template>
  <div
    class="ai-bot-chat-box h-full"
    :class="{
      'chat-preview': isChatPreview,
    }"
    :style="`font-family: ${(chatConfig || {}).fontFamily}; `"
  >
    <div class="ai-bot-card-header px-3 pt-4 pb-6">
      <div
        class="flex items-center justify-center p-1 rounded"
        style="background-color: var(--page-background-color)"
      >
        <img
          loading="lazy"
          v-if="chatConfig.chatFavicon !== undefined && (chatConfig.chatFavicon || []).length"
          :src="chatConfig.chatFaviconSrc"
          :height="size"
          :width="size"
          class="self-center"
        />
        <img
          loading="lazy"
          v-else
          :src="motadataLogo"
          :height="size"
          :width="size"
          class="self-center"
        />
      </div>
      <div class="flex-1 pl-3 mx-1">
        <div class="text-xl font-semibold">{{ branding.name }}</div>
        <div class="md-text-xs">{{ branding.email }}</div>
      </div>
      <div v-if="!isChatPreview" class="flex">
        <MDropdown ref="dropdownMenu">
          <template v-slot:trigger>
            <MButton
              id="action-btn"
              variant="transparent"
              class="ml-2"
              :shadow="false"
              shape="circle"
            >
              <MIcon name="ellipsis-v" size="2x" style="color: var(--white-regular)" />
            </MButton>
          </template>
          <template v-slot:menu>
            <MMenu class="action-menu p-1-5">
              <MMenuItem @click="handleStartNewConversation"> Start New Conversation </MMenuItem>
            </MMenu>
          </template>
        </MDropdown>
      </div>
    </div>
    <div class="ai-chat-area">
      <div class="message-container flex flex-1 flex-col min-h-0">
        <div class="flex flex-col min-h-0">
          <AIBotChatMessages
            :key="AIBotchatMessagesKey"
            ref="chatBoxRef"
            :owner="owner"
            :room="room"
            :chat-limit="chatLimit"
            :default-messages="defaultMessages"
            :chat-config="chatConfig"
            v-bind="
              room && room.isCollaboration
                ? {}
                : {
                    requester: room && room.user,
                  }
            "
            @send-message="handleSendMessage"
            @bot-name="aiBotName = $event"
            @confirmation-message="confirmationMessage = $event"
          />
          <div v-if="isAiTyping" class="typing-animation-wrapper">
            <div class="typing-animation">
              <span class="dot"></span>
              <span class="dot"></span>
              <span class="dot"></span>
              <template v-if="aiBotName">
                {{ t('is_typing', { user: aiBotName }) }}
              </template>
            </div>
          </div>
        </div>
      </div>
      <AIBotCompose :confirmation-message="confirmationMessage" @send-message="handleSendMessage" />
      <MessageConfirmModal
        :open="showModal"
        prevent-auto-close-on-confirm
        @hide="showModal = false"
        @confirm="sendMessage"
      >
        <template #icon>
          <MIcon name="info-circle" class="w-full text-primary" size="2x" />
        </template>
        <template #message>
          {{ confirmationMessage }}
        </template>
      </MessageConfirmModal>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import moment from 'moment'
import Bus from '@utils/emitter'
import { generateId } from '@utils/id'
import { isLoggedIn } from '@utils/auth'
import { useBrandingStore } from '@/state/branding/brandingStore'
import { usePreferenceComputed } from '@/state/preference/helpers'
import MessageConfirmModal from './message-confirm-modal.vue'
import AIBotCompose from './ai-bot-compose.vue'
import AIBotChatMessages from './ai-bot-chat-messages.vue'
import { sendMessageApi, chatPreviewSendMessageApi } from '../chat-api'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/components/chat/ai-bot/ai-bot-chat-box.vue
// Changes: Converted to Composition API, updated event handling

defineOptions({
  name: 'AIBotChatBox',
})

const props = defineProps({
  room: { type: Object, default: undefined },
  owner: { type: Object, required: true },
  transferTimeout: { type: Number, default: 0 },
  defaultMessages: {
    type: Array,
    default: () => [],
  },
  defaultUnreadCount: { type: Number, default: 0 },
  chatLimit: { type: Number, default: 50 },
  isChatPreview: { type: Boolean, default: false },
  chatConfig: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['start-new-conversation'])

// Composables
const route = useRoute()
const { t } = useI18n()
const brandingStore = useBrandingStore()

// Constants
const size = 30

const { theme } = usePreferenceComputed()
const motadataLightLogo = new URL('@assets/images/logo/motadata-light.png', import.meta.url).href
const motadataDarkLogo = new URL('@assets/images/logo/motadata-dark.png', import.meta.url).href
const motadataLogo = computed(() =>
  theme?.value === 'dark_theme' ? motadataDarkLogo : motadataLightLogo
)

// State
const AIBotchatMessagesKey = ref(1)
const isAiTyping = ref(false)
const aiBotName = ref(undefined)
const confirmationMessage = ref(undefined)
const showModal = ref(false)
const pendingMessage = ref(null)
const chatBoxRef = ref(null)
const dropdownMenu = ref(null)

// Computed
const branding = computed(() => brandingStore.branding)

// Methods
const handleSendMessage = (message) => {
  if (confirmationMessage.value) {
    showModal.value = true
    pendingMessage.value = message
  } else {
    showModal.value = false
    sendMessage(message)
  }
}

const sendMessageFn = (msg) => {
  if (props.isChatPreview) {
    return chatPreviewSendMessageApi(msg, route.params.id)
  }
  return sendMessageApi(msg)
}

const sendMessage = (m) => {
  let message = m
  if (pendingMessage.value) {
    message = pendingMessage.value
  }

  const msg = {
    id: generateId(),
    ...(isLoggedIn() ? { owner: props.owner.id } : {}),
    date: moment().valueOf(),
    ...message,
  }

  Bus.emit('app:send-message', [msg])
  isAiTyping.value = true

  sendMessageFn(msg)
    .then((data) => {
      if (data) {
        if (data.length > 0) {
          const botName = data[0].ownerName
          aiBotName.value = botName
        }
        Bus.emit('app:receive-message', data)
      }
      isAiTyping.value = false
    })
    .catch(() => {
      isAiTyping.value = false
    })
    .finally(() => {
      showModal.value = false
      pendingMessage.value = null
    })
}

const handleStartNewConversation = () => {
  emit('start-new-conversation')
}

// Lifecycle hooks removed - messages should come from API
// The defaultMessages prop will contain initial messages from the chat session API
</script>
