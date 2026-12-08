<template>
  <div class="chat-input-field-wrapper">
    <div
      class="chat-input-container bg-[var(--page-background-color)]"
      :class="{ 'preview-mode': mode === 'preview' }"
    >
      <!-- Input Field -->
      <input
        :id="inputId"
        type="text"
        v-model="inputValue"
        :placeholder="placeholder"
        class="chat-input"
        :disabled="disabled"
        @keyup.enter="handleEnter"
      />

      <!-- Preview Mode: Bottom Row with Icons and Send Button -->
      <div v-if="mode === 'preview'" class="preview-bottom-row">
        <div class="left-icons">
          <button
            type="button"
            class="icon-button"
            @click="handleIconClick('attachment')"
            :title="t('attachment')"
          >
            <MIcon name="paperclip" size="md" />
          </button>
          <button
            type="button"
            class="icon-button"
            @click="handleIconClick('ai')"
            :title="t('ai_features')"
          >
            <MIcon name="ai-enhancement" size="md" />
          </button>
          <button
            type="button"
            class="icon-button"
            @click="handleIconClick('web')"
            :title="t('web_search')"
          >
            <MIcon name="globe" size="md" />
          </button>
          <MTag v-if="channelTag" :title="channelTag" variant="neutral-lighter" :closable="false">
            <!-- <MIcon name="headPhone" size="sm" class="tag-icon" /> -->
            <span class="tag-text">{{ channelTag }}</span>
          </MTag>
        </div>

        <!-- Send Button -->
        <button
          type="button"
          class="send-button"
          :disabled="!canSend"
          @click="handleSend"
          :title="t('send')"
        >
          <MIcon name="chevron-up" size="md" />
        </button>
      </div>

      <!-- Builder Mode: Send Button in same row as input -->
      <button
        v-if="mode === 'builder'"
        type="button"
        class="send-button"
        :disabled="!canSend"
        @click="handleSend"
        :title="t('send')"
      >
        <MIcon name="chevron-up" size="md" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  mode: {
    type: String,
    default: 'builder', // 'builder' or 'preview'
    validator: (value) => ['builder', 'preview'].includes(value),
  },
  placeholder: {
    type: String,
    default: '',
  },
  channelTag: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  inputId: {
    type: String,
    default: 'chat-input',
  },
})

const emit = defineEmits(['update:modelValue', 'send', 'icon-click'])

const { t } = useI18n()

const inputValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const canSend = computed(() => {
  return !props.disabled && inputValue.value && inputValue.value.trim() !== ''
})

const handleSend = () => {
  if (canSend.value) {
    emit('send', inputValue.value)
  }
}

const handleEnter = (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    handleSend()
  }
}

const handleIconClick = (iconType) => {
  emit('icon-click', iconType)
}
</script>

<style scoped>
.chat-input-field-wrapper {
  width: 100%;
}

.chat-input-container {
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: 12px;
  background-color: var(--page-background-color);
  border: 1px solid transparent;
  background-image:
    linear-gradient(var(--page-background-color), var(--page-background-color)),
    linear-gradient(90deg, #91caff 0%, #95f5d5 100%);
  background-origin: border-box;
  background-clip: padding-box, border-box;
  transition: all 0.2s ease;
  padding: 14px 16px;
  width: 100%;
}

.chat-input-container:focus-within {
  box-shadow: 0 0 0 2px rgba(145, 202, 255, 0.2);
}

.chat-input-container.preview-mode {
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
}

.preview-bottom-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  margin-top: 4px;
}

.left-icons {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.icon-button {
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  color: var(--neutral-regular);
  transition: all 0.2s ease;
  padding: 0;
}

.icon-button:hover {
  background-color: var(--neutral-lightest);
  color: var(--primary);
}

.icon-button:active {
  transform: scale(0.95);
}

.chat-input {
  flex: 1;
  min-width: 0;
  width: 100%;
  border: none;
  border-radius: 0;
  padding: 0;
  font-size: 14px;
  line-height: 1.5;
  background-color: transparent;
  box-shadow: none;
  outline: none;
  color: var(--neutral-dark);
  font-family: inherit;
}

.chat-input:focus {
  border: none;
  box-shadow: none;
  outline: none;
}

.chat-input::placeholder {
  color: var(--neutral-regular);
  font-size: 14px;
  opacity: 1;
}

.chat-input:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.channel-tag {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  background-color: var(--neutral-lightest);
  border-radius: 16px;
  flex-shrink: 0;
  margin: 0 auto;
}

.tag-icon {
  color: var(--neutral-regular);
  flex-shrink: 0;
}

.tag-text {
  font-size: 13px;
  color: var(--neutral-regular);
  white-space: nowrap;
}

.send-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  min-width: 36px;
  min-height: 36px;
  border: none;
  background-color: var(--neutral-lightest);
  border-radius: 8px;
  cursor: pointer;
  color: var(--neutral-regular);
  flex-shrink: 0;
  transition: all 0.2s ease;
  padding: 0;
}

.send-button:hover:not(:disabled) {
  background-color: var(--neutral-lighter);
  color: var(--neutral-dark);
}

.send-button:active:not(:disabled) {
  transform: scale(0.96);
  background-color: var(--neutral-lighter);
}

.send-button:disabled {
  background-color: var(--neutral-lightest);
  cursor: not-allowed;
  opacity: 0.5;
  color: var(--neutral-regular);
}

.send-button:disabled:hover {
  transform: none;
  background-color: var(--neutral-lightest);
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .channel-tag {
    display: none;
  }

  .left-icons {
    gap: 2px;
  }

  .icon-button {
    width: 28px;
    height: 28px;
  }
}
</style>
