<template>
  <FlotoAnchorLink
    :aria-label="t(isWatching ? 'unwatch' : 'watch')"
    @click="triggerAction"
    class="flex"
  >
    <MIcon :name="isWatching ? 'eye-slash' : 'eye'" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t(isWatching ? 'unwatch' : 'watch') }}
    </span>
    <FlotoConfirmModal :open="showModal" @cancel="showModal = false" @confirm="handleConfirm">
      <template #icon>
        <MIcon :name="isWatching ? 'eye-slash' : 'eye'" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_system_action', {
            action: t(isWatching ? 'unwatch' : 'watch'),
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import Bus from '@/utils/emitter'
import { useI18n } from '@/composables/useI18n'

const { t, tc } = useI18n()

const props = defineProps({
  isWatching: { type: Boolean, default: false },
  bindShortcut: { type: Boolean, default: false },
  moduleName: { type: String, default: 'request' },
})

const emit = defineEmits(['watch', 'unwatch', 'done'])

const showModal = ref(false)

const triggerAction = () => {
  emit('done')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

const handleConfirm = () => {
  const event = props.isWatching ? 'unwatch' : 'watch'
  emit(event)
  showModal.value = false
}

const watchHandler = triggerAction

watch(
  () => props.isWatching,
  (newValue) => {
    if (newValue === false && props.bindShortcut) {
      Bus.on('watch', watchHandler)
    } else {
      Bus.off('watch', watchHandler)
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  Bus.off('watch', watchHandler)
})
</script>
