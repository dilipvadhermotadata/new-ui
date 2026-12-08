<template>
  <FlotoConfirmModal open @cancel="emit('hide')" @confirm="emit('confirm')">
    <template #icon>
      <MIcon name="check-circle" class="w-full text-secondary-green" size="2x" />
    </template>
    <template #message>
      <slot name="message">
        {{
          t('confirm_close', {
            resource: tc(moduleName),
          })
        }}
      </slot>
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ConfirmCloseModal',
})

defineProps({
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['hide', 'confirm'])

// Composables
const { t, tc } = useI18n()
</script>
