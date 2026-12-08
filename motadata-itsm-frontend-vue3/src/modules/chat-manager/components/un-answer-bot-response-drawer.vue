<template>
  <FlotoAnchorLink :aria-label="t('unanswered_chat_list')" @click="triggerDrawer">
    <slot>
      {{ item.chatInfoIds.length }}
    </slot>
    <FlotoDrawer :open="isDrawerOpen" class="flex" @hide="handleHide">
      <template #title>
        {{ t('unanswered_chat_list') }}
      </template>
      <AIBotChatList
        class="p-0"
        :ids="item.chatInfoIds"
        :additional-statues-for-qual="['pending', 'on_going', 'missed', 'completed']"
        @close-drawer="isDrawerOpen = false"
      />
      <template #trigger>
        <span />
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AIBotChatList from './ai-bot-chat-list.vue'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-02-24
// Original: /vue2-code/src/modules/chat-manager/components/un-answer-bot-response-drawer.vue
// Changes: Converted to Composition API

defineOptions({
  name: 'UnAnswerBotResponseDrawer',
})

const props = defineProps({
  item: { type: Object, required: true },
})

const { t } = useI18n()

const isDrawerOpen = ref(false)

const triggerDrawer = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 200)
}

const handleHide = () => {
  setTimeout(() => {
    isDrawerOpen.value = false
  }, 400)
}
</script>
