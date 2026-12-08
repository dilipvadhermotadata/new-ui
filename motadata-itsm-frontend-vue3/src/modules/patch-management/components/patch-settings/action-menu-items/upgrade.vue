<template>
  <FlotoAnchorLink :aria-label="t('upgrade')" @click="triggerAction">
    <MIcon name="upgrade" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">{{ t('upgrade') }}</span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon
        ><MIcon name="upgrade" class="w-full text-primary" size="2x"
      /></template>
      <template v-slot:message>{{ t('file_server_confirm_upgrade') }}</template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'Upgrade' })

const props = defineProps({
  handleUpgradeItems: { type: Function, default: undefined },
})
const emit = defineEmits(['done', 'trigger'])
const { t } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleUpgradeItems) {
    processing.value = true
    props
      .handleUpgradeItems()
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        showModal.value = false
        processing.value = false
      })
  } else {
    showModal.value = false
  }
}

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
