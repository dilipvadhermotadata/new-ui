<template>
  <!-- Action link -->
  <FlotoAnchorLink :aria-label="t('ask_for_feedback')" @click="triggerAction">
    <MIcon name="comment-dots" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('ask_for_feedback') }}
    </span>
  </FlotoAnchorLink>

  <!-- Confirm modal -->
  <FlotoConfirmModal
    v-model="showModal"
    :processing="processing"
    @confirm="sendFeedback"
    @cancel="handleCancel"
    @hide="handleHide"
  >
    <!-- Icon -->
    <template #icon>
      <MIcon name="comment-smile" class="text-secondary-orange" size="2x" />
    </template>

    <!-- Message -->
    <template #message>
      {{ t('confirm_aks_feedback') }}
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { ref } from 'vue'
import { sendFeedbackApi } from '../../ticket-api'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  resourceId: {
    type: Number,
    required: true,
  },
})

const emit = defineEmits(['trigger', 'done', 'cancel', 'hide'])

const { t } = useI18n()
// State
const showModal = ref(false)
const processing = ref(false)

// --- Trigger modal ---
const triggerAction = () => {
  emit('trigger')
  // use requestAnimationFrame instead of setTimeout(400)
  requestAnimationFrame(() => {
    showModal.value = true
  })
}

// --- Confirm action ---
const sendFeedback = async () => {
  try {
    processing.value = true
    await sendFeedbackApi(props.resourceId)
    emit('done')
  } catch (err) {
    console.error('Error sending feedback:', err)
  } finally {
    processing.value = false
    showModal.value = false
  }
}

// --- Cancel / Hide hooks ---
const handleCancel = () => {
  emit('cancel')
}

const handleHide = () => {
  emit('hide')
}
</script>
