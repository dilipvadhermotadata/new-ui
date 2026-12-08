<template>
  <MPopover
    :key="rendorCount"
    placement="bottomRight"
    overlay-class-name="chat-preview-overlay"
    :overlay-style="{ width: '500px', padding: 0 }"
    @openChange="handleOpenChange"
  >
    <template v-slot:trigger>
      <MButton variant="primary">
        {{ tc('preview') }}
      </MButton>
    </template>
    <template v-slot:content>
      <div style="position: relative">
        <div class="flex flex-1">
          <AIBot
            :key="botRenderCount"
            is-chat-preview
            :history-messages="defaultMessages"
            :chat-config="(chatConfigContext || {}).config"
            @start-new-conversation="emit('start-new-conversation', $event)"
          />
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, inject } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { chatPreviewSendMessageApi } from '@/components/chat/chat-api'
import AIBot from '@/components/chat/ai-bot/ai-bot.vue'

defineOptions({ name: 'ChatFlowPreview' })

const emit = defineEmits(['start-new-conversation'])
const route = useRoute()
const { tc } = useI18n()
const chatConfigContext = inject('chatConfigContext', { config: {} })

const rendorCount = ref(1)
const defaultMessages = ref([])
const botRenderCount = ref(1)

function getInitMessages() {
  chatPreviewSendMessageApi('', route.params.id, { init: true }).then((data) => {
    defaultMessages.value = data
    botRenderCount.value++
  })
}

function handleOpenChange(open) {
  if (open) {
    getInitMessages()
  }
}
</script>

<style lang="less">
.chat-preview-overlay {
  .@{ant-prefix}-popover-inner-content {
    padding: 0;
    background-color: transparent;
  }
  .@{ant-prefix}-popover-inner {
    border: none;
  }
}
</style>
