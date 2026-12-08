<template>
  <FlotoConfirmModal
    open
    @cancel="$emit('hide')"
    @confirm="$emit('confirm', { ...baseline, status: 'published' })"
  >
    <template #icon>
      <MIcon name="check-circle" class="w-full text-secondary-green" size="2x" />
    </template>
    <template #message>
      <slot name="message">
        {{ t('you_want_to_publish_baseline') }}
      </slot>
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ConfirmPublishBaselineModal' })

const { t } = useI18n()

defineProps({
  baseline: { type: Object, required: true },
})

defineEmits(['hide', 'confirm'])
</script>
