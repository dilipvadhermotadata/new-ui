<template>
  <FlotoAnchorLink :aria-label="t('cancel_asset_configuration')" @click="triggerAction">
    <MIcon name="times" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('cancel_asset_configuration') }}
    </span>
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
import { useI18n } from '@/composables/useI18n'
import NoteRules from '@/components/note-rules/note-rules.vue'

defineOptions({ name: 'CancelAssetConfigration' })

const { t, tc } = useI18n()

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  updateApi: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger'])

const showModal = ref(false)
const processing = ref(false)
const noteDrawer = ref(null)

const handleConfirmAction = (data, forceUpdate = false) => {
  showModal.value = false
  processing.value = true
  return props
    .updateApi({
      ...data,
      remoteDeployStage: 'cancelled',
    })
    .finally(() => (processing.value = false))
}

const triggerAction = () => {
  emit('trigger')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

const handleNoteAdded = (data) => {
  return handleConfirmAction(data, true)
    .then(() => {
      noteDrawer.value.closeForm()
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
