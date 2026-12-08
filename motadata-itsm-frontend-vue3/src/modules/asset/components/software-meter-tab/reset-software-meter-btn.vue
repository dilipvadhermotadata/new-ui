<template>
  <a @click="triggerAction">
    <MButton :disabled="disabled" variant="outline">
      <MIcon name="redo"></MIcon> {{ tc('reset') }}
    </MButton>
    <FlotoConfirmModal
      v-model:open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="redo" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_reset_item', {
            resource: __tc('meter'),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

// Translation
const { t, tc, __t, __tc } = useI18n()

// Props
const props = defineProps({
  handleReset: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['done', 'trigger'])

// Refs
const showModal = ref(false)
const processing = ref(false)

// Methods
const handleConfirmAction = () => {
  emit('done')
  if (props.handleReset) {
    processing.value = true
    props
      .handleReset()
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
