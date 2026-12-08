<template>
  <div class="input-container flex items-center">
    <div class="flex-1">
      <MInput
        v-model="value"
        placeholder="Send a message"
        class="message-input !border-none"
        auto-focus
        :disabled="disabled"
        @keyup="onKeyUp"
      />
    </div>
    <div class="addition-action">
      <!-- <MIcon name="emoji" size="lg" class="mx-1" />
      <MIcon name="paperclip" size="lg" class="mx-1" /> -->
      <MIcon
        name="send-msg"
        size="lg"
        class="mx-2 send-icon"
        :style="isRtl ? { transform: 'rotate(180deg)' } : {}"
        @click="sendMessage"
      />
    </div>
  </div>
</template>

<script setup>
// AIDEV-NOTE: Migrated from Vue 2 to Vue 3 Composition API
import { ref, computed, nextTick } from 'vue'
import { keyEvents } from '@/utils/keyevents'
import { useAuthStore } from '@/state/auth/authStore'

const props = defineProps({
  idleTimeout: { type: Number, default: 3000 },
  disabled: { type: Boolean, default: false },
  hasFile: { type: Boolean, default: false },
  confirmationMessage: { type: String, default: undefined },
})

const emit = defineEmits(['send-message'])

// Store
const authStore = useAuthStore()

// Reactive data
const value = ref('')

// Non-reactive data
let timer = null
let startTypingCalled = false

// Computed
const isRtl = computed(() => authStore.isRtl)
const isDisabled = computed(() => {
  if (props.hasFile) {
    return false
  }
  return props.disabled || !(value.value || '').trim()
})

// Methods
const sendMessage = () => {
  if (value.value.trim()) {
    emit('send-message', {
      message: value.value.replace(/<[^>]*>/g, ''),
    })
    nextTick(() => {
      value.value = ''
    })
  }
}

const onKeyUp = (e) => {
  if (e.key === keyEvents.ENTER) {
    sendMessage()
  }
}

// Commented out typing functionality - uncomment if needed
// const onKeyUp = (e) => {
//   if (timer) {
//     clearInterval(timer)
//     if (!startTypingCalled) {
//       emit('start-typing')
//       startTypingCalled = true
//     }
//   }
//   timer = setTimeout(() => {
//     startTypingCalled = false
//     emit('stop-typing')
//   }, props.idleTimeout)
// }
</script>
