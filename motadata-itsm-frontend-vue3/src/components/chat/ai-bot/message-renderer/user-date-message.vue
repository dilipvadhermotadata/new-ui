<template>
  <div class="flex">
    <slot name="bot-avatar"></slot>
    <div class="content" :class="{ 'my-message': isMyMessage }">
      <div v-html="sanitizeHtml(message.message)"></div>
      <FlotoDatePicker
        v-model="formData.chatBrainValue"
        :show-time="showTime"
        @change="handleChange"
      />
    </div>
    <slot name="sender-avatar"></slot>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { sanitizeHtml } from '@/composables/useSanitize'
import datetime from '@/filters/datetime'

// Props
const props = defineProps({
  isMyMessage: { type: Boolean, default: false },
  message: { type: Object, required: true },
})

// Emits
const emit = defineEmits(['send-message'])

// Reactive data
const formData = ref({})

// Computed properties
const showTime = computed(() => {
  return props.message.inputType === 'date_time'
})

// Format datetime function
const formatDatetime = (value) => {
  return datetime(value, undefined, showTime.value)
}

// Methods
const handleChange = (value) => {
  const message = formatDatetime(value)
  emit('send-message', {
    message,
    chatBrainValue: value,
    chatBrainId: props.message.chatBrainId,
  })
}
</script>
