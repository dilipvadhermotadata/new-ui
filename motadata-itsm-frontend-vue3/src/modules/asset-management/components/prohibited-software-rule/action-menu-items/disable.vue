<template>
  <FlotoAnchorLink :aria-label="t('disable')" @click="triggerAction">
    <MIcon name="toggle-off" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('disable') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="toggle-off" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_disable_item', {
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'Disable' })

const props = defineProps({
  moduleName: { type: String, required: true },
  handleDisableItems: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleDisableItems) {
    processing.value = true
    props
      .handleDisableItems()
      .then(() => {
        showModal.value = false
      })
      .finally(() => (processing.value = false))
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
