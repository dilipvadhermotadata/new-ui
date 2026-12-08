<template>
  <MPopover
    ref="mPopoverRef"
    trigger="click"
    placement="bottomRight"
    overlay-class-name="picker-overlay keyword-selector"
    :open="isOpen"
    @openChange="handleVisibleChange"
  >
    <template #trigger="{ show, hide, toggle }">
      <slot name="trigger" :show="show" :hide="hide" :toggle="toggle">
        <MTooltip>
          <template #trigger>
            <a style="font-size: 22px; line-height: 22px" class="cursor-pointer" @click="toggle">
              {{ modelValue || '⭐' }}
            </a>
          </template>
          {{ t('emoji') }}
        </MTooltip>
      </slot>
    </template>

    <template #content="{ hide }">
      <MRow class="h-100">
        <MCol class="flex flex-col h-100">
          <div class="flex flex-col p-2">
            <MInput v-model="searchTerm" class="search-box" :placeholder="t('search')">
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </div>
          <div class="flex-1 overflow-hidden">
            <div class="h-100 flex flex-col">
              <FlotoScrollView>
                <MCol
                  v-for="(emojiGroup, category) in currentEmojis"
                  :key="category"
                  :size="12"
                  class="mb-0 p-2"
                >
                  <div class="flex flex-wrap">
                    <span
                      v-for="(emoji, emojiName) in emojiGroup"
                      :key="emojiName"
                      style="font-size: 22px"
                      class="p-1 text-lg cursor-pointer"
                      @click="insert(emoji, hide)"
                    >
                      {{ emoji }}
                    </span>
                  </div>
                </MCol>
              </FlotoScrollView>
            </div>
          </div>
        </MCol>
      </MRow>
    </template>
  </MPopover>
</template>
<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { emojis } from '@utils/emojis.js'

defineOptions({
  name: 'FlotoEmojiPicker',
})

// Props
const props = defineProps({
  modelValue: { type: String, default: undefined },
  // Keep backward compatibility with 'value' prop
  value: { type: String, default: undefined },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t } = useI18n()

// State
const mPopoverRef = ref(null)
const searchTerm = ref('')
const isOpen = ref(false)

// Helper function
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Computed properties
const currentEmojis = computed(() => {
  if (searchTerm.value) {
    const obj = {}

    for (const category in emojis) {
      obj[category] = {}

      for (const emoji in emojis[category]) {
        if (new RegExp(`.*${escapeRegExp(searchTerm.value)}.*`).test(emoji)) {
          obj[category][emoji] = emojis[category][emoji]
        }
      }

      if (Object.keys(obj[category]).length === 0) {
        delete obj[category]
      }
    }
    return obj
  }
  return emojis
})

// Methods
function handleVisibleChange(visible) {
  isOpen.value = visible
  if (!visible) {
    // Clear search when closed
    searchTerm.value = ''
  }
}

function insert(value, hideFunction) {
  // Emit both events for compatibility
  emit('update:modelValue', value)

  // Hide the popover
  if (hideFunction && typeof hideFunction === 'function') {
    hideFunction()
  }
}
</script>
