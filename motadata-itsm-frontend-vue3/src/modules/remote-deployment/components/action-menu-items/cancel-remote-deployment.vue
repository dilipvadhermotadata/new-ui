<template>
  <FlotoAnchorLink :aria-label="`${t('cancel_deployment')}`" @click="triggerAction">
    <MIcon name="times" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">{{ t('cancel_deployment') }}</span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="times" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_cancel', {
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import NoteRules from '@/components/note-rules/note-rules.vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  moduleName: { type: String, required: true },
  updateApi: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)
const noteDrawer = ref(null)

function handleConfirmAction(data, forceUpdate = false) {
  showModal.value = false
  processing.value = true
  return (props.updateApi || (() => Promise.resolve()))({
    ...(data || {}),
    remoteDeployStage: 'cancelled',
  }).finally(() => {
    processing.value = false
  })
}

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

function handleNoteAdded(data) {
  return handleConfirmAction(data, true)
    .then(() => {
      noteDrawer.value && noteDrawer.value.closeForm && noteDrawer.value.closeForm()
    })
    .finally(() => {
      noteDrawer.value && noteDrawer.value.closeForm && noteDrawer.value.closeForm()
    })
}
</script>
