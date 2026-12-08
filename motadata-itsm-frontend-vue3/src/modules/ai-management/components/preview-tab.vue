<template>
  <div class="flex-1 flex flex-col min-h-0 overflow-hidden bg-transparent">
    <FlotoScrollView ref="scrollViewRef" class="flex-1">
      <div class="chat-messages w-full">
        <div class="chat-content p-6">
          <MRow :gutter="[0, 0]">
            <MCol :size="24">
              <!-- Initial Greeting Section - Only show when no user messages -->
              <div v-if="!hasUserMessages" class="mb-6">
                <MRow :gutter="[16, 16]">
                  <MCol :size="24">
                    <div class="flex flex-col gap-6 items-start">
                      <img
                        loading="lazy"
                        src="../../../assets/images/RobotAvatar4.svg"
                        alt="Agent Builder Icon"
                        class="w-12 h-12"
                      />
                      <!-- Greeting Text -->
                      <div class="flex-1">
                        <div class="greeting-text mb-2">
                          {{ t('hi_name', { name: userName }) }} 👋,
                        </div>
                        <div class="description-text mb-1">
                          {{ t('agent_builder_greeting') }}
                        </div>
                        <div class="description-text">
                          {{
                            t('agent_builder_help_text') ||
                            'I can help you create intelligent AI agents tailored to your specific needs.'
                          }}
                        </div>
                      </div>
                    </div>
                  </MCol>
                </MRow>
              </div>

              <!-- What would you like to create Section - Only show when no user messages -->
              <div v-if="!hasUserMessages" class="mb-6">
                <MRow :gutter="[0, 16]">
                  <MCol :size="24">
                    <h6 class="section-title">{{ t('supported_actions') }}.</h6>
                  </MCol>
                </MRow>

                <!-- Agent Type Cards Grid -->
                <MRow :gutter="[12, 12]" class="mt-4">
                  <MCol
                    v-for="agentType in suggestedAgentTypes"
                    :key="agentType.value"
                    :xs="24"
                    :sm="12"
                    :md="12"
                    :lg="12"
                  >
                    <div @click="handleAgentTypeSelect(agentType)">
                      <div class="flex items-center">
                        <span class="cursor-pointer">{{ agentType.label }}</span>
                      </div>
                    </div>
                  </MCol>
                </MRow>
              </div>
            </MCol>
          </MRow>
        </div>

        <!-- Chat Messages - Full Width -->
        <div v-if="messages.length > 0" class="chat-history">
          <div
            v-for="(message, index) in messages"
            :key="index"
            class="message-item mb-4"
            :class="message.type === 'user' ? 'user-message' : 'bot-message'"
          >
            <!-- Bot Message - Left Side -->
            <div v-if="message.type === 'bot'" class="message-content bot-content">
              <div class="message-avatar bot-avatar">
                <div class="agent-builder-icon-small">
                  <div class="icon-body-small">
                    <div class="icon-eyes-small">
                      <span class="eye-small"></span>
                      <span class="eye-small"></span>
                    </div>
                  </div>
                </div>
              </div>
              <div class="message-bubble bot-bubble">
                {{ message.text }}
              </div>
            </div>

            <!-- User Message - Right Side -->
            <div v-else class="message-content user-content">
              <div class="message-bubble user-bubble">
                {{ message.text }}
              </div>
              <div class="message-avatar user-avatar">
                <MIcon name="user" size="md" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </FlotoScrollView>

    <!-- Input Area -->
    <div class="input-area bg-transparent py-4">
      <ChatInputField
        v-model="inputMessage"
        mode="preview"
        :placeholder="t('ask_search_or_make_anything') || 'Ask, search, or make anything...'"
        :channel-tag="channelTag"
        @send="handleSendMessage"
        @icon-click="handleIconClick"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useAuthStore } from '@/state/auth/authStore'
import { useI18n } from '@/composables/useI18n'
import ChatInputField from './chat-input-field.vue'

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  channelTag: {
    type: String,
    default: 'IT Helpdesk',
  },
})

const emit = defineEmits(['update:modelValue', 'send-message', 'icon-click', 'agent-type-selected'])

const { t } = useI18n()
const authStore = useAuthStore()

const inputMessage = ref('')
const messages = ref([])
const scrollViewRef = ref(null)

const userName = computed(() => {
  return authStore.user?.name || 'User'
})

const hasUserMessages = computed(() => {
  return messages.value.some((msg) => msg.type === 'user')
})

const suggestedAgentTypes = ref([
  {
    label: t('request_specialist_agent'),
    value: 'request_specialist',
    description: t('request_specialist_agent_description'),
    icon: 'ticket-alt',
  },
  {
    label: t('asset_manager_agent'),
    value: 'asset_manager',
    description: t('asset_manager_agent_description'),
    icon: 'asset-manager',
  },
  {
    label: t('knowledge_specialist_agent'),
    value: 'knowledge_specialist',
    description: t('knowledge_specialist_agent_description'),
    icon: 'lightbulb',
  },
  {
    label: t('it_operations_agent'),
    value: 'it_operations',
    description: t('it_operations_agent_description'),
    icon: 'wifi',
  },
])

const handleAgentTypeSelect = (agentType) => {
  emit('agent-type-selected', agentType)
  inputMessage.value = agentType.description
}

const scrollToBottom = () => {
  nextTick(() => {
    if (scrollViewRef.value?.$el) {
      const psElement = scrollViewRef.value.$el.querySelector('.ps')
      const scrollContainer =
        psElement?.querySelector('.ps__container') ||
        scrollViewRef.value.$el.querySelector('.ps__container') ||
        scrollViewRef.value.$el

      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
        setTimeout(() => {
          scrollContainer.scrollTop = scrollContainer.scrollHeight
        }, 100)
      }
    }
  })
}

watch(
  () => messages.value.length,
  () => {
    scrollToBottom()
  },
  { flush: 'post' }
)

onMounted(() => {
  scrollToBottom()
})

const handleSendMessage = (messageText) => {
  if (!messageText || messageText.trim() === '') {
    return
  }

  // Add user message
  messages.value.push({
    type: 'user',
    text: messageText,
    timestamp: new Date().toISOString(),
  })

  // Clear input
  inputMessage.value = ''

  // Emit to parent
  emit('send-message', {
    text: messageText,
    timestamp: new Date().toISOString(),
  })

  // Simulate bot response (in real implementation, this would call an API)
  setTimeout(() => {
    messages.value.push({
      type: 'bot',
      text:
        t('preview_agent_response_placeholder') ||
        'This is a preview response. Your agent will respond here.',
    })
  }, 500)
}

const handleIconClick = (iconType) => {
  emit('icon-click', iconType)
}
</script>

<style scoped>
.chat-messages {
  min-height: 400px;
}

/* Agent Builder Icon - Orange Robot */
.agent-builder-icon {
  width: 48px;
  height: 48px;
  position: relative;
}

.icon-body {
  width: 48px;
  height: 48px;
  background-color: #ff6b35; /* nosemgrep: no-hardcoded-colors */
  border-radius: 8px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-eyes {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.eye {
  width: 8px;
  height: 8px;
  background-color: var(--neutral-darkest);
  border-radius: 50%;
  display: block;
}

.icon-caret {
  position: absolute;
  top: -4px;
  left: 50%;
  transform: translateX(-50%);
  color: var(--primary);
  font-size: 12px;
  font-weight: bold;
  line-height: 1;
}

/* Small icon for chat messages */
.agent-builder-icon-small {
  width: 32px;
  height: 32px;
  position: relative;
}

.icon-body-small {
  width: 32px;
  height: 32px;
  background-color: #ff6b35; /* nosemgrep: no-hardcoded-colors */
  border-radius: 6px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-eyes-small {
  display: flex;
  gap: 4px;
  margin-top: 4px;
}

.eye-small {
  width: 4px;
  height: 4px;
  background-color: var(--neutral-darkest);
  border-radius: 50%;
  display: block;
}

/* Greeting Text Styles */
.greeting-text {
  font-size: 16px;
  font-weight: 500;
  color: var(--neutral-darker);
  line-height: 1.5;
}

.description-text {
  font-size: 14px;
  color: var(--neutral-regular);
  line-height: 1.5;
}

/* Chat Messages */
.chat-messages {
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 100%;
}

.chat-content {
  width: 100%;
}

.chat-history {
  width: 100%;
  margin-top: 24px;
  padding: 0 24px;
  box-sizing: border-box;
}

.message-item {
  width: 100%;
  display: flex;
  min-width: 0;
}

.message-avatar {
  width: 32px;
  height: 32px;
  min-width: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.bot-avatar {
  background-color: rgba(24, 144, 255, 0.1);
}

.section-title {
  font-size: 16px;
  font-weight: 500;
  color: var(--neutral-darker);
  margin: 0;
}

.user-avatar {
  background-color: var(--neutral-lighter);
}

.message-bubble {
  padding: 12px 16px;
  border-radius: 8px;
  max-width: 70%;
  word-wrap: break-word;
  display: block;
  flex-shrink: 0;
}

.user-bubble {
  background-color: var(--primary);
  color: var(--page-background-color);
  text-align: left;
}

.bot-bubble {
  background-color: var(--neutral-lightest);
  color: var(--neutral-darker);
  text-align: left;
}

.user-message {
  justify-content: flex-end;
  width: 100%;
  align-items: flex-start;
}

.bot-message {
  justify-content: flex-start;
  width: 100%;
  align-items: flex-start;
}

.message-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex-shrink: 0;
}

.user-content {
  margin-left: auto;
  margin-right: 0;
  justify-content: flex-end;
  flex-shrink: 0;
  width: fit-content;
  max-width: 100%;
}

.bot-content {
  justify-content: flex-start;
  margin-left: 0;
  margin-right: auto;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .greeting-text {
    font-size: 15px;
  }

  .description-text {
    font-size: 13px;
  }
}
</style>
