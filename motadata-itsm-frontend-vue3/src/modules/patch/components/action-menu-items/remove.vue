<template>
  <FlotoAnchorLink :aria-label="t('remove')" @click="triggerAction">
    <MIcon name="file-archive" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">{{ t('remove') }}</span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon><MIcon name="file-archive" class="w-full text-primary" size="2x" /></template>
      <template #message>
        <span>
          {{ t('confirm_remove_item', { item: tc(moduleName) }) }}
          <br /><br />
          <span class="my-2"
            ><strong>{{ `${t('remove_computer_from_endpoint_scope')}` }}</strong></span
          >
        </span>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Bus from '@utils/emitter'

defineOptions({ name: 'RemoveAction' })

const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleRemoveItems: { type: Function, default: undefined },
})
const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  showModal.value = false
}

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

function removeHandler() {
  triggerAction()
}

onMounted(() => {
  if (props.bindShortcut) Bus.$on('remove', removeHandler)
})
onBeforeUnmount(() => {
  if (props.bindShortcut) Bus.$off('remove', removeHandler)
})
</script>
