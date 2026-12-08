<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-[1070] flex items-center justify-center p-5 outline-none bg-[rgba(0,0,0,0.85)]"
        role="dialog"
        aria-modal="true"
        aria-label="Image preview"
        tabindex="0"
        @click="handleOverlayClick"
      >
        <div class="fixed top-4 right-4 flex items-center gap-2" @click.stop>
          <MButton
            shape="circle"
            :shadow="false"
            variant="transparent"
            class="!text-white hover:!bg-white/20"
            :aria-label="t('download')"
            @click="handleOpenInNewTab"
          >
            <MIcon name="download" size="lg" class="text-white" />
          </MButton>
          <MButton
            shape="circle"
            variant="transparent"
            :shadow="false"
            class="!text-white hover:!bg-white/20"
            :aria-label="t('close')"
            @click="handleClose"
          >
            <MIcon name="times" size="lg" class="text-white" />
          </MButton>
        </div>
        <div class="relative max-w-[90vw] max-h-[90vh] bg-transparent rounded-lg p-3" @click.stop>
          <div class="flex items-center justify-center min-h-[120px]">
            <img
              loading="lazy"
              v-if="imageSrc"
              :src="imageSrc"
              alt="Preview"
              class="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
            />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { watch, onUnmounted } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ImagePreviewModal' })

const props = defineProps({
  open: { type: Boolean, default: false },
  imageSrc: { type: String, default: '' },
})

const emit = defineEmits(['update:open'])

const { t } = useI18n()

const handleClose = () => {
  emit('update:open', false)
}

const handleOverlayClick = () => {
  handleClose()
}

const handleKeydown = (event) => {
  if (event.key === 'Escape') {
    handleClose()
  }
}

const handleOpenInNewTab = () => {
  const src = props.imageSrc
  if (!src) return
  window.open(src, '_blank', 'noopener,noreferrer')
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      document.addEventListener('keydown', handleKeydown)
    } else {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', handleKeydown)
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  document.body.style.overflow = ''
  document.removeEventListener('keydown', handleKeydown)
})
</script>
