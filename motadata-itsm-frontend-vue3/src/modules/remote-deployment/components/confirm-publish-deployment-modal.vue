<template>
  <FlotoConfirmModal
    :open="true"
    @cancel="emit('hide')"
    @confirm="emit('confirm', { remoteDeployStage: 'ready_to_deploy' })"
  >
    <template #icon>
      <MIcon name="check-circle" class="w-full text-secondary-green" size="2x" />
    </template>
    <template #message>
      <slot name="message">
        {{ t('you_want_to_publish_deployement') }}
      </slot>
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

// Component name
defineOptions({
  name: 'ConfirmPublishDeploymentModal',
})

// Composables
const { t } = useI18n()

// Emits
const emit = defineEmits(['hide', 'confirm'])
</script>
