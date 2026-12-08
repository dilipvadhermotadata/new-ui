<template>
  <div
    ref="buttonRef"
    class="fixed z-[9999] w-14 h-14 rounded-full cursor-grab select-none transition-transform duration-200 hover:scale-105 active:cursor-grabbing active:scale-95 ai-chatbot-container"
    :class="{ 'cursor-grabbing scale-95': isDragging }"
    :style="buttonStyle"
    @mousedown="startDrag"
    @touchstart="startDrag"
    @click="handleClick"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
  >
    <div
      class="w-full h-full flex items-center justify-center bg-gradient-to-br from-[var(--ai-color-primary)] to-[var(--ai-color-primary-dark,#1a8a9e)] rounded-full shadow-lg"
    >
      <!-- Icon container - relative for eyes positioning -->
      <div class="relative w-fit h-fit mt-2.5">
        <!-- Chat bubble icon -->
        <MIcon name="ai-message" size="2x" class="!text-white" />

        <!-- Blinking eyes overlay -->
        <div
          class="absolute inset-0 flex items-center justify-center gap-0.5 -translate-y-1/2 top-1/3 -translate-x-1/2 left-1/2 h-fit"
        >
          <span
            class="eye left-eye w-[5px] h-[7px] bg-white rounded-full"
            :class="{ blink: isHovered }"
          />
          <span
            class="eye right-eye w-[5px] h-[7px] bg-white rounded-full"
            :class="{ blink: isHovered }"
          />
        </div>
      </div>
    </div>

    <!-- Pulse animation when closed -->
    <div v-if="!isOpen && showPulse" class="floating-button-pulse" />

    <!-- Badge for unread messages -->
    <div
      v-if="unreadCount > 0"
      class="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 bg-secondary-red text-[var(--page-text-color)] text-[11px] font-semibold rounded-full flex items-center justify-center shadow-md"
    >
      {{ unreadCount > 99 ? '99+' : unreadCount }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'
import { useAiChat } from '../composables/useAiChat'
import { FLOATING_BUTTON } from '../constants/index'

defineOptions({
  name: 'AiChatFloatingButton',
})

const props = defineProps({
  showPulse: {
    type: Boolean,
    default: true,
  },
  unreadCount: {
    type: Number,
    default: 0,
  },
})

const aiChat = useAiChat()

// Refs
const buttonRef = ref(null)
const isDragging = ref(false)
const hasMoved = ref(false)
const isHovered = ref(false)
const dragStart = ref({ x: 0, y: 0 })
const currentPosition = ref({ x: null, y: null })

// Computed
const isOpen = computed(() => aiChat.isOpen.value)

const buttonStyle = computed(() => {
  const pos = currentPosition.value
  const margin = FLOATING_BUTTON.margin

  if (pos.x === null || pos.y === null) {
    return {
      right: `${margin}px`,
      bottom: `${margin}px`,
    }
  }

  return {
    left: `${pos.x}px`,
    top: `${pos.y}px`,
    right: 'auto',
    bottom: 'auto',
  }
})

// Drag handling
function startDrag(e) {
  if (e.button && e.button !== 0) return

  const clientX = e.touches?.[0]?.clientX ?? e.clientX
  const clientY = e.touches?.[0]?.clientY ?? e.clientY

  isDragging.value = true
  hasMoved.value = false

  const rect = buttonRef.value.getBoundingClientRect()
  dragStart.value = {
    x: clientX - rect.left,
    y: clientY - rect.top,
  }

  document.addEventListener('mousemove', onDrag)
  document.addEventListener('mouseup', stopDrag)
  document.addEventListener('touchmove', onDrag)
  document.addEventListener('touchend', stopDrag)
}

function onDrag(e) {
  if (!isDragging.value) return

  e.preventDefault()

  const clientX = e.touches?.[0]?.clientX ?? e.clientX
  const clientY = e.touches?.[0]?.clientY ?? e.clientY

  const newX = clientX - dragStart.value.x
  const newY = clientY - dragStart.value.y

  if (!hasMoved.value) {
    const dx = Math.abs(newX - (currentPosition.value.x ?? 0))
    const dy = Math.abs(newY - (currentPosition.value.y ?? 0))
    if (dx > 5 || dy > 5) {
      hasMoved.value = true
    }
  }

  const size = FLOATING_BUTTON.size
  const maxX = window.innerWidth - size
  const maxY = window.innerHeight - size

  currentPosition.value = {
    x: Math.max(0, Math.min(newX, maxX)),
    y: Math.max(0, Math.min(newY, maxY)),
  }

  aiChat.setPosition(currentPosition.value.x, currentPosition.value.y)
}

function stopDrag() {
  isDragging.value = false
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', stopDrag)
  document.removeEventListener('touchmove', onDrag)
  document.removeEventListener('touchend', stopDrag)
}

function handleClick() {
  if (!hasMoved.value) {
    aiChat.toggle()
  }
}

onUnmounted(() => {
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', stopDrag)
  document.removeEventListener('touchmove', onDrag)
  document.removeEventListener('touchend', stopDrag)
})
</script>
