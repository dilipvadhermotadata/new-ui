<template>
  <FlotoAnchorLink :aria-label="t('enable')" @click="triggerAction">
    <MIcon name="toggle-on" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('enable') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="toggle-on" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_enable_item', {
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

defineOptions({ name: 'Enable' })

const props = defineProps({
  moduleName: { type: String, required: true },
  handleEnableItems: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleEnableItems) {
    processing.value = true
    props
      .handleEnableItems()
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
