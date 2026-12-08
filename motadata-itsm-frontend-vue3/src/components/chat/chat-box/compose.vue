<template>
  <div class="input-container chat-message-input-container flex items-center">
    <FlotoRichEditor
      v-if="editorVisible"
      :key="renderCount"
      ref="editorRef"
      :model-value="value"
      class="flex-1"
      :min-rows="1"
      :max-height="50"
      :affix-toolbar="false"
      :placeholder="t('start_typing')"
      :disabled="disabled"
      :disallowed-extensions="[
        'paragraph',
        'font-family',
        'text-align',
        'bullet-list',
        'ordered-list',
        'horizontal-rule',
        'table',
        'video',
        'image',
        'full-screen',
        'undo',
        'redo',
      ]"
      @update:model-value="handleInputChange"
      @enter="onEnter"
    />
    <div v-else class="flex-1 min-h-8" />
    <MIcon
      name="send-msg"
      size="lg"
      class="mx-2 send-icon"
      tabindex="-1"
      :disabled="isDisabled"
      @click="sendMessage"
    />
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onUnmounted } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'Compose',
})

const props = defineProps({
  idleTimeout: { type: Number, default: 3000 },
  disabled: { type: Boolean, default: false },
  hasFile: { type: Boolean, default: false },
})

const emit = defineEmits(['send-message', 'start-typing', 'stop-typing'])

const { t } = useI18n()

// State
const value = ref('')
const renderCount = ref(1)
const editorVisible = ref(true)
const editorRef = ref(null)

// Timer refs
let timer = null
let startTypingCalled = false
let isSending = false

// Computed — strip the rich-text wrappers so empty paragraphs don't count
const plainTextValue = computed(() =>
  (value.value || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .trim()
)

const isDisabled = computed(() => {
  if (props.hasFile) {
    return false
  }
  return props.disabled || !plainTextValue.value
})

// Methods
const sendMessage = () => {
  editorRef.value?.syncModelValue?.()
  if (!plainTextValue.value) return
  isSending = true
  emit('send-message', value.value)

  // Hard reset: tear down and re-mount the rich editor so the contenteditable
  // DOM (which survives setContent/clearContent when focus stays in the
  // editor) is rebuilt from scratch with an empty modelValue.
  value.value = ''
  try {
    editorRef.value?.clearContent?.()
  } catch (_) {
    // ignore
  }
  editorVisible.value = false
  renderCount.value++
  nextTick(() => {
    editorVisible.value = true
    isSending = false
  })
}

// rich-editor surfaces an `enter` event from its inner DOM listener so the
// chat box sends-on-Enter without relying on bubbled keydown (the editor has
// the paragraph extension disabled and may swallow the bubble).
const onEnter = (e) => {
  if (e && typeof e.preventDefault === 'function') {
    e.preventDefault()
  }
  sendMessage()
}

const handleInputChange = (newValue) => {
  if (isSending) return
  value.value = newValue
  if (timer) {
    clearTimeout(timer)
  }
  if (!startTypingCalled && (newValue || '').toString().trim()) {
    emit('start-typing')
    startTypingCalled = true
  }
  timer = setTimeout(() => {
    startTypingCalled = false
    emit('stop-typing')
  }, props.idleTimeout)
}

onUnmounted(() => {
  if (timer) {
    clearTimeout(timer)
    if (startTypingCalled) {
      emit('stop-typing')
    }
  }
})
</script>

<style lang="less">
.chat-message-input-container {
  .editor-menu-bar {
    padding: 0.2rem !important;
    border: none !important;
    box-shadow: none !important;
  }

  .editor-container {
    border: none !important;
  }

  .send-icon {
    cursor: pointer;
    color: var(--primary);

    &:hover:not([disabled='true']) {
      color: var(--primary);
    }

    &[disabled='true'] {
      cursor: not-allowed;
      opacity: 0.5;
    }
  }
}
</style>
