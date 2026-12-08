<template>
  <a @click="triggerAction">
    <MButton :disabled="disabled" variant="outline">
      <MIcon :name="isRunning ? 'stop' : 'play'"></MIcon>
      {{ isRunning ? tc('stop') : tc('start') }}
    </MButton>
    <FlotoConfirmModal
      v-model:open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon
          :name="isRunning ? 'stop' : 'play'"
          class="w-full"
          :class="{
            'text-secondary-red': isRunning,
            'text-secondary-green': !isRunning,
          }"
          size="2x"
        />
      </template>
      <template #message>
        {{
          t(isRunning ? 'confirm_stop' : 'confirm_start', {
            resource: tc('meter'),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  handleAction: { type: Function, default: undefined },
  isRunning: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

// Reactive state
const showModal = ref(false)
const processing = ref(false)

// Methods
const handleConfirmAction = () => {
  emit('done')
  if (props.handleAction) {
    processing.value = true
    props
      .handleAction()
      .then(() => {
        showModal.value = false
        processing.value = false
      })
      .finally(() => {
        showModal.value = false
        processing.value = false
      })
  } else {
    showModal.value = false
    processing.value = false
  }
}

const triggerAction = () => {
  if (props.disabled) {
    return
  }
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
