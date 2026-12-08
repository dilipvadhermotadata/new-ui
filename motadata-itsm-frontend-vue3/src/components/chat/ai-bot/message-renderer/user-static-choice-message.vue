<template>
  <div class="w-full">
    <div class="flex">
      <slot name="bot-avatar"></slot>
      <div
        class="flex flex-col content"
        :class="{ 'my-message': isMyMessage }"
        v-html="sanitizeHtml(message.message)"
      ></div>
      <slot name="sender-avatar"></slot>
    </div>
    <div class="flex flex-col mt-2">
      <div
        v-for="(option, index) in message.options"
        :key="index"
        class="flex items-center justify-center flex-wrap"
      >
        <div
          v-for="o in option.response"
          :key="o.key"
          class="static-choice-option text-ellipsis"
          @click="() => handleSelect(o)"
        >
          {{ o.text }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { sanitizeHtml } from '@/composables/useSanitize'

// Props
const props = defineProps({
  isMyMessage: { type: Boolean, default: false },
  message: { type: Object, required: true },
})

// Emits
const emit = defineEmits(['send-message'])

// Reactive data
const selectedValue = ref(null)

// Methods
const handleSelect = (value) => {
  selectedValue.value = value
  const message = value.text
  emit('send-message', {
    message,
    chatBrainValue: value.key,
    chatBrainId: props.message.chatBrainId,
  })
}
</script>

<style scoped>
.static-choice-option {
  margin: 0.25rem;
  padding: 0.25rem 1rem;
  align-items: center;
  cursor: pointer;

  color: var(--ai-bot-primary);
  border: 1px solid var(--ai-bot-primary);
  border-radius: 50px;
}

.static-choice-option.selected,
.static-choice-option:hover {
  color: var(--white-regular);
  background-color: var(--ai-bot-primary);
  border-color: var(--ai-bot-primary);
}
</style>
