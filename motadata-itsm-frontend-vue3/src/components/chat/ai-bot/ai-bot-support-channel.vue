<template>
  <portal to="chat-container">
    <div class="chat-trigger flex items-center justify-center" @click="handleShowBot">
      <img
        loading="lazy"
        v-if="chatConfig && chatConfig.chatLogo !== undefined && chatConfig.chatLogo.length"
        :src="chatConfig.chatLogoSrc"
        height="50"
        width="50"
        style="border-radius: 50%"
      />
      <MBadge v-else :count="unreadCount" class="flex items-center justify-center">
        <MIcon name="comments-alt" size="2x" />
      </MBadge>
    </div>
    <AIBot
      v-if="showAIBot"
      :chat-config="chatConfig"
      :ongoing-chat="ongoingChat"
      v-bind="$attrs"
      @start-new-conversation="$emit('start-new-conversation', $event)"
    />
  </portal>
</template>

<script setup>
// AIDEV-NOTE: Migrated from Vue 2 to Vue 3 Composition API
// Fixed: chatConfigContext access pattern for reactive computed value
import { ref, computed, watch, inject, onMounted } from 'vue'
import AIBot from './ai-bot.vue'

const props = defineProps({
  ongoingChat: { type: Boolean, default: false },
  chatConfig: {
    type: Object,
    default: () => ({}),
  },
  missedChat: { type: Boolean, default: false },
})

const emit = defineEmits(['start-new-conversation'])

// Injected dependencies - directly inject the config ref
const injectedConfig = inject('chatConfig', ref({}))

// Create a computed property to properly access the reactive config
const chatConfig = computed(() => {
  // If props.chatConfig is provided, use it
  if (props.chatConfig && Object.keys(props.chatConfig).length > 0) {
    return props.chatConfig
  }

  // Use the injected config
  return injectedConfig.value || {}
})

// Reactive data
const showAIBot = ref(false)
const unreadCount = ref(0)

// Watchers
watch(
  () => props.missedChat,
  (newValue, prevValue) => {
    if (newValue !== prevValue && newValue === true) {
      handleShowBot()
    }
  },
  { immediate: true }
)

// Methods
const handleShowBot = () => {
  showAIBot.value = !showAIBot.value
}

// Lifecycle
onMounted(() => {})
</script>
