<template>
  <FlotoAnchorLink :aria-label="t('mark_for_notification')" @click="triggerAction">
    <MIcon name="bell" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('mark_for_notification') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="bell" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_mark_for_notification', {
            resource: tc(moduleName, 2),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

const { t, tc } = useI18n()

defineOptions({ name: 'MarkForNotification' })

const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleMarkForNotification: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleMarkForNotification) {
    processing.value = true
    props
      .handleMarkForNotification()
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        processing.value = false
        showModal.value = false
      })
  } else {
    showModal.value = false
  }
}

function triggerAction() {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
